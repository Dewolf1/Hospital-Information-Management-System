# 🏥 CareFlow HIMS — Hospital Information Management System

<p align="center">
  <strong>A full-stack Hospital Information Management System (HIMS) MVP</strong><br/>
  Supporting the complete patient journey: Registration → OPD Appointments → Consultations → IPD Admissions & Bed Allocation → Itemized Billing → Audited Discharge.
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Next.js-15-black?style=flat-square&logo=next.js" alt="Next.js 15" />
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?style=flat-square&logo=typescript&logoColor=white" alt="TypeScript" />
  <img src="https://img.shields.io/badge/Tailwind_CSS-v4-06B6D4?style=flat-square&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
  <img src="https://img.shields.io/badge/Prisma-ORM-2D3748?style=flat-square&logo=prisma" alt="Prisma ORM" />
  <img src="https://img.shields.io/badge/Vitest-4_Passed-6E9F18?style=flat-square&logo=vitest&logoColor=white" alt="Vitest" />
</p>

---

## ✨ Key Highlights

- **Role-Based Access Control (RBAC):** Server-enforced JWT (`jose` HTTP-only cookie + Bearer token) & `bcryptjs` password hashing across 5 staff roles (`ADMIN`, `RECEPTION`, `DOCTOR`, `NURSE`, `BILLING`).
- **Auto-Generated UHID:** Every registered patient receives a unique `HIMS-YYYY-XXXX` identifier with full clinical, IPD, billing, and discharge history.
- **Double-Booking & Bed-Conflict Prevention:** Backend rejects overlapping doctor/time-slot bookings (`409 Conflict`) and atomically locks `AVAILABLE` beds to `OCCUPIED` during admission.
- **Accurate Itemized Billing:** Supports `CONSULTATION`, `ROOM_BED`, `PROCEDURE`, `LAB`, `PHARMACY`, and `OTHER` lines with real-time subtotal, discount, tax, payment tracking (`UNPAID`, `PARTIALLY_PAID`, `PAID`), and balance calculation.
- **Audited Discharge Gate:** Blocks discharge when dues remain unless an authorized `ADMIN` performs an audited override (`AuditLog`), and automatically releases the bed back to `AVAILABLE`.

---

## 🏗️ System Architecture

```mermaid
flowchart TB
    subgraph Client["🖥️ Responsive Web Client (Next.js App Router + Tailwind CSS v4)"]
        UI_Login["/login (Demo Role Quick-Fill)"]
        UI_Dash["/dashboard (KPIs & Reports)"]
        UI_OPD["/patients, /appointments, /consultations"]
        UI_IPD["/admissions (Ward & Bed Board), /discharge"]
        UI_Bill["/billing (Invoices & Payments)"]
    end

    subgraph Security["🔐 Auth & RBAC Layer"]
        JWT["JWT Session (HTTP-only Cookie / Bearer)"]
        RBAC["requireAuth(req, allowedRoles)"]
        Zod["Zod Schema Validation"]
    end

    subgraph API["⚙️ Next.js Route Handlers (/api/*)"]
        API_Core["Auth • Patients • Doctors • Appointments • Consultations"]
        API_IPD["Beds • Admissions • Discharges • Audit Logs"]
        API_Bill["Bills • Bill Items • Payments (calculateBillTotals)"]
    end

    subgraph Data["🗄️ Persistence Layer"]
        Prisma["Prisma ORM (Transactions & Constraints)"]
        DB[("SQLite (dev.db) / PostgreSQL")]
    end

    Client -->|HTTPS / JSON| Security
    Security --> API
    API --> Prisma
    Prisma --> DB
```

---

## 🔄 End-to-End Patient Journey

```mermaid
flowchart LR
    A["1. Register Patient<br/>Auto-generate UHID"] --> B["2. Book OPD Appointment<br/>409 on duplicate slot"]
    B --> C["3. Doctor Consultation<br/>Diagnosis, Notes, Rx<br/>Status → COMPLETED"]
    C --> D["4. IPD Admission<br/>Select AVAILABLE Bed"]
    D --> E["5. Bed Locked<br/>Status → OCCUPIED"]
    E --> F["6. Itemized Billing<br/>Room, Lab, Pharmacy<br/>Record Payments"]
    F --> G{"7. Discharge Gate<br/>Balance == 0?"}
    G -->|No| H["Blocked (400)<br/>or Admin Override + AuditLog"]
    G -->|Yes| I["8. Discharged<br/>Bed → AVAILABLE"]
    H -->|Override| I
```

