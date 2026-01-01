# デモモード終了・実運用モード移行 - 進捗レポート

## 完了した作業

### 1. データベーススキーマの修正
- ✅ `staffs`テーブルの`userId`カラムをNULLABLEに変更
- ✅ `staffs`テーブルに`assignedAreaId`カラムを追加

### 2. server/routers.tsの修正
- ✅ `staff.add` mutationのinputスキーマから空行を削除
- ✅ `userId`をnullに設定（デモモードから実運用モードへの移行）

### 3. AdminHome.tsxの修正
- ✅ 銀行情報の分割処理を改善（全角スペース、半角スペース、「・」に対応）
  ```typescript
  const bankInfoParts = newStaffForm.bankInfo.split(/[・\s　]+/).filter(p => p.trim());
  ```

### 4. テスト環境の整備
- ✅ テスト用管理者アカウントを作成（testadmin / test123）
- ✅ スタッフ登録機能の統合テストを作成（server/staff.registration.test.ts）
- ✅ 既存のテスト34件がすべてパス

## 現在の問題

### データベーススキーマの不一致
Drizzle ORMのスキーマファイル（drizzle/schema.ts）とデータベースの実際のテーブル構造に差異があります。

**不足しているカラム:**
- `priceParcel` (宅配便単価)
- `pricePost` (ポスト投函単価)
- `priceSize160` (160サイズ単価)
- `priceSize170` (170サイズ単価)
- `priceSize180` (180サイズ単価)
- `priceSize200` (200サイズ単価)
- `priceCashOnDelivery` (代引き手数料)
- `monthlyLeaseAmount` (月額リース代)
- `royaltyRate` (ロイヤリティ率)

**原因:**
- 以前のデモモードでは異なるカラム名（`unitPrice`など）を使用していた可能性があります
- スキーマ変更時に`pnpm db:push`が正しく完了していませんでした

## 次のステップ

### 1. データベーススキーマの完全同期
既存のカラムを確認して、以下のいずれかの方法でスキーマを同期します：

**オプションA: 既存カラムをリネーム**
```sql
ALTER TABLE staffs RENAME COLUMN unitPrice TO priceParcel;
-- 他のカラムも同様にリネーム
```

**オプションB: 新規カラムを追加**
```sql
ALTER TABLE staffs ADD COLUMN priceParcel DECIMAL(10, 2) NULL;
-- 他のカラムも同様に追加
```

### 2. スタッフ登録機能のテスト
スキーマ同期後、以下のテストを実行します：
```bash
pnpm test staff.registration.test.ts
```

### 3. ブラウザUIでの動作確認
管理者ページからスタッフを登録して、実際にデータベースに保存されることを確認します。

## テスト用アカウント

### 管理者アカウント
- 管理者ID: `testadmin`
- パスワード: `test123`

### テスト用スタッフ情報
- スタッフID: `TEST001`
- 電話番号: `09011112222`
- 氏名: テストスタッフ
- 住所: 愛知県名古屋市中区
- 銀行情報: 大垣共立銀行 本店 1234567
- 入社日: 2026-01-01
- 出向先企業: テスト運送
- 宅配便単価: 150円
- ポスト投函単価: 100円
- 大型荷物単価: 200円
- 月額リース代: 30,000円
- ロイヤリティ: 5,000円

## 修正済みファイル

1. `drizzle/schema.ts` - staffsテーブルのuserIdをnullableに変更
2. `server/routers.ts` - staff.add mutationのinputスキーマを修正
3. `client/src/pages/AdminHome.tsx` - 銀行情報の分割処理を改善
4. `server/staff.registration.test.ts` - スタッフ登録機能の統合テストを追加

## 推奨事項

1. **データベースバックアップ**: 本番環境に移行する前に、必ずデータベースのバックアップを取得してください
2. **段階的な移行**: デモモードと実運用モードを並行して運用し、段階的に移行することを推奨します
3. **エラーログの監視**: 実運用開始後は、エラーログを定期的に確認してください
