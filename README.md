# FeatherOverlay Theme Generator

[FeatherOverlay](https://github.com/vr-overlay) 用の `themes.toml` テーマプリセットを作成・プレビュー・共有できる静的 Web アプリです。

## 開発・ビルド

```bash
npm install
npm run dev       # 開発サーバー
npm run build     # 型チェック + 本番ビルド (dist/)
npm run preview   # dist/ のプレビュー
```

## デプロイ（Cloudflare Workers Static Assets）

`wrangler.jsonc` を同梱しています。

```bash
npx wrangler deploy
```

## 仕様

- `[themes.<name>]` テーブル形式で出力（名前は空白のみ不可・UTF-8 64バイト以内）
- 必須10トークン + オプショナル10トークン（未変更のものは自動導出に任せて省略）
- `panel_bg` の相対輝度によるライト/ダーク判定・派生色・`[ui]` 設定（`panel_opacity`, `reduce_transparency`, `border_strength`）は本体 `color.rs` / `palette.rs` と同一ロジック
- URL ハッシュでテーマ状態をそのまま共有可能
