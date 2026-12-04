# Confluence 移行ガイド（日本語）

v1 の Confluence Cloud インポーターは読み取り専用で、worker/CLI 上でのみ動作します。英語の詳細版は
[Confluence migration guide](/deploy/confluence-migration) を参照してください。取り込まれない項目は
[Confluence: what is not imported](/deploy/confluence-not-imported) にまとめています。

## 取り込まれるもの

- Confluence のスペース、名前、説明、ホームページ。
- ページツリー、親子関係、ソース上の並び順。
- ADF と storage XHTML のページ本文。
- ページコメントと 1 階層の返信。
- 直近 50 件のページバージョン。
- ページ添付ファイル（設定済みストレージドライバー経由）。
- アーカイブ/ゴミ箱のページはソフト削除状態のページとして取り込み。
- インポートした投稿者はプレースホルダーユーザーとして作成。
- ページラベルを `pages.tags` として取り込み。
- 本文中の添付ファイル参照はローカルの添付 ID に書き換え。

マクロの変換:

- info / note / warning / tip → callout
- expand → toggle
- code → コードブロック
- それ以外 → `unsupportedMacro` という名前付きプレースホルダー

## 前提条件

- アプリが起動し、マイグレーションが適用済みであること。
- 有効なインスタンス管理者が存在すること。
- ファイルストレージが設定され、永続化されていること。
- `APP_SECRET` が 32 文字以上であること。
- 実テナントの場合:

```bash
export ATLASSIAN_EMAIL=admin@example.com
export ATLASSIAN_TOKEN=...
export APP_SECRET=...
```

## マッピング設定

秘密情報を含まない `import-confluence.json` を作成します。

```json
{
  "baseUrl": "https://your-site.atlassian.net",
  "spaceKeys": ["DOCS", "ENG"],
  "includeVersionHistory": true,
  "spaceKeyMap": { "DOCS": "DOCS", "ENG": "ENGI" },
  "userOverrides": { "5b10ac8d82e05b22cc7d4ef5": "alex@example.com" }
}
```

`/admin/imports/confluence` のマッピングビルダーでも同じファイルを生成できます。API トークンは保存されません。
`spaceKeyMap` は任意で、未指定のスペースは検証後に元のキーを使用します。`userOverrides` は
Confluence のアカウント ID を有効なアプリのメールアドレスに対応付けます。未対応の投稿者は
プレースホルダーになります。

## ドライラン

```bash
pnpm --filter @app/worker cli import:confluence \
  --config import-confluence.json \
  --dry-run
```

ドライランは `import_runs` と統計のみを書き込み、プロジェクト、スペース、ページ、コメント、
バージョン、添付ファイルは作成しません。スペース/ページ数と警告の確認に使用します。

オフラインのフィクスチャを使う場合:

```bash
pnpm --filter @app/worker cli import:confluence \
  --config import-confluence.json \
  --fixture packages/importers/fixtures/confluence \
  --dry-run
```

## コミット

```bash
pnpm --filter @app/worker cli import:confluence \
  --config import-confluence.json
```

CLI は created/updated/skipped/failed の件数と警告を含む JSON レポートを出力します。管理者は
`/admin/imports` から同じ実行結果を CSV / JSON でダウンロードできます（Report CSV / Report JSON）。

## 再実行

再実行は変更を取り込む正式な方法です。

- スペースとページは `external_source + external_id` で照合。
- 変更のないページは `skipped`。
- 変更されたページは `updated`。
- コメント、バージョン、添付ファイルは重複しない。
- ソースの並び順が変わらなければ、ページのランクは同じまま。

## 中断と再開

失敗またはキャンセルされたコミットは、実行 ID を指定して再開できます。

```bash
pnpm --filter @app/worker cli import:confluence \
  --resume <run-id> \
  --fixture packages/importers/fixtures/confluence
```

- 管理者は `/admin/imports` から queued/running の実行をキャンセルできます。
- worker はスペース/ページのバッチごとに実行状態を確認します。
- キャンセルされた実行はコミット済みの行を保持し、インポート秘密情報を削除して再開できます。

## プレースホルダーユーザー

インポートした投稿者は `/admin/users` に表示されます。プレースホルダーを有効なアカウントに
マージすると、次の参照が付け替えられます。

- 課題の担当者/報告者
- コメントとページバージョン
- ページの作成者/更新者
- メンバーシップとウォッチャー
- 通知とエンティティリンク
- 添付ファイルとインポート実行

メンバーシップのロールは高い方に統合されます。マージは取り消せないため、確認ダイアログが表示されます。

## インポート後の確認

1. `/admin/imports` に `succeeded` の実行と警告が表示される。
2. `/spaces` に新しいスペースとページツリーが表示される。
3. 日本語ページが書式と添付ファイル付きで開ける。
4. 検索でインポートした日本語テキストが見つかる。
5. コメント投稿者がプレースホルダーまたはマッピング済みユーザーになっている。
6. `/admin/users` でプレースホルダーをマージできる。
7. 再実行して `skipped` のみになることを確認する。
