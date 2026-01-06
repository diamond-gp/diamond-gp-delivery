import { COOKIE_NAME } from "@shared/const";
import { getSessionCookieOptions } from "./_core/cookies";
import { systemRouter } from "./_core/systemRouter";
import { publicProcedure, router, protectedProcedure } from "./_core/trpc";
import { z } from "zod";
import { TRPCError } from "@trpc/server";
import { eq } from "drizzle-orm";
import {
  getStaffByUserId,
  getStaffById,
  getStaffByStaffIdAndPhone,
  getAllStaffs,
  getVehiclesByStaffId,
  getAllVehicles,
  getVehicleById,
  getDailyReportsByStaffId,
  getDailyReportByStaffAndDate,
  getAllDailyReports,
  getAttendanceByStaffAndDate,
  getAttendanceByStaffId,
  getAllAttendanceRecords,
  getRepairReservationsByVehicleId,
  getAllRepairReservations,
  getStaffReferralsByReferrer,
  getAllStaffReferrals,
  getNotificationsByAdminId,
  createNotification,
  getDb,
} from "./db";
import { authenticateStaff, authenticateAdmin, hashPassword } from "./auth";
import { hasAdminAccount, createAdminAccount, verifyAdminCredentials } from "./admin-setup";
import { staffs, vehicles, attendanceRecords, dailyReports, repairReservations, staffReferrals, adminAccounts, notifications } from "../drizzle/schema";

