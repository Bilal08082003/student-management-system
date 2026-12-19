# Deployment preparation

This project has not been deployed. A successful local build is not a deployment.

## Frontend
- Build command: npm run build from client/.
- Static output: client/dist/.
- Configure VITE_API_URL to the deployed API base ending in /api.
- Serve the static build through a static hosting provider of your choice.

## API
- Start command: npm start from server/.
- Set PORT, MONGODB_URI, JWT_SECRET (32+ random characters), ADMIN_INVITATION_KEY, and CLIENT_ORIGIN as provider-managed environment values.
- GET /api/health reports API status and whether Mongoose is connected.
- Configure CLIENT_ORIGIN to the production frontend origin. Do not use a wildcard in production.

## Database
Set the connection string to the existing student_management database. Check Atlas network access and the existing cluster tier in the Atlas console before connecting. This project has not been given credentials and has not created or changed any cluster or database.

## Release checks
The current client build and HTTP-level tests pass. Database connectivity, deployed health, production CORS, role-specific end-to-end workflows, and provider limits have not been verified.
