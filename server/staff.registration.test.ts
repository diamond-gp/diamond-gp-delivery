import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { getDb } from './db';
import { staffs } from '../drizzle/schema';
import { eq } from 'drizzle-orm';

describe('Staff Registration', () => {
  let db: any;
  let testStaffId: number | null = null;

  beforeAll(async () => {
    db = await getDb();
  });

  afterAll(async () => {
    // テストデータのクリーンアップ
    if (db && testStaffId) {
      await db.delete(staffs).where(eq(staffs.id, testStaffId));
    }
  });

  describe('Database Integration', () => {
    it('should insert a new staff member successfully', async () => {
      const staffData = {
        userId: null,
        staffId: 'TEST_STAFF_001',
        phoneNumber: '09012345678',
        address: '愛知県名古屋市中区',
        bankName: '大垣共立銀行',
        bankBranch: '本店',
        accountType: 'ordinary',
        accountNumber: '1234567',
        accountHolder: 'テストスタッフ',
        joinDate: new Date('2026-01-01'),
        dispatchCompany: 'テスト運送',
        priceParcel: 150,
        pricePost: 100,
        priceSize160: 200,
        priceSize170: 0,
        priceSize180: 0,
        priceSize200: 0,
        priceCashOnDelivery: 0,
        monthlyLeaseAmount: 30000,
        royaltyRate: 5000,
        assignedVehicleId: null,
        status: 'active'
      };

      const [result] = await db.insert(staffs).values(staffData);
      testStaffId = result.insertId;

      expect(result.insertId).toBeGreaterThan(0);
    });

    it('should retrieve the inserted staff member', async () => {
      if (!testStaffId) {
        throw new Error('Test staff not created');
      }

      const [staff] = await db.select().from(staffs).where(eq(staffs.id, testStaffId));

      expect(staff).toBeDefined();
      expect(staff.staffId).toBe('TEST_STAFF_001');
      expect(staff.phoneNumber).toBe('09012345678');
      expect(staff.bankName).toBe('大垣共立銀行');
      expect(staff.bankBranch).toBe('本店');
      expect(staff.accountNumber).toBe('1234567');
      expect(staff.accountHolder).toBe('テストスタッフ');
      expect(staff.dispatchCompany).toBe('テスト運送');
      expect(staff.status).toBe('active');
    });

    it('should handle null userId correctly', async () => {
      if (!testStaffId) {
        throw new Error('Test staff not created');
      }

      const [staff] = await db.select().from(staffs).where(eq(staffs.id, testStaffId));

      expect(staff.userId).toBeNull();
    });

    it('should prevent duplicate staffId', async () => {
      const duplicateStaffData = {
        userId: null,
        staffId: 'TEST_STAFF_001', // 重複するstaffId
        phoneNumber: '09087654321',
        status: 'active'
      };

      await expect(
        db.insert(staffs).values(duplicateStaffData)
      ).rejects.toThrow();
    });
  });

  describe('Bank Information Parsing', () => {
    it('should parse bank info with middle dot separator', () => {
      const bankInfo = '大垣共立銀行・本店・1234567';
      const parts = bankInfo.split(/[・\s　]+/).filter(p => p.trim());

      expect(parts).toHaveLength(3);
      expect(parts[0]).toBe('大垣共立銀行');
      expect(parts[1]).toBe('本店');
      expect(parts[2]).toBe('1234567');
    });

    it('should parse bank info with full-width space separator', () => {
      const bankInfo = '大垣共立銀行　本店　1234567';
      const parts = bankInfo.split(/[・\s　]+/).filter(p => p.trim());

      expect(parts).toHaveLength(3);
      expect(parts[0]).toBe('大垣共立銀行');
      expect(parts[1]).toBe('本店');
      expect(parts[2]).toBe('1234567');
    });

    it('should parse bank info with half-width space separator', () => {
      const bankInfo = '大垣共立銀行 本店 1234567';
      const parts = bankInfo.split(/[・\s　]+/).filter(p => p.trim());

      expect(parts).toHaveLength(3);
      expect(parts[0]).toBe('大垣共立銀行');
      expect(parts[1]).toBe('本店');
      expect(parts[2]).toBe('1234567');
    });

    it('should parse bank info with mixed separators', () => {
      const bankInfo = '大垣共立銀行・本店 1234567';
      const parts = bankInfo.split(/[・\s　]+/).filter(p => p.trim());

      expect(parts).toHaveLength(3);
      expect(parts[0]).toBe('大垣共立銀行');
      expect(parts[1]).toBe('本店');
      expect(parts[2]).toBe('1234567');
    });
  });
});
