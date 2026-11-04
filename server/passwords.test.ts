import { describe, expect, it } from "vitest";
import { hashPassword, verifyPassword } from "./passwords";

describe("student password storage", () => {
  it("uses independent salts and verifies the intended password", async () => {
    const first = await hashPassword("a-long-test-password");
    const second = await hashPassword("a-long-test-password");

    expect(first).toMatch(/^scrypt\$64\$[a-f0-9]{32}\$[a-f0-9]{128}$/);
    expect(second).not.toBe(first);
    expect(first).not.toContain("a-long-test-password");
    await expect(verifyPassword("a-long-test-password", first)).resolves.toBe(true);
    await expect(verifyPassword("not-the-password", first)).resolves.toBe(false);
  });

  it("fails closed for absent or malformed password hashes", async () => {
    await expect(verifyPassword("anything", null)).resolves.toBe(false);
    await expect(verifyPassword("anything", "not-a-hash")).resolves.toBe(false);
    await expect(verifyPassword("anything", "scrypt$64$invalid$00")).resolves.toBe(false);
  });
});
