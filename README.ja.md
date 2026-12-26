<p align="center">
  <img src="public/icon.svg" alt="FeatherOverlay Theme Studio" width="72" height="72">
</p>

# FeatherOverlay Theme Studio

[English](README.md) | 日本語

[FeatherOverlay](https://github.com/harappaPlane/vr-overlay) 用の `themes.toml` テーマプリセットを、作成・プレビュー・共有できる軽量な静的 Web ツールです。Vite / React / TypeScript / `@mantine/core` で構築されており、Cloudflare Workers Static Assets にそのままデプロイできます。

---

## 主な機能

- **メインカラー1色から自動生成**: ベースカラー（`#RRGGBB`）を1色選び、`Dark` / `Light` と `Tint`（色味の強さ）を調整するだけで、10段階のカラーパレット（各スウォッチはクリックでコピー）と必須10トークン（`panel_bg`〜`danger`）を自動生成します。
- **プリセットカラー**: 組み込み4テーマ（`charcoal` / `paper` / `stone` / `midnight`）およびクイックカラー（`Teal` / `Ocean` / `Violet` / `Rose` / `Amber` / `Sage` / `Emerald`）をワンクリックで切り替えられます。
- **微調整（オプション）**: 必須10色の個別編集や `[ui]` シミュレーション（`panel_opacity` / `reduce_transparency` / `border_strength`）に対応。オプショナル10トークンの上書きは初期状態で折りたたまれたアコーディオンに収納され、上書きした項目のみ `themes.toml` に出力されます。
- **3列手首ウォッチ ライブプレビュー**: FeatherOverlay 本体の実構成（左：通知スタック / 中央：メディアカプセル・時計・6ボタンドック・設定画面 / 右：3×2 バッテリー詳細）を、影なし4ステップ Liquid Glass で再現。暗いVR空間／明るいVR空間の背景を切り替えて確認できます。
- **コントラスト診断**: `text_primary` / `text_secondary` / `accent_text` の WCAG 2.1 コントラスト比チェックと、本体が使用する `panel_bg` の輝度判定（ライト／ダーク）を表示します。
- **出力・共有**: 生成された `themes.toml` のワンクリックコピー・`.toml` ファイル保存・URL ハッシュ共有（`location.hash` に状態を保存、バックエンド不要）に対応しています。

---

## ローカル開発・ビルド

```bash
npm install
npm run dev       # 開発サーバー起動
npm run build     # 型チェック (tsc --noEmit) + 本番ビルド (dist/)
npm run preview   # dist/ のローカルプレビュー
```

---

## デプロイ（Cloudflare Workers Static Assets）

`wrangler.jsonc` は `./dist`・SPA フォールバック設定済みです。

```bash
npx wrangler deploy
```

Cloudflare Dashboard から GitHub 連携する場合は以下を設定してください：
- **Build command**: `npm run build`
- **Deploy command**: `npx wrangler deploy`

---

## `themes.toml` 仕様準拠

- `[themes.<name>]` テーブル形式で出力します（bare key 以外の名前は自動でクォート）。
- テーマ名は空白のみ不可・UTF-8 64バイト以内（本体の `ArrayString<64>` 制約と一致）。
- 自動導出（`surface_hover` / `surface_pressed` / `border_hover` / `laser` / `charging` / ガラス光沢・エッジ / `text_shadow`）および `[ui]` クランプは本体の `crates/domain/src/theme/{color,spec,palette}.rs` と同一ロジックです。
- フォントは Google Fonts から **IBM Plex Sans JP** と **Sora** を読み込んでいます。
