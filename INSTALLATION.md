# Installation

Copy server/.env.example to server/.env. Configure MONGODB_URI, JWT_SECRET (32+ random characters), ADMIN_INVITATION_KEY, and CLIENT_ORIGIN. In server/, install dependencies and run npm run dev. Client setup will be added with the React application. The API exits if the database cannot be reached. No Atlas settings are changed.
