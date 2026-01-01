import { getDb } from "./db";
import { adminAccounts } from "../drizzle/schema";
import { eq } from "drizzle-orm";
import bcrypt from "bcryptjs";

/**
 * Check if any admin account exists
 */
export async function hasAdminAccount(): Promise<boolean> {
  const db = await getDb();
  if (!db) throw new Error("Database not available");
  const admins = await db.select().from(adminAccounts).limit(1);
  return admins.length > 0;
}

/**
 * Create initial admin account
 */
export async function createAdminAccount(data: {
  adminId: string;
  password: string;
  name: string;
  email?: string;
}): Promise<{ success: boolean; error?: string }> {
  try {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    // Check if admin already exists
    const existing = await db
      .select()
      .from(adminAccounts)
      .where(eq(adminAccounts.adminId, data.adminId))
      .limit(1);

    if (existing.length > 0) {
      return { success: false, error: "この管理者IDは既に使用されています" };
    }

    // Hash password
    const passwordHash = await bcrypt.hash(data.password, 10);

    // Insert admin account
    await db.insert(adminAccounts).values({
      adminId: data.adminId,
      passwordHash,
      name: data.name,
      email: data.email || null,
      status: "active",
    });

    return { success: true };
  } catch (error) {
    console.error("Failed to create admin account:", error);
    return { success: false, error: "管理者アカウントの作成に失敗しました" };
  }
}

/**
 * Verify admin credentials
 */
export async function verifyAdminCredentials(
  adminId: string,
  password: string
): Promise<{ success: boolean; admin?: any; error?: string }> {
  try {
    const db = await getDb();
    if (!db) throw new Error("Database not available");

    const admins = await db
      .select()
      .from(adminAccounts)
      .where(eq(adminAccounts.adminId, adminId))
      .limit(1);

    if (admins.length === 0) {
      return { success: false, error: "管理者IDまたはパスワードが正しくありません" };
    }

    const admin = admins[0];

    if (admin.status !== "active") {
      return { success: false, error: "このアカウントは無効化されています" };
    }

    // Verify password
    const isValid = await bcrypt.compare(password, admin.passwordHash);

    if (!isValid) {
      return { success: false, error: "管理者IDまたはパスワードが正しくありません" };
    }

    return { success: true, admin };
  } catch (error) {
    console.error("Failed to verify admin credentials:", error);
    return { success: false, error: "認証に失敗しました" };
  }
}
