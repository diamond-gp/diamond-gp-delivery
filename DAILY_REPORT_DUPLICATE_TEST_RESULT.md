# 日報重複提出問題のテスト結果

## テスト日時
2026年1月5日

## 問題の再現

### テスト手順
1. **1回目の日報提出**: 171件を提出
   - 統計: 今週171件、今月171件 ✅
   
2. **2回目の日報提出**: 200件を提出（同じ日に再度提出）
   - 統計: 今週371件、今月371件 ❌

### 期待される動作
- 同じスタッフが同じ日に2回目の日報を提出した場合、既存の日報を**更新（UPDATE）**する
- 統計は200件（最新の値）になるべき

### 実際の動作
- 統計が371件（171 + 200）になっている
- これは、2回目の提出が**新規作成（INSERT）**として処理されていることを示す

## 問題の原因

`server/routers.ts`の`dailyReport.create` mutationを確認したところ、以下のロジックが実装されています：

```typescript
const existingReport = await getDailyReportByStaffAndDate(ctx.user.id, today);

if (existingReport) {
  // 既存の日報を更新
  await db.update(dailyReports)
    .set({ ...input, updatedAt: new Date() })
    .where(eq(dailyReports.id, existingReport.id));
} else {
  // 新規作成
  await db.insert(dailyReports).values({ ...input });
}
```

このロジックは正しいですが、実際には重複が発生しています。

## 可能性のある原因

1. **`getDailyReportByStaffAndDate`の実装に問題がある**
   - 日付の比較ロジックが正しく動作していない可能性
   - タイムゾーンの問題

2. **トランザクションの問題**
   - 同時に2回提出した場合、両方とも「既存の日報なし」と判定される可能性

3. **日付の形式の問題**
   - `today`の形式が`YYYY-MM-DD`ではない可能性

## 修正提案

### 1. `getDailyReportByStaffAndDate`の実装を確認

```typescript
// server/db.tsを確認して、日付比較ロジックを修正
export async function getDailyReportByStaffAndDate(staffId: number, date: string) {
  const reports = await db
    .select()
    .from(dailyReports)
    .where(
      and(
        eq(dailyReports.staffId, staffId),
        eq(dailyReports.date, date) // 日付の形式を確認
      )
    );
  return reports[0];
}
```

### 2. ユニーク制約を追加

`drizzle/schema.ts`で`dailyReports`テーブルに`staffId`と`date`の複合ユニーク制約を追加：

```typescript
export const dailyReports = sqliteTable('daily_reports', {
  // ... 既存のカラム
}, (table) => ({
  uniqueStaffDate: unique().on(table.staffId, table.date)
}));
```

これにより、データベースレベルで重複を防止できます。

## 次のステップ

1. `server/db.ts`の`getDailyReportByStaffAndDate`を確認
2. 日付の形式を統一（`YYYY-MM-DD`）
3. ユニーク制約を追加してデータベースレベルで重複を防止
4. 再テストして371件が200件に修正されることを確認
