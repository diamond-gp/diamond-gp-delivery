import Database from 'better-sqlite3';
import fs from 'fs/promises';
import path from 'path';

/**
 * Import data from manus-export.json into SQLite database
 */
async function importReports(jsonPath) {
  console.log('[Manus Import] Starting import...');

  try {
    // Read JSON file
    const fullPath = path.isAbsolute(jsonPath) ? jsonPath : path.join(process.cwd(), jsonPath);
    const jsonContent = await fs.readFile(fullPath, 'utf-8');
    const data = JSON.parse(jsonContent);

    console.log(`[Manus Import] Loaded data from: ${fullPath}`);
    console.log(`[Manus Import] Found ${data.staffs?.length || 0} staffs`);
    console.log(`[Manus Import] Found ${data.dailyReports?.length || 0} daily reports`);

    // Connect to database
    const dbPath = process.env.SQLITE_FILE || path.join(process.cwd(), 'dev.db');
    const db = new Database(dbPath);
    db.pragma('foreign_keys = ON');

    // Start transaction
    const transaction = db.transaction(() => {
      // Upsert staffs
      const upsertStaff = db.prepare(`
        INSERT INTO staffs (
          staffId, phoneNumber, address, bankName, bankBranch, accountType,
          accountNumber, accountHolder, joinDate, dispatchCompany, assignedAreaId,
          priceParcel, pricePost, priceSize160, priceSize170, priceSize180,
          priceSize200, priceCashOnDelivery, monthlyLeaseAmount, royaltyRate,
          profileImageUrl, status
        ) VALUES (
          @staffId, @phoneNumber, @address, @bankName, @bankBranch, @accountType,
          @accountNumber, @accountHolder, @joinDate, @dispatchCompany, @assignedAreaId,
          @priceParcel, @pricePost, @priceSize160, @priceSize170, @priceSize180,
          @priceSize200, @priceCashOnDelivery, @monthlyLeaseAmount, @royaltyRate,
          @profileImageUrl, @status
        )
        ON CONFLICT(staffId) DO UPDATE SET
          phoneNumber = excluded.phoneNumber,
          address = excluded.address,
          bankName = excluded.bankName,
          bankBranch = excluded.bankBranch,
          accountType = excluded.accountType,
          accountNumber = excluded.accountNumber,
          accountHolder = excluded.accountHolder,
          joinDate = excluded.joinDate,
          dispatchCompany = excluded.dispatchCompany,
          assignedAreaId = excluded.assignedAreaId,
          priceParcel = excluded.priceParcel,
          pricePost = excluded.pricePost,
          priceSize160 = excluded.priceSize160,
          priceSize170 = excluded.priceSize170,
          priceSize180 = excluded.priceSize180,
          priceSize200 = excluded.priceSize200,
          priceCashOnDelivery = excluded.priceCashOnDelivery,
          monthlyLeaseAmount = excluded.monthlyLeaseAmount,
          royaltyRate = excluded.royaltyRate,
          profileImageUrl = excluded.profileImageUrl,
          status = excluded.status,
          updatedAt = CURRENT_TIMESTAMP
      `);

      let staffCount = 0;
      if (data.staffs && Array.isArray(data.staffs)) {
        for (const staff of data.staffs) {
          try {
            upsertStaff.run({
              staffId: staff.staffId || '',
              phoneNumber: staff.phoneNumber || '',
              address: staff.address || null,
              bankName: staff.bankName || null,
              bankBranch: staff.bankBranch || null,
              accountType: staff.accountType || null,
              accountNumber: staff.accountNumber || null,
              accountHolder: staff.accountHolder || null,
              joinDate: staff.joinDate || null,
              dispatchCompany: staff.dispatchCompany || null,
              assignedAreaId: staff.assignedAreaId || null,
              priceParcel: staff.priceParcel || null,
              pricePost: staff.pricePost || null,
              priceSize160: staff.priceSize160 || null,
              priceSize170: staff.priceSize170 || null,
              priceSize180: staff.priceSize180 || null,
              priceSize200: staff.priceSize200 || null,
              priceCashOnDelivery: staff.priceCashOnDelivery || null,
              monthlyLeaseAmount: staff.monthlyLeaseAmount || null,
              royaltyRate: staff.royaltyRate || null,
              profileImageUrl: staff.profileImageUrl || null,
              status: staff.status || 'active',
            });
            staffCount++;
          } catch (error) {
            console.error(`[Manus Import] Error importing staff ${staff.staffId}:`, error.message);
          }
        }
      }

      // Get staff ID mapping (staffId -> internal id)
      const getStaffInternalId = db.prepare('SELECT id FROM staffs WHERE staffId = ?');

      // Upsert daily reports
      const upsertReport = db.prepare(`
        INSERT INTO daily_reports (
          staffId, reportDate, assignedAreaId, assignedArea,
          parcelCount, postCount, largeItem160, largeItem170,
          largeItem180, largeItem200, cashOnDelivery, totalDeliveries,
          observations, troubleReport, nextDaySchedule,
          settlementImageUrl, settlementImageKey, otherNotes, status
        ) VALUES (
          @staffId, @reportDate, @assignedAreaId, @assignedArea,
          @parcelCount, @postCount, @largeItem160, @largeItem170,
          @largeItem180, @largeItem200, @cashOnDelivery, @totalDeliveries,
          @observations, @troubleReport, @nextDaySchedule,
          @settlementImageUrl, @settlementImageKey, @otherNotes, @status
        )
        ON CONFLICT(staffId, reportDate) DO UPDATE SET
          assignedAreaId = excluded.assignedAreaId,
          assignedArea = excluded.assignedArea,
          parcelCount = excluded.parcelCount,
          postCount = excluded.postCount,
          largeItem160 = excluded.largeItem160,
          largeItem170 = excluded.largeItem170,
          largeItem180 = excluded.largeItem180,
          largeItem200 = excluded.largeItem200,
          cashOnDelivery = excluded.cashOnDelivery,
          totalDeliveries = excluded.totalDeliveries,
          observations = excluded.observations,
          troubleReport = excluded.troubleReport,
          nextDaySchedule = excluded.nextDaySchedule,
          settlementImageUrl = excluded.settlementImageUrl,
          settlementImageKey = excluded.settlementImageKey,
          otherNotes = excluded.otherNotes,
          status = excluded.status,
          updatedAt = CURRENT_TIMESTAMP
      `);

      let reportCount = 0;
      if (data.dailyReports && Array.isArray(data.dailyReports)) {
        for (const report of data.dailyReports) {
          try {
            // Get internal staff ID
            const staffRow = getStaffInternalId.get(report.staffId);
            if (!staffRow) {
              console.error(`[Manus Import] Staff not found for report: ${report.staffId}`);
              continue;
            }

            upsertReport.run({
              staffId: staffRow.id,
              reportDate: report.reportDate || new Date().toISOString().split('T')[0],
              assignedAreaId: report.assignedAreaId || null,
              assignedArea: report.assignedArea || '',
              parcelCount: report.parcelCount || 0,
              postCount: report.postCount || 0,
              largeItem160: report.largeItem160 || 0,
              largeItem170: report.largeItem170 || 0,
              largeItem180: report.largeItem180 || 0,
              largeItem200: report.largeItem200 || 0,
              cashOnDelivery: report.cashOnDelivery || 0,
              totalDeliveries: report.totalDeliveries || 0,
              observations: report.observations || null,
              troubleReport: report.troubleReport || null,
              nextDaySchedule: report.nextDaySchedule || null,
              settlementImageUrl: report.settlementImageUrl || null,
              settlementImageKey: report.settlementImageKey || null,
              otherNotes: report.otherNotes || null,
              status: report.status || 'draft',
            });
            reportCount++;
          } catch (error) {
            console.error(`[Manus Import] Error importing report:`, error.message);
          }
        }
      }

      console.log(`[Manus Import] ✓ Imported ${staffCount} staffs`);
      console.log(`[Manus Import] ✓ Imported ${reportCount} daily reports`);
    });

    // Execute transaction
    transaction();

    db.close();
    console.log('[Manus Import] Import complete!');
  } catch (error) {
    console.error('[Manus Import] Import failed:', error);
    process.exit(1);
  }
}

// Get JSON path from command line argument
const jsonPath = process.argv[2] || 'data/manus-export.json';
importReports(jsonPath);
