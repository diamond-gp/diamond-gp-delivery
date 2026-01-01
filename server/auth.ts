import crypto from "crypto";
import bcrypt from "bcryptjs";
import { getAdminByAdminId, getStaffByUserId } from "./db";

/**
 * パスワードをハッシュ化する
 */
export function hashPassword(password: string): string {
  return crypto.createHash("sha256").update(password).digest("hex");
}

/**
 * パスワードを検証する
 */
export function verifyPassword(password: string, hash: string): boolean {
  return hashPassword(password) === hash;
}

/**
 * スタッフ認証（ID + 電話番号）
 */
export async function authenticateStaff(staffId: string, phoneNumber: string) {
  // This will be implemented with actual staff lookup
  // For now, return dummy data for demo purposes
  if (staffId === "admin123" && phoneNumber === "09012345678") {
    return {
      id: 1,
      staffId: "admin123",
      phoneNumber: "09012345678",
      name: "テストドライバー",
    };
  }
  return null;
}

/**
 * 管理者認証（ID + パスワード）
 */
export async function authenticateAdmin(adminId: string, password: string) {
  const admin = await getAdminByAdminId(adminId);
  if (!admin) return null;
  
  // Use bcrypt to verify password
  const isValid = await bcrypt.compare(password, admin.passwordHash);
  if (!isValid) {
    return null;
  }
  
  return admin;
}

/**
 * セッションデータの作成
 */
export function createSessionData(type: "staff" | "admin", data: any) {
  return {
    type,
    data,
    timestamp: Date.now(),
  };
}

/**
 * QRコード用データの生成
 */
export function generateQRCodeData(referralId: number): string {
  return `https://diamond-gp.example.com/admin/referral/${referralId}`;
}
