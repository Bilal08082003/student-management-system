import 'dotenv/config';
import mongoose from 'mongoose';
import bcrypt from 'bcryptjs';
import { User, Department, Course, Enrollment, Attendance } from './models/index.js';

const password = process.env.DEMO_ACCOUNT_PASSWORD;
if (!password || password.length < 24) {
  console.error('Set DEMO_ACCOUNT_PASSWORD in the local server/.env to a random value of at least 24 characters.');
  process.exit(1);
}
if (!process.env.MONGODB_URI) {
  console.error('MONGODB_URI is required.');
  process.exit(1);
}
const upsert = (Model, filter, values) => Model.findOneAndUpdate(
  filter,
  { $setOnInsert: values },
  { upsert: true, returnDocument: 'after', runValidators: true }
);
const departmentsSeed = [
  { code: 'DEMO-CS', name: 'Demo · Computing' },
  { code: 'DEMO-BUS', name: 'Demo · Business' },
  { code: 'DEMO-DES', name: 'Demo · Design' }
];
const teachersSeed = [
  { email: 'demo.teacher.asha@campusflow.example.test', name: 'Demo · Asha Rahman', department: 'DEMO-CS' },
  { email: 'demo.teacher.karim@campusflow.example.test', name: 'Demo · Karim Shah', department: 'DEMO-BUS' }
];
const studentsSeed = [
  { email: 'demo.student.ayesha@campusflow.example.test', name: 'Demo · Ayesha Mir', department: 'DEMO-CS' },
  { email: 'demo.student.hamza@campusflow.example.test', name: 'Demo · Hamza Ali', department: 'DEMO-CS' },
  { email: 'demo.student.zainab@campusflow.example.test', name: 'Demo · Zainab Noor', department: 'DEMO-DES' },
  { email: 'demo.student.bilal@campusflow.example.test', name: 'Demo · Bilal Raza', department: 'DEMO-BUS' },
  { email: 'demo.student.noor@campusflow.example.test', name: 'Demo · Noor Siddiqui', department: 'DEMO-CS' },
  { email: 'demo.student.haris@campusflow.example.test', name: 'Demo · Haris Ahmed', department: 'DEMO-BUS' }
];
const coursesSeed = [
  { code: 'DEMO-CS101', name: 'Foundations of Computing', department: 'DEMO-CS', teacher: teachersSeed[0].email, credits: 3 },
  { code: 'DEMO-CS201', name: 'Web Application Studio', department: 'DEMO-CS', teacher: teachersSeed[0].email, credits: 4 },
  { code: 'DEMO-CS220', name: 'Data and Databases', department: 'DEMO-CS', teacher: teachersSeed[0].email, credits: 3 },
  { code: 'DEMO-BUS110', name: 'Principles of Business', department: 'DEMO-BUS', teacher: teachersSeed[1].email, credits: 3 },
  { code: 'DEMO-BUS205', name: 'Project Operations', department: 'DEMO-BUS', teacher: teachersSeed[1].email, credits: 3 },
  { code: 'DEMO-DES120', name: 'Visual Communication', department: 'DEMO-DES', teacher: teachersSeed[0].email, credits: 3 }
];
const enrollmentSeed = [
  ['ayesha', 'DEMO-CS101', 'completed', 'A'], ['ayesha', 'DEMO-CS201', 'enrolled', null], ['ayesha', 'DEMO-CS220', 'enrolled', null],
  ['hamza', 'DEMO-CS101', 'completed', 'B+'], ['hamza', 'DEMO-CS201', 'enrolled', null],
  ['zainab', 'DEMO-CS101', 'completed', 'A-'], ['zainab', 'DEMO-DES120', 'enrolled', null],
  ['bilal', 'DEMO-BUS110', 'completed', 'B'], ['bilal', 'DEMO-BUS205', 'enrolled', null],
  ['noor', 'DEMO-CS101', 'completed', 'A'], ['noor', 'DEMO-CS220', 'enrolled', null],
  ['haris', 'DEMO-BUS110', 'completed', 'B+'], ['haris', 'DEMO-BUS205', 'enrolled', null]
];
const studentKey = email => email.split('.')[2].split('@')[0];

await mongoose.connect(process.env.MONGODB_URI);
try {
  const hashedPassword = await bcrypt.hash(password, 12);
  const departments = new Map();
  for (const row of departmentsSeed) departments.set(row.code, await upsert(Department, { code: row.code }, row));
  const faculty = new Map();
  for (const row of teachersSeed) {
    faculty.set(row.email, await upsert(User, { email: row.email }, {
      name: row.name, email: row.email, role: 'teacher', department: departments.get(row.department)._id,
      passwordHash: hashedPassword, active: true
    }));
  }
  const students = new Map();
  for (const row of studentsSeed) {
    const key = studentKey(row.email);
    students.set(key, await upsert(User, { email: row.email }, {
      name: row.name, email: row.email, role: 'student', department: departments.get(row.department)._id,
      passwordHash: hashedPassword, active: true
    }));
  }
  const admin = await upsert(User, { email: 'demo.admin@campusflow.example.test' }, {
    name: 'Demo · Campus Administrator', email: 'demo.admin@campusflow.example.test',
    role: 'admin', passwordHash: hashedPassword, active: true
  });
  const courses = new Map();
  for (const row of coursesSeed) {
    courses.set(row.code, await upsert(Course, { code: row.code }, {
      name: row.name, code: row.code, department: departments.get(row.department)._id,
      teacher: faculty.get(row.teacher)._id, credits: row.credits, active: true
    }));
  }
  for (const [student, course, status, grade] of enrollmentSeed) {
    await upsert(Enrollment, { student: students.get(student)._id, course: courses.get(course)._id }, {
      student: students.get(student)._id, course: courses.get(course)._id, status, grade
    });
  }
  const attendancesSeed = enrollmentSeed.flatMap(([student, course], index) => [
    { student, course, day: 15, status: 'present' },
    { student, course, day: 22, status: index % 4 === 0 ? 'late' : 'present' }
  ]);
  for (const row of attendancesSeed) {
    const date = new Date(Date.UTC(2026, 10, row.day));
    await upsert(Attendance, { student: students.get(row.student)._id, course: courses.get(row.course)._id, date }, {
      student: students.get(row.student)._id, course: courses.get(row.course)._id,
      date, status: row.status, recordedBy: faculty.get(teachersSeed[0].email)._id
    });
  }
  const summary = {
    database: mongoose.connection.name,
    demoAdmin: admin.email,
    demoTeachers: faculty.size,
    demoStudents: students.size,
    demoDepartments: departments.size,
    demoCourses: courses.size,
    demoEnrollments: enrollmentSeed.length,
    demoAttendanceRecords: attendancesSeed.length
  };
  console.log(JSON.stringify(summary));
} finally {
  await mongoose.disconnect();
}