export const appRouter = router({
  system: systemRouter,
  auth: router({
    me: publicProcedure.query(opts => opts.ctx.user),
    checkSetup: publicProcedure.query(async () => {
      const hasAdmin = await hasAdminAccount();
      return { needsSetup: !hasAdmin };
    }),
    setupAdmin: publicProcedure
      .input(z.object({
        adminId: z.string(),
        password: z.string().min(8),
        name: z.string(),
        email: z.string().email().optional(),
      }))
      .mutation(async ({ input }) => {
        const hasAdmin = await hasAdminAccount();
        if (hasAdmin) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "管理者アカウントは既に存在します" });
        }
        const result = await createAdminAccount(input);
        if (!result.success) {
          throw new TRPCError({ code: "BAD_REQUEST", message: result.error || "登録に失敗しました" });
        }
        return { success: true };
      }),
    logout: publicProcedure.mutation(({ ctx }) => {
      const cookieOptions = getSessionCookieOptions(ctx.req);
      ctx.res.clearCookie(COOKIE_NAME, { ...cookieOptions, maxAge: -1 });
      return {
        success: true,
      } as const;
    }),
    staffLogin: publicProcedure
      .input(z.object({ staffId: z.string(), phoneNumber: z.string() }))
      .mutation(async ({ input }) => {
        const staff = await authenticateStaff(input.staffId, input.phoneNumber);
        if (!staff) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid credentials" });
        }
        return { success: true, staffId: staff.id };
      }),
    adminLogin: publicProcedure
      .input(z.object({ adminId: z.string(), password: z.string() }))
      .mutation(async ({ input }) => {
        const admin = await authenticateAdmin(input.adminId, input.password);
        if (!admin) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "Invalid credentials" });
        }
        return { success: true, adminId: admin.id };
      }),
  }),

  // Staff procedures
  staff: router({
    getProfile: protectedProcedure.query(async ({ ctx }) => {
      if (!ctx.user) throw new TRPCError({ code: "UNAUTHORIZED" });
      const staff = await getStaffByUserId(ctx.user.id);
      return staff;
    }),
    getAll: publicProcedure.query(async () => {
      return await getAllStaffs();
    }),
    add: publicProcedure
      .input(z.object({
        staffId: z.string(),
        phoneNumber: z.string(),
        address: z.string().optional(),
        bankName: z.string().optional(),
        bankBranch: z.string().optional(),
        accountType: z.string().optional(),
        accountNumber: z.string().optional(),
        accountHolder: z.string().optional(),
        joinDate: z.string().optional(),
        dispatchCompany: z.string().optional(),
        assignedAreaId: z.number().optional(),
        priceParcel: z.number().optional(),
        pricePost: z.number().optional(),
        priceSize160: z.number().optional(),
        priceSize170: z.number().optional(),
        priceSize180: z.number().optional(),
        priceSize200: z.number().optional(),
        priceCashOnDelivery: z.number().optional(),
        monthlyLeaseAmount: z.number().optional(),
        royaltyRate: z.number().optional(),
        referrerId: z.number().optional(),
        assignedVehicleId: z.number().nullable().optional(),
        profileImageUrl: z.string().optional(),
        status: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database connection failed" });
        const staffData: any = {
          userId: null,
          staffId: input.staffId,
          phoneNumber: input.phoneNumber,
        };

        if (input.address) staffData.address = input.address;
        if (input.bankName) staffData.bankName = input.bankName;
        if (input.bankBranch) staffData.bankBranch = input.bankBranch;
        if (input.accountType) staffData.accountType = input.accountType;
        if (input.accountNumber) staffData.accountNumber = input.accountNumber;
        if (input.accountHolder) staffData.accountHolder = input.accountHolder;
        if (input.joinDate) staffData.joinDate = new Date(input.joinDate);
        if (input.dispatchCompany) staffData.dispatchCompany = input.dispatchCompany;
        if (input.assignedAreaId) staffData.assignedAreaId = input.assignedAreaId;
        if (input.priceParcel !== undefined) staffData.priceParcel = input.priceParcel;
        if (input.pricePost !== undefined) staffData.pricePost = input.pricePost;
        if (input.priceSize160 !== undefined) staffData.priceSize160 = input.priceSize160;
        if (input.priceSize170 !== undefined) staffData.priceSize170 = input.priceSize170;
        if (input.priceSize180 !== undefined) staffData.priceSize180 = input.priceSize180;
        if (input.priceSize200 !== undefined) staffData.priceSize200 = input.priceSize200;
        if (input.priceCashOnDelivery !== undefined) staffData.priceCashOnDelivery = input.priceCashOnDelivery;
        if (input.monthlyLeaseAmount !== undefined) staffData.monthlyLeaseAmount = input.monthlyLeaseAmount;
        if (input.royaltyRate !== undefined) staffData.royaltyRate = input.royaltyRate;
        if (input.referrerId) staffData.referrerId = input.referrerId;
        if (input.assignedVehicleId !== undefined) staffData.assignedVehicleId = input.assignedVehicleId;
        if (input.profileImageUrl) staffData.profileImageUrl = input.profileImageUrl;
        if (input.status) staffData.status = input.status;
        const [result] = await db.insert(staffs).values(staffData);
        return { success: true, id: result.insertId };
      }),
    update: publicProcedure
      .input(z.object({
        id: z.number(),
        staffId: z.string().optional(),
        phoneNumber: z.string().optional(),
        joinDate: z.string().optional(),
        assignedVehicleId: z.number().nullable().optional(),
        referrerId: z.number().nullable().optional(),
      }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database connection failed" });
        const { id, joinDate, ...data } = input;
        const updateData: any = { ...data };
        if (joinDate) updateData.joinDate = new Date(joinDate);
        await db.update(staffs).set(updateData).where(eq(staffs.id, id));
        return { success: true };
      }),
    delete: publicProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database connection failed" });
        await db.delete(staffs).where(eq(staffs.id, input.id));
        return { success: true };
      }),
  }),

  // Vehicle procedures
  vehicle: router({
    getByStaffId: protectedProcedure
      .input(z.object({ staffId: z.number() }))
      .query(async ({ input }) => {
        return await getVehiclesByStaffId(input.staffId);
      }),
    getAll: publicProcedure.query(async () => {
      return await getAllVehicles();
    }),
    getById: publicProcedure
      .input(z.object({ vehicleId: z.number() }))
      .query(async ({ input }) => {
        return await getVehicleById(input.vehicleId);
      }),
    add: publicProcedure
      .input(z.object({
        vehicleType: z.string(),
        licensePlate: z.string(),
        inspectionDueDate: z.string(),
        oilChangeDueDate: z.string(),
      }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database connection failed" });
        const vehicleData = {
          vehicleType: input.vehicleType,
          licensePlate: input.licensePlate,
          inspectionDueDate: new Date(input.inspectionDueDate),
          oilChangeDueDate: new Date(input.oilChangeDueDate),
        };
        const [result] = await db.insert(vehicles).values(vehicleData);
        return { success: true, id: result.insertId };
      }),
    update: publicProcedure
      .input(z.object({
        id: z.number(),
        vehicleType: z.string().optional(),
        licensePlate: z.string().optional(),
        inspectionDueDate: z.string().optional(),
        oilChangeDueDate: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database connection failed" });
        const { id, inspectionDueDate, oilChangeDueDate, ...data } = input;
        const updateData: any = { ...data };
        if (inspectionDueDate) updateData.inspectionDueDate = new Date(inspectionDueDate);
        if (oilChangeDueDate) updateData.oilChangeDueDate = new Date(oilChangeDueDate);
        await db.update(vehicles).set(updateData).where(eq(vehicles.id, id));
        return { success: true };
      }),
    delete: publicProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR", message: "Database connection failed" });
        await db.delete(vehicles).where(eq(vehicles.id, input.id));
        return { success: true };
      }),
  }),

  // Daily report procedures
  dailyReport: router({
    getByStaffId: publicProcedure
      .input(z.object({ staffId: z.number(), limit: z.number().optional() }))
      .query(async ({ input }) => {
        return await getDailyReportsByStaffId(input.staffId, input.limit);
      }),
    getByStaffAndDate: publicProcedure
      .input(z.object({ staffId: z.number(), reportDate: z.date() }))
      .query(async ({ input }) => {
        const reportDateStr = input.reportDate.toISOString().split('T')[0];
        return await getDailyReportByStaffAndDate(input.staffId, reportDateStr);
      }),
    getAll: publicProcedure.query(async () => {
      return await getAllDailyReports();
    }),
    create: publicProcedure
      .input(z.object({
        staffId: z.number(),
        reportDate: z.date(),
        assignedArea: z.string(),
        parcelCount: z.number(),
        postCount: z.number(),
        largeItem160: z.number(),
        largeItem170: z.number(),
        largeItem180: z.number(),
        largeItem200: z.number(),
        cashOnDelivery: z.number(),
        observations: z.string().optional(),
        troubleReport: z.string().optional(),
        nextDaySchedule: z.string().optional(),
        settlementImageUrl: z.string().optional(),
        settlementImageKey: z.string().optional(),
        otherNotes: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        const totalDeliveries = input.parcelCount + input.postCount + 
          input.largeItem160 + input.largeItem170 + input.largeItem180 + 
          input.largeItem200 + input.cashOnDelivery;
        
        // Convert Date to YYYY-MM-DD string format
        const reportDateStr = input.reportDate.toISOString().split('T')[0];
        
        // Check if a report already exists for this staff and date
        const existingReport = await getDailyReportByStaffAndDate(input.staffId, reportDateStr);
        
        let result;
        let isUpdate = false;
        
        if (existingReport) {
          // Update existing report
          const { eq } = await import("drizzle-orm");
          result = await db.update(dailyReports)
            .set({
              ...input,
              totalDeliveries,
              status: "submitted",
              updatedAt: new Date(),
            })
            .where(eq(dailyReports.id, existingReport.id));
          isUpdate = true;
        } else {
          // Create new report
          result = await db.insert(dailyReports).values({
            ...input,
            totalDeliveries,
            status: "submitted",
          });
        }
        
        // Notify admin about new daily report
        try {
          const staff = await getStaffById(input.staffId);
          const staffName = staff?.accountHolder || staff?.staffId || `スタッフID: ${input.staffId}`;
          
          // Format date and time in Japan timezone (JST)
          const now = new Date();
          const jstDate = new Date(now.toLocaleString('en-US', { timeZone: 'Asia/Tokyo' }));
          const day = String(jstDate.getDate()).padStart(2, '0');
          const month = String(jstDate.getMonth() + 1).padStart(2, '0');
          const hours = String(jstDate.getHours()).padStart(2, '0');
          const minutes = String(jstDate.getMinutes()).padStart(2, '0');
          const formattedDateTime = `${day}/${month}/${hours}:${minutes}`;
          
          const { notifyOwner } = await import("./_core/notification");
          await notifyOwner({
            title: `${formattedDateTime} :${staffName}さんが日報を提出しました。`,
            content: `配達数: ${totalDeliveries}件\n報告日: ${input.reportDate.toISOString().split('T')[0]}\n割当エリア: ${input.assignedArea}`,
          });
        } catch (error) {
          console.error("Failed to notify admin:", error);
          // Don't throw error, just log it
        }
        
        return result;
      }),
    update: protectedProcedure
      .input(z.object({
        id: z.number(),
        staffId: z.number(),
        reportDate: z.date(),
        assignedArea: z.string(),
        parcelCount: z.number(),
        postCount: z.number(),
        largeItem160: z.number(),
        largeItem170: z.number(),
        largeItem180: z.number(),
        largeItem200: z.number(),
        cashOnDelivery: z.number(),
        observations: z.string().optional(),
        troubleReport: z.string().optional(),
        nextDaySchedule: z.string().optional(),
        settlementImageUrl: z.string().optional(),
        settlementImageKey: z.string().optional(),
        otherNotes: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        const totalDeliveries = input.parcelCount + input.postCount + 
          input.largeItem160 + input.largeItem170 + input.largeItem180 + 
          input.largeItem200 + input.cashOnDelivery;
        
        const result = await db.update(dailyReports)
          .set({
            ...input,
            totalDeliveries,
            updatedAt: new Date(),
          })
          .where(eq(dailyReports.id, input.id));
        return result;
      }),
    delete: protectedProcedure
      .input(z.object({ id: z.number() }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        await db.delete(dailyReports).where(eq(dailyReports.id, input.id));
        return { success: true };
      }),
  }),

  // Attendance procedures
  attendance: router({
    getByStaffAndDate: publicProcedure
      .input(z.object({ staffId: z.number(), attendanceDate: z.date() }))
      .query(async ({ input }) => {
        return await getAttendanceByStaffAndDate(input.staffId, input.attendanceDate);
      }),
    getByStaffId: publicProcedure
      .input(z.object({ staffId: z.number(), limit: z.number().optional() }))
      .query(async ({ input }) => {
        return await getAttendanceByStaffId(input.staffId, input.limit);
      }),
    getAll: publicProcedure.query(async () => {
      return await getAllAttendanceRecords();
    }),
    checkIn: publicProcedure
      .input(z.object({ staffId: z.number(), attendanceDate: z.string() }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        // 文字列をDate型に変換
        const dateObj = new Date(input.attendanceDate);
        const existing = await getAttendanceByStaffAndDate(input.staffId, dateObj);
        
        // 既存のキャンセル回数を取得
        let currentCancelCount = 0;
        if (existing && (Array.isArray(existing) ? existing.length > 0 : true)) {
          const record = Array.isArray(existing) ? existing[0] : existing;
          // checkInTimeがnullの場合はキャンセル済みなので再出勤可能
          if (record.checkInTime) {
            throw new TRPCError({ code: "BAD_REQUEST", message: "Already checked in today" });
          }
          currentCancelCount = record.cancelCount || 0;
          // 古いレコードを削除
          await db.delete(attendanceRecords).where(eq(attendanceRecords.id, record.id));
        }
        
        const result = await db.insert(attendanceRecords).values({
          staffId: input.staffId,
          attendanceDate: dateObj,
          checkInTime: new Date(),
          status: "working",
          cancelCount: currentCancelCount, // 既存のキャンセル回数を引き継ぐ
        });
        
        // Notify admin
        const staff = await getStaffById(input.staffId);
        if (staff) {
          const { notifyOwner } = await import("./_core/notification");
          await notifyOwner({
            title: "出勤通知",
            content: `スタッフID: ${staff.staffId}が出勤しました。`,
          });
        }
        
        return result;
      }),
    cancelCheckIn: publicProcedure
      .input(z.object({ staffId: z.number(), attendanceDate: z.string() }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        // 文字列をDate型に変換
        const dateObj = new Date(input.attendanceDate);
        const existing = await getAttendanceByStaffAndDate(input.staffId, dateObj);
        
        if (!existing || (Array.isArray(existing) && existing.length === 0)) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "出勤記録が見つかりません" });
        }
        
        const record = Array.isArray(existing) ? existing[0] : existing;
        const currentCancelCount = record.cancelCount || 0;
        
        // キャンセル回数が2回以上の場合はエラー
        if (currentCancelCount >= 2) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "キャンセル回数が上限に達しました。管理者に連絡してください。" });
        }
        
        // 出勤記録を削除
        await db.delete(attendanceRecords).where(
          eq(attendanceRecords.id, record.id)
        );
        
        // キャンセル回数を記録（同じ日付で再度INSERTし、cancelCountをインクリメント）
        await db.insert(attendanceRecords).values({
          staffId: input.staffId,
          attendanceDate: dateObj,
          checkInTime: null,
          status: "working",
          cancelCount: currentCancelCount + 1,
        });
        
        return { success: true, cancelCount: currentCancelCount + 1 };
      }),
  }),

  // Repair reservation procedures
  repairReservation: router({
    getByVehicleId: publicProcedure
      .input(z.object({ vehicleId: z.number() }))
      .query(async ({ input }) => {
        return await getRepairReservationsByVehicleId(input.vehicleId);
      }),
    getAll: publicProcedure.query(async () => {
      return await getAllRepairReservations();
    }),
    create: protectedProcedure
      .input(z.object({
        vehicleId: z.number(),
        staffId: z.number(),
        reservationDate: z.date(),
        repairType: z.string(),
        description: z.string().optional(),
      }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        const result = await db.insert(repairReservations).values({
          ...input,
          status: "pending",
        });
        
        // Notify admin
        // await createNotification({
        //   adminId: 1, // TODO: Get actual admin ID
        //   title: "修理予約が登録されました",
        //   content: `スタッフが修理予約を登録しました。`,
        //   type: "repair_reservation",
        //   relatedId: result.insertId,
        // });
        
        return result;
      }),
  }),

  // Staff referral procedures
  staffReferral: router({
    getByReferrer: protectedProcedure
      .input(z.object({ referrerStaffId: z.number() }))
      .query(async ({ input }) => {
        return await getStaffReferralsByReferrer(input.referrerStaffId);
      }),
    getAll: publicProcedure.query(async () => {
      return await getAllStaffReferrals();
    }),
    create: protectedProcedure
      .input(z.object({
        referrerStaffId: z.number(),
        referreeName: z.string(),
        referreePhoneNumber: z.string(),
        referreeAddress: z.string().optional(),
        startDate: z.string(),
        commitment: z.string(),
      }))
      .mutation(async ({ input }) => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        const result = await db.insert(staffReferrals).values({
          ...input,
          status: "pending",
          adminNotified: false,
        });
        
        // Notify admin
        // await createNotification({
        //   adminId: 1, // TODO: Get actual admin ID
        //   title: "人材紹介が登録されました",
        //   content: `${input.referreeName}さんが紹介されました。`,
        //   type: "staff_referral",
        //   relatedId: result.insertId,
        // });
        
        return result;
      }),
  }),

  // Admin procedures
  admin: router({
    updateAdminId: protectedProcedure
      .input(z.object({
        currentAdminId: z.string(),
        newAdminId: z.string(),
        currentPassword: z.string(),
      }))
      .mutation(async ({ input }) => {
        // Verify current password
        const admin = await authenticateAdmin(input.currentAdminId, input.currentPassword);
        if (!admin) {
          throw new TRPCError({ code: "UNAUTHORIZED", message: "現在のパスワードが正しくありません" });
        }

        // Check if new adminId already exists
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        const existingAdmin = await db.select().from(adminAccounts).where(eq(adminAccounts.adminId, input.newAdminId)).limit(1);
        if (existingAdmin.length > 0 && existingAdmin[0].id !== admin.id) {
          throw new TRPCError({ code: "BAD_REQUEST", message: "このログインIDは既に使用されています" });
        }

        // Update adminId
        await db.update(adminAccounts)
          .set({ adminId: input.newAdminId })
          .where(eq(adminAccounts.id, admin.id));

        return { success: true };
      }),
    updatePassword: publicProcedure
      .input(z.object({
        adminId: z.string(),
        currentPassword: z.string(),
        newPassword: z.string().min(8),
      }))
      .mutation(async ({ input }) => {
        console.log('[updatePassword] Starting password update for admin:', input.adminId);
        // Verify current password
        const admin = await authenticateAdmin(input.adminId, input.currentPassword);
        if (!admin) {
          console.log('[updatePassword] Authentication failed');
          throw new TRPCError({ code: "UNAUTHORIZED", message: "現在のパスワードが正しくありません" });
        }

        console.log('[updatePassword] Authentication successful, hashing new password...');
        // Hash new password
        const hashedPassword = await hashPassword(input.newPassword);
        console.log('[updatePassword] New password hashed:', hashedPassword.substring(0, 20) + '...');

        // Update password
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        console.log('[updatePassword] Updating database for admin ID:', admin.id);
        await db.update(adminAccounts)
          .set({ passwordHash: hashedPassword })
          .where(eq(adminAccounts.id, admin.id));
        
        console.log('[updatePassword] Password updated successfully');
        return { success: true };
      }),
  }),

  // Notification procedures
  notification: router({
    getByAdminId: protectedProcedure
      .input(z.object({ adminId: z.number() }))
      .query(async ({ input }) => {
        return await getNotificationsByAdminId(input.adminId);
      }),
    checkUnsubmittedReports: publicProcedure
      .query(async () => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        // 今日の日付を取得（日本時間）
        const now = new Date();
        const jstOffset = 9 * 60 * 60 * 1000; // 9時間をミリ秒に変換
        const jstDate = new Date(now.getTime() + jstOffset);
        const todayString = jstDate.toISOString().split('T')[0];
        
        // 全スタッフを取得
        const allStaffs = await getAllStaffs();
        
        // 今日の日報を取得
        const todayReports = await getAllDailyReports();
        
        // 今日の日報を提出したスタッフIDのセット
        const submittedStaffIds = new Set(
          todayReports
            .filter(report => {
              const reportDate = report.reportDate instanceof Date 
                ? report.reportDate 
                : new Date(report.reportDate);
              const reportDateString = reportDate.toISOString().split('T')[0];
              return reportDateString === todayString;
            })
            .map(report => report.staffId)
        );
        
        // 未提出のスタッフをフィルタリング
        const unsubmittedStaffs = allStaffs.filter(
          staff => !submittedStaffIds.has(staff.id)
        );
        
        return {
          date: todayString,
          totalStaffs: allStaffs.length,
          submittedCount: submittedStaffIds.size,
          unsubmittedCount: unsubmittedStaffs.length,
          unsubmittedStaffs: unsubmittedStaffs.map(staff => ({
            id: staff.id,
            staffId: staff.staffId,
          })),
        };
      }),
    sendUnsubmittedReminder: publicProcedure
      .mutation(async () => {
        const db = await getDb();
        if (!db) throw new TRPCError({ code: "INTERNAL_SERVER_ERROR" });
        
        // 今日の日付を取得（日本時間）
        const now = new Date();
        const jstOffset = 9 * 60 * 60 * 1000;
        const jstDate = new Date(now.getTime() + jstOffset);
        const todayString = jstDate.toISOString().split('T')[0];
        
        // 全スタッフを取得
        const allStaffs = await getAllStaffs();
        
        // 今日の日報を取得
        const todayReports = await getAllDailyReports();
        
        // 今日の日報を提出したスタッフIDのセット
        const submittedStaffIds = new Set(
          todayReports
            .filter(report => {
              const reportDate = report.reportDate instanceof Date 
                ? report.reportDate 
                : new Date(report.reportDate);
              const reportDateString = reportDate.toISOString().split('T')[0];
              return reportDateString === todayString;
            })
            .map(report => report.staffId)
        );
        
        // 未提出のスタッフをフィルタリング
        const unsubmittedStaffs = allStaffs.filter(
          staff => !submittedStaffIds.has(staff.id)
        );
        
        const result = {
          date: todayString,
          totalStaffs: allStaffs.length,
          submittedCount: submittedStaffIds.size,
          unsubmittedCount: unsubmittedStaffs.length,
          unsubmittedStaffs: unsubmittedStaffs.map(staff => ({
            id: staff.id,
            staffId: staff.staffId,
          })),
        };
        
        if (result.unsubmittedCount === 0) {
          return {
            success: true,
            message: "全スタッフが日報を提出済みです。",
            unsubmittedCount: 0,
          };
        }
        
        // 未提出スタッフの一覧を作成
        const staffList = result.unsubmittedStaffs
          .map(staff => `- ${staff.staffId}`)
          .join('\n');
        
        // 管理者に通知を送信
        const { notifyOwner } = await import("./_core/notification");
        const notificationSent = await notifyOwner({
          title: `日報未提出通知 (${result.date})`,
          content: `${result.unsubmittedCount}名のスタッフが日報を未提出です。\n\n未提出スタッフ：\n${staffList}`,
        });
        
        if (!notificationSent) {
          throw new TRPCError({ 
            code: "INTERNAL_SERVER_ERROR", 
            message: "通知の送信に失敗しました。" 
          });
        }
        
        return {
          success: true,
          message: `${result.unsubmittedCount}名の未提出スタッフに通知を送信しました。`,
          unsubmittedCount: result.unsubmittedCount,
          unsubmittedStaffs: result.unsubmittedStaffs,
        };
      }),
    contactAdmin: publicProcedure
      .input(z.object({ staffId: z.number(), message: z.string() }))
      .mutation(async ({ input }) => {
        const staff = await getStaffById(input.staffId);
        if (!staff) {
          throw new TRPCError({ code: "NOT_FOUND", message: "スタッフが見つかりません" });
        }
        
        // 管理者に通知を送信
        const { notifyOwner } = await import("./_core/notification");
        const notificationSent = await notifyOwner({
          title: `スタッフからの連絡`,
          content: `スタッフID: ${staff.staffId}\nメッセージ: ${input.message}`,
        });
        
        if (!notificationSent) {
          throw new TRPCError({ 
            code: "INTERNAL_SERVER_ERROR", 
            message: "通知の送信に失敗しました。" 
          });
        }
        
        return { success: true, message: "管理者に連絡しました。" };
      }),
  }),
});

export type AppRouter = typeof appRouter;
