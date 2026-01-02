import { eq, and, gte, lte, desc, isNull, sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/mysql2";
import { createPool } from "mysql2/promise";
import { InsertUser, users, staffs, vehicles, dailyReports, attendanceRecords, repairReservations, staffReferrals, adminAccounts, notifications } from "../drizzle/schema";
import { ENV } from './_core/env';

let _db: ReturnType<typeof drizzle> | null = null;
let _pool: ReturnType<typeof createPool> | null = null;

// Lazily create the drizzle instance so local tooling can run without a DB.
export async function getDb() {
  if (!_db && process.env.DATABASE_URL) {
    try {
      if (!_pool) {
        _pool = createPool(process.env.DATABASE_URL);
      }
      _db = drizzle(_pool as any);
    } catch (error) {
      console.warn("[Database] Failed to connect:", error);
      _db = null;
    }
  }
  return _db;
}

export async function upsertUser(user: InsertUser): Promise<void> {
  if (!user.openId) {
    throw new Error("User openId is required for upsert");
  }

  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot upsert user: database not available");
    return;
  }

  try {
    const values: InsertUser = {
      openId: user.openId,
    };
    const updateSet: Record<string, unknown> = {};

    const textFields = ["name", "email", "loginMethod"] as const;
    type TextField = (typeof textFields)[number];

    const assignNullable = (field: TextField) => {
      const value = user[field];
      if (value === undefined) return;
      const normalized = value ?? null;
      values[field] = normalized;
      updateSet[field] = normalized;
    };

    textFields.forEach(assignNullable);

    if (user.lastSignedIn !== undefined) {
      values.lastSignedIn = user.lastSignedIn;
      updateSet.lastSignedIn = user.lastSignedIn;
    }
    if (user.role !== undefined) {
      values.role = user.role;
      updateSet.role = user.role;
    } else if (user.openId === ENV.ownerOpenId) {
      values.role = 'admin';
      updateSet.role = 'admin';
    }

    if (!values.lastSignedIn) {
      values.lastSignedIn = new Date();
    }

    if (Object.keys(updateSet).length === 0) {
      updateSet.lastSignedIn = new Date();
    }

    await db.insert(users).values(values).onDuplicateKeyUpdate({
      set: updateSet,
    });
  } catch (error) {
    console.error("[Database] Failed to upsert user:", error);
    throw error;
  }
}

export async function getUserByOpenId(openId: string) {
  const db = await getDb();
  if (!db) {
    console.warn("[Database] Cannot get user: database not available");
    return undefined;
  }

  const result = await db.select().from(users).where(eq(users.openId, openId)).limit(1);

  return result.length > 0 ? result[0] : undefined;
}

// Staff queries
export async function getStaffByUserId(userId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(staffs).where(eq(staffs.userId, userId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getStaffById(staffId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(staffs).where(eq(staffs.id, staffId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getStaffByStaffIdAndPhone(staffId: string, phoneNumber: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(staffs)
    .where(eq(staffs.staffId, staffId))
    .limit(1);
  
  if (result.length === 0) return undefined;
  
  const staff = result[0];
  // Verify phone number matches
  if (staff.phoneNumber !== phoneNumber) return undefined;
  
  return staff;
}

export async function getAllStaffs() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(staffs).where(eq(staffs.status, "active"));
}

// Vehicle queries
export async function getVehiclesByStaffId(staffId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(vehicles).where(eq(vehicles.assignedStaffId, staffId));
}

export async function getAllVehicles() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(vehicles);
}

export async function getVehicleById(vehicleId: number) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(vehicles).where(eq(vehicles.id, vehicleId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// Daily report queries
export async function getDailyReportsByStaffId(staffId: number, limit?: number) {
  const db = await getDb();
  if (!db) return [];
  let query = db.select().from(dailyReports).where(eq(dailyReports.staffId, staffId)).orderBy(desc(dailyReports.reportDate));
  if (limit) query = query.limit(limit) as any;
  return await query;
}

export async function getDailyReportByStaffAndDate(staffId: number, reportDate: Date) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(dailyReports).where(
    and(eq(dailyReports.staffId, staffId), eq(dailyReports.reportDate, reportDate))
  ).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

export async function getAllDailyReports() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(dailyReports).orderBy(desc(dailyReports.reportDate));
}

// Attendance queries
export async function getAttendanceByStaffAndDate(staffId: number, attendanceDate: Date) {
  const db = await getDb();
  if (!db) return undefined;
  // Date型をYYYY-MM-DD形式の文字列に変換
  const dateString = attendanceDate.toISOString().split('T')[0];
  // 生SQLクエリを使用して日付比較を行う（CONVERT_TZでUTCをJSTに変換してからDATE比較）
  const result: any = await db.execute(sql`
    SELECT * FROM ${attendanceRecords} 
    WHERE staffId = ${staffId} AND DATE(CONVERT_TZ(attendanceDate, '+00:00', '+09:00')) = ${dateString}
    LIMIT 1
  `);
  const rows = Array.isArray(result) ? result : result[0];
  return rows && rows.length > 0 ? rows[0] : undefined;
}

export async function getAttendanceByStaffId(staffId: number, limit?: number) {
  const db = await getDb();
  if (!db) return [];
  let query = db.select().from(attendanceRecords).where(eq(attendanceRecords.staffId, staffId)).orderBy(desc(attendanceRecords.attendanceDate));
  if (limit) query = query.limit(limit) as any;
  return await query;
}

export async function getAllAttendanceRecords() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(attendanceRecords).orderBy(desc(attendanceRecords.attendanceDate));
}

// Repair reservation queries
export async function getRepairReservationsByVehicleId(vehicleId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(repairReservations).where(eq(repairReservations.vehicleId, vehicleId));
}

export async function getAllRepairReservations() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(repairReservations).orderBy(desc(repairReservations.createdAt));
}

// Staff referral queries
export async function getStaffReferralsByReferrer(referrerStaffId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(staffReferrals).where(eq(staffReferrals.referrerStaffId, referrerStaffId));
}

export async function getAllStaffReferrals() {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(staffReferrals).orderBy(desc(staffReferrals.createdAt));
}

// Admin account queries
export async function getAdminByAdminId(adminId: string) {
  const db = await getDb();
  if (!db) return undefined;
  const result = await db.select().from(adminAccounts).where(eq(adminAccounts.adminId, adminId)).limit(1);
  return result.length > 0 ? result[0] : undefined;
}

// Notification queries
export async function getNotificationsByAdminId(adminId: number) {
  const db = await getDb();
  if (!db) return [];
  return await db.select().from(notifications).where(eq(notifications.adminId, adminId)).orderBy(desc(notifications.createdAt));
}

export async function createNotification(notification: typeof notifications.$inferInsert) {
  const db = await getDb();
  if (!db) return null;
  const result = await db.insert(notifications).values(notification);
  return result;
}
