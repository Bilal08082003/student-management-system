# Installation

Requirements: Node.js 20+ and an existing Atlas account with access to Cluster0.

1. Copy server/.env.example to server/.env.
2. Set MONGODB_URI to the existing cluster connection string with database name student_management. URL-encode password characters. Keep this file local; it is ignored by Git.
3. Set JWT_SECRET and ADMIN_INVITATION_KEY to separate random strings with at least 32 characters. Set NODE_ENV=development and the local client origin.
4. From server/, run npm ci and npm start. The API listens on PORT (default 5000) and exits if MongoDB cannot be reached.
5. From client/, run npm ci and npm run dev. The local API defaults to http://localhost:5000/api.
6. Student sign-up is available in the app. Admins can create faculty and student accounts from their dashboard.
7. To populate the demo campus, ensure DEMO_ACCOUNT_PASSWORD is set in server/.env and run npm run seed. See DEMO_DATA.md for synthetic account emails.

Never place real credentials in .env.example or source control.
