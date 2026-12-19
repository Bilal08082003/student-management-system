# API Documentation

Protected routes require Authorization: Bearer token. JSON requests and responses are used.

- GET /api/health: API and MongoDB state.
- POST /api/auth/register, POST /api/auth/login: student registration or invitation-gated staff registration; login returns an 8-hour JWT.
- GET /api/me: current account.
- GET /api/students?search=&page=&limit=: admin/teacher search and pagination.
- POST /api/students, PATCH /api/students/:id, DELETE /api/students/:id: admin student lifecycle; delete deactivates.
- GET /api/faculty?search=: admin faculty directory.
- POST /api/faculty, PATCH /api/faculty/:id, DELETE /api/faculty/:id: admin faculty lifecycle; delete deactivates.
- GET /api/departments, POST /api/departments, PATCH /api/departments/:id, DELETE /api/departments/:id: department lifecycle; delete deactivates.
- GET /api/courses, POST /api/courses, PATCH /api/courses/:id, DELETE /api/courses/:id: course lifecycle; delete deactivates.
- GET /api/enrollments, POST /api/enrollments: role-scoped list and admin/teacher enrollment.
- PATCH /api/enrollments/:id/grade: record grade and mark complete.
- PATCH /api/enrollments/:id/status: admin/teacher update enrolled/completed/withdrawn status.
- GET /api/attendance, POST /api/attendance, PATCH /api/attendance/:id: scoped records; admin/teacher record or correct attendance.
- GET /api/dashboard: role-specific data.

Validation errors use 400, unauthenticated requests 401, insufficient roles 403, missing records 404, and duplicate resources 409. Destructive-looking lifecycle actions soft-deactivate records.
