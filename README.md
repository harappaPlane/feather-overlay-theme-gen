<p align="center">
  <img src="public/icon.svg" alt="FeatherOverlay Theme Studio" width="72" height="72">
</p>

# FeatherOverlay Theme Studio

English | [日本語](README.ja.md)

A lightweight static web tool for creating, previewing, and sharing `themes.toml` theme presets for [FeatherOverlay](https://github.com/harappaPlane/vr-overlay). Built with Vite, React, TypeScript, and `@mantine/core`, ready to deploy to Cloudflare Workers Static Assets.

---

## Features

- **1-Color Auto Palette Generation**: Pick a single base color (`#RRGGBB`), toggle `Dark` / `Light`, and adjust `Tint` to automatically generate a 10-shade palette strip (click any swatch to copy) and all 10 required FeatherOverlay tokens (`panel_bg`–`danger`).
- **Built-in & Quick Color Presets**: Start from the 4 built-in themes (`charcoal`, `paper`, `stone`, `midnight`) or quick base colors (`Teal`, `Ocean`, `Violet`, `Rose`, `Amber`, `Sage`, `Emerald`).
- **Optional Fine-Tuning**: Edit any of the 10 required tokens directly, simulate `[ui]` settings (`panel_opacity`, `reduce_transparency`, `border_strength`), and expand the collapsed **Optional Token Overrides** accordion when you want to override derived tokens (only overridden optional tokens are emitted into `themes.toml`).
- **Live 3-Column Wrist UI Preview**: Interactive shadowless 4-step Liquid Glass preview matching FeatherOverlay's real wrist layout (toast stack, media capsule, clock card, 6-button dock, quick settings, and 3×2 battery grid) over selectable dark/light VR backdrops.
- **Contrast Diagnostics**: Real-time WCAG 2.1 contrast ratio checks for `text_primary`, `text_secondary`, and `accent_text`, plus the `panel_bg` luminance classification (`light` / `dark`) used by FeatherOverlay.
- **Export & Share**: Copy `themes.toml` with one click, download as a `.toml` file, or copy a shareable URL (all state is encoded in `location.hash`, no backend required).

---

## Local Development

```bash
npm install
npm run dev       # Start local dev server
npm run build     # Type-check (tsc --noEmit) + production build (dist/)
npm run preview   # Preview dist/ locally
```

---

## Deployment (Cloudflare Workers Static Assets)

`wrangler.jsonc` is preconfigured for `./dist` with SPA fallback:

```bash
npx wrangler deploy
```

Or connect this repository in the Cloudflare Dashboard with:
- **Build command**: `npm run build`
- **Deploy command**: `npx wrangler deploy`

---

## `themes.toml` Compatibility

- Outputs `[themes.<name>]` tables (automatically quotes names that are not bare TOML keys).
- Validates theme names as non-empty and ≤ 64 UTF-8 bytes (matching FeatherOverlay's `ArrayString<64>`).
- Auto-derivation (`surface_hover`, `surface_pressed`, `border_hover`, `laser`, `charging`, glass sheen/edges, `text_shadow`) and `[ui]` clamping match `crates/domain/src/theme/{color,spec,palette}.rs`.
- Uses `IBM Plex Sans JP` and `Sora` via Google Fonts.
