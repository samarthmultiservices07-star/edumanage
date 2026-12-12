# EduManage

School and college desk for one institution at a time: admissions, students, attendance, exams, and fees.

Phase 1 is a web app (English UI). Sign in, create the institution, then use the left navigation.

## What is in Phase 1

- Institution, academic year, classes and divisions
- Staff, roles, and permissions (admin, principal, teacher, clerk, accountant)
- Enquiry and admission
- Student records (Aadhaar is stored as last 4 digits only)
- Daily attendance
- Exams and marks
- Fee structures and receipts

Parent and student portals, offline mode, SMS/WhatsApp, Flutter apps, and Cloudflare Containers are not in this preview.

## Data

Neon Postgres 17, Singapore (`aws-ap-southeast-1`):

- Project: **EduManage**
- Project id: `wild-sunset-98256726`
- Database: `edumanage`

Schema lives in `migrations/`. Do not put connection strings in this repository. Publishing the live preview uses the host’s own database, separate from this Neon project, unless `DATABASE_URL` is wired later.

## Stack of this repo

TanStack Start, React, Tailwind, Better Auth, Neon Postgres. The product PRD also describes Flutter and a Dart API on Cloudflare; that is a later target, not this codebase.
