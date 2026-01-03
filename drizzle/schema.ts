import { boolean, date, decimal, int, mysqlEnum, mysqlTable, text, timestamp, varchar } from "drizzle-orm/mysql-core";

/**
 * Core user table backing auth flow.
 * Extend this file with additional tables as your product grows.
 * Columns use camelCase to match both database fields and generated types.
 */
export const users = mysqlTable("users", {
  /**
   * Surrogate primary key. Auto-incremented numeric value managed by the database.
   * Use this for relations between tables.
   */
  id: int("id").autoincrement().primaryKey(),
  /** Manus OAuth identifier (openId) returned from the OAuth callback. Unique per user. */
  openId: varchar("openId", { length: 64 }).notNull().unique(),
  name: text("name"),
  email: varchar("email", { length: 320 }),
  loginMethod: varchar("loginMethod", { length: 64 }),
  role: mysqlEnum("role", ["user", "admin"]).default("user").notNull(),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
  lastSignedIn: timestamp("lastSignedIn").defaultNow().notNull(),
});

export type User = typeof users.$inferSelect;
export type InsertUser = typeof users.$inferInsert;

/**
 * Staff table for managing delivery drivers
 */
export const staffs = mysqlTable("staffs", {
  id: int("id").autoincrement().primaryKey(),
  userId: int("userId"),
  staffId: varchar("staffId", { length: 50 }).notNull().unique(), // Custom staff ID
  phoneNumber: varchar("phoneNumber", { length: 20 }).notNull(),
  address: text("address"),
  bankName: varchar("bankName", { length: 100 }),
  bankBranch: varchar("bankBranch", { length: 100 }),
  accountType: varchar("accountType", { length: 20 }), // 普通/当座
  accountNumber: varchar("accountNumber", { length: 50 }),
  accountHolder: varchar("accountHolder", { length: 100 }),
  joinDate: date("joinDate"),
  dispatchCompany: varchar("dispatchCompany", { length: 100 }), // 出向先企業
  assignedAreaId: int("assignedAreaId"), // 担当エリアID（マスター参照）
  // 単価（サイズ別）
  priceParcel: decimal("priceParcel", { precision: 10, scale: 2 }), // 宅配便
  pricePost: decimal("pricePost", { precision: 10, scale: 2 }), // ポスト投函
  priceSize160: decimal("priceSize160", { precision: 10, scale: 2 }), // 160サイズ
  priceSize170: decimal("priceSize170", { precision: 10, scale: 2 }), // 170サイズ
  priceSize180: decimal("priceSize180", { precision: 10, scale: 2 }), // 180サイズ
  priceSize200: decimal("priceSize200", { precision: 10, scale: 2 }), // 200サイズ
  priceCashOnDelivery: decimal("priceCashOnDelivery", { precision: 10, scale: 2 }), // 代引き
  monthlyLeaseAmount: decimal("monthlyLeaseAmount", { precision: 10, scale: 2 }), // 月額リース代
  royaltyRate: decimal("royaltyRate", { precision: 10, scale: 2 }), // ロイヤリティ（金額）
  referrerId: int("referrerId"), // 紹介者のスタッフID
  assignedVehicleId: int("assignedVehicleId"), // 割り当てられた車両ID
  profileImageUrl: text("profileImageUrl"), // プロフィール画像URL
  status: mysqlEnum("status", ["active", "inactive", "suspended"]).default("active"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Staff = typeof staffs.$inferSelect;
export type InsertStaff = typeof staffs.$inferInsert;

/**
 * Area master table for managing delivery areas
 */
export const areaMasters = mysqlTable("areaMasters", {
  id: int("id").autoincrement().primaryKey(),
  areaName: varchar("areaName", { length: 100 }).notNull().unique(), // エリア名
  prefecture: varchar("prefecture", { length: 50 }).notNull(), // 都道府県
  displayOrder: int("displayOrder").default(0), // 表示順
  isActive: boolean("isActive").default(true),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AreaMaster = typeof areaMasters.$inferSelect;
export type InsertAreaMaster = typeof areaMasters.$inferInsert;

/**
 * Vehicles table for managing delivery vehicles
 */
export const vehicles = mysqlTable("vehicles", {
  id: int("id").autoincrement().primaryKey(),
  vehicleType: varchar("vehicleType", { length: 100 }).notNull(), // 車種
  licensePlate: varchar("licensePlate", { length: 20 }).notNull().unique(), // ナンバープレート
  inspectionDueDate: date("inspectionDueDate").notNull(), // 車検期日
  oilChangeDueDate: date("oilChangeDueDate").notNull(), // オイル交換期日
  inspectionCertUrl: varchar("inspectionCertUrl", { length: 500 }), // 車検証URL
  insuranceCertUrl: varchar("insuranceCertUrl", { length: 500 }), // 保険証書URL
  totalRepairCost: decimal("totalRepairCost", { precision: 12, scale: 2 }).default("0"),
  repairCount: int("repairCount").default(0),
  assignedStaffId: int("assignedStaffId"), // 割り当てられたスタッフID
  status: mysqlEnum("status", ["available", "maintenance", "retired"]).default("available"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type Vehicle = typeof vehicles.$inferSelect;
export type InsertVehicle = typeof vehicles.$inferInsert;

/**
 * Vehicle repair details table for tracking individual repairs
 */
export const vehicleRepairDetails = mysqlTable("vehicleRepairDetails", {
  id: int("id").autoincrement().primaryKey(),
  vehicleId: int("vehicleId").notNull(),
  repairDate: date("repairDate").notNull(), // 修理日
  repairCategory: varchar("repairCategory", { length: 100 }).notNull(), // 修理科目
  repairCost: decimal("repairCost", { precision: 10, scale: 2 }).notNull(), // 修理費用
  description: text("description"), // 詳細説明
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type VehicleRepairDetail = typeof vehicleRepairDetails.$inferSelect;
export type InsertVehicleRepairDetail = typeof vehicleRepairDetails.$inferInsert;

/**
 * Daily reports table for tracking delivery performance
 */
export const dailyReports = mysqlTable("dailyReports", {
  id: int("id").autoincrement().primaryKey(),
  staffId: int("staffId").notNull(),
  reportDate: date("reportDate").notNull(),
  assignedAreaId: int("assignedAreaId"), // 担当エリアID（マスター参照）
  assignedArea: varchar("assignedArea", { length: 100 }).notNull(), // 担当エリア名（表示用）
  parcelCount: int("parcelCount").default(0), // 宅配便
  postCount: int("postCount").default(0), // ポスト投函
  largeItem160: int("largeItem160").default(0), // 160サイズ
  largeItem170: int("largeItem170").default(0), // 170サイズ
  largeItem180: int("largeItem180").default(0), // 180サイズ
  largeItem200: int("largeItem200").default(0), // 200サイズ
  cashOnDelivery: int("cashOnDelivery").default(0), // 代引き
  totalDeliveries: int("totalDeliveries").default(0), // 自動計算
  observations: text("observations"), // 業務で気づいたこと
  troubleReport: text("troubleReport"), // トラブル・クレーム・ヒヤリハット
  nextDaySchedule: varchar("nextDaySchedule", { length: 50 }), // 明日の稼働予定
  settlementImageUrl: varchar("settlementImageUrl", { length: 500 }), // 集計精算書画像URL
  settlementImageKey: varchar("settlementImageKey", { length: 500 }), // S3キー
  otherNotes: text("otherNotes"), // その他報告・相談事項
  status: mysqlEnum("status", ["draft", "submitted", "confirmed"]).default("draft"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type DailyReport = typeof dailyReports.$inferSelect;
export type InsertDailyReport = typeof dailyReports.$inferInsert;

/**
 * Attendance records table
 */
export const attendanceRecords = mysqlTable("attendanceRecords", {
  id: int("id").autoincrement().primaryKey(),
  staffId: int("staffId").notNull(),
  attendanceDate: date("attendanceDate").notNull(),
  checkInTime: timestamp("checkInTime"),
  checkOutTime: timestamp("checkOutTime"),
  status: mysqlEnum("status", ["working", "half_day_am", "half_day_pm", "absent"]).default("working"),
  canCancel: boolean("canCancel").default(true), // キャンセル可能フラグ
  cancelCount: int("cancelCount").default(0), // キャンセル回数
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AttendanceRecord = typeof attendanceRecords.$inferSelect;
export type InsertAttendanceRecord = typeof attendanceRecords.$inferInsert;

/**
 * Repair reservations table
 */
export const repairReservations = mysqlTable("repairReservations", {
  id: int("id").autoincrement().primaryKey(),
  vehicleId: int("vehicleId").notNull(),
  staffId: int("staffId").notNull(),
  reservationDate: date("reservationDate").notNull(),
  repairType: varchar("repairType", { length: 100 }).notNull(), // 修理種別
  description: text("description"),
  status: mysqlEnum("status", ["pending", "confirmed", "completed", "cancelled"]).default("pending"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type RepairReservation = typeof repairReservations.$inferSelect;
export type InsertRepairReservation = typeof repairReservations.$inferInsert;

/**
 * Staff referrals table for tracking recruitment
 */
export const staffReferrals = mysqlTable("staffReferrals", {
  id: int("id").autoincrement().primaryKey(),
  referrerStaffId: int("referrerStaffId").notNull(), // 紹介者
  referreeName: varchar("referreeName", { length: 100 }).notNull(),
  referreePhoneNumber: varchar("referreePhoneNumber", { length: 20 }).notNull(),
  referreeAddress: text("referreeAddress"),
  startDate: varchar("startDate", { length: 50 }), // いつ頃から稼働したいか
  commitment: varchar("commitment", { length: 50 }), // 気になる/検討している/すぐに働きたい
  qrCodeData: text("qrCodeData"), // QRコード用データ
  status: mysqlEnum("status", ["pending", "approved", "rejected", "hired"]).default("pending"),
  adminNotified: boolean("adminNotified").default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type StaffReferral = typeof staffReferrals.$inferSelect;
export type InsertStaffReferral = typeof staffReferrals.$inferInsert;

/**
 * Admin authentication table for custom admin login
 */
export const adminAccounts = mysqlTable("adminAccounts", {
  id: int("id").autoincrement().primaryKey(),
  adminId: varchar("adminId", { length: 50 }).notNull().unique(),
  passwordHash: varchar("passwordHash", { length: 255 }).notNull(),
  name: varchar("name", { length: 100 }),
  email: varchar("email", { length: 320 }),
  status: mysqlEnum("status", ["active", "inactive"]).default("active"),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
  updatedAt: timestamp("updatedAt").defaultNow().onUpdateNow().notNull(),
});

export type AdminAccount = typeof adminAccounts.$inferSelect;
export type InsertAdminAccount = typeof adminAccounts.$inferInsert;

/**
 * Notifications table
 */
export const notifications = mysqlTable("notifications", {
  id: int("id").autoincrement().primaryKey(),
  adminId: int("adminId"), // 管理者ID
  title: varchar("title", { length: 255 }).notNull(),
  content: text("content"),
  type: varchar("type", { length: 50 }), // repair_reservation, staff_referral, etc
  relatedId: int("relatedId"), // 関連するレコードID
  isRead: boolean("isRead").default(false),
  createdAt: timestamp("createdAt").defaultNow().notNull(),
});

export type Notification = typeof notifications.$inferSelect;
export type InsertNotification = typeof notifications.$inferInsert;
