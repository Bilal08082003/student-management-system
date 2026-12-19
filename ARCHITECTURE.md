# Architecture and checklist

Architecture: client React/Vite; API Express; Mongoose models for users, departments, courses, enrollments, attendance; JWT and bcrypt authentication; zod request validation; Mongo database student_management.
Roles: admin manages accounts, departments, courses, records; teacher views students and records attendance/grades; student sees own academic records.
API modules: authentication, students, departments, courses, enrollments, attendance, dashboard, health.
- [x] Architecture and initial schema/API boundaries
- [x] Initial API, models, and auth middleware written
- [ ] Build responsive client
- [ ] Execute automated tests
- [ ] Verify DB connectivity and persistence
- [ ] Complete deployment and final docs