---

## 🧩 Database Schema (ER Diagram)

```mermaid
erDiagram
    User ||--o| Doctor : "optional link"
    User ||--o{ Payment : "records"
    User ||--o{ AuditLog : "audits"
    Patient ||--o{ Appointment : "books"
    Patient ||--o{ Consultation : "has"
    Patient ||--o{ Admission : "admitted"
    Patient ||--o{ Bill : "billed"
    Doctor ||--o{ Appointment : "assigned"
    Doctor ||--o{ Consultation : "writes"
    Doctor ||--o{ Admission : "attends"
    Appointment ||--o| Consultation : "produces"
    Ward ||--o{ Bed : "contains"
    Bed ||--o{ Admission : "allocated to"
    Admission ||--o{ Bill : "generates"
    Admission ||--o| Discharge : "ends with"
    Bill ||--o{ BillItem : "contains"
    Bill ||--o{ Payment : "settled by"
```

---

## 🔐 Role-Based Access Control (RBAC) Matrix

All seeded demo accounts use password: **`Password@123`** *(one-click selector available on `/login`)*.

| Role | Demo Email | Patients | OPD & Consults | IPD & Beds | Billing & Payments | Discharge |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: |
| **Admin** | `admin@hims.demo` | Full | Full | Full + Manage Beds | Full | **Full + Audited Override** |
| **Reception** | `reception@hims.demo` | Create / Edit | Book / Manage | Admit Patient | Create / Pay | Read |
| **Doctor** | `doctor@hims.demo` | Read | **Consultations & Rx** | Admit Patient | — | Standard Discharge |
| **Nurse** | `nurse@hims.demo` | Read | Check-In | **Bed Status & Admit** | — | Standard Discharge |
| **Billing** | `billing@hims.demo` | Read | — | Read | **Invoices & Payments** | Standard Discharge |

---

## 🚀 Local Setup

1. **Clone & install dependencies:**
   ```bash
   git clone https://github.com/Dewolf1/Hospital-Information-Management-System-Assessment.git
   cd Hospital-Information-Management-System-Assessment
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

4. **Start the application:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000).

5. **Run unit tests & production build:**
   ```bash
   npm test
   npm run build
   ```

---

## 📡 API Endpoints

All private endpoints require a valid `hims_token` cookie or `Authorization: Bearer <token>` header.

| Method | Endpoint | Allowed Roles | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/api/health` | Public | Database & service health check |
| `POST` | `/api/auth/login` | Public | Authenticate staff user & set JWT cookie |
| `POST` | `/api/auth/logout` | Public | Clear session cookie |
| `GET` | `/api/auth/me` | Authenticated | Get current user profile & role |
| `GET` | `/api/dashboard` | Authenticated | Summary KPIs, recent OPD & active IPD |
| `GET` | `/api/patients?q=` | Authenticated | List / search patients by name, UHID, or phone |
| `POST` | `/api/patients` | `ADMIN`, `RECEPTION` | Register patient with auto-generated UHID |
| `GET` | `/api/patients/:id` | Authenticated | Full patient profile & clinical/billing history |
| `PATCH` | `/api/patients/:id` | `ADMIN`, `RECEPTION` | Update patient contact details |
| `GET` | `/api/doctors` | Authenticated | List doctors & availability |
| `POST` | `/api/doctors` | `ADMIN` | Create doctor profile |
| `GET` | `/api/appointments` | Authenticated | List appointments (filter by `status`, `q`) |
| `POST` | `/api/appointments` | `ADMIN`, `RECEPTION` | Book appointment (returns `409` on slot conflict) |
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

## 📝 Assumptions & Disclosures

- **Database:** Configured with SQLite (`file:./dev.db`) for zero-friction local evaluation. For multi-instance cloud deployment, switch `provider = "postgresql"` in `prisma/schema.prisma` and set `DATABASE_URL` to a PostgreSQL connection string.
- **Sample Rates:** Ward daily rates, consultation fees, and 5% default tax are configurable sample values; no real payment gateway is integrated.
- **Demo Data Only:** All seeded records are synthetic demo data.
- **AI Assistance Disclosure:** AI coding assistance was used to accelerate scaffolding, API implementation, and documentation, with all core business logic, schema design, and end-to-end verification reviewed and tested.
