import Database from 'better-sqlite3';
import path from 'path';
import { fileURLToPath } from 'url';

let _sqliteDb: Database.Database | null = null;

/**
 * Get or create SQLite database instance for development.
 * Uses SQLITE_FILE environment variable or defaults to dev.db in project root.
 */
export function getSqliteDb(): Database.Database {
  if (!_sqliteDb) {
    const sqliteFile = process.env.SQLITE_FILE || path.join(process.cwd(), 'dev.db');
    console.log(`[SQLite] Connecting to database: ${sqliteFile}`);
    _sqliteDb = new Database(sqliteFile);
    // Enable foreign keys
    _sqliteDb.pragma('foreign_keys = ON');
  }
  return _sqliteDb;
}

/**
 * Close the SQLite database connection
 */
export function closeSqliteDb(): void {
  if (_sqliteDb) {
    _sqliteDb.close();
    _sqliteDb = null;
  }
}
