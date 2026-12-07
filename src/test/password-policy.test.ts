import { describe, expect, it } from "vitest";
import { isStrongPassword, validateStrongPassword } from "@/lib/password-policy";

describe("strong password policy (8-12 chars, upper, lower, number)", () => {
  it("accepts valid 8-12 character passwords with uppercase, lowercase, and number", () => {
    expect(isStrongPassword("Nimsara1")).toBe(true); // 8 chars
    expect(isStrongPassword("Abcdef123456")).toBe(true); // 12 chars
    expect(isStrongPassword("MyPass2026!")).toBe(true); // 11 chars with symbol
  });

  it("rejects passwords shorter than 8 or longer than 12 characters", () => {
    expect(validateStrongPassword("Nim1234")).toContain("8–12");
    expect(validateStrongPassword("Nimsara123456")).toContain("8–12");
  });

  it("rejects passwords missing uppercase, lowercase, or number", () => {
    expect(validateStrongPassword("nimsara1")).toContain("uppercase");
    expect(validateStrongPassword("NIMSARA1")).toContain("lowercase");
    expect(validateStrongPassword("NimsaraL")).toContain("number");
  });
});
