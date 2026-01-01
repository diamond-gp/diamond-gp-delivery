import mysql from 'mysql2/promise';
import * as dotenv from 'dotenv';

dotenv.config();

const DATABASE_URL = process.env.DATABASE_URL;

async function syncSchema() {
  console.log('データベーススキーマ同期を開始します...\n');
  
  const connection = await mysql.createConnection(DATABASE_URL);
  
  try {
    // staffsテーブルのカラムを確認
    console.log('1. staffsテーブルのカラムを確認中...');
    const [staffsColumns] = await connection.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS 
       WHERE TABLE_NAME = 'staffs' AND TABLE_SCHEMA = DATABASE() 
       ORDER BY ORDINAL_POSITION`
    );
    
    const staffsColumnNames = staffsColumns.map(row => row.COLUMN_NAME);
    console.log('既存のカラム:', staffsColumnNames.join(', '));
    
    // 不足しているカラムを追加
    const staffsRequiredColumns = [
      { name: 'priceParcel', type: 'DECIMAL(10, 2) NULL', after: 'assignedAreaId' },
      { name: 'pricePost', type: 'DECIMAL(10, 2) NULL', after: 'priceParcel' },
      { name: 'priceSize160', type: 'DECIMAL(10, 2) NULL', after: 'pricePost' },
      { name: 'priceSize170', type: 'DECIMAL(10, 2) NULL', after: 'priceSize160' },
      { name: 'priceSize180', type: 'DECIMAL(10, 2) NULL', after: 'priceSize170' },
      { name: 'priceSize200', type: 'DECIMAL(10, 2) NULL', after: 'priceSize180' },
      { name: 'priceCashOnDelivery', type: 'DECIMAL(10, 2) NULL', after: 'priceSize200' },
      { name: 'monthlyLeaseAmount', type: 'DECIMAL(10, 2) NULL', after: 'priceCashOnDelivery' },
      { name: 'royaltyRate', type: 'DECIMAL(5, 2) NULL', after: 'monthlyLeaseAmount' },
    ];
    
    for (const col of staffsRequiredColumns) {
      if (!staffsColumnNames.includes(col.name)) {
        console.log(`  → ${col.name}カラムを追加中...`);
        await connection.query(
          `ALTER TABLE staffs ADD COLUMN ${col.name} ${col.type} AFTER ${col.after}`
        );
        console.log(`  ✓ ${col.name}カラムを追加しました`);
      } else {
        console.log(`  ○ ${col.name}カラムは既に存在します`);
      }
    }
    
    // dailyReportsテーブルのカラムを確認
    console.log('\n2. dailyReportsテーブルのカラムを確認中...');
    const [dailyReportsColumns] = await connection.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS 
       WHERE TABLE_NAME = 'dailyReports' AND TABLE_SCHEMA = DATABASE() 
       ORDER BY ORDINAL_POSITION`
    );
    
    const dailyReportsColumnNames = dailyReportsColumns.map(row => row.COLUMN_NAME);
    console.log('既存のカラム:', dailyReportsColumnNames.join(', '));
    
    // 不足しているカラムを追加
    const dailyReportsRequiredColumns = [
      { name: 'assignedAreaId', type: 'INT NULL', after: 'reportDate' },
      { name: 'largeItem160', type: 'INT DEFAULT 0', after: 'postCount' },
      { name: 'largeItem170', type: 'INT DEFAULT 0', after: 'largeItem160' },
      { name: 'largeItem180', type: 'INT DEFAULT 0', after: 'largeItem170' },
      { name: 'largeItem200', type: 'INT DEFAULT 0', after: 'largeItem180' },
      { name: 'cashOnDelivery', type: 'INT DEFAULT 0', after: 'largeItem200' },
    ];
    
    for (const col of dailyReportsRequiredColumns) {
      if (!dailyReportsColumnNames.includes(col.name)) {
        console.log(`  → ${col.name}カラムを追加中...`);
        await connection.query(
          `ALTER TABLE dailyReports ADD COLUMN ${col.name} ${col.type} AFTER ${col.after}`
        );
        console.log(`  ✓ ${col.name}カラムを追加しました`);
      } else {
        console.log(`  ○ ${col.name}カラムは既に存在します`);
      }
    }
    
    // vehiclesテーブルのカラムを確認
    console.log('\n3. vehiclesテーブルのカラムを確認中...');
    const [vehiclesColumns] = await connection.query(
      `SELECT COLUMN_NAME FROM INFORMATION_SCHEMA.COLUMNS 
       WHERE TABLE_NAME = 'vehicles' AND TABLE_SCHEMA = DATABASE() 
       ORDER BY ORDINAL_POSITION`
    );
    
    const vehiclesColumnNames = vehiclesColumns.map(row => row.COLUMN_NAME);
    console.log('既存のカラム:', vehiclesColumnNames.join(', '));
    
    // 不足しているカラムを追加
    const vehiclesRequiredColumns = [
      { name: 'inspectionCertUrl', type: 'VARCHAR(500) NULL', after: 'oilChangeDueDate' },
      { name: 'insuranceCertUrl', type: 'VARCHAR(500) NULL', after: 'inspectionCertUrl' },
      { name: 'totalRepairCost', type: 'DECIMAL(12, 2) DEFAULT 0', after: 'insuranceCertUrl' },
      { name: 'repairCount', type: 'INT DEFAULT 0', after: 'totalRepairCost' },
      { name: 'assignedStaffId', type: 'INT NULL', after: 'repairCount' },
    ];
    
    for (const col of vehiclesRequiredColumns) {
      if (!vehiclesColumnNames.includes(col.name)) {
        console.log(`  → ${col.name}カラムを追加中...`);
        await connection.query(
          `ALTER TABLE vehicles ADD COLUMN ${col.name} ${col.type} AFTER ${col.after}`
        );
        console.log(`  ✓ ${col.name}カラムを追加しました`);
      } else {
        console.log(`  ○ ${col.name}カラムは既に存在します`);
      }
    }
    
    console.log('\n✅ データベーススキーマの同期が完了しました！');
    
  } catch (error) {
    console.error('❌ エラーが発生しました:', error.message);
    throw error;
  } finally {
    await connection.end();
  }
}

syncSchema().catch(console.error);
