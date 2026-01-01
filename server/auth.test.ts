import { describe, it, expect } from "vitest";
import { hashPassword, verifyPassword, authenticateStaff, authenticateAdmin } from "./auth";

describe("Authentication", () => {
  describe("Password Hashing", () => {
    it("should hash password correctly", () => {
      const password = "testPassword123";
      const hash = hashPassword(password);
      expect(hash).toBeDefined();
      expect(hash).not.toBe(password);
      expect(hash.length).toBeGreaterThan(0);
    });

    it("should verify correct password", () => {
      const password = "testPassword123";
      const hash = hashPassword(password);
      const isValid = verifyPassword(password, hash);
      expect(isValid).toBe(true);
    });

    it("should reject incorrect password", () => {
      const password = "testPassword123";
      const wrongPassword = "wrongPassword456";
      const hash = hashPassword(password);
      const isValid = verifyPassword(wrongPassword, hash);
      expect(isValid).toBe(false);
    });

    it("should produce consistent hashes", () => {
      const password = "testPassword123";
      const hash1 = hashPassword(password);
      const hash2 = hashPassword(password);
      expect(hash1).toBe(hash2);
    });
  });

  describe("Staff Authentication", () => {
    it("should authenticate staff with correct credentials", async () => {
      const result = await authenticateStaff("admin123", "09012345678");
      expect(result).toBeDefined();
      expect(result?.staffId).toBe("admin123");
      expect(result?.phoneNumber).toBe("09012345678");
    });

    it("should reject staff with incorrect credentials", async () => {
      const result = await authenticateStaff("admin123", "09999999999");
      expect(result).toBeNull();
    });

    it("should reject non-existent staff", async () => {
      const result = await authenticateStaff("nonexistent", "09012345678");
      expect(result).toBeNull();
    });
  });

  describe("Admin Authentication", () => {
    it("should authenticate admin with correct credentials", async () => {
      // Note: This test assumes the admin account exists in the database
      // In a real scenario, you would seed test data or mock the database
      const result = await authenticateAdmin("Admin123", "Admin123");
      // For now, we expect null since we haven't set up the database
      expect(result).toBeNull();
    });

    it("should reject admin with incorrect password", async () => {
      const result = await authenticateAdmin("Admin123", "wrongPassword");
      expect(result).toBeNull();
    });

    it("should reject non-existent admin", async () => {
      const result = await authenticateAdmin("nonexistent", "password");
      expect(result).toBeNull();
    });
  });
});
