#!/bin/bash

echo "=== 出勤キャンセル機能のテスト ==="
echo ""
echo "手動でブラウザ操作を実行してください:"
echo ""
echo "1. 出勤 → キャンセル (1回目)"
echo "2. 出勤 → キャンセル (2回目)"
echo "3. 出勤 → 「管理者へ連絡」ボタンが表示されることを確認"
echo ""
echo "データベースの状態を確認中..."
echo ""

# データベースの状態を確認
echo "SELECT ar.id, ar.checkInTime, ar.cancelCount FROM attendanceRecords ar JOIN staffs s ON ar.staffId = s.id WHERE s.staffId = 'TEST001' ORDER BY ar.id DESC LIMIT 5;" | mysql -h $DATABASE_HOST -u $DATABASE_USER -p$DATABASE_PASSWORD $DATABASE_NAME 2>/dev/null || echo "データベース接続エラー"
