# CareFlow HIMS — Hospital Information Management System

A full-stack **Hospital Information Management System (HIMS)** MVP built with **Next.js (App Router), TypeScript, Tailwind CSS, Prisma ORM, and SQLite/PostgreSQL**, supporting the complete patient journey from registration and OPD appointment booking through consultation, IPD admission, bed allocation, itemized billing, payment tracking, and audited discharge.

---

## Tech Stack

- **Frontend:** Next.js 15 (App Router), React 19, TypeScript, Tailwind CSS v4, Lucide Icons
- **Backend:** Next.js Route Handlers (`/api/*`), Zod request validation, JWT (`jose`) HTTP-only cookie + Bearer auth, `bcryptjs` password hashing, server-side RBAC
- **Database:** Prisma ORM + SQLite (`file:./dev.db` for zero-config local/demo runs; PostgreSQL-ready via `DATABASE_URL`)
- **Testing:** Vitest

---

## Demo Credentials

All seeded demo accounts use password: **`Password@123`**

| Role | Email | Capabilities |
| :--- | :--- | :--- |
| **Admin** | `admin@hims.demo` | Full access, Doctor/Bed management, **Audited Discharge Override** |
| **Reception** | `reception@hims.demo` | Patient registration, OPD booking, IPD admissions, Billing |
| **Doctor** | `doctor@hims.demo` | OPD queue, Consultations & Prescriptions, IPD & Discharge |
| **Nurse** | `nurse@hims.demo` | OPD check-in, Bed status (`Available`/`Cleaning`), IPD & Discharge |
| **Billing** | `billing@hims.demo` | Itemized bills, Charge lines, Payments, Balance clearance |

*(One-click demo role selector buttons are available on the `/login` screen.)*

---

## Local Setup

1. **Install dependencies:**
   ```bash
   npm install
   ```

2. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```

3. **Generate Prisma client, push schema, and seed demo data:**
   ```bash
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```

4. **Run the development server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

5. **Run unit tests:**
   ```bash
   npm test
   ```

---

## End-to-End Workflow Verification

1. **Register Patient** (`/patients`): Create a patient and verify an auto-generated unique UHID (e.g., `HIMS-2026-0005`).
2. **Book Appointment** (`/appointments`): Book the patient with a doctor and time slot. Duplicate booking for the same doctor + slot is rejected with `409 Conflict`.
3. **Consultation** (`/consultations`): Open the appointment, record symptoms, diagnosis, notes, and prescription items; saving marks the appointment `COMPLETED`.
4. **Admit Patient & Allocate Bed** (`/admissions`): Admit the patient and select an `AVAILABLE` bed.
5. **Bed Lock** (`/admissions`): Verify the allocated bed immediately changes to `OCCUPIED` and cannot be assigned to another patient.
6. **Itemized Billing & Payments** (`/billing`): Create a bill or add charge lines (`ROOM_BED`, `LAB`, `PHARMACY`, etc.), verify subtotal, discount, tax, and balance.
7. **Discharge Rule** (`/discharge`): Attempting discharge with pending dues is blocked (`400 Bad Request`) unless an authorized `ADMIN` performs an audited override with a documented reason. Settle the bill to `PAID` and complete discharge.
8. **Release Bed** (`/admissions` & `/discharge`): Verify the admission is marked `DISCHARGED` and the bed is released back to `AVAILABLE`.

---

## Key API Endpoints

All private endpoints require a valid `hims_token` cookie or `Authorization: Bearer <token>` header.

| Method | Endpoint | Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Database & service health check |
| `POST` | `/api/auth/login` | Public | Authenticate staff user & set JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear session cookie |
| `GET` | `/api/auth/me` | Authenticated | Get current user profile & role |
| `GET` | `/api/dashboard` | Authenticated | Summary KPIs, recent OPD & active IPD |
| `GET` | `/api/patients?q=` | Authenticated | List / search patients |
| `POST` | `/api/patients` | `ADMIN`, `RECEPTION` | Register patient with auto-generated UHID |
| `GET` | `/api/patients/:id` | Authenticated | Full patient profile & clinical/billing history |
| `PATCH` | `/api/patients/:id` | `ADMIN`, `RECEPTION` | Update patient contact details |
| `GET` | `/api/doctors` | Authenticated | List doctors & availability |
| `POST` | `/api/doctors` | `ADMIN` | Create doctor profile |
| `GET` | `/api/appointments` | Authenticated | List appointments (filter by `status`, `q`) |
| `POST` | `/api/appointments` | `ADMIN`, `RECEPTION` | Book appointment (prevents slot conflict) |
| `PATCH` | `/api/appointments/:id` | `ADMIN`, `RECEPTION`, `DOCTOR`, `NURSE` | Update appointment status |
| `GET` | `/api/consultations` | Authenticated | List consultations |
| `POST` | `/api/consultations` | `ADMIN`, `DOCTOR` | Save consultation & mark appointment `COMPLETED` |
| `GET` | `/api/beds` | Authenticated | List wards & beds with occupancy status |
| `PATCH` | `/api/beds/:id` | `ADMIN`, `NURSE` | Update non-occupied bed status |
| `GET` | `/api/admissions` | Authenticated | List IPD admissions |
| `POST` | `/api/admissions` | `ADMIN`, `RECEPTION`, `DOCTOR`, `NURSE` | Admit patient & atomically lock `AVAILABLE` bed |
| `GET` | `/api/bills` | Authenticated | List itemized bills & payments |
| `POST` | `/api/bills` | `ADMIN`, `RECEPTION`, `BILLING` | Create itemized bill |
| `POST` | `/api/bills/:id/items` | `ADMIN`, `RECEPTION`, `BILLING` | Add charge line & recalculate totals |
| `POST` | `/api/bills/:id/payments` | `ADMIN`, `RECEPTION`, `BILLING` | Record payment & update balance |
| `GET` | `/api/discharges` | Authenticated | List completed discharges |
| `POST` | `/api/discharges` | `ADMIN`, `DOCTOR`, `NURSE`, `BILLING` | Finalize discharge (enforces balance check / Admin override) & release bed |
| `GET` | `/api/audit-logs` | `ADMIN` | View system & override audit logs |

---

## Assumptions & Known Limitations

- **Database:** Configured with SQLite (`file:./dev.db`) for zero-friction local evaluation. For multi-instance cloud deployment, switch `provider = "postgresql"` in `prisma/schema.prisma` and set `DATABASE_URL` to a PostgreSQL connection string.
- **Sample Rates:** Ward daily rates, consultation fees, and 5% default tax are configurable sample values; no real payment gateway is integrated.
- **Demo Data Only:** All seeded records are synthetic demo data.

