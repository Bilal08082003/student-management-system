# Student Management System

Role-based student administration for administrators, teachers, and students. API: Express, MongoDB, Mongoose. Client: React and Vite (in progress).

## Run locally

1. Install Node.js 20 or later.
2. Copy server/.env.example to server/.env. Set a database URI, JWT_SECRET (at least 32 characters), ADMIN_INVITATION_KEY, and CLIENT_ORIGIN.
3. Run npm install and npm start from server/.
4. Install client dependencies and run npm run dev from client/.

Student self-registration is available. Staff registration requires the invitation key. Never commit environment files. Atlas currently shows Cluster0 as Free (M0), MongoDB 8.0.40, GCP Mumbai. Application connectivity and database credentials have not been verified.

## Current limitations

The API is the initial implementation. Automated tests, responsive client, live database verification, reports, and deployment checks are pending.

