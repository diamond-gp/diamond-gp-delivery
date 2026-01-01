import { drizzle } from 'drizzle-orm/mysql2';
import mysql from 'mysql2/promise';
import { dailyReports } from './drizzle/schema.ts';
import { desc } from 'drizzle-orm';

const pool = mysql.createPool(process.env.DATABASE_URL);
const db = drizzle(pool);

const reports = await db.select().from(dailyReports).orderBy(desc(dailyReports.reportDate));
console.log('Daily Reports:', JSON.stringify(reports, null, 2));

await pool.end();
