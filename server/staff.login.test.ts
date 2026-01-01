import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { authenticateStaff } from "./auth";
import { getDb } from "./db";
import { staffs } from "../drizzle/schema";
import { eq } from "drizzle-orm";

describe("Staff Login", () => {
  let testStaffId: number;

  beforeAll(async () => {
    // Create a test staff for login testing
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const result = await db.insert(staffs).values({
      staffId: "TEST_LOGIN_STAFF",
      phoneNumber: "09099999999",
      address: "Test Address",
      bankName: "Test Bank",
      accountHolder: "Test User",
      status: "active",
    });

    testStaffId = Number(result[0].insertId);
  });

  afterAll(async () => {
    // Clean up test data
    const db = await getDb();
    if (!db) return;
    await db.delete(staffs).where(eq(staffs.id, testStaffId));
  });

  it("should authenticate staff with correct credentials", async () => {
    const result = await authenticateStaff("TEST_LOGIN_STAFF", "09099999999");
    expect(result).toBeDefined();
    expect(result?.staffId).toBe("TEST_LOGIN_STAFF");
    expect(result?.phoneNumber).toBe("09099999999");
  });

  it("should reject staff with incorrect phone number", async () => {
    const result = await authenticateStaff("TEST_LOGIN_STAFF", "09088888888");
    expect(result).toBeNull();
  });

  it("should reject non-existent staff", async () => {
    const result = await authenticateStaff("NONEXISTENT_STAFF", "09099999999");
    expect(result).toBeNull();
  });

  it("should reject staff with wrong staffId", async () => {
    const result = await authenticateStaff("WRONG_STAFF_ID", "09099999999");
    expect(result).toBeNull();
  });
});
