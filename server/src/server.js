import 'dotenv/config';
import express from 'express';
import mongoose from 'mongoose';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import { fileURLToPath } from 'node:url';
import { User, Department, Course, Enrollment, Attendance } from './models/index.js';
import { authenticate, allow } from './middleware/auth.js';

export function createApp() {
const app = express();
app.use(helmet());
const configuredOrigins=(process.env.CLIENT_ORIGIN||process.env.CLIENT_URL||'').split(',').map(value=>value.trim()).filter(Boolean);
const localDevOrigins=process.env.NODE_ENV==='production'?[]:['http://localhost:5173','http://127.0.0.1:5173'];
const allowedOrigins=[...new Set([...configuredOrigins,...localDevOrigins])];
if(!allowedOrigins.length)allowedOrigins.push('http://localhost:5173');
app.use(cors({ origin: allowedOrigins }));
app.use(express.json({ limit: '32kb' }));
app.use('/api/auth', rateLimit({ windowMs: 900000, limit: 30, standardHeaders: true, legacyHeaders: false }));
const loginSchema = z.object({ email: z.string().email().max(254), password: z.string().min(8).max(128) });
const accountSchema = z.object({ name: z.string().trim().min(2).max(120), email: z.string().email().max(254), password: z.string().min(10).max(128), role: z.enum(['admin','teacher','student']), department: z.string().optional() });
const departmentSchema = z.object({ name: z.string().trim().min(2).max(100), code: z.string().trim().min(2).max(12) });
const courseSchema = z.object({ name: z.string().trim().min(2).max(120), code: z.string().trim().min(2).max(16), department: z.string().length(24), teacher: z.string().length(24).optional(), credits: z.coerce.number().int().min(1).max(12).default(3) });
const enrollmentSchema = z.object({ student: z.string().length(24), course: z.string().length(24) });
const attendanceSchema = z.object({ student: z.string().length(24), course: z.string().length(24), date: z.coerce.date(), status: z.enum(['present','absent','late']) });
app.get('/api/health', (_req,res) => res.json({ status:'ok', database: mongoose.connection.readyState === 1 ? 'connected':'disconnected' }));
app.post('/api/auth/register', async (req,res) => {
  const parsed = accountSchema.safeParse(req.body);
  if (!parsed.success) return res.status(400).json({ error:'Invalid registration details', details:parsed.error.flatten() });
  if (parsed.data.role !== 'student' && (!process.env.ADMIN_INVITATION_KEY || req.headers['x-invitation-key'] !== process.env.ADMIN_INVITATION_KEY))
    return res.status(403).json({ error:'Staff registration requires an administrator invitation' });
  try {
    const { password, ...fields } = parsed.data;
    const user = await User.create({ ...fields, passwordHash: await bcrypt.hash(password,12) });
    res.status(201).json({ id:user.id, name:user.name, email:user.email, role:user.role });
  } catch(e) { if(e.code===11000) return res.status(409).json({error:'Email is already registered'}); throw e; }
});
app.post('/api/auth/login', async (req,res) => {
  const parsed=loginSchema.safeParse(req.body);
  if(!parsed.success) return res.status(400).json({error:'Email and password are required'});
  const user=await User.findOne({email:parsed.data.email.toLowerCase()}).select('+passwordHash');
  if(!user?.active || !(await bcrypt.compare(parsed.data.password,user.passwordHash))) return res.status(401).json({error:'Email or password is incorrect'});
  const token=jwt.sign({sub:user.id},process.env.JWT_SECRET,{expiresIn:'8h',issuer:'student-management'});
  res.json({token,user:{id:user.id,name:user.name,email:user.email,role:user.role}});
});
app.use('/api',authenticate);
app.get('/api/me',(req,res)=>res.json({id:req.user.id,name:req.user.name,email:req.user.email,role:req.user.role}));
app.get('/api/students',allow('admin','teacher'),async(req,res)=>{
  const page=Math.max(1,Number(req.query.page)||1),limit=Math.min(100,Math.max(1,Number(req.query.limit)||20));
  const search=String(req.query.search||'').trim().slice(0,100);
  const escaped=search.replace(/[.*+?^$()|[\]\\]/g,'\\$&');
  const filter={role:'student',active:true,...(search?{$or:[{name:new RegExp(escaped,'i')},{email:new RegExp(escaped,'i')}] }:{})};
  const [items,total]=await Promise.all([User.find(filter).select('name email department active createdAt').populate('department','name code').sort({name:1}).skip((page-1)*limit).limit(limit),User.countDocuments(filter)]);
  res.json({items,page,limit,total,pages:Math.ceil(total/limit)});
});
app.post('/api/students',allow('admin'),async(req,res)=>{
  const parsed=accountSchema.safeParse({...req.body,role:'student'});
  if(!parsed.success)return res.status(400).json({error:'Invalid student details',details:parsed.error.flatten()});
  try{const {password,...fields}=parsed.data;const user=await User.create({...fields,passwordHash:await bcrypt.hash(password,12)});res.status(201).json({id:user.id,name:user.name,email:user.email,role:user.role});}
  catch(e){if(e.code===11000)return res.status(409).json({error:'Email is already registered'});throw e;}
});
app.patch('/api/students/:id',allow('admin'),async(req,res)=>{
  const fields=z.object({name:z.string().trim().min(2).max(120).optional(),department:z.string().length(24).nullable().optional(),active:z.boolean().optional()}).safeParse(req.body);
  if(!fields.success)return res.status(400).json({error:'Invalid student details'});
  const student=await User.findOneAndUpdate({_id:req.params.id,role:'student'},fields.data,{returnDocument:'after',runValidators:true}).select('name email department active');
  return student?res.json(student):res.status(404).json({error:'Student not found'});
});
app.delete('/api/students/:id',allow('admin'),async(req,res)=>{
  const student=await User.findOneAndUpdate({_id:req.params.id,role:'student'},{active:false});
  if(!student)return res.status(404).json({error:'Student not found'});
  res.status(204).end();
});
app.get('/api/faculty',allow('admin'),async(req,res)=>{
  const search=String(req.query.search||'').trim().slice(0,100);
  const escaped=search.replace(/[.*+?^$()|[\]\\]/g,'\\$&');
  const filter={role:'teacher',active:true,...(search?{$or:[{name:new RegExp(escaped,'i')},{email:new RegExp(escaped,'i')}] }:{})};
  res.json(await User.find(filter).select('name email department active createdAt').populate('department','name code').sort({name:1}));
});
app.post('/api/faculty',allow('admin'),async(req,res)=>{
  const parsed=accountSchema.safeParse({...req.body,role:'teacher'});
  if(!parsed.success)return res.status(400).json({error:'Invalid faculty details',details:parsed.error.flatten()});
  try{const {password,...fields}=parsed.data;const user=await User.create({...fields,passwordHash:await bcrypt.hash(password,12)});res.status(201).json({id:user.id,name:user.name,email:user.email,role:user.role});}
  catch(e){if(e.code===11000)return res.status(409).json({error:'Email is already registered'});throw e;}
});
app.patch('/api/faculty/:id',allow('admin'),async(req,res)=>{
  const fields=z.object({name:z.string().trim().min(2).max(120).optional(),department:z.string().length(24).nullable().optional(),active:z.boolean().optional()}).safeParse(req.body);
  if(!fields.success)return res.status(400).json({error:'Invalid faculty details'});
  const faculty=await User.findOneAndUpdate({_id:req.params.id,role:'teacher'},fields.data,{returnDocument:'after',runValidators:true}).select('name email department active');
  return faculty?res.json(faculty):res.status(404).json({error:'Faculty member not found'});
});
app.delete('/api/faculty/:id',allow('admin'),async(req,res)=>{
  const faculty=await User.findOneAndUpdate({_id:req.params.id,role:'teacher'},{active:false});
  if(!faculty)return res.status(404).json({error:'Faculty member not found'});
  res.status(204).end();
});app.get('/api/departments',async(_req,res)=>res.json(await Department.find({active:true}).sort({name:1})));
app.post('/api/departments',allow('admin'),async(req,res)=>{
  const parsed=departmentSchema.safeParse(req.body);if(!parsed.success)return res.status(400).json({error:'Invalid department details'});
  try{res.status(201).json(await Department.create(parsed.data));}catch(e){if(e.code===11000)return res.status(409).json({error:'Department name or code already exists'});throw e;}
});
app.patch('/api/departments/:id',allow('admin'),async(req,res)=>{
  const fields=z.object({name:z.string().trim().min(2).max(100).optional(),code:z.string().trim().min(2).max(12).optional()}).safeParse(req.body);
  if(!fields.success)return res.status(400).json({error:'Invalid department details'});
  const department=await Department.findOneAndUpdate({_id:req.params.id,active:true},fields.data,{returnDocument:'after',runValidators:true});
  return department?res.json(department):res.status(404).json({error:'Department not found'});
});
app.delete('/api/departments/:id',allow('admin'),async(req,res)=>{
  const department=await Department.findOneAndUpdate({_id:req.params.id,active:true},{active:false},{returnDocument:'after'});
  if(!department)return res.status(404).json({error:'Department not found'});
  res.status(204).end();
});app.get('/api/courses',async(_req,res)=>res.json(await Course.find({active:true}).populate('department','name code').populate('teacher','name email').sort({name:1})));
app.post('/api/courses',allow('admin'),async(req,res)=>{
  const parsed=courseSchema.safeParse(req.body);if(!parsed.success)return res.status(400).json({error:'Invalid course details',details:parsed.error.flatten()});
  try{res.status(201).json(await Course.create(parsed.data));}catch(e){if(e.code===11000)return res.status(409).json({error:'Course code already exists'});throw e;}
});
app.patch('/api/courses/:id',allow('admin'),async(req,res)=>{
  const fields=z.object({name:z.string().trim().min(2).max(120).optional(),department:z.string().length(24).optional(),teacher:z.string().length(24).nullable().optional(),credits:z.coerce.number().int().min(1).max(12).optional(),active:z.boolean().optional()}).safeParse(req.body);
  if(!fields.success)return res.status(400).json({error:'Invalid course details'});
  const course=await Course.findOneAndUpdate({_id:req.params.id,active:true},fields.data,{returnDocument:'after',runValidators:true}).populate('department','name code').populate('teacher','name email');
  return course?res.json(course):res.status(404).json({error:'Course not found'});
});
app.delete('/api/courses/:id',allow('admin'),async(req,res)=>{
  const course=await Course.findOneAndUpdate({_id:req.params.id,active:true},{active:false},{returnDocument:'after'});
  if(!course)return res.status(404).json({error:'Course not found'});
  res.status(204).end();
});app.post('/api/enrollments',allow('admin','teacher'),async(req,res)=>{
  const parsed=enrollmentSchema.safeParse(req.body);if(!parsed.success)return res.status(400).json({error:'Student and course are required'});
  if(!await User.exists({_id:parsed.data.student,role:'student',active:true}))return res.status(404).json({error:'Active student not found'});
  try{res.status(201).json(await Enrollment.create(parsed.data));}catch(e){if(e.code===11000)return res.status(409).json({error:'Student is already enrolled in this course'});throw e;}
});
app.get('/api/enrollments',async(req,res)=>{
  const filter=req.user.role==='student'?{student:req.user.id}:{};
  res.json(await Enrollment.find(filter).populate('student','name email').populate('course','name code').sort({createdAt:-1}));
});
app.patch('/api/enrollments/:id/grade',allow('admin','teacher'),async(req,res)=>{
  const parsed=z.object({grade:z.string().trim().min(1).max(5)}).safeParse(req.body);
  if(!parsed.success)return res.status(400).json({error:'Invalid grade'});
  const enrollment=await Enrollment.findByIdAndUpdate(req.params.id,{grade:parsed.data.grade,status:'completed'},{returnDocument:'after',runValidators:true});
  return enrollment?res.json(enrollment):res.status(404).json({error:'Enrollment not found'});
});
app.patch('/api/enrollments/:id/status',allow('admin','teacher'),async(req,res)=>{
  const parsed=z.object({status:z.enum(['enrolled','completed','withdrawn'])}).safeParse(req.body);
  if(!parsed.success)return res.status(400).json({error:'Invalid enrollment status'});
  const enrollment=await Enrollment.findByIdAndUpdate(req.params.id,parsed.data,{returnDocument:'after',runValidators:true});
  return enrollment?res.json(enrollment):res.status(404).json({error:'Enrollment not found'});
});app.post('/api/attendance',allow('admin','teacher'),async(req,res)=>{
  const parsed=attendanceSchema.safeParse(req.body);if(!parsed.success)return res.status(400).json({error:'Invalid attendance details'});
  try{res.status(201).json(await Attendance.create({...parsed.data,recordedBy:req.user.id}));}catch(e){if(e.code===11000)return res.status(409).json({error:'Attendance was already recorded for this student, course, and date'});throw e;}
});
app.patch('/api/attendance/:id',allow('admin','teacher'),async(req,res)=>{
  const parsed=z.object({status:z.enum(['present','absent','late']).optional(),date:z.coerce.date().optional()}).refine(v=>Object.keys(v).length>0).safeParse(req.body);
  if(!parsed.success)return res.status(400).json({error:'Invalid attendance update'});
  const attendance=await Attendance.findByIdAndUpdate(req.params.id,parsed.data,{returnDocument:'after',runValidators:true}).populate('student','name email').populate('course','name code');
  return attendance?res.json(attendance):res.status(404).json({error:'Attendance record not found'});
});app.get('/api/attendance',async(req,res)=>{
  const filter=req.user.role==='student'?{student:req.user.id}:{};
  res.json(await Attendance.find(filter).populate('student','name email').populate('course','name code').populate('recordedBy','name').sort({date:-1}).limit(500));
});
app.get('/api/dashboard',async(req,res)=>{
  if(req.user.role==='student'){
    const [enrollments,attendance]=await Promise.all([Enrollment.find({student:req.user.id}).populate('course','name code'),Attendance.find({student:req.user.id})]);
    return res.json({role:'student',enrollments,attendance});
  }
  const [students,teachers,courses,enrollments,attendanceToday]=await Promise.all([
    User.countDocuments({role:'student',active:true}),User.countDocuments({role:'teacher',active:true}),Course.countDocuments(),
    Enrollment.countDocuments({status:'enrolled'}),Attendance.countDocuments({date:{$gte:new Date(new Date().setHours(0,0,0,0))}})
  ]);
  res.json({role:req.user.role,students,teachers,courses,enrollments,attendanceToday});
});
app.use((_req,res)=>res.status(404).json({error:'Route not found'}));
app.use((error,_req,res,_next)=>{
  console.error(error.name,error.message);
  if(error.name==='ValidationError')return res.status(400).json({error:'Submitted data did not pass validation'});
  if(error.name==='CastError')return res.status(400).json({error:'Invalid resource identifier'});
  res.status(500).json({error:'An unexpected server error occurred'});
});
return app;
}

const port=Number(process.env.PORT)||5000;
const isMain=process.argv[1] && fileURLToPath(import.meta.url)===process.argv[1];
if(isMain && process.env.NODE_ENV!=='test'){
 if(!process.env.JWT_SECRET||process.env.JWT_SECRET.length<32){console.error('JWT_SECRET must be configured with at least 32 characters.');process.exit(1);}
 try{await mongoose.connect(process.env.MONGODB_URI);createApp().listen(port,()=>console.log('Student management API listening on port '+port));}
 catch(error){console.error('Database connection failed. Verify MONGODB_URI and network access.',error.name);process.exit(1);}
}
