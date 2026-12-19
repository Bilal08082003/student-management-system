import 'dotenv/config';
import test from 'node:test';
import assert from 'node:assert/strict';
import mongoose from 'mongoose';
import { createApp } from '../src/server.js';
import { User, Department, Course, Enrollment, Attendance } from '../src/models/index.js';

const configured = Boolean(process.env.MONGODB_URI && process.env.JWT_SECRET && process.env.ADMIN_INVITATION_KEY);

test('Atlas persistence, CRUD, authentication, and role boundaries', { skip: !configured }, async () => {
  const created = { users: [], departments: [], courses: [], enrollments: [], attendance: [] };
  let server;
  let connected = false;
  const expectStatus = (response, status, label) => {
    assert.equal(response.status, status, label + ' response status');
    return response.data;
  };
  const request = async (base, path, method = 'GET', body, token, headers = {}) => {
    const response = await fetch(base + path, {
      method,
      headers: {
        ...(body ? { 'Content-Type': 'application/json' } : {}),
        ...(token ? { Authorization: 'Bearer ' + token } : {}),
        ...headers
      },
      ...(body ? { body: JSON.stringify(body) } : {})
    });
    const data = response.status === 204 ? null : await response.json();
    return { status: response.status, data };
  };

  try {
    await mongoose.connect(process.env.MONGODB_URI);
    connected = true;
    assert.equal(mongoose.connection.name, 'student_management');
    assert.equal(process.env.JWT_SECRET.length >= 32, true);

    server = createApp().listen(0);
    await new Promise(resolve => server.once('listening', resolve));
    const base = 'http://127.0.0.1:' + server.address().port + '/api';
    const health = expectStatus(await request(base, '/health'), 200, 'health');
    assert.equal(health.database, 'connected');

    const suffix = Date.now().toString();
    const adminEmail = 'codex-admin-' + suffix + '@example.test';
    const studentEmail = 'codex-student-' + suffix + '@example.test';
    const facultyEmail = 'codex-faculty-' + suffix + '@example.test';
    const adminPassword = 'synthetic-test-password-' + suffix;
    const studentPassword = 'synthetic-student-password-' + suffix;

    const admin = expectStatus(await request(base, '/auth/register', 'POST', {
      name: 'Synthetic Test Admin', email: adminEmail, password: adminPassword, role: 'admin'
    }, null, { 'x-invitation-key': process.env.ADMIN_INVITATION_KEY }), 201, 'admin registration');
    created.users.push(admin.id);
    const adminLogin = expectStatus(await request(base, '/auth/login', 'POST', { email: adminEmail, password: adminPassword }), 200, 'admin login');
    const adminToken = adminLogin.token;
    assert.ok(adminToken);
    assert.equal(expectStatus(await request(base, '/me', 'GET', undefined, adminToken), 200, 'identity').role, 'admin');

    const department = expectStatus(await request(base, '/departments', 'POST', { name: 'Synthetic QA ' + suffix, code: 'Q' + suffix.slice(-9) }, adminToken), 201, 'department create');
    created.departments.push(department._id);
    const editedDepartment = expectStatus(await request(base, '/departments/' + department._id, 'PATCH', { name: 'Synthetic Edited ' + suffix }, adminToken), 200, 'department update');
    assert.match(editedDepartment.name, /Synthetic Edited/);

    const course = expectStatus(await request(base, '/courses', 'POST', { name: 'Synthetic Course ' + suffix, code: 'C' + suffix.slice(-9), department: department._id, credits: 3 }, adminToken), 201, 'course create');
    created.courses.push(course._id);
    const editedCourse = expectStatus(await request(base, '/courses/' + course._id, 'PATCH', { credits: 4 }, adminToken), 200, 'course update');
    assert.equal(editedCourse.credits, 4);

    const faculty = expectStatus(await request(base, '/faculty', 'POST', { name: 'Synthetic Faculty', email: facultyEmail, password: adminPassword }, adminToken), 201, 'faculty create');
    created.users.push(faculty.id);
    assert.equal(expectStatus(await request(base, '/faculty', 'GET', undefined, adminToken), 200, 'faculty list').some(item => item.email === facultyEmail), true);
    assert.equal(expectStatus(await request(base, '/faculty/' + faculty.id, 'PATCH', { name: 'Synthetic Faculty Edited' }, adminToken), 200, 'faculty update').name, 'Synthetic Faculty Edited');

    const student = expectStatus(await request(base, '/students', 'POST', { name: 'Synthetic Test Student', email: studentEmail, password: studentPassword }, adminToken), 201, 'student create');
    created.users.push(student.id);
    assert.equal(expectStatus(await request(base, '/students/' + student.id, 'PATCH', { name: 'Synthetic Updated Student' }, adminToken), 200, 'student update').name, 'Synthetic Updated Student');
    const search = expectStatus(await request(base, '/students?search=' + encodeURIComponent(studentEmail), 'GET', undefined, adminToken), 200, 'student search');
    assert.equal(search.total, 1);

    const enrollment = expectStatus(await request(base, '/enrollments', 'POST', { student: student.id, course: course._id }, adminToken), 201, 'enrollment create');
    created.enrollments.push(enrollment._id);
    expectStatus(await request(base, '/enrollments', 'POST', { student: student.id, course: course._id }, adminToken), 409, 'duplicate enrollment');
    assert.equal(expectStatus(await request(base, '/enrollments/' + enrollment._id + '/grade', 'PATCH', { grade: 'A' }, adminToken), 200, 'grade update').grade, 'A');
    assert.equal(expectStatus(await request(base, '/enrollments/' + enrollment._id + '/status', 'PATCH', { status: 'enrolled' }, adminToken), 200, 'enrollment status update').status, 'enrolled');

    const attendance = expectStatus(await request(base, '/attendance', 'POST', { student: student.id, course: course._id, date: new Date().toISOString(), status: 'present' }, adminToken), 201, 'attendance create');
    created.attendance.push(attendance._id);
    expectStatus(await request(base, '/attendance', 'POST', { student: student.id, course: course._id, date: attendance.date, status: 'absent' }, adminToken), 409, 'duplicate attendance');
    assert.equal(expectStatus(await request(base, '/attendance/' + attendance._id, 'PATCH', { status: 'late' }, adminToken), 200, 'attendance update').status, 'late');

    const studentLogin = expectStatus(await request(base, '/auth/login', 'POST', { email: studentEmail, password: studentPassword }), 200, 'student login');
    const studentDashboard = expectStatus(await request(base, '/dashboard', 'GET', undefined, studentLogin.token), 200, 'student dashboard');
    assert.equal(studentDashboard.enrollments.length, 1);
    assert.equal(studentDashboard.attendance.length, 1);
    expectStatus(await request(base, '/students', 'GET', undefined, studentLogin.token), 403, 'student directory authorization');
    expectStatus(await request(base, '/departments', 'POST', { name: 'Forbidden', code: 'NO' }, studentLogin.token), 403, 'admin role authorization');

    expectStatus(await request(base, '/faculty/' + faculty.id, 'DELETE', undefined, adminToken), 204, 'faculty deactivation');
    expectStatus(await request(base, '/courses/' + course._id, 'DELETE', undefined, adminToken), 204, 'course deactivation');
    assert.equal(expectStatus(await request(base, '/courses', 'GET', undefined, studentLogin.token), 200, 'active courses').some(item => item._id === course._id), false);
    expectStatus(await request(base, '/departments/' + department._id, 'DELETE', undefined, adminToken), 204, 'department deactivation');
    expectStatus(await request(base, '/students/' + student.id, 'DELETE', undefined, adminToken), 204, 'student deactivation');
    assert.equal(expectStatus(await request(base, '/students?search=' + encodeURIComponent(studentEmail), 'GET', undefined, adminToken), 200, 'active students').total, 0);
  } finally {
    if (server) await new Promise(resolve => server.close(resolve));
    if (connected) {
      if (created.attendance.length) await Attendance.deleteMany({ _id: { $in: created.attendance } });
      if (created.enrollments.length) await Enrollment.deleteMany({ _id: { $in: created.enrollments } });
      if (created.courses.length) await Course.deleteMany({ _id: { $in: created.courses } });
      if (created.departments.length) await Department.deleteMany({ _id: { $in: created.departments } });
      if (created.users.length) await User.deleteMany({ _id: { $in: created.users } });
      await mongoose.disconnect();
    }
  }
});
