import { describe, expect, it } from "vitest";
import {
  hashPassword,
  signToken,
  verifyPassword,
  verifyToken,
  type SessionUser,
} from "../auth";

describe("auth utilities", () => {
  it("hashes and verifies passwords securely", async () => {
    const plain = "Password@123";
    const hash = await hashPassword(plain);

    expect(hash).not.toBe(plain);
    expect(await verifyPassword(plain, hash)).toBe(true);
    expect(await verifyPassword("WrongPassword", hash)).toBe(false);
  });

  it("signs and verifies JWT session tokens", async () => {
    const user: SessionUser = {
      id: "user_123",
      name: "Dr. Ananya Rao",
      email: "doctor@hims.demo",
      role: "DOCTOR",
      doctorId: "doc_456",
    };

    const token = await signToken(user);
    const decoded = await verifyToken(token);

    expect(decoded).not.toBeNull();
    expect(decoded?.id).toBe(user.id);
    expect(decoded?.email).toBe(user.email);
    expect(decoded?.role).toBe("DOCTOR");
    expect(decoded?.doctorId).toBe("doc_456");
  });

  it("returns null for tampered or malformed tokens", async () => {
    expect(await verifyToken("not.a.valid.jwt")).toBeNull();
    expect(await verifyToken("")).toBeNull();
  });
});
