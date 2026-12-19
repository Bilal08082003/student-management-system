# Testing

Run npm test from server/. Automated HTTP-level tests cover health status, missing JWT rejection, registration and login validation, and staff invitation enforcement. They do not require or verify MongoDB persistence. Database-backed tests and end-to-end workflows remain pending until an isolated test database is configured.
