# Database Schema

Database: student_management. Mongoose collections: users (hashed passwords, role, department ref, active), departments (unique name/code), courses (unique code, department/teacher refs, credits), enrollments (student/course refs, unique pair, status, grade), attendance (student/course/date/status/recorder, unique student/course/date). Timestamps are enabled.
