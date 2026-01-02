import cron from 'node-cron';
import { getAllStaffs, getAllDailyReports } from './db';
import { notifyOwner } from './_core/notification';

/**
 * Initialize cron jobs for automated tasks
 */
export function initializeCronJobs() {
  // 毎日18:00（日本時間）に日報未提出リマインダーを送信
  // Cron expression: 秒 分 時 日 月 曜日
  // 日本時間18:00 = UTC 09:00
  cron.schedule('0 0 9 * * *', async () => {
    console.log('[Cron] Running daily report reminder check at', new Date().toISOString());
    
    try {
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
      
      if (unsubmittedStaffs.length === 0) {
        console.log('[Cron] All staffs have submitted their daily reports');
        return;
      }
      
      // 未提出スタッフの一覧を作成
      const staffList = unsubmittedStaffs
        .map(staff => `- ${staff.staffId}`)
        .join('\n');
      
      // 管理者に通知を送信
      const notificationSent = await notifyOwner({
        title: `日報未提出通知 (${todayString})`,
        content: `${unsubmittedStaffs.length}名のスタッフが日報を未提出です。\n\n未提出スタッフ：\n${staffList}`,
      });
      
      if (notificationSent) {
        console.log(`[Cron] Reminder sent successfully: ${unsubmittedStaffs.length} unsubmitted staffs`);
      } else {
        console.error('[Cron] Failed to send notification');
      }
    } catch (error) {
      console.error('[Cron] Failed to send reminder:', error);
    }
  }, {
    timezone: 'UTC'
  });

  console.log('[Cron] Daily report reminder scheduled for 18:00 JST (09:00 UTC)');
}
