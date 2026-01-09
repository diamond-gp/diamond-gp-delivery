# Diamond GP on Delivery - 詳細技術仕様書

## 目次
1. [システムアーキテクチャ](#システムアーキテクチャ)
2. [データフロー詳細](#データフロー詳細)
3. [リアルタイム連動の仕組み](#リアルタイム連動の仕組み)
4. [tRPC API仕様](#trpc-api仕様)
5. [画面遷移とルーティング](#画面遷移とルーティング)
6. [編集画面の詳細仕様](#編集画面の詳細仕様)
7. [グラフ連動の詳細](#グラフ連動の詳細)
8. [状態管理とキャッシュ戦略](#状態管理とキャッシュ戦略)
9. [ファイルアップロードの仕組み](#ファイルアップロードの仕組み)
10. [通知システムの実装詳細](#通知システムの実装詳細)
11. [認証フローの詳細](#認証フローの詳細)
12. [データベーススキーマ詳細](#データベーススキーマ詳細)
13. [エラーハンドリング](#エラーハンドリング)
14. [パフォーマンス最適化](#パフォーマンス最適化)

---

## 1. システムアーキテクチャ

### 全体構成

```
┌─────────────────────────────────────────────────────────────┐
│                      クライアント層                           │
│  ┌──────────────┐              ┌──────────────┐            │
│  │ スタッフページ │              │ 管理者ページ  │            │
│  │ (React 19)   │              │ (React 19)   │            │
│  └──────┬───────┘              └──────┬───────┘            │
│         │                              │                    │
│         └──────────────┬───────────────┘                    │
│                        │                                    │
│                   tRPC Client                               │
│                   (useQuery/useMutation)                    │
└────────────────────────┼───────────────────────────────────┘
                         │ HTTP/JSON
                         │ /api/trpc/*
┌────────────────────────┼───────────────────────────────────┐
│                   サーバー層                                 │
│                        │                                    │
│                   tRPC Server                               │
│                   (Express 4)                               │
│                        │                                    │
│         ┌──────────────┼──────────────┐                    │
│         │              │              │                    │
│    ┌────▼────┐   ┌────▼────┐   ┌────▼────┐               │
│    │ Public  │   │Protected│   │  Admin  │               │
│    │Procedure│   │Procedure│   │Procedure│               │
│    └────┬────┘   └────┬────┘   └────┬────┘               │
│         │              │              │                    │
│         └──────────────┼──────────────┘                    │
│                        │                                    │
│                   DB Helpers                                │
│                   (server/db.ts)                            │
│                        │                                    │
└────────────────────────┼───────────────────────────────────┘
                         │
┌────────────────────────┼───────────────────────────────────┐
│                   データ層                                   │
│                        │                                    │
│                   Drizzle ORM                               │
│                        │                                    │
│                   MySQL/TiDB                                │
│                        │                                    │
│    ┌───────┬──────┬───┴───┬──────┬──────┬──────┐         │
│    │staffs │daily │vehicles│attend│areas │admins│         │
│    │       │Reports│        │ance  │      │      │         │
│    └───────┴──────┴────────┴──────┴──────┴──────┘         │
└─────────────────────────────────────────────────────────────┘

┌─────────────────────────────────────────────────────────────┐
│                   外部サービス層                             │
│                                                             │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐    │
│  │ S3 Storage   │  │ Notification │  │   node-cron  │    │
│  │ (画像保存)    │  │   Service    │  │  (定期実行)   │    │
│  └──────────────┘  └──────────────┘  └──────────────┘    │
└─────────────────────────────────────────────────────────────┘
```

### 技術スタック詳細

**フロントエンド**:
- React 19（UI構築）
- Tailwind CSS 4（スタイリング）
- Recharts（グラフ描画）
- Wouter（ルーティング）
- tRPC Client（API通信）
- html2canvas（スクリーンショット）

**バックエンド**:
- Express 4（HTTPサーバー）
- tRPC 11（型安全なAPI）
- Drizzle ORM（データベースORM）
- bcryptjs（パスワードハッシュ化）
- node-cron（定期実行）
- superjson（Date型のシリアライズ）

**データベース**:
- MySQL/TiDB（リレーショナルデータベース）

**インフラ**:
- Manus Platform（ホスティング）
- S3互換ストレージ（ファイル保存）
- Manus Notification API（プッシュ通知）

---

## 2. データフロー詳細

### スタッフが日報を提出した際のデータフロー

```
┌─────────────────────────────────────────────────────────────┐
│ 1. スタッフページ: 日報提出フォーム                          │
│    - ユーザーが配達件数を入力                                │
│    - 「日報を提出する」ボタンをクリック                       │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. tRPC Client: submitDailyReport.useMutation()             │
│    - フォームデータを収集                                     │
│    - 画像をS3にアップロード（storagePut）                     │
│    - mutate({ staffId, reportDate, ... })を実行             │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP POST /api/trpc/dailyReport.submit
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. tRPC Server: dailyReport.submit (protectedProcedure)    │
│    - リクエストを受信                                         │
│    - ctx.userからスタッフ情報を取得                           │
│    - 入力値をzodスキーマでバリデーション                       │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 4. DB Helper: getDailyReportByStaffAndDate()               │
│    - 同じ日付の日報が既に存在するかチェック                   │
│    - 存在する場合: 既存の日報IDを取得                         │
│    - 存在しない場合: null                                    │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 5. DB Helper: upsertDailyReport()                          │
│    - 既存の日報がある場合: UPDATE（日報を更新）              │
│    - 既存の日報がない場合: INSERT（新規作成）                │
│    - トランザクション内で実行                                 │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 6. Notification Service: notifyOwner()                     │
│    - 管理者に通知を送信                                       │
│    - タイトル: "(日付/時刻) :〔スタッフ名〕さんが日報を提出" │
│    - 内容: "配達数: XX件\n報告日: YYYY-MM-DD"               │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 7. tRPC Server: レスポンスを返す                             │
│    - { success: true, reportId: XXX }                       │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP 200 OK
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 8. tRPC Client: onSuccess コールバック                       │
│    - トースト通知: "日報を提出しました"                       │
│    - キャッシュを無効化（invalidate）:                        │
│      * dailyReport.getByStaffId                             │
│      * dailyReport.getAll                                   │
│      * dailyReport.getTodayStats                            │
│      * dailyReport.getWeeklyStats                           │
│      * dailyReport.getMonthlyStats                          │
│    - 日報提出完了画面に遷移                                   │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 9. 自動再取得（Refetch）                                     │
│    - スタッフページ: 本日の実績が即座に更新                   │
│    - 管理者ページ: 日報一覧が即座に更新                       │
│    - グラフ: 配達数推移が即座に更新                           │
│    ※ refetchInterval: 5000ms で5秒ごとに自動更新            │
└─────────────────────────────────────────────────────────────┘
```

### 管理者が日報を削除した際のデータフロー

```
┌─────────────────────────────────────────────────────────────┐
│ 1. 管理者ページ: 日報一覧                                     │
│    - 「削除」ボタンをクリック                                 │
│    - 確認ダイアログ: "この日報を削除しますか？"               │
│    - 「削除」ボタンをクリック                                 │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. tRPC Client: deleteDailyReport.useMutation()            │
│    - mutate({ reportId: XXX })を実行                        │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP POST /api/trpc/dailyReport.delete
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. tRPC Server: dailyReport.delete (protectedProcedure)    │
│    - リクエストを受信                                         │
│    - ctx.userが管理者かチェック（role === 'admin'）          │
│    - 入力値をzodスキーマでバリデーション                       │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 4. DB Helper: deleteDailyReportById()                      │
│    - DELETE FROM dailyReports WHERE id = ?                  │
│    - トランザクション内で実行                                 │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 5. tRPC Server: レスポンスを返す                             │
│    - { success: true }                                      │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP 200 OK
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 6. tRPC Client: onSuccess コールバック                       │
│    - トースト通知: "日報を削除しました"                       │
│    - キャッシュを無効化（invalidate）:                        │
│      * dailyReport.getAll                                   │
│      * dailyReport.getTodayStats                            │
│      * dailyReport.getWeeklyStats                           │
│      * dailyReport.getMonthlyStats                          │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 7. 自動再取得（Refetch）                                     │
│    - 管理者ページ: 日報一覧から削除された日報が消える         │
│    - グラフ: 配達数推移が即座に更新                           │
│    - スタッフページ: 該当スタッフの実績が即座に更新           │
└─────────────────────────────────────────────────────────────┘
```

---

## 3. リアルタイム連動の仕組み

### tRPC Queryの自動更新メカニズム

**refetchInterval（ポーリング方式）**:
- 全てのクエリに `refetchInterval: 5000` を設定
- 5秒ごとにバックグラウンドで自動的にデータを再取得
- ユーザーが画面を見ている間、常に最新のデータを表示

**invalidate（手動無効化）**:
- データ変更後に関連するクエリを無効化
- 無効化されたクエリは即座に再取得される
- 例: 日報提出後に `dailyReport.*` を全て無効化

### スタッフページと管理者ページの連動

#### シナリオ1: スタッフが日報を提出

```
時刻: 10:00:00
┌─────────────────────┐          ┌─────────────────────┐
│  スタッフページ      │          │  管理者ページ        │
│  (スタッフA)        │          │  (管理者)           │
└─────────────────────┘          └─────────────────────┘
         │                                  │
         │ 日報提出ボタンをクリック          │
         ▼                                  │
    mutate()実行                            │
         │                                  │
         ▼                                  │
    サーバーに送信                          │
         │                                  │
         ▼                                  │
    DB更新（INSERT/UPDATE）                 │
         │                                  │
         ▼                                  │
    通知送信（管理者宛）                    │
         │                                  │
         ▼                                  ▼
    レスポンス受信                    通知を受信（ブラウザ通知）
         │                                  │
         ▼                                  │
    onSuccess実行                           │
    - invalidate()                          │
    - トースト表示                          │
         │                                  │
         ▼                                  ▼
    自動再取得（即座）              自動再取得（5秒以内）
         │                                  │
         ▼                                  ▼
    本日の実績が更新される          日報一覧に新しい日報が表示
    グラフが更新される              グラフが更新される
```

#### シナリオ2: 管理者が日報を削除

```
時刻: 11:00:00
┌─────────────────────┐          ┌─────────────────────┐
│  スタッフページ      │          │  管理者ページ        │
│  (スタッフA)        │          │  (管理者)           │
└─────────────────────┘          └─────────────────────┘
         │                                  │
         │                                  │ 削除ボタンをクリック
         │                                  ▼
         │                             mutate()実行
         │                                  │
         │                                  ▼
         │                             サーバーに送信
         │                                  │
         │                                  ▼
         │                             DB更新（DELETE）
         │                                  │
         │                                  ▼
         │                             レスポンス受信
         │                                  │
         │                                  ▼
         │                             onSuccess実行
         │                             - invalidate()
         │                             - トースト表示
         │                                  │
         ▼                                  ▼
    自動再取得（5秒以内）            自動再取得（即座）
         │                                  │
         ▼                                  ▼
    本日の実績が更新される          日報一覧から削除された日報が消える
    グラフが更新される              グラフが更新される
```

### invalidateの詳細

**invalidate対象の決定ロジック**:

```typescript
// 日報提出時
await utils.dailyReport.getByStaffId.invalidate();
await utils.dailyReport.getAll.invalidate();
await utils.dailyReport.getTodayStats.invalidate();
await utils.dailyReport.getWeeklyStats.invalidate();
await utils.dailyReport.getMonthlyStats.invalidate();
await utils.dailyReport.getRecentReports.invalidate();

// 出勤時
await utils.attendance.getTodayAttendance.invalidate();
await utils.attendance.getByStaffId.invalidate();
await utils.staff.getActiveStaffs.invalidate();

// スタッフ情報更新時
await utils.staff.getById.invalidate({ id: staffId });
await utils.staff.getAll.invalidate();
await utils.vehicle.getAll.invalidate(); // 割当車両が変更された場合

// 車両情報更新時
await utils.vehicle.getById.invalidate({ id: vehicleId });
await utils.vehicle.getAll.invalidate();
await utils.staff.getAll.invalidate(); // 割当スタッフが変更された場合
```

---

## 4. tRPC API仕様

### 認証関連

#### `auth.loginStaff`
- **タイプ**: publicProcedure
- **メソッド**: POST
- **入力**:
  ```typescript
  {
    staffId: string;      // スタッフID
    phoneNumber: string;  // 電話番号（ハイフンなし）
  }
  ```
- **出力**:
  ```typescript
  {
    success: boolean;
    user: {
      id: string;
      staffId: string;
      name: string;
      role: 'user';
    };
    token: string;  // JWTトークン
  }
  ```
- **エラー**:
  - `UNAUTHORIZED`: スタッフIDまたは電話番号が一致しない

#### `auth.loginAdmin`
- **タイプ**: publicProcedure
- **メソッド**: POST
- **入力**:
  ```typescript
  {
    adminId: string;   // 管理者ID
    password: string;  // パスワード
  }
  ```
- **出力**:
  ```typescript
  {
    success: boolean;
    user: {
      id: string;
      adminId: string;
      role: 'admin';
    };
    token: string;  // JWTトークン
  }
  ```
- **エラー**:
  - `UNAUTHORIZED`: 管理者IDまたはパスワードが一致しない

#### `auth.me`
- **タイプ**: publicProcedure
- **メソッド**: GET
- **入力**: なし
- **出力**:
  ```typescript
  {
    user: {
      id: string;
      staffId?: string;
      adminId?: string;
      name?: string;
      role: 'user' | 'admin';
    } | null;
  }
  ```

#### `auth.logout`
- **タイプ**: protectedProcedure
- **メソッド**: POST
- **入力**: なし
- **出力**:
  ```typescript
  {
    success: boolean;
  }
  ```

### 日報関連

#### `dailyReport.submit`
- **タイプ**: protectedProcedure
- **メソッド**: POST
- **入力**:
  ```typescript
  {
    staffId: string;
    reportDate: string;           // YYYY-MM-DD
    assignedAreaId: number;
    parcelCount: number;
    postCount: number;
    largeItem160: number;
    largeItem170: number;
    largeItem180: number;
    largeItem200: number;
    largeItem210: number;
    cashOnDelivery: number;
    troubleReport: string;
    tomorrowSchedule: string;     // "出勤予定" | "休み" | "未定"
    settlementImageUrl?: string;  // S3 URL
    otherNotes?: string;
  }
  ```
- **出力**:
  ```typescript
  {
    success: boolean;
    reportId: number;
    isUpdate: boolean;  // true: 更新, false: 新規作成
  }
  ```
- **処理フロー**:
  1. 同じ日付の日報が既に存在するかチェック
  2. 存在する場合: UPDATE（既存の日報を更新）
  3. 存在しない場合: INSERT（新規作成）
  4. 管理者に通知を送信
- **エラー**:
  - `BAD_REQUEST`: 入力値が不正
  - `INTERNAL_SERVER_ERROR`: DB更新失敗

#### `dailyReport.getByStaffId`
- **タイプ**: protectedProcedure
- **メソッド**: GET
- **入力**:
  ```typescript
  {
    staffId: string;
    startDate?: string;  // YYYY-MM-DD
    endDate?: string;    // YYYY-MM-DD
  }
  ```
- **出力**:
  ```typescript
  {
    reports: Array<{
      id: number;
      staffId: string;
      reportDate: string;
      assignedAreaId: number;
      areaName: string;
      parcelCount: number;
      postCount: number;
      largeItem160: number;
      largeItem170: number;
      largeItem180: number;
      largeItem200: number;
      largeItem210: number;
      cashOnDelivery: number;
      totalCount: number;  // 合計配達数（自動計算）
      troubleReport: string;
      tomorrowSchedule: string;
      settlementImageUrl: string | null;
      otherNotes: string | null;
      createdAt: Date;
      updatedAt: Date;
    }>;
  }
  ```

#### `dailyReport.getAll`
- **タイプ**: protectedProcedure（管理者のみ）
- **メソッド**: GET
- **入力**:
  ```typescript
  {
    startDate?: string;  // YYYY-MM-DD
    endDate?: string;    // YYYY-MM-DD
  }
  ```
- **出力**:
  ```typescript
  {
    reports: Array<{
      id: number;
      staffId: string;
      staffName: string;
      reportDate: string;
      assignedAreaId: number;
      areaName: string;
      parcelCount: number;
      postCount: number;
      largeItem160: number;
      largeItem170: number;
      largeItem180: number;
      largeItem200: number;
      largeItem210: number;
      cashOnDelivery: number;
      totalCount: number;
      troubleReport: string;
      tomorrowSchedule: string;
      settlementImageUrl: string | null;
      otherNotes: string | null;
      createdAt: Date;
      updatedAt: Date;
    }>;
  }
  ```

#### `dailyReport.delete`
- **タイプ**: protectedProcedure（管理者のみ）
- **メソッド**: POST
- **入力**:
  ```typescript
  {
    reportId: number;
  }
  ```
- **出力**:
  ```typescript
  {
    success: boolean;
  }
  ```
- **エラー**:
  - `FORBIDDEN`: 管理者以外がアクセス
  - `NOT_FOUND`: 日報が存在しない
  - `INTERNAL_SERVER_ERROR`: DB削除失敗

#### `dailyReport.getTodayStats`
- **タイプ**: protectedProcedure
- **メソッド**: GET
- **入力**:
  ```typescript
  {
    staffId?: string;  // 指定しない場合は全スタッフ
  }
  ```
- **出力**:
  ```typescript
  {
    today: {
      totalCount: number;
      parcelCount: number;
      postCount: number;
      largeItemCount: number;
      cashOnDeliveryCount: number;
    };
    yesterday: {
      totalCount: number;
    };
    diff: number;  // today.totalCount - yesterday.totalCount
  }
  ```

#### `dailyReport.getWeeklyStats`
- **タイプ**: protectedProcedure
- **メソッド**: GET
- **入力**:
  ```typescript
  {
    staffId?: string;  // 指定しない場合は全スタッフ
  }
  ```
- **出力**:
  ```typescript
  {
    thisWeek: {
      totalCount: number;
    };
    lastWeek: {
      totalCount: number;
    };
    diff: number;  // thisWeek.totalCount - lastWeek.totalCount
  }
  ```

#### `dailyReport.getMonthlyStats`
- **タイプ**: protectedProcedure
- **メソッド**: GET
- **入力**:
  ```typescript
  {
    staffId?: string;  // 指定しない場合は全スタッフ
  }
  ```
- **出力**:
  ```typescript
  {
    thisMonth: {
      totalCount: number;
    };
  }
  ```

#### `dailyReport.getMaxRecord`
- **タイプ**: protectedProcedure
- **メソッド**: GET
- **入力**:
  ```typescript
  {
    staffId: string;
  }
  ```
- **出力**:
  ```typescript
  {
    maxCount: number;
    date: string;  // YYYY-MM-DD
  }
  ```

#### `dailyReport.getChartData`
- **タイプ**: protectedProcedure
- **メソッド**: GET
- **入力**:
  ```typescript
  {
    staffIds?: string[];  // 指定しない場合は全スタッフ
    days?: number;        // デフォルト: 7
  }
  ```
- **出力**:
  ```typescript
  {
    data: Array<{
      date: string;  // MM/DD
      [staffName: string]: number;  // スタッフ名をキーとした配達数
    }>;
  }
  ```

### 出勤関連

#### `attendance.checkIn`
- **タイプ**: protectedProcedure
- **メソッド**: POST
- **入力**:
  ```typescript
  {
    staffId: string;
  }
  ```
- **出力**:
  ```typescript
  {
    success: boolean;
    attendanceId: number;
  }
  ```
- **処理フロー**:
  1. 本日の出勤記録が既に存在するかチェック
  2. 存在しない場合: INSERT（新規作成）
  3. 存在する場合: エラー
  4. 管理者に通知を送信
- **エラー**:
  - `BAD_REQUEST`: 既に出勤済み

#### `attendance.cancel`
- **タイプ**: protectedProcedure
- **メソッド**: POST
- **入力**:
  ```typescript
  {
    staffId: string;
  }
  ```
- **出力**:
  ```typescript
  {
    success: boolean;
    cancelCount: number;  // キャンセル回数
    canCancel: boolean;   // まだキャンセル可能か
  }
  ```
- **処理フロー**:
  1. 本日の出勤記録を取得
  2. cancelCountをインクリメント
  3. cancelCount >= 2の場合: canCancel = false
  4. UPDATE
- **エラー**:
  - `BAD_REQUEST`: 出勤記録が存在しない
  - `FORBIDDEN`: キャンセル回数が上限に達している

#### `attendance.contactAdmin`
- **タイプ**: protectedProcedure
- **メソッド**: POST
- **入力**:
  ```typescript
  {
    staffId: string;
  }
  ```
- **出力**:
  ```typescript
  {
    success: boolean;
  }
  ```
- **処理フロー**:
  1. 管理者に通知を送信
  2. タイトル: "〔スタッフ名〕さんが管理者への連絡を希望しています"
  3. 内容: "出勤キャンセルが2回を超えました。連絡をお願いします。"

#### `attendance.getTodayAttendance`
- **タイプ**: protectedProcedure
- **メソッド**: GET
- **入力**:
  ```typescript
  {
    staffId?: string;  // 指定しない場合は全スタッフ
  }
  ```
- **出力**:
  ```typescript
  {
    attendance: {
      id: number;
      staffId: string;
      staffName: string;
      attendanceDate: string;
      checkInTime: string;
      cancelCount: number;
      canCancel: boolean;
      workingHours: number;  // 稼働時間（分）
    } | null;
  }
  ```

#### `attendance.getActiveStaffs`
- **タイプ**: protectedProcedure（管理者のみ）
- **メソッド**: GET
- **入力**: なし
- **出力**:
  ```typescript
  {
    staffs: Array<{
      staffId: string;
      staffName: string;
      checkInTime: string;
      workingHours: number;  // 稼働時間（分）
    }>;
  }
  ```

### スタッフ関連

#### `staff.getAll`
- **タイプ**: protectedProcedure（管理者のみ）
- **メソッド**: GET
- **入力**: なし
- **出力**:
  ```typescript
  {
    staffs: Array<{
      id: number;
      staffId: string;
      name: string;
      phoneNumber: string;
      address: string;
      joinDate: string;
      assignedAreaId: number;
      areaName: string;
      bankInfo: string;
      dispatchCompany: string;
      priceParcel: number;
      pricePost: number;
      priceSize160: number;
      priceSize170: number;
      priceSize180: number;
      priceSize200: number;
      priceCashOnDelivery: number;
      leaseFee: number;
      royaltyRate: number;
      assignedVehicleId: number | null;
      vehicleModel: string | null;
      vehicleLicensePlate: string | null;
      referrerId: number | null;
      referrerName: string | null;
      profileImageUrl: string | null;
      status: 'active' | 'inactive';
      createdAt: Date;
      updatedAt: Date;
    }>;
  }
  ```

#### `staff.getById`
- **タイプ**: protectedProcedure
- **メソッド**: GET
- **入力**:
  ```typescript
  {
    id: number;
  }
  ```
- **出力**: `staff.getAll`と同じ構造の単一オブジェクト

#### `staff.create`
- **タイプ**: protectedProcedure（管理者のみ）
- **メソッド**: POST
- **入力**:
  ```typescript
  {
    staffId: string;
    name: string;
    phoneNumber: string;
    address: string;
    joinDate: string;
    assignedAreaId: number;
    bankInfo: string;
    dispatchCompany: string;
    priceParcel: number;
    pricePost: number;
    priceSize160: number;
    priceSize170: number;
    priceSize180: number;
    priceSize200: number;
    priceCashOnDelivery: number;
    leaseFee: number;
    royaltyRate: number;
    assignedVehicleId?: number;
    referrerId?: number;
    profileImageUrl?: string;
  }
  ```
- **出力**:
  ```typescript
  {
    success: boolean;
    staffId: number;
  }
  ```

#### `staff.update`
- **タイプ**: protectedProcedure（管理者のみ）
- **メソッド**: POST
- **入力**: `staff.create`と同じ + `id: number`
- **出力**:
  ```typescript
  {
    success: boolean;
  }
  ```

#### `staff.delete`
- **タイプ**: protectedProcedure（管理者のみ）
- **メソッド**: POST
- **入力**:
  ```typescript
  {
    id: number;
  }
  ```
- **出力**:
  ```typescript
  {
    success: boolean;
  }
  ```

### 車両関連

#### `vehicle.getAll`
- **タイプ**: protectedProcedure（管理者のみ）
- **メソッド**: GET
- **入力**: なし
- **出力**:
  ```typescript
  {
    vehicles: Array<{
      id: number;
      vehicleModel: string;
      licensePlate: string;
      inspectionDate: string;
      oilChangeDate: string;
      inspectionCertUrl: string | null;
      insuranceCertUrl: string | null;
      repairCount: number;
      repairCost: number;
      assignedStaffId: number | null;
      assignedStaffName: string | null;
      createdAt: Date;
      updatedAt: Date;
    }>;
  }
  ```

#### `vehicle.getById`
- **タイプ**: protectedProcedure
- **メソッド**: GET
- **入力**:
  ```typescript
  {
    id: number;
  }
  ```
- **出力**: `vehicle.getAll`と同じ構造の単一オブジェクト

#### `vehicle.create`
- **タイプ**: protectedProcedure（管理者のみ）
- **メソッド**: POST
- **入力**:
  ```typescript
  {
    vehicleModel: string;
    licensePlate: string;
    inspectionDate: string;
    oilChangeDate: string;
    inspectionCertUrl?: string;
    insuranceCertUrl?: string;
    assignedStaffId?: number;
  }
  ```
- **出力**:
  ```typescript
  {
    success: boolean;
    vehicleId: number;
  }
  ```

#### `vehicle.update`
- **タイプ**: protectedProcedure（管理者のみ）
- **メソッド**: POST
- **入力**: `vehicle.create`と同じ + `id: number`
- **出力**:
  ```typescript
  {
    success: boolean;
  }
  ```

#### `vehicle.delete`
- **タイプ**: protectedProcedure（管理者のみ）
- **メソッド**: POST
- **入力**:
  ```typescript
  {
    id: number;
  }
  ```
- **出力**:
  ```typescript
  {
    success: boolean;
  }
  ```

---

## 5. 画面遷移とルーティング

### ルーティング構造

```
/                           → ログイン画面
  ├─ /staff                 → スタッフダッシュボード（protectedRoute）
  │   ├─ /staff/report      → 日報提出フォーム（protectedRoute）
  │   ├─ /staff/report/success → 日報提出完了画面（protectedRoute）
  │   ├─ /staff/repair      → 修理予約フォーム（protectedRoute）
  │   └─ /staff/referral    → 人材紹介フォーム（protectedRoute）
  │
  └─ /admin                 → 管理者ダッシュボード（adminRoute）
      ├─ /admin?tab=overview   → 概要タブ
      ├─ /admin?tab=reports    → 日報タブ
      ├─ /admin?tab=vehicles   → 車両タブ
      ├─ /admin?tab=staffs     → スタッフタブ
      ├─ /admin?tab=areas      → エリアタブ
      └─ /admin?tab=settings   → 設定タブ
```

### 認証ガード

**protectedRoute（スタッフ用）**:
```typescript
const ProtectedRoute = ({ children }) => {
  const { data: authData, isLoading } = trpc.auth.me.useQuery();
  
  if (isLoading) {
    return <LoadingSpinner />;
  }
  
  if (!authData?.user) {
    // 未ログイン → ログイン画面にリダイレクト
    return <Redirect to="/" />;
  }
  
  return children;
};
```

**adminRoute（管理者用）**:
```typescript
const AdminRoute = ({ children }) => {
  const { data: authData, isLoading } = trpc.auth.me.useQuery();
  
  if (isLoading) {
    return <LoadingSpinner />;
  }
  
  if (!authData?.user) {
    // 未ログイン → ログイン画面にリダイレクト
    return <Redirect to="/" />;
  }
  
  if (authData.user.role !== 'admin') {
    // 管理者以外 → スタッフページにリダイレクト
    return <Redirect to="/staff" />;
  }
  
  return children;
};
```

### 画面遷移フロー

#### スタッフログイン → 日報提出 → ホームに戻る

```
┌─────────────────────┐
│  ログイン画面 (/)    │
│  - スタッフIDと      │
│    電話番号を入力    │
└──────────┬──────────┘
           │ ログインボタンをクリック
           ▼
┌─────────────────────┐
│  スタッフダッシュ    │
│  ボード (/staff)     │
│  - 本日の実績表示    │
│  - 出勤ボタン        │
│  - 日報提出ボタン    │
└──────────┬──────────┘
           │ 日報提出ボタンをクリック
           ▼
┌─────────────────────┐
│  日報提出フォーム    │
│  (/staff/report)     │
│  - 配達件数入力      │
│  - トラブル報告      │
│  - 画像アップロード  │
└──────────┬──────────┘
           │ 日報を提出するボタンをクリック
           ▼
┌─────────────────────┐
│  日報提出完了画面    │
│  (/staff/report/     │
│   success)           │
│  - スクリーンショット│
│  - 共有ボタン        │
│  - ホームに戻るボタン│
└──────────┬──────────┘
           │ ホームに戻るボタンをクリック
           ▼
┌─────────────────────┐
│  スタッフダッシュ    │
│  ボード (/staff)     │
│  - 本日の実績が更新  │
└─────────────────────┘
```

#### 管理者ログイン → 日報確認 → 日報削除

```
┌─────────────────────┐
│  ログイン画面 (/)    │
│  - 管理者IDと        │
│    パスワードを入力  │
└──────────┬──────────┘
           │ ログインボタンをクリック
           ▼
┌─────────────────────┐
│  管理者ダッシュボード│
│  (/admin?tab=        │
│   overview)          │
│  - 稼働中スタッフ    │
│  - 本日の配達数      │
│  - スタッフ実績      │
└──────────┬──────────┘
           │ 日報タブをクリック
           ▼
┌─────────────────────┐
│  日報タブ            │
│  (/admin?tab=reports)│
│  - 日報一覧          │
│  - グラフ            │
└──────────┬──────────┘
           │ 詳細ボタンをクリック
           ▼
┌─────────────────────┐
│  日報詳細（展開）    │
│  - トラブル報告      │
│  - 集計精算書        │
│  - その他報告        │
└──────────┬──────────┘
           │ 削除ボタンをクリック
           ▼
┌─────────────────────┐
│  確認ダイアログ      │
│  "この日報を削除     │
│   しますか？"        │
└──────────┬──────────┘
           │ 削除ボタンをクリック
           ▼
┌─────────────────────┐
│  日報タブ            │
│  (/admin?tab=reports)│
│  - 日報一覧から削除  │
│  - グラフが更新      │
└─────────────────────┘
```

---

## 6. 編集画面の詳細仕様

### スタッフ編集ダイアログ

**表示トリガー**:
- 管理者ページ → スタッフタブ → スタッフカードの「編集」ボタンをクリック

**ダイアログ構造**:
```
┌─────────────────────────────────────────────────────────────┐
│ スタッフ情報編集                                    [×]閉じる │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ プロフィール画像                                        │ │
│ │ ┌─────────────┐                                         │ │
│ │ │             │  [ファイルを選択]                       │ │
│ │ │   画像表示  │  ※ 推奨サイズ: 300x300px               │ │
│ │ │             │  ※ 形式: JPG, PNG                      │ │
│ │ └─────────────┘                                         │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ 基本情報                                                │ │
│ │                                                         │ │
│ │ スタッフID *                                            │ │
│ │ ┌─────────────────────────────────────────────────────┐ │ │
│ │ │ admin123                                            │ │ │
│ │ └─────────────────────────────────────────────────────┘ │ │
│ │ ※ ログイン時に使用するIDです                           │ │
│ │                                                         │ │
│ │ 氏名 *                                                  │ │
│ │ ┌─────────────────────────────────────────────────────┐ │ │
│ │ │ 山田太郎                                            │ │ │
│ │ └─────────────────────────────────────────────────────┘ │ │
│ │                                                         │ │
│ │ 電話番号 *                                              │ │
│ │ ┌─────────────────────────────────────────────────────┐ │ │
│ │ │ 09012345678                                         │ │ │
│ │ └─────────────────────────────────────────────────────┘ │ │
│ │ ※ ハイフンなしで入力してください                       │ │
│ │                                                         │ │
│ │ 住所                                                    │ │
│ │ ┌─────────────────────────────────────────────────────┐ │ │
│ │ │ 愛知県名古屋市中区栄1-1-1                           │ │ │
│ │ └─────────────────────────────────────────────────────┘ │ │
│ │                                                         │ │
│ │ 加入日 *                                                │ │
│ │ ┌─────────────────────────────────────────────────────┐ │ │
│ │ │ 2024-01-01                      [カレンダー]        │ │ │
│ │ └─────────────────────────────────────────────────────┘ │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ 担当エリア                                              │ │
│ │                                                         │ │
│ │ 担当エリア *                                            │ │
│ │ ┌─────────────────────────────────────────────────────┐ │ │
│ │ │ 愛知県（名古屋市内）                  [▼]          │ │ │
│ │ └─────────────────────────────────────────────────────┘ │ │
│ │ ※ エリアマスターから選択                               │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ 振込先情報                                              │ │
│ │                                                         │ │
│ │ 銀行名                                                  │ │
│ │ ┌─────────────────────────────────────────────────────┐ │ │
│ │ │ 三菱UFJ銀行                                         │ │ │
│ │ └─────────────────────────────────────────────────────┘ │ │
│ │                                                         │ │
│ │ 支店名                                                  │ │
│ │ ┌─────────────────────────────────────────────────────┐ │ │
│ │ │ 名古屋支店                                          │ │ │
│ │ └─────────────────────────────────────────────────────┘ │ │
│ │                                                         │ │
│ │ 口座番号                                                │ │
│ │ ┌─────────────────────────────────────────────────────┐ │ │
│ │ │ 1234567                                             │ │ │
│ │ └─────────────────────────────────────────────────────┘ │ │
│ │                                                         │ │
│ │ ※ 振込先情報は「銀行名 支店名 口座番号」の形式で保存   │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ 出向先・単価情報                                        │ │
│ │                                                         │ │
│ │ 出向先企業                                              │ │
│ │ ┌─────────────────────────────────────────────────────┐ │ │
│ │ │ ヤマト運輸                                          │ │ │
│ │ └─────────────────────────────────────────────────────┘ │ │
│ │                                                         │ │
│ │ 単価設定                                                │ │
│ │ ┌──────────────┬──────────────┬──────────────┐         │ │
│ │ │ 宅配便       │ ポスト投函   │ 大型160cm    │         │ │
│ │ │ ¥150         │ ¥100         │ ¥200         │         │ │
│ │ └──────────────┴──────────────┴──────────────┘         │ │
│ │ ┌──────────────┬──────────────┬──────────────┐         │ │
│ │ │ 大型170cm    │ 大型180cm    │ 大型200cm    │         │ │
│ │ │ ¥250         │ ¥300         │ ¥350         │         │ │
│ │ └──────────────┴──────────────┴──────────────┘         │ │
│ │ ┌──────────────┐                                       │ │
│ │ │ 代引き       │                                       │ │
│ │ │ ¥50          │                                       │ │
│ │ └──────────────┘                                       │ │
│ │                                                         │ │
│ │ リース代                                                │ │
│ │ ┌─────────────────────────────────────────────────────┐ │ │
│ │ │ ¥30,000                                             │ │ │
│ │ └─────────────────────────────────────────────────────┘ │ │
│ │                                                         │ │
│ │ ロイヤリティ率（%）                                     │ │
│ │ ┌─────────────────────────────────────────────────────┐ │ │
│ │ │ 10                                                  │ │ │
│ │ └─────────────────────────────────────────────────────┘ │ │
│ │ ※ 売上に対するロイヤリティの割合                       │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ 割当車両                                                │ │
│ │                                                         │ │
│ │ 割当車両                                                │ │
│ │ ┌─────────────────────────────────────────────────────┐ │ │
│ │ │ トヨタ ハイエース（名古屋 500 あ 1234）   [▼]      │ │ │
│ │ └─────────────────────────────────────────────────────┘ │ │
│ │ ※ 車両マスターから選択                                 │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ ステータス                                              │ │
│ │                                                         │ │
│ │ ┌─────────────────────────────────────────────────────┐ │ │
│ │ │ ○ 稼働中（active）  ○ 未稼働（inactive）          │ │ │
│ │ └─────────────────────────────────────────────────────┘ │ │
│ │ ※ 未稼働に設定すると、人材紹介ツリーで半透明表示       │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│                                                             │
│ ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│ │   キャンセル   │  │     保存     │  │     削除     │      │
│ └──────────────┘  └──────────────┘  └──────────────┘      │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**バリデーション**:
- スタッフID: 必須、重複チェック
- 氏名: 必須
- 電話番号: 必須、数字のみ、10-11桁
- 加入日: 必須、YYYY-MM-DD形式
- 担当エリア: 必須
- 単価: 数値のみ、0以上
- リース代: 数値のみ、0以上
- ロイヤリティ率: 数値のみ、0-100

**保存時の処理**:
1. バリデーション実行
2. プロフィール画像がアップロードされている場合: S3にアップロード
3. 振込先情報を「銀行名 支店名 口座番号」の形式で結合
4. `staff.update` APIを呼び出し
5. 成功時: トースト表示「スタッフ情報を更新しました」
6. キャッシュを無効化: `staff.getAll`, `staff.getById`, `vehicle.getAll`
7. ダイアログを閉じる

**削除時の処理**:
1. 確認ダイアログを表示: 「このスタッフを削除しますか？」
2. 「削除」ボタンをクリック
3. `staff.delete` APIを呼び出し
4. 成功時: トースト表示「スタッフを削除しました」
5. キャッシュを無効化: `staff.getAll`, `vehicle.getAll`
6. ダイアログを閉じる

### 車両編集ダイアログ

**表示トリガー**:
- 管理者ページ → 車両タブ → 車両カードの「編集」ボタンをクリック

**ダイアログ構造**:
```
┌─────────────────────────────────────────────────────────────┐
│ 車両情報編集                                        [×]閉じる │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ 基本情報                                                │ │
│ │                                                         │ │
│ │ 車種 *                                                  │ │
│ │ ┌─────────────────────────────────────────────────────┐ │ │
│ │ │ トヨタ ハイエース                                   │ │ │
│ │ └─────────────────────────────────────────────────────┘ │ │
│ │                                                         │ │
│ │ ナンバープレート *                                      │ │
│ │ ┌─────────────────────────────────────────────────────┐ │ │
│ │ │ 名古屋 500 あ 1234                                  │ │ │
│ │ └─────────────────────────────────────────────────────┘ │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ メンテナンス情報                                        │ │
│ │                                                         │ │
│ │ 車検期日 *                                              │ │
│ │ ┌─────────────────────────────────────────────────────┐ │ │
│ │ │ 2025-12-31                      [カレンダー]        │ │ │
│ │ └─────────────────────────────────────────────────────┘ │ │
│ │ ※ 期日が近づくと警告が表示されます                     │ │
│ │   - 30日前: 黄色（警告）                               │ │
│ │   - 7日前: オレンジ（至急）                            │ │
│ │   - 期限超過: 赤色（期限超過）                         │ │
│ │                                                         │ │
│ │ オイル交換期日 *                                        │ │
│ │ ┌─────────────────────────────────────────────────────┐ │ │
│ │ │ 2025-03-31                      [カレンダー]        │ │ │
│ │ └─────────────────────────────────────────────────────┘ │ │
│ │ ※ 期日が近づくと警告が表示されます                     │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ 書類アップロード                                        │ │
│ │                                                         │ │
│ │ 車検証                                                  │ │
│ │ ┌─────────────┐                                         │ │
│ │ │             │  [ファイルを選択]                       │ │
│ │ │   画像表示  │  ※ 形式: JPG, PNG, PDF                 │ │
│ │ │             │                                         │ │
│ │ └─────────────┘                                         │ │
│ │                                                         │ │
│ │ 保険証書                                                │ │
│ │ ┌─────────────┐                                         │ │
│ │ │             │  [ファイルを選択]                       │ │
│ │ │   画像表示  │  ※ 形式: JPG, PNG, PDF                 │ │
│ │ │             │                                         │ │
│ │ └─────────────┘                                         │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ 割当スタッフ                                            │ │
│ │                                                         │ │
│ │ 割当スタッフ                                            │ │
│ │ ┌─────────────────────────────────────────────────────┐ │ │
│ │ │ 山田太郎（admin123）                      [▼]      │ │ │
│ │ └─────────────────────────────────────────────────────┘ │ │
│ │ ※ スタッフマスターから選択                             │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ 修理履歴                                                │ │
│ │                                                         │ │
│ │ 修理回数: 3回                                           │ │
│ │ 修理費用合計: ¥150,000                                  │ │
│ │                                                         │ │
│ │ ┌──────────────────────────────────────────────────┐    │ │
│ │ │ [+ 修理受付]                                     │    │ │
│ │ └──────────────────────────────────────────────────┘    │ │
│ │                                                         │ │
│ │ ┌──────────────────────────────────────────────────┐    │ │
│ │ │ 2024-12-01 | タイヤ交換 | ¥50,000              │    │ │
│ │ │ 詳細: 4本交換                                   │    │ │
│ │ └──────────────────────────────────────────────────┘    │ │
│ │ ┌──────────────────────────────────────────────────┐    │ │
│ │ │ 2024-11-15 | オイル交換 | ¥5,000               │    │ │
│ │ │ 詳細: エンジンオイル交換                        │    │ │
│ │ └──────────────────────────────────────────────────┘    │ │
│ │ ┌──────────────────────────────────────────────────┐    │ │
│ │ │ 2024-10-20 | ブレーキ修理 | ¥95,000            │    │ │
│ │ │ 詳細: ブレーキパッド交換                        │    │ │
│ │ └──────────────────────────────────────────────────┘    │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│                                                             │
│ ┌──────────────┐  ┌──────────────┐  ┌──────────────┐      │
│ │   キャンセル   │  │     保存     │  │     削除     │      │
│ └──────────────┘  └──────────────┘  └──────────────┘      │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**修理受付ダイアログ**:
```
┌─────────────────────────────────────────────────────────────┐
│ 修理受付                                            [×]閉じる │
├─────────────────────────────────────────────────────────────┤
│                                                             │
│ 修理日 *                                                    │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ 2025-01-10                          [カレンダー]        │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ 修理科目 *                                                  │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ エンジン修理                              [▼]          │ │
│ └─────────────────────────────────────────────────────────┘ │
│ ※ 選択肢: エンジン修理、タイヤ交換、ブレーキ修理、        │
│   バッテリー交換、オイル交換、車検整備、板金塗装、        │
│   電装系修理、その他                                        │
│                                                             │
│ 修理内容 *                                                  │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ エンジンオイル漏れの修理                                │ │
│ │                                                         │ │
│ │                                                         │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ 修理費用 *                                                  │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ ¥80,000                                                 │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│                                                             │
│ ┌──────────────┐  ┌──────────────┐                        │
│ │   キャンセル   │  │     保存     │                        │
│ └──────────────┘  └──────────────┘                        │
│                                                             │
└─────────────────────────────────────────────────────────────┘
```

**バリデーション**:
- 車種: 必須
- ナンバープレート: 必須
- 車検期日: 必須、YYYY-MM-DD形式
- オイル交換期日: 必須、YYYY-MM-DD形式
- 修理日: 必須、YYYY-MM-DD形式
- 修理科目: 必須
- 修理内容: 必須
- 修理費用: 数値のみ、0以上

**保存時の処理**:
1. バリデーション実行
2. 車検証・保険証書がアップロードされている場合: S3にアップロード
3. `vehicle.update` APIを呼び出し
4. 成功時: トースト表示「車両情報を更新しました」
5. キャッシュを無効化: `vehicle.getAll`, `vehicle.getById`, `staff.getAll`
6. ダイアログを閉じる

**修理受付時の処理**:
1. バリデーション実行
2. 修理履歴をデータベースに追加
3. 車両の `repairCount` をインクリメント
4. 車両の `repairCost` に修理費用を加算
5. 成功時: トースト表示「修理情報を追加しました」
6. キャッシュを無効化: `vehicle.getById`
7. 修理履歴リストを更新

---

## 7. グラフ連動の詳細

### 配達数推移グラフ（過去7日間）

**データ取得**:
```typescript
const { data: chartData } = trpc.dailyReport.getChartData.useQuery({
  staffIds: selectedStaffIds,  // 選択されたスタッフのID配列
  days: 7,
});
```

**データ構造**:
```typescript
{
  data: [
    {
      date: "01/01",
      "山田太郎": 120,
      "佐藤花子": 150,
      "鈴木一郎": 100,
    },
    {
      date: "01/02",
      "山田太郎": 130,
      "佐藤花子": 140,
      "鈴木一郎": 110,
    },
    // ... 7日分
  ]
}
```

**グラフ描画**:
```typescript
<LineChart data={chartData?.data} width={800} height={400}>
  <CartesianGrid strokeDasharray="3 3" />
  <XAxis dataKey="date" />
  <YAxis />
  <Tooltip />
  <Legend />
  {selectedStaffIds.map((staffId, index) => {
    const staff = staffs.find(s => s.staffId === staffId);
    return (
      <Line
        key={staffId}
        type="monotone"
        dataKey={staff.name}
        stroke={COLORS[index % COLORS.length]}
        strokeWidth={2}
      />
    );
  })}
</LineChart>
```

**連動の仕組み**:
1. スタッフが日報を提出
2. `dailyReport.submit` APIが呼ばれる
3. データベースに日報が保存される
4. `onSuccess`で`dailyReport.getChartData`を無効化
5. グラフが自動的に再取得される
6. 新しいデータポイントがグラフに追加される

**リアルタイム更新**:
- `refetchInterval: 5000` により5秒ごとに自動更新
- 管理者ページとスタッフページで同時に更新される

### 週別配達数推移グラフ

**データ取得**:
```typescript
const { data: weeklyData } = trpc.dailyReport.getWeeklyChartData.useQuery({
  staffIds: selectedStaffIds,
  weeks: 4,
});
```

**データ構造**:
```typescript
{
  data: [
    {
      week: "第1週",
      "山田太郎": 850,
      "佐藤花子": 900,
      "鈴木一郎": 750,
    },
    {
      week: "第2週",
      "山田太郎": 900,
      "佐藤花子": 950,
      "鈴木一郎": 800,
    },
    // ... 4週分
  ]
}
```

**グラフ描画**:
```typescript
<BarChart data={weeklyData?.data} width={800} height={400}>
  <CartesianGrid strokeDasharray="3 3" />
  <XAxis dataKey="week" />
  <YAxis />
  <Tooltip />
  <Legend />
  {selectedStaffIds.map((staffId, index) => {
    const staff = staffs.find(s => s.staffId === staffId);
    return (
      <Bar
        key={staffId}
        dataKey={staff.name}
        fill={COLORS[index % COLORS.length]}
      />
    );
  })}
</BarChart>
```

### 月別配達数推移グラフ

**データ取得**:
```typescript
const { data: monthlyData } = trpc.dailyReport.getMonthlyChartData.useQuery({
  staffIds: selectedStaffIds,
  months: 6,
});
```

**データ構造**:
```typescript
{
  data: [
    {
      month: "2024/08",
      "山田太郎": 3500,
      "佐藤花子": 3800,
      "鈴木一郎": 3200,
    },
    {
      month: "2024/09",
      "山田太郎": 3600,
      "佐藤花子": 3900,
      "鈴木一郎": 3300,
    },
    // ... 6ヶ月分
  ]
}
```

**グラフ描画**:
```typescript
<LineChart data={monthlyData?.data} width={800} height={400}>
  <CartesianGrid strokeDasharray="3 3" />
  <XAxis dataKey="month" />
  <YAxis />
  <Tooltip />
  <Legend />
  {selectedStaffIds.map((staffId, index) => {
    const staff = staffs.find(s => s.staffId === staffId);
    return (
      <Line
        key={staffId}
        type="monotone"
        dataKey={staff.name}
        stroke={COLORS[index % COLORS.length]}
        strokeWidth={2}
      />
    );
  })}
</LineChart>
```

### スタッフ選択機能

**UI構造**:
```
┌─────────────────────────────────────────────────────────────┐
│ 📈 配達数推移（過去7日間）                                   │
│                                                             │
│ スタッフ選択:                                               │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │ ☑ 山田太郎  ☑ 佐藤花子  ☐ 鈴木一郎  ☑ 田中次郎       │ │
│ └─────────────────────────────────────────────────────────┘ │
│                                                             │
│ ┌─────────────────────────────────────────────────────────┐ │
│ │                                                         │ │
│ │                    グラフ表示エリア                      │ │
│ │                                                         │ │
│ └─────────────────────────────────────────────────────────┘ │
└─────────────────────────────────────────────────────────────┘
```

**状態管理**:
```typescript
const [selectedStaffIds, setSelectedStaffIds] = useState<string[]>([]);

const handleStaffToggle = (staffId: string) => {
  setSelectedStaffIds(prev => {
    if (prev.includes(staffId)) {
      return prev.filter(id => id !== staffId);
    } else {
      return [...prev, staffId];
    }
  });
};
```

**グラフの動的更新**:
- チェックボックスをON: 該当スタッフの線がグラフに追加される
- チェックボックスをOFF: 該当スタッフの線がグラフから削除される
- アニメーション付きで滑らかに表示/非表示

---

## 8. 状態管理とキャッシュ戦略

### tRPC Queryのキャッシュ管理

**キャッシュキー構造**:
```
dailyReport.getByStaffId.{ staffId: "admin123", startDate: "2025-01-01", endDate: "2025-01-07" }
dailyReport.getAll.{ startDate: "2025-01-01", endDate: "2025-01-07" }
dailyReport.getTodayStats.{ staffId: "admin123" }
dailyReport.getWeeklyStats.{ staffId: "admin123" }
dailyReport.getMonthlyStats.{ staffId: "admin123" }
dailyReport.getChartData.{ staffIds: ["admin123", "staff456"], days: 7 }
staff.getAll.{}
staff.getById.{ id: 1 }
vehicle.getAll.{}
vehicle.getById.{ id: 1 }
attendance.getTodayAttendance.{ staffId: "admin123" }
attendance.getActiveStaffs.{}
```

**キャッシュの有効期限**:
- デフォルト: 5分（staleTime: 5 * 60 * 1000）
- refetchInterval: 5秒（5000ms）

**invalidate戦略**:

| アクション | 無効化対象 |
|-----------|-----------|
| 日報提出 | `dailyReport.*` 全て |
| 日報削除 | `dailyReport.*` 全て |
| 出勤 | `attendance.*` 全て、`staff.getActiveStaffs` |
| 出勤キャンセル | `attendance.*` 全て、`staff.getActiveStaffs` |
| スタッフ追加 | `staff.getAll` |
| スタッフ更新 | `staff.getAll`, `staff.getById`, `vehicle.getAll` |
| スタッフ削除 | `staff.getAll`, `vehicle.getAll` |
| 車両追加 | `vehicle.getAll` |
| 車両更新 | `vehicle.getAll`, `vehicle.getById`, `staff.getAll` |
| 車両削除 | `vehicle.getAll`, `staff.getAll` |

### Optimistic Updates（楽観的更新）

**日報提出時の楽観的更新**:
```typescript
const submitMutation = trpc.dailyReport.submit.useMutation({
  onMutate: async (newReport) => {
    // 既存のクエリをキャンセル
    await utils.dailyReport.getByStaffId.cancel();
    
    // 現在のキャッシュを取得
    const previousReports = utils.dailyReport.getByStaffId.getData({
      staffId: newReport.staffId,
    });
    
    // 楽観的にキャッシュを更新
    utils.dailyReport.getByStaffId.setData(
      { staffId: newReport.staffId },
      (old) => {
        if (!old) return { reports: [newReport] };
        return {
          reports: [...old.reports, newReport],
        };
      }
    );
    
    // ロールバック用にpreviousReportsを返す
    return { previousReports };
  },
  onError: (err, newReport, context) => {
    // エラー時にロールバック
    utils.dailyReport.getByStaffId.setData(
      { staffId: newReport.staffId },
      context?.previousReports
    );
  },
  onSettled: () => {
    // 成功・失敗に関わらず再取得
    utils.dailyReport.getByStaffId.invalidate();
  },
});
```

---

## 9. ファイルアップロードの仕組み

### S3アップロードフロー

```
┌─────────────────────────────────────────────────────────────┐
│ 1. クライアント: ファイル選択                                │
│    - <input type="file" onChange={handleFileChange} />      │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. クライアント: ファイル読み込み                            │
│    - FileReader APIでファイルをBase64に変換                  │
│    - または、FormDataでバイナリデータとして送信              │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. クライアント: S3アップロードAPIを呼び出し                 │
│    - storagePut(fileKey, fileBuffer, contentType)           │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP POST /api/storage/upload
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 4. サーバー: S3にアップロード                                │
│    - AWS SDK for JavaScriptを使用                           │
│    - バケット: vida-prod-storage                            │
│    - キー: staffId-files/filename-randomSuffix.png          │
│    - ACL: public-read                                       │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 5. サーバー: S3 URLを返す                                    │
│    - { url: "https://s3.amazonaws.com/..." }                │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP 200 OK
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 6. クライアント: URLをフォームデータに保存                   │
│    - settlementImageUrl = response.url                      │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 7. クライアント: 日報提出APIを呼び出し                       │
│    - dailyReport.submit({ ..., settlementImageUrl })        │
└─────────────────────────────────────────────────────────────┘
```

### ファイル命名規則

**パターン**:
```
{userId}-{category}/{filename}-{randomSuffix}.{extension}
```

**例**:
```
admin123-files/settlement-20250106-abc123.png
admin123-profile/avatar-20250106-def456.jpg
vehicle001-docs/inspection-20250106-ghi789.pdf
```

**ランダムサフィックス生成**:
```typescript
const randomSuffix = () => {
  return Math.random().toString(36).substring(2, 15);
};
```

### 画像プレビュー

**アップロード前のプレビュー**:
```typescript
const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
  const file = e.target.files?.[0];
  if (!file) return;
  
  const reader = new FileReader();
  reader.onload = (event) => {
    setPreviewUrl(event.target?.result as string);
  };
  reader.readAsDataURL(file);
};
```

**アップロード後のプレビュー**:
```typescript
<img src={settlementImageUrl} alt="集計精算書" />
```

---

## 10. 通知システムの実装詳細

### 通知送信フロー

```
┌─────────────────────────────────────────────────────────────┐
│ 1. トリガーイベント発生                                      │
│    - 日報提出、出勤、3回目以降のキャンセル                   │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. サーバー: notifyOwner()を呼び出し                         │
│    - タイトルと内容を生成                                    │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. Notification Service: Manus APIに送信                    │
│    - POST /api/notification/send                            │
│    - Authorization: Bearer {BUILT_IN_FORGE_API_KEY}         │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 4. Manus Platform: プッシュ通知を送信                        │
│    - ブラウザ通知（Web Push API）                           │
│    - 管理者のブラウザに通知が表示される                      │
└─────────────────────────────────────────────────────────────┘
```

### 通知メッセージ生成

**日報提出時**:
```typescript
const title = `(${formatDate(new Date(), 'dd/MM/HH:mm')}) :〔${staffName}〕さんが日報を提出しました。`;
const content = `配達数: ${totalCount}件\n報告日: ${reportDate}\n割当エリア: ${areaName}`;
```

**出勤時**:
```typescript
const title = `〔${staffName}〕さんが出勤しました`;
const content = `出勤時刻: ${checkInTime}`;
```

**3回目以降のキャンセル時**:
```typescript
const title = `〔${staffName}〕さんが管理者への連絡を希望しています`;
const content = `出勤キャンセルが2回を超えました。連絡をお願いします。`;
```

### 日報未提出リマインダー（cron）

**cron設定**:
```typescript
import cron from 'node-cron';

// 毎日18:00（日本時間）に実行
cron.schedule('0 18 * * *', async () => {
  const today = formatDate(new Date(), 'yyyy-MM-dd');
  
  // 本日の日報を提出していないスタッフを取得
  const staffsWithoutReport = await getStaffsWithoutReport(today);
  
  if (staffsWithoutReport.length > 0) {
    const staffNames = staffsWithoutReport.map(s => `- ${s.name}`).join('\n');
    const title = '日報未提出のスタッフがいます';
    const content = `以下のスタッフが本日の日報を提出していません：\n${staffNames}`;
    
    await notifyOwner({ title, content });
  }
}, {
  timezone: 'Asia/Tokyo',
});
```

---

## 11. 認証フローの詳細

### スタッフログインフロー

```
┌─────────────────────────────────────────────────────────────┐
│ 1. ログイン画面: スタッフタブ                                │
│    - スタッフIDと電話番号を入力                              │
│    - 「ログイン」ボタンをクリック                            │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. tRPC Client: auth.loginStaff.useMutation()               │
│    - mutate({ staffId, phoneNumber })を実行                 │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP POST /api/trpc/auth.loginStaff
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. tRPC Server: auth.loginStaff (publicProcedure)          │
│    - 入力値をzodスキーマでバリデーション                      │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 4. DB Helper: getStaffByIdAndPhone()                        │
│    - SELECT * FROM staffs WHERE staffId = ? AND             │
│      phoneNumber = ?                                        │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 5. 認証チェック                                              │
│    - スタッフが存在しない → UNAUTHORIZED エラー              │
│    - スタッフが存在する → 次へ                               │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 6. JWTトークン生成                                           │
│    - jwt.sign({ staffId, role: 'user' }, JWT_SECRET)       │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 7. セッションCookie設定                                      │
│    - res.cookie('session', token, {                         │
│        httpOnly: true,                                      │
│        secure: true,                                        │
│        sameSite: 'strict',                                  │
│        maxAge: 7 * 24 * 60 * 60 * 1000  // 7日間           │
│      })                                                     │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 8. レスポンスを返す                                          │
│    - { success: true, user: { ... }, token }               │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP 200 OK
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 9. tRPC Client: onSuccess コールバック                       │
│    - トースト通知: "ログインしました"                        │
│    - リダイレクト: /staff                                    │
└─────────────────────────────────────────────────────────────┘
```

### 管理者ログインフロー

```
┌─────────────────────────────────────────────────────────────┐
│ 1. ログイン画面: 管理者タブ                                  │
│    - 管理者IDとパスワードを入力                              │
│    - 「ログイン」ボタンをクリック                            │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 2. tRPC Client: auth.loginAdmin.useMutation()               │
│    - mutate({ adminId, password })を実行                    │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP POST /api/trpc/auth.loginAdmin
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 3. tRPC Server: auth.loginAdmin (publicProcedure)          │
│    - 入力値をzodスキーマでバリデーション                      │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 4. DB Helper: getAdminById()                                │
│    - SELECT * FROM admins WHERE adminId = ?                 │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 5. パスワード検証                                            │
│    - bcrypt.compare(password, passwordHash)                 │
│    - 一致しない → UNAUTHORIZED エラー                        │
│    - 一致する → 次へ                                         │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 6. JWTトークン生成                                           │
│    - jwt.sign({ adminId, role: 'admin' }, JWT_SECRET)      │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 7. セッションCookie設定                                      │
│    - res.cookie('session', token, { ... })                  │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 8. レスポンスを返す                                          │
│    - { success: true, user: { ... }, token }               │
└────────────────────────┬────────────────────────────────────┘
                         │ HTTP 200 OK
                         ▼
┌─────────────────────────────────────────────────────────────┐
│ 9. tRPC Client: onSuccess コールバック                       │
│    - トースト通知: "ログインしました"                        │
│    - リダイレクト: /admin                                    │
└─────────────────────────────────────────────────────────────┘
```

### 認証状態の確認

**リクエストごとの認証チェック**:
```typescript
// server/_core/context.ts
export const createContext = async ({ req, res }: CreateContextOptions) => {
  const token = req.cookies.session;
  
  if (!token) {
    return { req, res, user: null };
  }
  
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as JWTPayload;
    
    // スタッフの場合
    if (decoded.role === 'user') {
      const staff = await getStaffById(decoded.staffId);
      return {
        req,
        res,
        user: {
          id: staff.id,
          staffId: staff.staffId,
          name: staff.name,
          role: 'user',
        },
      };
    }
    
    // 管理者の場合
    if (decoded.role === 'admin') {
      const admin = await getAdminById(decoded.adminId);
      return {
        req,
        res,
        user: {
          id: admin.id,
          adminId: admin.adminId,
          role: 'admin',
        },
      };
    }
  } catch (error) {
    return { req, res, user: null };
  }
  
  return { req, res, user: null };
};
```

**protectedProcedure**:
```typescript
export const protectedProcedure = publicProcedure.use(({ ctx, next }) => {
  if (!ctx.user) {
    throw new TRPCError({ code: 'UNAUTHORIZED' });
  }
  return next({ ctx: { ...ctx, user: ctx.user } });
});
```

---

## 12. データベーススキーマ詳細

### staffsテーブル

```sql
CREATE TABLE staffs (
  id INT AUTO_INCREMENT PRIMARY KEY,
  staffId VARCHAR(255) NOT NULL UNIQUE,
  name VARCHAR(255) NOT NULL,
  phoneNumber VARCHAR(20) NOT NULL,
  address TEXT,
  joinDate DATE NOT NULL,
  assignedAreaId INT,
  bankInfo TEXT,
  dispatchCompany VARCHAR(255),
  priceParcel INT DEFAULT 0,
  pricePost INT DEFAULT 0,
  priceSize160 INT DEFAULT 0,
  priceSize170 INT DEFAULT 0,
  priceSize180 INT DEFAULT 0,
  priceSize200 INT DEFAULT 0,
  priceCashOnDelivery INT DEFAULT 0,
  leaseFee INT DEFAULT 0,
  royaltyRate DECIMAL(5, 2) DEFAULT 0.00,
  assignedVehicleId INT,
  referrerId INT,
  profileImageUrl TEXT,
  status ENUM('active', 'inactive') DEFAULT 'active',
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (assignedAreaId) REFERENCES areas(id) ON DELETE SET NULL,
  FOREIGN KEY (assignedVehicleId) REFERENCES vehicles(id) ON DELETE SET NULL,
  FOREIGN KEY (referrerId) REFERENCES staffs(id) ON DELETE SET NULL,
  INDEX idx_staffId (staffId),
  INDEX idx_status (status),
  INDEX idx_assignedAreaId (assignedAreaId),
  INDEX idx_assignedVehicleId (assignedVehicleId),
  INDEX idx_referrerId (referrerId)
);
```

### dailyReportsテーブル

```sql
CREATE TABLE dailyReports (
  id INT AUTO_INCREMENT PRIMARY KEY,
  staffId VARCHAR(255) NOT NULL,
  reportDate DATE NOT NULL,
  assignedAreaId INT,
  parcelCount INT DEFAULT 0,
  postCount INT DEFAULT 0,
  largeItem160 INT DEFAULT 0,
  largeItem170 INT DEFAULT 0,
  largeItem180 INT DEFAULT 0,
  largeItem200 INT DEFAULT 0,
  largeItem210 INT DEFAULT 0,
  cashOnDelivery INT DEFAULT 0,
  troubleReport TEXT,
  tomorrowSchedule VARCHAR(50),
  settlementImageUrl TEXT,
  otherNotes TEXT,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (staffId) REFERENCES staffs(staffId) ON DELETE CASCADE,
  FOREIGN KEY (assignedAreaId) REFERENCES areas(id) ON DELETE SET NULL,
  UNIQUE KEY unique_staff_date (staffId, reportDate),
  INDEX idx_staffId (staffId),
  INDEX idx_reportDate (reportDate),
  INDEX idx_assignedAreaId (assignedAreaId)
);
```

### vehiclesテーブル

```sql
CREATE TABLE vehicles (
  id INT AUTO_INCREMENT PRIMARY KEY,
  vehicleModel VARCHAR(255) NOT NULL,
  licensePlate VARCHAR(50) NOT NULL UNIQUE,
  inspectionDate DATE NOT NULL,
  oilChangeDate DATE NOT NULL,
  inspectionCertUrl TEXT,
  insuranceCertUrl TEXT,
  repairCount INT DEFAULT 0,
  repairCost INT DEFAULT 0,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_licensePlate (licensePlate),
  INDEX idx_inspectionDate (inspectionDate),
  INDEX idx_oilChangeDate (oilChangeDate)
);
```

### attendanceRecordsテーブル

```sql
CREATE TABLE attendanceRecords (
  id INT AUTO_INCREMENT PRIMARY KEY,
  staffId VARCHAR(255) NOT NULL,
  attendanceDate DATE NOT NULL,
  checkInTime TIME NOT NULL,
  cancelCount INT DEFAULT 0,
  canCancel BOOLEAN DEFAULT TRUE,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (staffId) REFERENCES staffs(staffId) ON DELETE CASCADE,
  UNIQUE KEY unique_staff_attendance (staffId, attendanceDate),
  INDEX idx_staffId (staffId),
  INDEX idx_attendanceDate (attendanceDate)
);
```

### areasテーブル

```sql
CREATE TABLE areas (
  id INT AUTO_INCREMENT PRIMARY KEY,
  areaName VARCHAR(255) NOT NULL UNIQUE,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_areaName (areaName)
);
```

### adminsテーブル

```sql
CREATE TABLE admins (
  id INT AUTO_INCREMENT PRIMARY KEY,
  adminId VARCHAR(255) NOT NULL UNIQUE,
  passwordHash VARCHAR(255) NOT NULL,
  createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
  updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  INDEX idx_adminId (adminId)
);
```

---

## 13. エラーハンドリング

### tRPCエラーコード

| コード | 説明 | HTTPステータス |
|--------|------|---------------|
| `BAD_REQUEST` | 入力値が不正 | 400 |
| `UNAUTHORIZED` | 認証が必要 | 401 |
| `FORBIDDEN` | 権限がない | 403 |
| `NOT_FOUND` | リソースが存在しない | 404 |
| `INTERNAL_SERVER_ERROR` | サーバーエラー | 500 |

### エラーハンドリングパターン

**クライアント側**:
```typescript
const mutation = trpc.dailyReport.submit.useMutation({
  onSuccess: () => {
    toast.success('日報を提出しました');
  },
  onError: (error) => {
    if (error.data?.code === 'UNAUTHORIZED') {
      toast.error('ログインが必要です');
      router.push('/');
    } else if (error.data?.code === 'BAD_REQUEST') {
      toast.error('入力値が不正です');
    } else {
      toast.error('日報の提出に失敗しました');
    }
  },
});
```

**サーバー側**:
```typescript
export const dailyReportRouter = router({
  submit: protectedProcedure
    .input(z.object({ ... }))
    .mutation(async ({ input, ctx }) => {
      try {
        // バリデーション
        if (!input.staffId) {
          throw new TRPCError({
            code: 'BAD_REQUEST',
            message: 'スタッフIDが必要です',
          });
        }
        
        // データベース操作
        const result = await upsertDailyReport(input);
        
        // 通知送信
        await notifyOwner({ title, content });
        
        return { success: true, reportId: result.id };
      } catch (error) {
        if (error instanceof TRPCError) {
          throw error;
        }
        throw new TRPCError({
          code: 'INTERNAL_SERVER_ERROR',
          message: '日報の提出に失敗しました',
          cause: error,
        });
      }
    }),
});
```

---

## 14. パフォーマンス最適化

### データベースクエリ最適化

**インデックスの活用**:
- `staffId`, `reportDate`, `attendanceDate`などの頻繁に検索されるカラムにインデックスを設定
- 複合インデックス: `(staffId, reportDate)` で日報の重複チェックを高速化

**N+1問題の回避**:
```typescript
// ❌ N+1問題
const reports = await db.select().from(dailyReports);
for (const report of reports) {
  const staff = await db.select().from(staffs).where(eq(staffs.staffId, report.staffId));
  report.staffName = staff.name;
}

// ✅ JOIN で一度に取得
const reports = await db
  .select({
    ...dailyReports,
    staffName: staffs.name,
  })
  .from(dailyReports)
  .leftJoin(staffs, eq(dailyReports.staffId, staffs.staffId));
```

### フロントエンド最適化

**React.memo**:
```typescript
const StaffCard = React.memo(({ staff }) => {
  return <div>{staff.name}</div>;
});
```

**useMemo**:
```typescript
const totalCount = useMemo(() => {
  return (
    parcelCount +
    postCount +
    largeItem160 +
    largeItem170 +
    largeItem180 +
    largeItem200 +
    largeItem210 +
    cashOnDelivery
  );
}, [parcelCount, postCount, largeItem160, largeItem170, largeItem180, largeItem200, largeItem210, cashOnDelivery]);
```

**仮想スクロール**:
- 日報一覧が1000件を超える場合: react-windowを使用

**画像の遅延読み込み**:
```typescript
<img src={imageUrl} loading="lazy" alt="..." />
```

---

以上が「Diamond GP on Delivery」の詳細技術仕様書です。


---

## 5. 編集画面の詳細仕様

### 5.1 スタッフ編集画面（管理者）

**画面構成**:
- ダイアログ形式（モーダル）
- 最大幅: 600px
- スクロール可能

**フォーム項目**:

1. **基本情報セクション**
   - **スタッフID**
     - フィールド名: `staffId`
     - 型: string
     - 必須: ✅
     - バリデーション: 英数字のみ、3-20文字
     - プレースホルダー: "例: staff001"
   
   - **名前**
     - フィールド名: `name`
     - 型: string
     - 必須: ✅
     - バリデーション: 1-50文字
     - プレースホルダー: "例: 山田太郎"
   
   - **電話番号**
     - フィールド名: `phone`
     - 型: string
     - 必須: ✅
     - バリデーション: 10-11桁の数字（ハイフンなし）
     - プレースホルダー: "例: 09012345678"
     - 入力制限: 数字のみ
   
   - **メールアドレス**
     - フィールド名: `email`
     - 型: string
     - 必須: ❌
     - バリデーション: メール形式
     - プレースホルダー: "例: yamada@example.com"

2. **雇用情報セクション**
   - **雇用形態**
     - フィールド名: `employmentType`
     - 型: select
     - 必須: ✅
     - 選択肢:
       - `業務委託` (デフォルト)
       - `正社員`
       - `アルバイト`
       - `契約社員`
   
   - **入社日**
     - フィールド名: `joinDate`
     - 型: date
     - 必須: ✅
     - フォーマット: YYYY-MM-DD
     - デフォルト: 今日の日付
   
   - **ステータス**
     - フィールド名: `status`
     - 型: select
     - 必須: ✅
     - 選択肢:
       - `active` (在籍中) - デフォルト
       - `inactive` (退職済み)
       - `on_leave` (休職中)

3. **担当情報セクション**
   - **担当エリア**
     - フィールド名: `areaId`
     - 型: select
     - 必須: ❌
     - データソース: `areas`テーブル
     - 表示形式: `{areaCode} - {areaName}`
     - 例: "A01 - 東京都千代田区"
   
   - **担当車両**
     - フィールド名: `vehicleId`
     - 型: select
     - 必須: ❌
     - データソース: `vehicles`テーブル
     - 表示形式: `{vehicleNumber} ({maker} {model})`
     - 例: "品川 500 あ 1234 (トヨタ ハイエース)"
     - フィルター: `status = 'available'` のみ表示

4. **給与情報セクション**
   - **基本給**
     - フィールド名: `baseSalary`
     - 型: number
     - 必須: ❌
     - 単位: 円
     - 最小値: 0
     - 最大値: 10,000,000
     - プレースホルダー: "例: 250000"
   
   - **歩合率**
     - フィールド名: `commissionRate`
     - 型: number
     - 必須: ❌
     - 単位: %
     - 最小値: 0
     - 最大値: 100
     - ステップ: 0.1
     - プレースホルダー: "例: 15.5"

5. **紹介情報セクション**
   - **紹介者**
     - フィールド名: `referrerId`
     - 型: select
     - 必須: ❌
     - データソース: `staffs`テーブル（自分以外）
     - 表示形式: `{name} ({staffId})`
     - 例: "山田太郎 (staff001)"
   
   - **紹介日**
     - フィールド名: `referralDate`
     - 型: date
     - 必須: ❌（referrerIdが設定されている場合は必須）
     - フォーマット: YYYY-MM-DD
     - 条件付き表示: `referrerId`が設定されている場合のみ表示

6. **備考セクション**
   - **備考**
     - フィールド名: `notes`
     - 型: textarea
     - 必須: ❌
     - 最大文字数: 500文字
     - 行数: 4行
     - プレースホルダー: "スタッフに関する特記事項を入力してください"

**ボタン**:
- **キャンセル**: ダイアログを閉じる（変更を破棄）
- **保存**: バリデーション → API送信 → 成功時にダイアログを閉じる

**バリデーションエラー表示**:
- フィールド下に赤文字で表示
- エラー例:
  - "スタッフIDは必須です"
  - "電話番号は10-11桁の数字で入力してください"
  - "メールアドレスの形式が正しくありません"

**API連携**:
- エンドポイント: `trpc.staff.update.useMutation()`
- リクエストボディ: 上記全フィールド
- 成功時:
  - トースト表示: "スタッフ情報を更新しました"
  - `trpc.staff.list.invalidate()` でリスト再取得
  - ダイアログを閉じる
- エラー時:
  - トースト表示: エラーメッセージ
  - ダイアログは開いたまま

---

### 5.2 車両編集画面（管理者）

**画面構成**:
- ダイアログ形式（モーダル）
- 最大幅: 600px
- スクロール可能

**フォーム項目**:

1. **車両基本情報セクション**
   - **車両番号**
     - フィールド名: `vehicleNumber`
     - 型: string
     - 必須: ✅
     - バリデーション: 1-50文字
     - プレースホルダー: "例: 品川 500 あ 1234"
   
   - **メーカー**
     - フィールド名: `maker`
     - 型: string
     - 必須: ✅
     - バリデーション: 1-50文字
     - プレースホルダー: "例: トヨタ"
   
   - **車種**
     - フィールド名: `model`
     - 型: string
     - 必須: ✅
     - バリデーション: 1-50文字
     - プレースホルダー: "例: ハイエース"
   
   - **年式**
     - フィールド名: `year`
     - 型: number
     - 必須: ✅
     - 最小値: 1900
     - 最大値: 現在年 + 1
     - プレースホルダー: "例: 2020"

2. **メンテナンス情報セクション**
   - **車検期日**
     - フィールド名: `inspectionDate`
     - 型: date
     - 必須: ✅
     - フォーマット: YYYY-MM-DD
     - 警告表示: 30日以内の場合は黄色、過ぎている場合は赤色
   
   - **オイル交換期日**
     - フィールド名: `oilChangeDate`
     - 型: date
     - 必須: ❌
     - フォーマット: YYYY-MM-DD
     - 警告表示: 7日以内の場合は黄色、過ぎている場合は赤色
   
   - **走行距離**
     - フィールド名: `mileage`
     - 型: number
     - 必須: ❌
     - 単位: km
     - 最小値: 0
     - 最大値: 1,000,000
     - プレースホルダー: "例: 50000"

3. **ステータスセクション**
   - **ステータス**
     - フィールド名: `status`
     - 型: select
     - 必須: ✅
     - 選択肢:
       - `available` (利用可能) - デフォルト
       - `in_use` (使用中)
       - `maintenance` (整備中)
       - `retired` (廃車)
   
   - **担当スタッフ**
     - フィールド名: `assignedStaffId`
     - 型: select
     - 必須: ❌
     - データソース: `staffs`テーブル（status = 'active'のみ）
     - 表示形式: `{name} ({staffId})`
     - 例: "山田太郎 (staff001)"
     - 条件付き無効化: `status = 'retired'` の場合は選択不可

4. **備考セクション**
   - **備考**
     - フィールド名: `notes`
     - 型: textarea
     - 必須: ❌
     - 最大文字数: 500文字
     - 行数: 4行
     - プレースホルダー: "車両に関する特記事項を入力してください"

**ボタン**:
- **キャンセル**: ダイアログを閉じる（変更を破棄）
- **保存**: バリデーション → API送信 → 成功時にダイアログを閉じる

**バリデーションエラー表示**:
- フィールド下に赤文字で表示
- エラー例:
  - "車両番号は必須です"
  - "年式は1900年以降で入力してください"
  - "車検期日は必須です"

**API連携**:
- エンドポイント: `trpc.vehicle.update.useMutation()`
- リクエストボディ: 上記全フィールド
- 成功時:
  - トースト表示: "車両情報を更新しました"
  - `trpc.vehicle.list.invalidate()` でリスト再取得
  - ダイアログを閉じる
- エラー時:
  - トースト表示: エラーメッセージ
  - ダイアログは開いたまま

---

### 5.3 エリア編集画面（管理者）

**画面構成**:
- ダイアログ形式（モーダル）
- 最大幅: 500px

**フォーム項目**:

1. **エリアコード**
   - フィールド名: `areaCode`
   - 型: string
   - 必須: ✅
   - バリデーション: 英数字のみ、2-10文字
   - プレースホルダー: "例: A01"
   - 編集不可: 既存エリアの場合は編集不可（新規作成時のみ入力可）

2. **エリア名**
   - フィールド名: `areaName`
   - 型: string
   - 必須: ✅
   - バリデーション: 1-100文字
   - プレースホルダー: "例: 東京都千代田区"

3. **説明**
   - フィールド名: `description`
   - 型: textarea
   - 必須: ❌
   - 最大文字数: 200文字
   - 行数: 3行
   - プレースホルダー: "エリアの詳細情報を入力してください"

**ボタン**:
- **キャンセル**: ダイアログを閉じる
- **保存**: バリデーション → API送信 → 成功時にダイアログを閉じる

**API連携**:
- エンドポイント: `trpc.area.update.useMutation()` または `trpc.area.create.useMutation()`
- 成功時:
  - トースト表示: "エリア情報を更新しました" または "エリアを作成しました"
  - `trpc.area.list.invalidate()` でリスト再取得
  - ダイアログを閉じる

---

### 5.4 日報編集画面（スタッフ）

**画面構成**:
- ページ全体（/submit-report）
- カード形式のフォーム

**フォーム項目**:

1. **配達数セクション**
   - **宅配便**
     - フィールド名: `deliveryCount`
     - 型: number
     - 必須: ✅
     - 最小値: 0
     - 最大値: 999
     - デフォルト: 0
     - 単位: 件
     - アイコン: 📦（青色）
   
   - **ポスト投函**
     - フィールド名: `postCount`
     - 型: number
     - 必須: ✅
     - 最小値: 0
     - 最大値: 999
     - デフォルト: 0
     - 単位: 件
     - アイコン: 📮（緑色）
   
   - **大型荷物**
     - フィールド名: `largeItemCount`
     - 型: number
     - 必須: ✅
     - 最小値: 0
     - 最大値: 999
     - デフォルト: 0
     - 単位: 件
     - アイコン: 📦（オレンジ色）
   
   - **代引き**
     - フィールド名: `codCount`
     - 型: number
     - 必須: ✅
     - 最小値: 0
     - 最大値: 999
     - デフォルト: 0
     - 単位: 件
     - アイコン: 💰（紫色）

2. **合計表示**
   - 自動計算: `deliveryCount + postCount + largeItemCount + codCount`
   - 表示位置: フォーム下部
   - スタイル: 大きく太字で表示
   - 例: "合計: 150件"

3. **勤務時間セクション**
   - **出発時刻**
     - フィールド名: `departureTime`
     - 型: time
     - 必須: ✅
     - フォーマット: HH:mm
     - プレースホルダー: "例: 08:00"
   
   - **帰着時刻**
     - フィールド名: `returnTime`
     - 型: time
     - 必須: ✅
     - フォーマット: HH:mm
     - プレースホルダー: "例: 18:00"
     - バリデーション: `departureTime`より後の時刻

4. **走行距離セクション**
   - **走行距離**
     - フィールド名: `mileage`
     - 型: number
     - 必須: ✅
     - 最小値: 0
     - 最大値: 999
     - デフォルト: 0
     - 単位: km
     - プレースホルダー: "例: 120"

5. **備考セクション**
   - **備考**
     - フィールド名: `notes`
     - 型: textarea
     - 必須: ❌
     - 最大文字数: 500文字
     - 行数: 4行
     - プレースホルダー: "特記事項があれば入力してください"

**ボタン**:
- **提出**: バリデーション → API送信 → 成功時にホーム画面へ遷移

**バリデーションエラー表示**:
- フィールド下に赤文字で表示
- エラー例:
  - "配達数は0以上999以下で入力してください"
  - "帰着時刻は出発時刻より後に設定してください"
  - "本日の日報は既に提出済みです"

**API連携**:
- エンドポイント: `trpc.dailyReport.submit.useMutation()`
- リクエストボディ: 上記全フィールド + `reportDate`（自動設定：今日の日付）
- 成功時:
  - トースト表示: "日報を提出しました"
  - 管理者に通知送信
  - ホーム画面（/）へリダイレクト
  - `trpc.dailyReport.myReports.invalidate()` でデータ再取得
- エラー時:
  - トースト表示: エラーメッセージ
  - フォームは開いたまま

---

### 5.5 修理予約画面（スタッフ）

**画面構成**:
- ページ全体（/repair-booking）
- カード形式のフォーム

**フォーム項目**:

1. **車両番号**
   - フィールド名: `vehicleNumber`
   - 型: text（読み取り専用）
   - 必須: ✅
   - 自動入力: 担当車両の車両番号
   - 例: "品川 500 あ 1234"

2. **修理内容**
   - フィールド名: `repairDetails`
   - 型: textarea
   - 必須: ✅
   - 最大文字数: 500文字
   - 行数: 5行
   - プレースホルダー: "修理が必要な箇所や症状を詳しく入力してください"

3. **希望日**
   - フィールド名: `preferredDate`
   - 型: date
   - 必須: ✅
   - フォーマット: YYYY-MM-DD
   - 最小値: 今日の日付
   - プレースホルダー: "修理希望日を選択してください"

4. **緊急度**
   - フィールド名: `urgency`
   - 型: select
   - 必須: ✅
   - 選択肢:
     - `low` (低) - "1週間以内"
     - `medium` (中) - "3日以内"
     - `high` (高) - "至急（翌日まで）"

**ボタン**:
- **予約送信**: バリデーション → 管理者に通知送信 → 成功時にホーム画面へ遷移

**API連携**:
- エンドポイント: `trpc.system.notifyOwner.useMutation()`
- 通知内容:
  ```
  タイトル: 🔧 修理予約リクエスト
  内容:
  スタッフ: {スタッフ名} ({スタッフID})
  車両番号: {vehicleNumber}
  修理内容: {repairDetails}
  希望日: {preferredDate}
  緊急度: {urgency}
  ```
- 成功時:
  - トースト表示: "修理予約を送信しました"
  - ホーム画面（/）へリダイレクト

---

### 5.6 人材紹介画面（スタッフ）

**画面構成**:
- ページ全体（/referral）
- カード形式のフォーム

**フォーム項目**:

1. **紹介者情報**
   - **あなたの名前**
     - フィールド名: `referrerName`
     - 型: text（読み取り専用）
     - 自動入力: ログイン中のスタッフ名
     - 例: "山田太郎"

2. **被紹介者情報**
   - **名前**
     - フィールド名: `refereeName`
     - 型: string
     - 必須: ✅
     - バリデーション: 1-50文字
     - プレースホルダー: "例: 佐藤次郎"
   
   - **電話番号**
     - フィールド名: `refereePhone`
     - 型: string
     - 必須: ✅
     - バリデーション: 10-11桁の数字（ハイフンなし）
     - プレースホルダー: "例: 09087654321"
     - 入力制限: 数字のみ
   
   - **メールアドレス**
     - フィールド名: `refereeEmail`
     - 型: string
     - 必須: ❌
     - バリデーション: メール形式
     - プレースホルダー: "例: sato@example.com"
   
   - **経験年数**
     - フィールド名: `experience`
     - 型: select
     - 必須: ✅
     - 選択肢:
       - `未経験`
       - `1年未満`
       - `1-3年`
       - `3-5年`
       - `5年以上`

3. **備考**
   - フィールド名: `notes`
   - 型: textarea
   - 必須: ❌
   - 最大文字数: 500文字
   - 行数: 4行
   - プレースホルダー: "紹介者の特記事項があれば入力してください"

**ボタン**:
- **紹介を送信**: バリデーション → 管理者に通知送信 → 成功時にホーム画面へ遷移

**API連携**:
- エンドポイント: `trpc.system.notifyOwner.useMutation()`
- 通知内容:
  ```
  タイトル: 👥 人材紹介
  内容:
  紹介者: {referrerName} ({スタッフID})
  被紹介者名: {refereeName}
  電話番号: {refereePhone}
  メール: {refereeEmail}
  経験年数: {experience}
  備考: {notes}
  ```
- 成功時:
  - トースト表示: "人材紹介を送信しました"
  - ホーム画面（/）へリダイレクト

---

## 6. グラフの詳細仕様

### 6.1 配達数推移グラフ（スタッフページ）

**グラフタイプ**: 折れ線グラフ（Line Chart）

**データソース**:
- API: `trpc.dailyReport.myReports.useQuery()`
- 期間: 過去7日間（今日を含む）
- フィルター: ログイン中のスタッフの日報のみ

**データ処理**:
```typescript
// 過去7日間の日付配列を生成
const last7Days = Array.from({ length: 7 }, (_, i) => {
  const date = new Date();
  date.setDate(date.getDate() - (6 - i));
  return date.toISOString().split('T')[0]; // YYYY-MM-DD
});

// 各日付の配達数を集計
const chartData = last7Days.map(date => {
  const report = reports.find(r => r.reportDate === date);
  return {
    date: new Date(date).toLocaleDateString('ja-JP', { month: 'short', day: 'numeric' }), // "1月1日"
    配達数: report 
      ? report.deliveryCount + report.postCount + report.largeItemCount + report.codCount 
      : 0
  };
});
```

**グラフ設定**:
- X軸: 日付（"1月1日"形式）
- Y軸: 配達数（件）
- 線の色: 青色（#3B82F6）
- 線の太さ: 2px
- ドット: 各データポイントに表示
- ドットサイズ: 4px
- ホバー時: ツールチップ表示（"1月1日: 150件"）
- グリッド: Y軸のみ表示（薄いグレー）
- アニメーション: 有効（初回表示時）

**空データ時の表示**:
- メッセージ: "まだ日報が提出されていません"
- スタイル: 中央揃え、グレー文字

**レスポンシブ**:
- モバイル: 高さ250px
- タブレット以上: 高さ300px

---

### 6.2 週別配達数推移グラフ（スタッフページ）

**グラフタイプ**: 棒グラフ（Bar Chart）

**データソース**:
- API: `trpc.dailyReport.myReports.useQuery()`
- 期間: 過去4週間（今週を含む）
- フィルター: ログイン中のスタッフの日報のみ

**データ処理**:
```typescript
// 過去4週間の週配列を生成
const last4Weeks = Array.from({ length: 4 }, (_, i) => {
  const weekStart = new Date();
  weekStart.setDate(weekStart.getDate() - weekStart.getDay() - (3 - i) * 7); // 月曜日始まり
  const weekEnd = new Date(weekStart);
  weekEnd.setDate(weekStart.getDate() + 6);
  return {
    label: `${weekStart.getMonth() + 1}/${weekStart.getDate()}-${weekEnd.getMonth() + 1}/${weekEnd.getDate()}`,
    start: weekStart.toISOString().split('T')[0],
    end: weekEnd.toISOString().split('T')[0]
  };
});

// 各週の配達数を集計
const chartData = last4Weeks.map(week => {
  const weekReports = reports.filter(r => 
    r.reportDate >= week.start && r.reportDate <= week.end
  );
  const total = weekReports.reduce((sum, r) => 
    sum + r.deliveryCount + r.postCount + r.largeItemCount + r.codCount, 0
  );
  return {
    週: week.label,
    配達数: total
  };
});
```

**グラフ設定**:
- X軸: 週（"1/1-1/7"形式）
- Y軸: 配達数（件）
- 棒の色: 青色（#3B82F6）
- 棒の角丸: 上部のみ4px
- ホバー時: ツールチップ表示（"1/1-1/7: 1,050件"）
- グリッド: Y軸のみ表示（薄いグレー）
- アニメーション: 有効（初回表示時）

**空データ時の表示**:
- メッセージ: "まだ日報が提出されていません"
- スタイル: 中央揃え、グレー文字

**レスポンシブ**:
- モバイル: 高さ250px
- タブレット以上: 高さ300px

---

### 6.3 スタッフ別配達数グラフ（管理者ページ - 概要）

**グラフタイプ**: 横棒グラフ（Horizontal Bar Chart）

**データソース**:
- API: `trpc.dailyReport.todayStats.useQuery()`
- 期間: 本日
- データ: 全スタッフの本日の配達数

**データ処理**:
```typescript
// スタッフ別の本日の配達数を集計
const chartData = todayStats
  .map(stat => ({
    スタッフ名: stat.staffName,
    配達数: stat.deliveryCount + stat.postCount + stat.largeItemCount + stat.codCount
  }))
  .sort((a, b) => b.配達数 - a.配達数) // 降順ソート
  .slice(0, 10); // 上位10名のみ表示
```

**グラフ設定**:
- X軸: 配達数（件）
- Y軸: スタッフ名
- 棒の色: グラデーション（青→紫）
- 棒の角丸: 右側のみ4px
- ホバー時: ツールチップ表示（"山田太郎: 150件"）
- グリッド: X軸のみ表示（薄いグレー）
- アニメーション: 有効（初回表示時）

**空データ時の表示**:
- メッセージ: "本日の日報がまだ提出されていません"
- スタイル: 中央揃え、グレー文字

**レスポンシブ**:
- モバイル: 高さ300px
- タブレット以上: 高さ400px

---

### 6.4 月別配達数推移グラフ（管理者ページ - 概要）

**グラフタイプ**: 折れ線グラフ（Line Chart）

**データソース**:
- API: `trpc.dailyReport.list.useQuery()`
- 期間: 過去6ヶ月（今月を含む）
- データ: 全スタッフの日報

**データ処理**:
```typescript
// 過去6ヶ月の月配列を生成
const last6Months = Array.from({ length: 6 }, (_, i) => {
  const date = new Date();
  date.setMonth(date.getMonth() - (5 - i));
  return {
    label: `${date.getFullYear()}年${date.getMonth() + 1}月`,
    year: date.getFullYear(),
    month: date.getMonth() + 1
  };
});

// 各月の配達数を集計
const chartData = last6Months.map(month => {
  const monthReports = reports.filter(r => {
    const reportDate = new Date(r.reportDate);
    return reportDate.getFullYear() === month.year && 
           reportDate.getMonth() + 1 === month.month;
  });
  const total = monthReports.reduce((sum, r) => 
    sum + r.deliveryCount + r.postCount + r.largeItemCount + r.codCount, 0
  );
  return {
    月: month.label,
    配達数: total
  };
});
```

**グラフ設定**:
- X軸: 月（"2024年1月"形式）
- Y軸: 配達数（件）
- 線の色: 青色（#3B82F6）
- 線の太さ: 3px
- ドット: 各データポイントに表示
- ドットサイズ: 5px
- ホバー時: ツールチップ表示（"2024年1月: 4,500件"）
- グリッド: Y軸のみ表示（薄いグレー）
- アニメーション: 有効（初回表示時）

**空データ時の表示**:
- メッセージ: "まだ日報が提出されていません"
- スタイル: 中央揃え、グレー文字

**レスポンシブ**:
- モバイル: 高さ250px
- タブレット以上: 高さ300px

---

## 7. リアルタイム連動の詳細

### 7.1 自動リフレッシュ（Polling）

**対象画面**:
- スタッフページ: ホーム画面（ダッシュボード）
- 管理者ページ: 概要画面

**設定**:
```typescript
const { data, isLoading } = trpc.dailyReport.myReports.useQuery(undefined, {
  refetchInterval: 5000, // 5秒ごとに自動再取得
  refetchOnWindowFocus: true, // ウィンドウフォーカス時に再取得
  refetchOnReconnect: true, // ネットワーク再接続時に再取得
});
```

**動作**:
1. 初回ロード時にデータ取得
2. 5秒ごとにバックグラウンドで再取得
3. データが更新されていれば画面を自動更新
4. ユーザーが他のタブから戻ってきた時も再取得

**メリット**:
- スタッフが日報を提出すると、5秒以内に管理者画面に反映
- 他のスタッフの出勤状況がリアルタイムで表示
- ページをリロードする必要なし

---

### 7.2 楽観的更新（Optimistic Update）

**対象操作**:
- 日報提出
- 出勤ボタン押下
- スタッフ情報編集
- 車両情報編集

**実装例（日報提出）**:
```typescript
const submitMutation = trpc.dailyReport.submit.useMutation({
  onMutate: async (newReport) => {
    // 1. 進行中のクエリをキャンセル
    await trpcUtils.dailyReport.myReports.cancel();
    
    // 2. 現在のデータを保存（ロールバック用）
    const previousReports = trpcUtils.dailyReport.myReports.getData();
    
    // 3. 楽観的にUIを更新（APIレスポンスを待たずに）
    trpcUtils.dailyReport.myReports.setData(undefined, (old) => 
      old ? [...old, newReport] : [newReport]
    );
    
    return { previousReports };
  },
  onError: (err, newReport, context) => {
    // 4. エラー時はロールバック
    trpcUtils.dailyReport.myReports.setData(undefined, context.previousReports);
    toast.error("日報の提出に失敗しました");
  },
  onSuccess: () => {
    // 5. 成功時は関連データを再取得
    trpcUtils.dailyReport.myReports.invalidate();
    trpcUtils.dailyReport.todayStats.invalidate();
    toast.success("日報を提出しました");
  }
});
```

**動作フロー**:
1. ユーザーが「提出」ボタンをクリック
2. 即座にUIが更新される（ローディング表示なし）
3. バックグラウンドでAPIリクエスト送信
4. 成功すれば最新データで上書き、失敗すれば元に戻す

**メリット**:
- 体感速度が大幅に向上
- ネットワーク遅延を感じさせない
- ユーザーエクスペリエンスの向上

---

### 7.3 データ無効化（Invalidation）

**トリガー**:
- 日報提出後
- 出勤/キャンセル後
- スタッフ情報編集後
- 車両情報編集後
- エリア情報編集後

**実装例**:
```typescript
const submitMutation = trpc.dailyReport.submit.useMutation({
  onSuccess: () => {
    // 関連する全てのクエリを無効化して再取得
    trpcUtils.dailyReport.myReports.invalidate(); // 自分の日報一覧
    trpcUtils.dailyReport.todayStats.invalidate(); // 本日の統計
    trpcUtils.dailyReport.list.invalidate(); // 全日報一覧（管理者）
    trpcUtils.staff.me.invalidate(); // 自分の情報
  }
});
```

**連鎖的な更新**:
1. スタッフAが日報を提出
2. スタッフAのダッシュボードが更新（本日の実績、グラフ）
3. 管理者の概要画面が更新（本日の統計、スタッフ別グラフ）
4. 管理者の日報管理画面が更新（日報一覧テーブル）
5. 全て5秒以内に自動反映

---

### 7.4 キャッシュ戦略

**tRPC Query Cache**:
- デフォルトキャッシュ時間: 5分
- 自動リフレッシュ: 5秒ごと
- ステイルタイム: 0秒（常に最新データを取得）

**設定**:
```typescript
const trpc = createTRPCReact<AppRouter>();

export const TRPCProvider = ({ children }: { children: React.ReactNode }) => {
  const [queryClient] = useState(() => new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 0, // データは常にステイル（再取得が必要）
        cacheTime: 5 * 60 * 1000, // 5分間キャッシュ
        refetchOnWindowFocus: true, // フォーカス時に再取得
        refetchOnReconnect: true, // 再接続時に再取得
        retry: 1, // 失敗時に1回だけリトライ
      },
    },
  }));
  
  // ... 省略
};
```

**メリット**:
- 不要なAPIリクエストを削減
- ネットワーク負荷を軽減
- ユーザーエクスペリエンスの向上

---

## 8. エラーハンドリング

### 8.1 ネットワークエラー

**検出**:
- tRPCクライアントが自動検出
- タイムアウト: 30秒

**表示**:
- トースト: "ネットワークエラーが発生しました。もう一度お試しください。"
- スタイル: 赤色、エラーアイコン

**リトライ**:
- 自動リトライ: 1回
- ユーザー操作: 「再試行」ボタン

---

### 8.2 認証エラー

**検出**:
- tRPC context で `ctx.user` が `null`
- HTTPステータスコード: 401

**表示**:
- トースト: "セッションが切れました。再度ログインしてください。"
- 自動リダイレクト: ログイン画面（/login）

---

### 8.3 バリデーションエラー

**検出**:
- フロントエンドバリデーション（React Hook Form）
- バックエンドバリデーション（Zod）

**表示**:
- フィールド下に赤文字で表示
- 例: "電話番号は10-11桁の数字で入力してください"

---

### 8.4 サーバーエラー

**検出**:
- HTTPステータスコード: 500

**表示**:
- トースト: "サーバーエラーが発生しました。しばらくしてから再度お試しください。"
- スタイル: 赤色、エラーアイコン

**ログ**:
- サーバーログに記録
- エラー詳細をコンソールに出力

---

## 9. パフォーマンス最適化

### 9.1 コード分割（Code Splitting）

**実装**:
```typescript
import { lazy, Suspense } from 'react';

const Home = lazy(() => import('./pages/Home'));
const SubmitReport = lazy(() => import('./pages/SubmitReport'));
const AdminDashboard = lazy(() => import('./pages/admin/Dashboard'));

// ルーティング
<Suspense fallback={<LoadingSpinner />}>
  <Routes>
    <Route path="/" element={<Home />} />
    <Route path="/submit-report" element={<SubmitReport />} />
    <Route path="/admin" element={<AdminDashboard />} />
  </Routes>
</Suspense>
```

**メリット**:
- 初回ロード時間の短縮
- 必要なページのみをロード
- バンドルサイズの削減

---

### 9.2 画像最適化

**実装**:
- ロゴ画像: WebP形式、透過PNG
- サイズ: 最大200KB
- 遅延ロード: `loading="lazy"`

---

### 9.3 データベースインデックス

**設定**:
```typescript
// drizzle/schema.ts
export const dailyReports = sqliteTable('daily_reports', {
  // ... 省略
}, (table) => ({
  staffIdIdx: index('staff_id_idx').on(table.staffId), // スタッフIDにインデックス
  reportDateIdx: index('report_date_idx').on(table.reportDate), // 日付にインデックス
  staffDateIdx: index('staff_date_idx').on(table.staffId, table.reportDate), // 複合インデックス
}));
```

**メリット**:
- クエリ速度の向上
- データベース負荷の軽減

---

これで詳細な技術仕様書が完成しました。全ての画面、フォーム、グラフ、連動の仕組み、エラーハンドリング、パフォーマンス最適化について詳細に記載しています。

