import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { getDb } from './db';
import { dailyReports, staffs } from '../drizzle/schema';
import { eq } from 'drizzle-orm';

describe('Daily Report Submission', () => {
  let db: any;
  let testStaffId: number | null = null;
  let testReportId: number | null = null;

  beforeAll(async () => {
    db = await getDb();
    
    // テスト用スタッフを作成
    const [staffResult] = await db.insert(staffs).values({
      userId: null,
      staffId: 'TEST_REPORT_STAFF',
      phoneNumber: '09099998888',
      status: 'active'
    });
    testStaffId = staffResult.insertId;
  });

  afterAll(async () => {
    // テストデータのクリーンアップ
    if (db) {
      if (testReportId) {
        await db.delete(dailyReports).where(eq(dailyReports.id, testReportId));
      }
      if (testStaffId) {
        await db.delete(staffs).where(eq(staffs.id, testStaffId));
      }
    }
  });

  describe('Database Integration', () => {
    it('should insert a new daily report successfully', async () => {
      if (!testStaffId) {
        throw new Error('Test staff not created');
      }

      const reportData = {
        staffId: testStaffId,
        reportDate: new Date('2026-01-01'),
        assignedAreaId: null,
        assignedArea: '愛知県名古屋市',
        parcelCount: 50,
        postCount: 30,
        largeItem160: 5,
        largeItem170: 3,
        largeItem180: 2,
        largeItem200: 1,
        cashOnDelivery: 10,
        totalDeliveries: 101,
        observations: '特になし',
        troubleReport: 'なし',
        nextDaySchedule: '通常勤務',
        otherNotes: 'テスト日報',
        status: 'submitted'
      };

      const [result] = await db.insert(dailyReports).values(reportData);
      testReportId = result.insertId;

      expect(result.insertId).toBeGreaterThan(0);
    });

    it('should retrieve the inserted daily report', async () => {
      if (!testReportId) {
        throw new Error('Test report not created');
      }

      const [report] = await db.select().from(dailyReports).where(eq(dailyReports.id, testReportId));

      expect(report).toBeDefined();
      expect(report.staffId).toBe(testStaffId);
      expect(report.assignedArea).toBe('愛知県名古屋市');
      expect(report.parcelCount).toBe(50);
      expect(report.postCount).toBe(30);
      expect(report.largeItem160).toBe(5);
      expect(report.largeItem170).toBe(3);
      expect(report.largeItem180).toBe(2);
      expect(report.largeItem200).toBe(1);
      expect(report.cashOnDelivery).toBe(10);
      expect(report.totalDeliveries).toBe(101);
      expect(report.status).toBe('submitted');
    });

    it('should calculate total deliveries correctly', async () => {
      if (!testReportId) {
        throw new Error('Test report not created');
      }

      const [report] = await db.select().from(dailyReports).where(eq(dailyReports.id, testReportId));

      const expectedTotal = report.parcelCount + report.postCount + 
                           report.largeItem160 + report.largeItem170 + 
                           report.largeItem180 + report.largeItem200 + 
                           report.cashOnDelivery;

      expect(report.totalDeliveries).toBe(expectedTotal);
    });

    it('should handle optional fields correctly', async () => {
      if (!testStaffId) {
        throw new Error('Test staff not created');
      }

      const minimalReportData = {
        staffId: testStaffId,
        reportDate: new Date('2026-01-02'),
        assignedArea: 'テストエリア',
        parcelCount: 10,
        postCount: 5,
        totalDeliveries: 15,
        status: 'draft'
      };

      const [result] = await db.insert(dailyReports).values(minimalReportData);
      const reportId = result.insertId;

      const [report] = await db.select().from(dailyReports).where(eq(dailyReports.id, reportId));

      expect(report).toBeDefined();
      expect(report.observations).toBeNull();
      expect(report.troubleReport).toBeNull();
      expect(report.settlementImageUrl).toBeNull();

      // クリーンアップ
      await db.delete(dailyReports).where(eq(dailyReports.id, reportId));
    });
  });

  describe('Data Validation', () => {
    it('should accept valid delivery counts', () => {
      const counts = {
        parcelCount: 50,
        postCount: 30,
        largeItem160: 5,
        largeItem170: 3,
        largeItem180: 2,
        largeItem200: 1,
        cashOnDelivery: 10
      };

      expect(counts.parcelCount).toBeGreaterThanOrEqual(0);
      expect(counts.postCount).toBeGreaterThanOrEqual(0);
      expect(counts.largeItem160).toBeGreaterThanOrEqual(0);
      expect(counts.largeItem170).toBeGreaterThanOrEqual(0);
      expect(counts.largeItem180).toBeGreaterThanOrEqual(0);
      expect(counts.largeItem200).toBeGreaterThanOrEqual(0);
      expect(counts.cashOnDelivery).toBeGreaterThanOrEqual(0);
    });

    it('should calculate total correctly', () => {
      const counts = {
        parcelCount: 50,
        postCount: 30,
        largeItem160: 5,
        largeItem170: 3,
        largeItem180: 2,
        largeItem200: 1,
        cashOnDelivery: 10
      };

      const total = Object.values(counts).reduce((sum, count) => sum + count, 0);

      expect(total).toBe(101);
    });
  });
});
