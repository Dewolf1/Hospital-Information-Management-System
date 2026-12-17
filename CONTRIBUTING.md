# Contributing to CareFlow HIMS

Thank you for your interest in contributing to **CareFlow HIMS**! We welcome bug fixes, enhancements, tests, and documentation improvements.

---

## 1. Finding & Claiming an Issue

1. Browse open issues labeled [`good first issue`](https://github.com/Dewolf1/Hospital-Information-Management-System-Assessment/labels/good%20first%20issue), [`bug`](https://github.com/Dewolf1/Hospital-Information-Management-System-Assessment/labels/bug), or [`enhancement`](https://github.com/Dewolf1/Hospital-Information-Management-System-Assessment/labels/enhancement).
2. Comment `/assign` on the issue you want to work on — our GitHub Action will automatically assign the issue to you.
3. If you need to step back, comment `/unassign` to free the issue for others.

---

## 2. Local Development Setup

1. **Fork & clone** the repository:
   ```bash
   git clone https://github.com/<your-username>/Hospital-Information-Management-System-Assessment.git
   cd Hospital-Information-Management-System-Assessment
   ```

2. **Install dependencies:**
   ```bash
   npm install
   ```

3. **Set up environment & database:**
   ```bash
   cp .env.example .env
   npx prisma generate
   npx prisma db push
   npm run db:seed
   ```

4. **Start the dev server:**
   ```bash
   npm run dev
   ```
   Open [http://localhost:3000](http://localhost:3000) and sign in with any demo account (password: `Password@123`).

---

## 3. Making Changes & Quality Checks

1. Create a feature or fix branch from `main`:
   ```bash
   git checkout -b feat/your-feature-name
   # or
   git checkout -b fix/issue-description
   ```

2. Follow existing project conventions:
   - Keep TypeScript strict (`npx tsc --noEmit`).
   - Validate all API request payloads with `zod`.
   - Enforce server-side RBAC via `requireAuth(req, allowedRoles)` on every protected route.
   - Never commit `.env`, `prisma/*.db`, secrets, or real patient data.

3. Run all checks locally before opening a Pull Request:
   ```bash
   npm test
   npx tsc --noEmit
   npm run build
   ```

---

## 4. Submitting a Pull Request

1. Use clear commit messages (e.g., `feat: add blood group filter on patients`, `fix: reject past appointment dates`).
2. Open a Pull Request against `main` and fill out the PR template (link the issue with `Closes #<issue-number>`).
3. GitHub Actions CI ([ci.yml](.github/workflows/ci.yml)) will automatically run typechecking, Vitest tests, and the Next.js production build on your PR.
