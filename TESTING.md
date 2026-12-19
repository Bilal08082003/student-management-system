# Testing

Run npm test from server/. Seven tests pass: six database-independent HTTP/CORS/auth tests and one Atlas integration test. The integration workflow checks connection to student_management, registration/login, student/faculty/department/course records, search, enrollment and duplicate handling, grades/status, attendance and duplicate handling, student-scoped data, role restrictions, and soft deactivation.

The integration test uses unique synthetic records and removes only those records in cleanup; it does not drop databases or collections. Run only the DB suite with npm run test:db. If local DB credentials are unavailable, the integration test is skipped and does not count as a pass.
