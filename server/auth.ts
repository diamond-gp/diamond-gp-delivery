import crypto from "crypto";
import bcrypt from "bcryptjs";
import { getAdminByAdminId, getStaffByUserId, getStaffByStaffIdAndPhone } from "./db";

/**
 * パスワードをハッシュ化する
 */
export async function hashPassword(password: string): Promise<string> {
  return await bcrypt.hash(password, 10);
}

/**
 * パスワードを検証する
 */
export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  return await bcrypt.compare(password, hash);
}

/**
 * スタッフ認証（ID + 電話番号）
 */
export async function authenticateStaff(staffId: string, phoneNumber: string) {
  console.log('[authenticateStaff] Attempting to authenticate staff:', staffId, phoneNumber);
  const staff = await getStaffByStaffIdAndPhone(staffId, phoneNumber);
  
  if (!staff) {
    console.log('[authenticateStaff] Staff not found or phone number mismatch');
    return null;
  }
  
  // Note: We don't check status here to allow login regardless of work status
  // Status check should be done when submitting daily reports or performing work-related actions
  
  console.log('[authenticateStaff] Authentication successful for staff:', staff.id);
  return staff;
}

/**
 * 管理者認証（ID + パスワード）
 */
export async function authenticateAdmin(adminId: string, password: string) {
  console.log('[authenticateAdmin] Attempting to authenticate admin:', adminId);
  const admin = await getAdminByAdminId(adminId);
  if (!admin) {
    console.log('[authenticateAdmin] Admin not found:', adminId);
    return null;
  }
  
  console.log('[authenticateAdmin] Admin found, verifying password...');
  // Use bcrypt to verify password
  const isValid = await bcrypt.compare(password, admin.passwordHash);
  if (!isValid) {
    console.log('[authenticateAdmin] Password verification failed');
    return null;
  }
  
  console.log('[authenticateAdmin] Authentication successful');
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
