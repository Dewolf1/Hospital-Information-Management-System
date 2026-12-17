import { describe, expect, it } from "vitest";
import { NextRequest } from "next/server";
import { canAccessRoute, requireAuth } from "../rbac";
import { signToken } from "../auth";

describe("RBAC route permissions", () => {
  it("allows ADMIN access to all routes", () => {
    expect(canAccessRoute("ADMIN", "/dashboard")).toBe(true);
    expect(canAccessRoute("ADMIN", "/billing")).toBe(true);
    expect(canAccessRoute("ADMIN", "/consultations")).toBe(true);
    expect(canAccessRoute("ADMIN", "/discharge")).toBe(true);
  });

  it("restricts DOCTOR from billing and RECEPTION from consultations", () => {
    expect(canAccessRoute("DOCTOR", "/consultations")).toBe(true);
    expect(canAccessRoute("DOCTOR", "/billing")).toBe(false);

    expect(canAccessRoute("RECEPTION", "/appointments")).toBe(true);
    expect(canAccessRoute("RECEPTION", "/consultations")).toBe(false);
    expect(canAccessRoute("RECEPTION", "/discharge")).toBe(false);
  });

  it("allows BILLING to access billing and discharge but not appointments", () => {
    expect(canAccessRoute("BILLING", "/billing")).toBe(true);
    expect(canAccessRoute("BILLING", "/discharge")).toBe(true);
    expect(canAccessRoute("BILLING", "/appointments")).toBe(false);
  });
});

describe("requireAuth API guard", () => {
  it("returns 401 when no token is provided", async () => {
    const req = new NextRequest("http://localhost:3000/api/patients");
    const res = await requireAuth(req);
    expect(res.error?.status).toBe(401);
  });

  it("returns 403 when user role is not in allowedRoles", async () => {
    const token = await signToken({
      id: "u1",
      name: "Reception User",
      email: "reception@hims.demo",
      role: "RECEPTION",
    });
    const req = new NextRequest("http://localhost:3000/api/doctors", {
      headers: { Authorization: `Bearer ${token}` },
    });

    const res = await requireAuth(req, ["ADMIN"]);
    expect(res.error?.status).toBe(403);
  });

  it("returns user when authenticated with an allowed role", async () => {
    const token = await signToken({
      id: "u2",
      name: "Admin User",
      email: "admin@hims.demo",
      role: "ADMIN",
    });
    const req = new NextRequest("http://localhost:3000/api/doctors", {
      headers: { Authorization: `Bearer ${token}` },
    });

    const res = await requireAuth(req, ["ADMIN", "RECEPTION"]);
    expect(res.error).toBeUndefined();
    expect(res.user?.role).toBe("ADMIN");
  });
});
