#!/usr/bin/env bash
set -euo pipefail

REPO="Dewolf1/Hospital-Information-Management-System-Assessment"

echo "Creating labels if missing..."
gh label create "good first issue" --color "7057ff" --description "Good for newcomers" --repo "$REPO" 2>/dev/null || true
gh label create "bug" --color "d73a4a" --description "Something isn't working" --repo "$REPO" 2>/dev/null || true
gh label create "enhancement" --color "a2eeef" --description "New feature or request" --repo "$REPO" 2>/dev/null || true

create_issue() {
  local title="$1"
  local labels="$2"
  local body="$3"
  gh issue create --repo "$REPO" --title "$title" --label "$labels" --body "$body"
}

create_issue "[Good First Issue]: Add blood group filter on Patient Registry" "good first issue,enhancement" \
"### Task Description
Add a dropdown filter for Blood Group (\`O+\`, \`A+\`, \`B+\`, \`AB+\`, etc.) next to the search bar on the Patient Registry page.

### Helpful Files
- \`src/app/patients/page.tsx\`
- \`src/app/api/patients/route.ts\`

### Done Criteria
- [ ] Selecting a blood group filters the patient list
- [ ] \`npm test\` and \`npm run build\` pass"

create_issue "[Good First Issue]: Add printable Discharge Summary view" "good first issue,enhancement" \
"### Task Description
Add a **Print Summary** button on completed discharge records using \`window.print()\` and clean \`@media print\` Tailwind utilities.

### Helpful Files
- \`src/app/discharge/page.tsx\`
- \`src/app/globals.css\`"

create_issue "[Good First Issue]: Add keyboard shortcut (/) to focus search bars" "good first issue,enhancement" \
"### Task Description
Allow staff to press \`/\` on \`/patients\` and \`/appointments\` to quickly focus the search input.

### Helpful Files
- \`src/app/patients/page.tsx\`
- \`src/app/appointments/page.tsx\`"

create_issue "[Good First Issue]: Add empty-state illustration & quick CTA on Billing page" "good first issue,enhancement" \
"### Task Description
Improve the empty state on \`/billing\` when no bills match or exist, with a direct **Create Itemized Bill** button.

### Helpful Files
- \`src/app/billing/page.tsx\`"

create_issue "[Bug]: Prevent booking appointments in the past" "bug,good first issue" \
"### Describe the bug
Currently, \`POST /api/appointments\` allows booking an appointment for a past date (e.g. yesterday).

### Expected behavior
Reject past-date appointments with HTTP \`400 Bad Request\` and a clear validation message on both client and server.

### Helpful Files
- \`src/app/api/appointments/route.ts\`
- \`src/app/appointments/page.tsx\`"

create_issue "[Bug]: Auto-calculate patient age when DOB is entered" "bug,good first issue" \
"### Describe the bug
In the Register Patient modal, entering a Date of Birth does not auto-fill the Age field.

### Expected behavior
When \`dob\` changes, automatically compute and populate \`age\` while still allowing manual override.

### Helpful Files
- \`src/app/patients/page.tsx\`"

create_issue "[Enhancement]: Add CSV export for Dashboard Appointments Report" "enhancement" \
"### Feature Summary
Allow Admin and Reception users to export the filtered Appointments Report from \`/dashboard\` as a CSV file.

### Acceptance Criteria
- [ ] Export CSV button downloads \`appointments-report.csv\`
- [ ] Respects active search and status filters"

create_issue "[Enhancement]: Add Audit Logs viewer page for Admin" "enhancement" \
"### Feature Summary
The backend already exposes \`GET /api/audit-logs\` (Admin only). Build a \`/audit-logs\` page in the UI so Admins can inspect discharge overrides and system events.

### Helpful Files
- \`src/app/api/audit-logs/route.ts\`
- \`src/components/AppShell.tsx\`"

create_issue "[Enhancement]: Add Lab & Pharmacy master catalog with sample rates" "enhancement" \
"### Feature Summary
Add a configurable catalog of common Lab Tests and Pharmacy items so Billing staff can pick from preset items instead of typing descriptions manually.

### Helpful Files
- \`src/app/billing/page.tsx\`
- \`prisma/schema.prisma\`"

create_issue "[Enhancement]: Add Swagger / OpenAPI specification endpoint" "enhancement" \
"### Feature Summary
Expose an OpenAPI 3.0 JSON spec at \`/api/openapi.json\` documenting all HIMS REST endpoints and schemas."

echo "All 10 issues created successfully!"
