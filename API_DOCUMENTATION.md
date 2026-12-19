# API Documentation

Protected requests use Authorization: Bearer token.

- GET /api/health: API and DB status.
- POST /api/auth/register, POST /api/auth/login: student or invited staff registration and authentication.
- GET /api/me: current account.
- GET /api/students?search=&page=&limit=: admin/teacher directory.
- POST /api/students, PATCH /api/students/:id, DELETE /api/students/:id: admin student lifecycle; deletion deactivates.
- GET/POST /api/departments: list; admin creates.
- GET/POST /api/courses: list; admin creates.
- GET/POST /api/enrollments: permitted enrollment list; admin/teacher creates.
- PATCH /api/enrollments/:id/grade: admin/teacher grade.
- GET/POST /api/attendance: permitted list; admin/teacher records.
- GET /api/dashboard: role-specific dashboard data.

Errors use JSON { error }. Statuses include 400 validation, 401 unauthenticated, 403 forbidden, 404 missing, 409 duplicate.
