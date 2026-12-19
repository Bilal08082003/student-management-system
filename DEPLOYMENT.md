# Deployment preparation

The application is not deployed. A successful local build is not a deployment.

Frontend build command: npm run build in client/. Static output: client/dist/. Set VITE_API_URL to the production API base ending in /api.

API start command: npm start in server/. Configure PORT, MONGODB_URI, JWT_SECRET, ADMIN_INVITATION_KEY, NODE_ENV=production, and CLIENT_ORIGIN using provider-managed environment values. The API health route is GET /api/health. Production CORS should contain only the frontend origin.

The Atlas database has been verified as the existing Cluster0 Free/M0 deployment in GCP Mumbai. Application connectivity and persistence were verified against student_management. No hosting provider has been selected, deployment has not occurred, and provider limits have not been evaluated.
