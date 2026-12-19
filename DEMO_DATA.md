# Synthetic demo data

Run npm run seed from server/ to idempotently add a clearly labeled synthetic campus dataset. The seed uses records prefixed Demo and codes prefixed DEMO; it never drops collections or overwrites existing records. A local DEMO_ACCOUNT_PASSWORD value is required and is shared by the demo accounts; keep it in the ignored server/.env file and never reuse it for a real account.

Demo sign-in emails:
- demo.admin@campusflow.example.test
- demo.teacher.asha@campusflow.example.test
- demo.teacher.karim@campusflow.example.test
- demo.student.ayesha@campusflow.example.test
- demo.student.hamza@campusflow.example.test
- demo.student.zainab@campusflow.example.test
- demo.student.bilal@campusflow.example.test
- demo.student.noor@campusflow.example.test
- demo.student.haris@campusflow.example.test

The dataset includes departments, courses, faculty, students, enrollments, grades, and dated attendance records. Do not use the shared demo password in production.
