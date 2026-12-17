import { NextRequest, NextResponse } from "next/server";
import { getSession, SessionUser, UserRole } from "./auth";

export const ALL_ROLES: UserRole[] = [
  "ADMIN",
  "RECEPTION",
  "DOCTOR",
  "NURSE",
  "BILLING",
];

export async function requireAuth(
  req: NextRequest,
  allowedRoles?: UserRole[]
): Promise<{ user: SessionUser; error?: never } | { user?: never; error: NextResponse }> {
  const user = await getSession(req);
  if (!user) {
    return {
      error: NextResponse.json(
        { error: "Authentication required. Please log in." },
        { status: 401 }
      ),
    };
  }

  if (allowedRoles && !allowedRoles.includes(user.role)) {
    return {
      error: NextResponse.json(
        {
          error: `Access denied. Required role: ${allowedRoles.join(" or ")}. Your role: ${user.role}.`,
        },
        { status: 403 }
      ),
    };
  }

  return { user };
}

export function canAccessRoute(role: UserRole, path: string): boolean {
  if (role === "ADMIN") return true;

  const permissions: Record<UserRole, string[]> = {
    ADMIN: ["/"],
    RECEPTION: [
      "/dashboard",
      "/patients",
      "/appointments",
      "/doctors",
      "/admissions",
      "/billing",
    ],
    DOCTOR: [
      "/dashboard",
      "/patients",
      "/appointments",
      "/doctors",
      "/consultations",
      "/admissions",
      "/discharge",
    ],
    NURSE: [
      "/dashboard",
      "/patients",
      "/appointments",
      "/admissions",
      "/discharge",
    ],
    BILLING: [
      "/dashboard",
      "/patients",
      "/admissions",
      "/billing",
      "/discharge",
    ],
  };

  const allowed = permissions[role] || [];
  return allowed.some((prefix) => path === prefix || path.startsWith(`${prefix}/`));
}

