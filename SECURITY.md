# Security Policy

## Scope & Demo Data Notice

CareFlow HIMS is an evaluation MVP built strictly for **synthetic demo data**. Do **not** enter real Protected Health Information (PHI) or real patient records into this application.

## Security Practices

- Passwords are hashed using `bcryptjs`.
- Sessions use HS256 JWTs stored in `httpOnly`, `sameSite=lax` cookies (or `Authorization: Bearer` headers).
- All private `/api/*` endpoints enforce server-side authentication and role-based access control (`requireAuth`).
- Secrets (`JWT_SECRET`, `DATABASE_URL`) are loaded from environment variables and must never be committed.

## Reporting a Vulnerability

If you discover a security issue (e.g., an RBAC bypass, injection vector, or exposed secret), please open a private security advisory on GitHub or contact the repository maintainer directly rather than posting exploit details in a public issue.
