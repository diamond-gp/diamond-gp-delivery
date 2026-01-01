import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { getDb } from "./db";
import { staffs } from "../drizzle/schema";
import { eq } from "drizzle-orm";

describe("Staff Referral Management", () => {
  let testStaffId1: number;
  let testStaffId2: number;

  beforeAll(async () => {
    const db = await getDb();
    if (!db) throw new Error("Database connection failed");

    // Create test staff 1 (referrer)
    const [result1] = await db.insert(staffs).values({
      staffId: "test_referrer_001",
      phoneNumber: "09000000001",
      accountHolder: "テスト紹介者",
      joinDate: new Date("2024-01-01"),
      status: "active",
    });
    testStaffId1 = result1.insertId;

    // Create test staff 2 (referee)
    const [result2] = await db.insert(staffs).values({
      staffId: "test_referee_001",
      phoneNumber: "09000000002",
      accountHolder: "テスト被紹介者",
      joinDate: new Date("2024-06-01"),
      status: "active",
    });
    testStaffId2 = result2.insertId;
  });

  afterAll(async () => {
    const db = await getDb();
    if (!db) return;

    // Clean up test data
    await db.delete(staffs).where(eq(staffs.id, testStaffId1));
    await db.delete(staffs).where(eq(staffs.id, testStaffId2));
  });

  it("should add referral relationship", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database connection failed");

    // Add referral relationship
    await db.update(staffs)
      .set({ referrerId: testStaffId1 })
      .where(eq(staffs.id, testStaffId2));

    // Verify the referral relationship
    const [referee] = await db.select().from(staffs).where(eq(staffs.id, testStaffId2));
    expect(referee.referrerId).toBe(testStaffId1);
  });

  it("should retrieve referral tree", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database connection failed");

    // Get all staffs
    const allStaffs = await db.select().from(staffs);

    // Find referrers (staffs who have referred someone)
    const referrers = allStaffs.filter(s => 
      allStaffs.some(other => other.referrerId === s.id)
    );

    // Verify that test_referrer_001 is in the referrers list
    const testReferrer = referrers.find(r => r.id === testStaffId1);
    expect(testReferrer).toBeDefined();

    // Find referees of test_referrer_001
    const referees = allStaffs.filter(s => s.referrerId === testStaffId1);
    expect(referees.length).toBeGreaterThan(0);
    expect(referees.some(r => r.id === testStaffId2)).toBe(true);
  });

  it("should calculate days since join date", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database connection failed");

    const [staff] = await db.select().from(staffs).where(eq(staffs.id, testStaffId1));
    
    if (staff.joinDate) {
      const join = new Date(staff.joinDate);
      const today = new Date();
      const diffTime = Math.abs(today.getTime() - join.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      
      // Staff joined on 2024-01-01, so should be more than 365 days
      expect(diffDays).toBeGreaterThan(365);
    }
  });

  it("should remove referral relationship", async () => {
    const db = await getDb();
    if (!db) throw new Error("Database connection failed");

    // Remove referral relationship
    await db.update(staffs)
      .set({ referrerId: null })
      .where(eq(staffs.id, testStaffId2));

    // Verify the referral relationship is removed
    const [referee] = await db.select().from(staffs).where(eq(staffs.id, testStaffId2));
    expect(referee.referrerId).toBeNull();
  });
});
