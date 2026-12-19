# Database Schema

Database: student_management. Mongoose collections use timestamps.

- users: name, unique lowercase email, bcrypt password hash (excluded from normal queries), admin/teacher/student role, optional department reference, active flag.
- departments: unique name and code, active flag.
- courses: unique code, department reference, optional teacher reference, credits, active flag.
- enrollments: student and course references, unique pair, enrolled/completed/withdrawn status, optional grade.
- attendance: student/course/date/status/recorder references; unique student/course/date tuple.

Passwords are always stored as bcrypt hashes. Inactive users, departments, and courses are soft-deactivated and omitted from active directory endpoints.
