# EduManage

School and college desk for one institution at a time: admissions, students, attendance, exams, and fees.

Phase 1 is a web app. Sign in, create the institution, then use the left navigation. Visitors who are not signed in see the landing page.

## What is in Phase 1

- Institution, academic year, classes and divisions
- Staff, roles, and permissions (admin, principal, teacher, clerk, accountant)
- Enquiry and admission
- Student records (Aadhaar is stored as last 4 digits only)
- Daily attendance
- Exams and marks
- Fee structures and receipts

Parent and student portals, offline mode, and SMS/WhatsApp are not in this preview.

## Stack

- **GitHub:** [samarthmultiservices07-star/edumanage](https://github.com/samarthmultiservices07-star/edumanage)
- **Vercel:** the web app. Every push to `main` deploys.
- **Neon Postgres 17, Singapore** (`aws-ap-southeast-1`): project **EduManage**, id `wild-sunset-98256726`, database `edumanage`

Schema lives in `migrations/`. Do not put connection strings in this repository. Vercel reads `DATABASE_URL` from its environment, not from the repo.

TanStack Start, React, Tailwind, Better Auth.