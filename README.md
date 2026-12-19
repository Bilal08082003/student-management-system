# Student Management System

CampusFlow is a role-based student administration application with a React/Vite client, an Express API, and MongoDB/Mongoose persistence.

## Implemented workflows

- Student registration and login; staff account creation is restricted to the administration flow or invitation key.
- Admin management of student and faculty accounts, departments, and courses. Deactivation is soft and preserves linked academic history.
- Student directory search and pagination.
- Course enrollment, grade updates, attendance recording and correction.
- Role-specific dashboards and student-scoped enrollment and attendance views.
- Request validation, bcrypt password hashing, JWT authentication, authorization checks, login rate limiting, health reporting, and safe error responses.

## Local setup

1. Copy server/.env.example to server/.env and enter the existing Atlas URI locally. Keep the URI and secrets out of source control and chat.
2. Use the student_management database. URL-encode special characters in the database password. Set distinct JWT_SECRET and ADMIN_INVITATION_KEY values of at least 32 characters.
3. In server/, run npm ci and npm start. The default local API port is 5000.
4. In client/, run npm ci and npm run dev. The default client API URL is http://localhost:5000/api.
5. Open the local Vite URL shown in the terminal.

## Synthetic demo data

Run npm run seed from server/ to add sample records and demo sign-in accounts to student_management. The seed is repeatable and does not drop collections or overwrite existing records. See DEMO_DATA.md for demo emails; the shared generated password is stored only as DEMO_ACCOUNT_PASSWORD in the ignored server/.env.
## Verification

Atlas currently reports Cluster0 Free/M0, MongoDB 8.0.40, GCP Mumbai. The application connected to student_management and its integration tests exercised persistence and role boundaries. Run npm test for the API and configured database checks, and npm run build in client/ for the production bundle.

## Limitations

The application is not deployed. Interactive browser/responsive review could not be completed in this session. The build emits non-fatal lucide-react module directive warnings. Expanded analytics, exports, and production provider configuration remain future work.
