import mongoose from 'mongoose';
const opts = { timestamps: true };
const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, maxlength: 120 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true },
  passwordHash: { type: String, required: true, select: false },
  role: { type: String, enum: ['admin', 'teacher', 'student'], required: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', default: null },
  active: { type: Boolean, default: true }
}, opts);
userSchema.index({ name: 'text', email: 'text' });
const departmentSchema = new mongoose.Schema({ name: { type: String, required: true, trim: true, unique: true }, code: { type: String, required: true, trim: true, uppercase: true, unique: true }, active: { type: Boolean, default: true } }, opts);
const courseSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  code: { type: String, required: true, trim: true, uppercase: true, unique: true },
  department: { type: mongoose.Schema.Types.ObjectId, ref: 'Department', required: true },
  teacher: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  credits: { type: Number, min: 1, max: 12, default: 3 }, active: { type: Boolean, default: true }
}, opts);
const enrollmentSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  status: { type: String, enum: ['enrolled', 'completed', 'withdrawn'], default: 'enrolled' },
  grade: { type: String, default: null }
}, opts);
enrollmentSchema.index({ student: 1, course: 1 }, { unique: true });
const attendanceSchema = new mongoose.Schema({
  student: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  course: { type: mongoose.Schema.Types.ObjectId, ref: 'Course', required: true },
  date: { type: Date, required: true },
  status: { type: String, enum: ['present', 'absent', 'late'], required: true },
  recordedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, opts);
attendanceSchema.index({ student: 1, course: 1, date: 1 }, { unique: true });
export const User = mongoose.model('User', userSchema);
export const Department = mongoose.model('Department', departmentSchema);
export const Course = mongoose.model('Course', courseSchema);
export const Enrollment = mongoose.model('Enrollment', enrollmentSchema);
export const Attendance = mongoose.model('Attendance', attendanceSchema);
