# 開発環境セットアップガイド

このガイドでは、SQLite を使用してローカル開発環境でアプリケーションを起動する方法を説明します。

## 前提条件

- Node.js 18 以上
- pnpm（推奨）または npm

## セットアップ手順

### 1. 依存関係のインストール

```bash
pnpm install
```

### 2. 環境変数の設定

`.env.example` をコピーして `.env` ファイルを作成します。

```bash
cp .env.example .env
```

必要に応じて `.env` ファイルを編集してください。デフォルトでは `dev.db` という SQLite データベースが使用されます。

### 3. データベースの初期化

SQLite データベースを作成し、必要なテーブルを初期化します。

```bash
pnpm run db:init
```

このコマンドは、`dev.db` ファイルを作成し、以下のテーブルを作成します：
- `staffs` - スタッフ情報
- `daily_reports` - 日報データ

### 4. Manus データのエクスポート（オプション）

既存の `.manus` ディレクトリに Markdown ファイルがある場合、それらを JSON 形式にエクスポートできます。

```bash
pnpm run manus:export
```

このコマンドは、`.manus` ディレクトリ内の Markdown ファイルを解析し、`data/manus-export.json` に出力します。

### 5. データのインポート

エクスポートした JSON データを SQLite データベースにインポートします。

```bash
pnpm run manus:import data/manus-export.json
```

または、カスタム JSON ファイルを指定することもできます：

```bash
pnpm run manus:import path/to/your/data.json
```

### 6. 開発サーバーの起動

SQLite を使用して開発サーバーを起動します。

```bash
pnpm run dev:sqlite
```

サーバーが起動したら、ブラウザで http://localhost:5173 にアクセスしてアプリケーションを確認できます。

## Manus テンプレート

`.manus/templates` ディレクトリには、以下のテンプレートファイルがあります：

- `dailyReport-manus-template.md` - 日報用テンプレート
- `staff-manus-template.md` - スタッフ情報用テンプレート

これらのテンプレートを使用して、新しい Markdown ファイルを作成できます。

## スクリプト一覧

| スクリプト | 説明 |
|-----------|------|
| `pnpm run db:init` | SQLite データベースを初期化 |
| `pnpm run manus:export` | Manus Markdown ファイルを JSON にエクスポート |
| `pnpm run manus:import` | JSON データを SQLite にインポート |
| `pnpm run dev:sqlite` | SQLite を使用して開発サーバーを起動 |
| `pnpm run dev` | 通常の開発モード（MySQL 使用） |
| `pnpm run build` | 本番用にビルド |
| `pnpm run test` | テストを実行 |

## トラブルシューティング

### データベースファイルが見つからない

`pnpm run db:init` を実行して、データベースファイルを作成してください。

### インポートエラー

- スタッフデータが先にインポートされていることを確認してください
- JSON ファイルの形式が正しいことを確認してください
- `staffId` が一意であることを確認してください

### サーバーが起動しない

- 環境変数が正しく設定されていることを確認してください
- ポート 5173 が他のプロセスで使用されていないことを確認してください

## 本番環境との違い

- 本番環境では MySQL データベースを使用します
- SQLite は開発およびテスト目的でのみ使用してください
- SQLite には同時書き込みの制限があるため、本番環境には適していません

## セキュリティに関する注意

- `.env` ファイルは Git にコミットしないでください
- 本番環境の認証情報を開発環境で使用しないでください
- `dev.db` ファイルには機密情報を含めないでください
