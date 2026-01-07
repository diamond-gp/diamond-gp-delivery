import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Get database path from env or use default
const dbPath = process.env.SQLITE_FILE || path.join(process.cwd(), 'dev.db');

console.log(`[DB Init] Creating/updating database at: ${dbPath}`);

const db = new Database(dbPath);

// Enable foreign keys
db.pragma('foreign_keys = ON');

try {
  // Create staffs table
  db.exec(`
    CREATE TABLE IF NOT EXISTS staffs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      userId INTEGER,
      staffId TEXT NOT NULL UNIQUE,
      phoneNumber TEXT NOT NULL,
      address TEXT,
      bankName TEXT,
      bankBranch TEXT,
      accountType TEXT,
      accountNumber TEXT,
      accountHolder TEXT,
      joinDate TEXT,
      dispatchCompany TEXT,
      assignedAreaId INTEGER,
      priceParcel REAL,
      pricePost REAL,
      priceSize160 REAL,
      priceSize170 REAL,
      priceSize180 REAL,
      priceSize200 REAL,
      priceCashOnDelivery REAL,
      monthlyLeaseAmount REAL,
      royaltyRate REAL,
      referrerId INTEGER,
      assignedVehicleId INTEGER,
      profileImageUrl TEXT,
      status TEXT DEFAULT 'active' CHECK(status IN ('active', 'inactive', 'suspended')),
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP
    )
  `);

  // Create daily_reports table
  db.exec(`
    CREATE TABLE IF NOT EXISTS daily_reports (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      staffId INTEGER NOT NULL,
      reportDate TEXT NOT NULL,
      assignedAreaId INTEGER,
      assignedArea TEXT NOT NULL,
      parcelCount INTEGER DEFAULT 0,
      postCount INTEGER DEFAULT 0,
      largeItem160 INTEGER DEFAULT 0,
      largeItem170 INTEGER DEFAULT 0,
      largeItem180 INTEGER DEFAULT 0,
      largeItem200 INTEGER DEFAULT 0,
      cashOnDelivery INTEGER DEFAULT 0,
      totalDeliveries INTEGER DEFAULT 0,
      observations TEXT,
      troubleReport TEXT,
      nextDaySchedule TEXT,
      settlementImageUrl TEXT,
      settlementImageKey TEXT,
      otherNotes TEXT,
      status TEXT DEFAULT 'draft' CHECK(status IN ('draft', 'submitted', 'confirmed')),
      createdAt TEXT DEFAULT CURRENT_TIMESTAMP,
      updatedAt TEXT DEFAULT CURRENT_TIMESTAMP,
      FOREIGN KEY (staffId) REFERENCES staffs(id),
      UNIQUE(staffId, reportDate)
    )
  `);

  // Create index for better query performance
  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_daily_reports_staff_date 
    ON daily_reports(staffId, reportDate DESC)
  `);

  db.exec(`
    CREATE INDEX IF NOT EXISTS idx_daily_reports_date 
    ON daily_reports(reportDate DESC)
  `);

  console.log('[DB Init] ✓ Tables created successfully');
  console.log('[DB Init] ✓ Indexes created successfully');
  console.log('[DB Init] Database initialization complete!');
} catch (error) {
  console.error('[DB Init] Error initializing database:', error);
  process.exit(1);
} finally {
  db.close();
}
