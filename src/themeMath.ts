// FeatherOverlay theme math — a faithful TypeScript port of the Rust core
// (crates/domain/src/ui_tokens.rs, color.rs / palette.rs).
// All derivation formulas, clamps and alpha handling mirror the original.

export interface Rgba8 {
  r: number;
  g: number;
  b: number;
  a: number;
}

export const REQUIRED_KEYS = [
  'panel_bg',
  'surface',
  'surface_muted',
  'border',
  'text_primary',
  'text_secondary',
  'accent',
  'accent_text',
  'warning',
  'danger',
] as const;

export const OPTIONAL_KEYS = [
  'surface_hover',
  'surface_pressed',
  'border_hover',
  'laser',
  'charging',
  'glass_sheen_top',
  'glass_sheen_bottom',
  'glass_edge_top',
  'glass_edge_bottom',
  'text_shadow',
] as const;

export type RequiredKey = (typeof REQUIRED_KEYS)[number];
export type OptionalKey = (typeof OPTIONAL_KEYS)[number];
export type ThemeKey = RequiredKey | OptionalKey;

export type RequiredTheme = Record<RequiredKey, Rgba8>;
export type ResolvedPalette = Record<RequiredKey, Rgba8> & Record<OptionalKey, Rgba8>;
export type OptionalOverrides = Partial<Record<OptionalKey, Rgba8 | string | null | undefined>>;

/** Flexible input accepted by the math helpers / resolvePalette / formatToml. */
export type ColorValue = Rgba8 | string;
export type ThemeSpecInput = Record<RequiredKey, ColorValue> &
  Partial<Record<OptionalKey, ColorValue | null | undefined>>;

export interface TokenMeta {
  label: string;
  description: string;
}

export const TOKEN_META: Record<ThemeKey, TokenMeta> = {
  panel_bg: {
    label: 'パネル背景',
    description: 'パネルの基本背景色。ライト / ダーク判定の基準になります。',
  },
  surface: {
    label: 'サーフェス',
    description: 'ボタンやタイルなど、パネル上に載る面の色です。',
  },
  surface_muted: {
    label: 'サーフェス（ミュート）',
    description: '主張を抑えた面や背景タイルの色です。',
  },
  border: {
    label: 'ボーダー',
    description: 'パネルや要素の境界線の色です。',
  },
  text_primary: {
    label: 'テキスト（プライマリ）',
    description: '主要なテキストの色です。',
  },
  text_secondary: {
    label: 'テキスト（セカンダリ）',
    description: '補助テキストや注釈の色です。',
  },
  accent: {
    label: 'アクセント',
    description: '強調ボタンやアクティブ状態の色です。',
  },
  accent_text: {
    label: 'アクセント上の文字',
    description: 'アクセント色の上に乗るテキストの色です。',
  },
  warning: {
    label: '警告',
    description: '注意や警告ステータスの色です。',
  },
  danger: {
    label: '危険・エラー',
    description: 'エラーや危険ステータスの色です。',
  },
  surface_hover: {
    label: 'サーフェス（ホバー）',
    description: 'ホバー時のサーフェス色。未指定なら surface から自動導出されます。',
  },
  surface_pressed: {
    label: 'サーフェス（押下）',
    description: '押下時のサーフェス色。未指定なら surface から自動導出されます。',
  },
  border_hover: {
    label: 'ボーダー（ホバー）',
    description: 'ホバー時の境界線色。未指定なら border と text_primary の中間色です。',
  },
  laser: {
    label: 'レーザー',
    description: 'VR 空間でのレーザービームの色。未指定なら accent から自動設定されます。',
  },
  charging: {
    label: '充電中',
    description: '充電中インジケーターの色。未指定なら accent から自動設定されます。',
  },
  glass_sheen_top: {
    label: 'ガラスの光沢（上）',
    description: 'ガラスパネル上部の光沢グラデーションの色です。',
  },
  glass_sheen_bottom: {
    label: 'ガラスの光沢（下）',
    description: 'ガラスパネル下部の光沢グラデーションの色です。',
  },
  glass_edge_top: {
    label: 'ガラスのエッジ（上）',
    description: 'ガラス上端のハイライト線の色です。',
  },
  glass_edge_bottom: {
    label: 'ガラスのエッジ（下）',
    description: 'ガラス下端のリムライトの色です。',
  },
  text_shadow: {
    label: 'テキストシャドウ',
    description: 'テキストに付く影の色。ライトテーマでは透明が既定です。',
  },
};

// Aliases for convenience / backwards compatibility.
export const TOKEN_METADATA = TOKEN_META;
export const TOKEN_LABELS: Record<ThemeKey, string> = Object.fromEntries(
  (Object.keys(TOKEN_META) as ThemeKey[]).map((k) => [k, TOKEN_META[k].label]),
) as Record<ThemeKey, string>;

/** UI geometry tokens (mirrors crates/domain/src/ui_tokens.rs). */
export const UI_TOKENS = {
  PANEL_RADIUS_PX: 14,
  WRIST_CARD_RADIUS_PX: 28,
  KEY_RADIUS_PX: 6,
  BUTTON_RADIUS_PX: 6,
  KEY_GAP_PX: 5,
  BORDER_WIDTH_PX: 1,
  GLASS_EDGE_TOP_PX: 1.5,
  GLASS_EDGE_BOTTOM_PX: 1,
  REDUCE_TRANSPARENCY_MIN_ALPHA: 224,
} as const;

export const PANEL_RADIUS_PX = UI_TOKENS.PANEL_RADIUS_PX;
export const WRIST_CARD_RADIUS_PX = UI_TOKENS.WRIST_CARD_RADIUS_PX;
export const KEY_RADIUS_PX = UI_TOKENS.KEY_RADIUS_PX;
export const BUTTON_RADIUS_PX = UI_TOKENS.BUTTON_RADIUS_PX;
export const KEY_GAP_PX = UI_TOKENS.KEY_GAP_PX;
export const BORDER_WIDTH_PX = UI_TOKENS.BORDER_WIDTH_PX;
export const GLASS_EDGE_TOP_PX = UI_TOKENS.GLASS_EDGE_TOP_PX;
export const GLASS_EDGE_BOTTOM_PX = UI_TOKENS.GLASS_EDGE_BOTTOM_PX;
export const REDUCE_TRANSPARENCY_MIN_ALPHA = UI_TOKENS.REDUCE_TRANSPARENCY_MIN_ALPHA;

export interface UiSettings {
  panel_opacity?: number;
  reduce_transparency?: boolean;
  border_strength?: number;
}

export interface ResolvedUiSettings {
  panel_opacity: number;
  reduce_transparency: boolean;
  border_strength: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function clampChannel(v: number): number {
  return Math.round(clamp(Number.isFinite(v) ? v : 0, 0, 255));
}

/** Normalize any accepted color input (Rgba8 or hex string) to Rgba8. */
export function toRgba(c: ColorValue): Rgba8 {
  if (typeof c === 'string') {
    return parseHex(c) ?? { r: 0, g: 0, b: 0, a: 255 };
  }
  return { r: clampChannel(c.r), g: clampChannel(c.g), b: clampChannel(c.b), a: clampChannel(c.a) };
}

export function utf8ByteLength(s: string): number {
  return new TextEncoder().encode(s).length;
}

export function validateThemeName(name: string): boolean {
  const trimmed = name.trim();
  return trimmed.length > 0 && utf8ByteLength(trimmed) <= 64;
}

export function validateThemeNameDetailed(name: string): {
  valid: boolean;
  bytes: number;
  message: string | null;
} {
  const trimmed = name.trim();
  const bytes = utf8ByteLength(trimmed);
  if (trimmed.length === 0) {
    return { valid: false, bytes, message: 'テーマ名を入力してください。' };
  }
  if (bytes > 64) {
    return { valid: false, bytes, message: `テーマ名は UTF-8 で ${bytes} バイトです（上限 64 バイト）。` };
  }
  return { valid: true, bytes, message: null };
}

/** Parse `#RRGGBB` or `#RRGGBBAA` (trimmed, case-insensitive). Alpha defaults to 0xFF. */
export function parseHex(s: string): Rgba8 | null {
  if (typeof s !== 'string') return null;
  const m = /^#([0-9a-f]{6}|[0-9a-f]{8})$/i.exec(s.trim());
  if (!m) return null;
  const hex = m[1];
  return {
    r: parseInt(hex.slice(0, 2), 16),
    g: parseInt(hex.slice(2, 4), 16),
    b: parseInt(hex.slice(4, 6), 16),
    a: hex.length === 8 ? parseInt(hex.slice(6, 8), 16) : 0xff,
  };
}

function hex2(v: number): string {
  return clampChannel(v).toString(16).toUpperCase().padStart(2, '0');
}

export function toHex(c: ColorValue, includeAlpha = false): string {
  const col = toRgba(c);
  const rgb = `#${hex2(col.r)}${hex2(col.g)}${hex2(col.b)}`;
  return includeAlpha ? `${rgb}${hex2(col.a)}` : rgb;
}

/** Hex suitable for TOML output / display: alpha is kept only when not opaque. */
export function toHexAutoAlpha(c: ColorValue): string {
  const col = toRgba(c);
  return toHex(col, col.a !== 255);
}

export function toCssRgba(c: ColorValue): string {
  const col = toRgba(c);
  const alpha = Math.round((col.a / 255) * 1000) / 1000;
  return `rgba(${col.r}, ${col.g}, ${col.b}, ${alpha})`;
}

/** sRGB channel (0-255) linearized per WCAG 2.1 / sRGB transfer function. */
export function linearize(v: number): number {
  const s = clamp(v, 0, 255) / 255;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(c: ColorValue): number {
  const col = toRgba(c);
  return 0.2126 * linearize(col.r) + 0.7152 * linearize(col.g) + 0.0722 * linearize(col.b);
}

export function isLight(c: ColorValue): boolean {
  return relativeLuminance(c) >= 0.5;
}

/** Alpha scaling used by the Rust core: truncating (floor) multiplication, clamped to 0-255. */
export function scaleAlpha(a: number, scale: number): number {
  return clampChannel(Math.floor(a * scale));
}

/** Move each RGB channel of `c` toward `target` (0-255 scalar or a color) by fraction `t`. Alpha is unchanged. */
export function mixToward(c: ColorValue, target: number | ColorValue, t: number): Rgba8 {
  const col = toRgba(c);
  const tgt = typeof target === 'number' ? { r: target, g: target, b: target } : toRgba(target);
  const mix = (from: number, to: number) => clampChannel(from + (to - from) * t);
  return { r: mix(col.r, tgt.r), g: mix(col.g, tgt.g), b: mix(col.b, tgt.b), a: col.a };
}

/** Per-channel midpoint with floor division (matches the Rust core). */
export function midpoint(a: ColorValue, b: ColorValue): Rgba8 {
  const ca = toRgba(a);
  const cb = toRgba(b);
  return {
    r: Math.floor((ca.r + cb.r) / 2),
    g: Math.floor((ca.g + cb.g) / 2),
    b: Math.floor((ca.b + cb.b) / 2),
    a: Math.floor((ca.a + cb.a) / 2),
  };
}

/** Standard source-over alpha compositing. */
export function compositeOver(fg: ColorValue, bg: ColorValue): Rgba8 {
  const f = toRgba(fg);
  const b = toRgba(bg);
  const fa = f.a / 255;
  const ba = b.a / 255;
  const outA = fa + ba * (1 - fa);
  if (outA <= 0) return { r: 0, g: 0, b: 0, a: 0 };
  const channel = (fc: number, bc: number) =>
    clampChannel((fc * fa + bc * ba * (1 - fa)) / outA);
  return {
    r: channel(f.r, b.r),
    g: channel(f.g, b.g),
    b: channel(f.b, b.b),
    a: clampChannel(outA * 255),
  };
}

/** WCAG 2.1 contrast ratio (1 .. 21). */
export function contrastRatio(a: ColorValue, b: ColorValue): number {
  const la = relativeLuminance(a);
  const lb = relativeLuminance(b);
  const lighter = Math.max(la, lb);
  const darker = Math.min(la, lb);
  return (lighter + 0.05) / (darker + 0.05);
}

export function normalizeUiSettings(ui?: UiSettings | null): ResolvedUiSettings {
  return {
    panel_opacity: clamp(ui?.panel_opacity ?? 1.0, 0.3, 1.0),
    reduce_transparency: ui?.reduce_transparency ?? false,
    border_strength: clamp(ui?.border_strength ?? 1.0, 0.0, 2.0),
  };
}

function mustParse(hex: string): Rgba8 {
  const c = parseHex(hex);
  if (!c) throw new Error(`Invalid built-in color: ${hex}`);
  return c;
}

/**
 * Auto-derive the 10 optional tokens from the required tokens.
 * `light` is decided by `isLight(spec.panel_bg)` (relative luminance >= 0.5).
 */
export function deriveOptionalPalette(spec: ThemeSpecInput): Record<OptionalKey, Rgba8> {
  const required = normalizeRequired(spec);
  const light = isLight(required.panel_bg);
  const { surface, border, text_primary, accent } = required;

  const hoverBase = light ? mixToward(surface, 0, 0.08) : mixToward(surface, 255, 0.16);
  const surface_hover: Rgba8 = {
    ...hoverBase,
    a: light
      ? Math.max(Math.min(surface.a + 16, 255), 20)
      : Math.max(Math.min(surface.a + 20, 255), 41),
  };

  const pressedBase = light ? mixToward(surface, 0, 0.14) : mixToward(surface, 255, 0.26);
  const surface_pressed: Rgba8 = {
    ...pressedBase,
    a: light
      ? Math.max(Math.min(surface.a + 28, 255), 36)
      : Math.max(Math.min(surface.a + 46, 255), 66),
  };

  return {
    surface_hover,
    surface_pressed,
    border_hover: midpoint(border, text_primary),
    laser: { ...accent },
    charging: { ...accent },
    glass_sheen_top: mustParse(light ? '#FFFFFF7A' : '#FFFFFF24'),
    glass_sheen_bottom: mustParse(light ? '#0000000D' : '#FFFFFF0A'),
    glass_edge_top: mustParse(light ? '#FFFFFFCC' : '#FFFFFF47'),
    glass_edge_bottom: mustParse(light ? '#00000017' : '#FFFFFF0D'),
    text_shadow: mustParse(light ? '#00000000' : '#00000059'),
  };
}

export const deriveOptional = deriveOptionalPalette;
export const autoDeriveOptional = deriveOptionalPalette;

function tryToRgba(value: ColorValue | null | undefined): Rgba8 | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string') return parseHex(value);
  return toRgba(value);
}

export function normalizeRequired(spec: Partial<Record<RequiredKey, ColorValue | null | undefined>>): RequiredTheme {
  const out = {} as RequiredTheme;
  for (const key of REQUIRED_KEYS) {
    out[key] = tryToRgba(spec[key]) ?? { r: 0, g: 0, b: 0, a: 255 };
  }
  return out;
}

/**
 * Resolve the full 20-token palette:
 *  1. auto-derive optional tokens from the required tokens,
 *  2. apply valid optional overrides (3rd argument wins over optional keys on `spec`),
 *  3. simulate the `[ui]` settings (panel_opacity / reduce_transparency / border_strength).
 */
export function resolvePalette(
  spec: ThemeSpecInput,
  ui?: UiSettings | null,
  overrides?: OptionalOverrides | null,
): ResolvedPalette {
  const required = normalizeRequired(spec);
  const palette: ResolvedPalette = {
    ...required,
    ...deriveOptionalPalette(required),
  };

  // Optional overrides carried directly on the spec object.
  for (const key of OPTIONAL_KEYS) {
    const v = tryToRgba((spec as Partial<Record<OptionalKey, ColorValue | null | undefined>>)[key]);
    if (v) palette[key] = v;
  }
  // Explicit overrides.
  if (overrides) {
    for (const key of OPTIONAL_KEYS) {
      const v = tryToRgba(overrides[key]);
      if (v) palette[key] = v;
    }
  }

  const settings = normalizeUiSettings(ui);

  // panel_opacity: scale panel_bg alpha.
  palette.panel_bg = {
    ...palette.panel_bg,
    a: scaleAlpha(palette.panel_bg.a, settings.panel_opacity),
  };

  // reduce_transparency: enforce a minimum panel alpha and halve glass sheen alphas.
  if (settings.reduce_transparency) {
    palette.panel_bg = {
      ...palette.panel_bg,
      a: Math.max(palette.panel_bg.a, UI_TOKENS.REDUCE_TRANSPARENCY_MIN_ALPHA),
    };
    palette.glass_sheen_top = {
      ...palette.glass_sheen_top,
      a: Math.floor(palette.glass_sheen_top.a / 2),
    };
    palette.glass_sheen_bottom = {
      ...palette.glass_sheen_bottom,
      a: Math.floor(palette.glass_sheen_bottom.a / 2),
    };
  }

  // border_strength: scale border + border_hover alphas.
  if (settings.border_strength !== 1.0) {
    palette.border = { ...palette.border, a: scaleAlpha(palette.border.a, settings.border_strength) };
    palette.border_hover = {
      ...palette.border_hover,
      a: scaleAlpha(palette.border_hover.a, settings.border_strength),
    };
  }

  return palette;
}

const SIMPLE_NAME_RE = /^[A-Za-z0-9_-]+$/;

/**
 * Format a `themes.toml` snippet:
 *   [themes.<name>]
 *   panel_bg = "#1016248C"
 *   ...
 * The name is quoted when it is not a bare TOML key. All 10 required tokens are
 * always emitted; only valid overridden optional tokens are emitted.
 */
export function formatToml(
  name: string,
  required: Partial<Record<RequiredKey, ColorValue | null | undefined>>,
  overrides?: Partial<Record<OptionalKey, ColorValue | null | undefined>> | null,
): string {
  const trimmed = (name ?? '').trim();
  const segment = SIMPLE_NAME_RE.test(trimmed) ? trimmed : JSON.stringify(trimmed);
  const lines: string[] = [`[themes.${segment}]`];

  for (const key of REQUIRED_KEYS) {
    const v = tryToRgba(required[key]);
    if (v) lines.push(`${key} = "${toHexAutoAlpha(v)}"`);
  }
  if (overrides) {
    for (const key of OPTIONAL_KEYS) {
      if (!(key in overrides)) continue;
      const v = tryToRgba(overrides[key]);
      if (v) lines.push(`${key} = "${toHexAutoAlpha(v)}"`);
    }
  }
  return `${lines.join('\n')}\n`;
}

// ---------------------------------------------------------------------------
// Share URL hash: `#theme=<base64url(JSON)>`
// ---------------------------------------------------------------------------

/** Appearance used by the 1-color generator (mirrors colorGenerator's type). */
export type ThemeAppearance = 'dark' | 'light';

export interface ThemeShareData {
  name: string;
  required: Record<RequiredKey, Rgba8>;
  overrides: Partial<Record<OptionalKey, Rgba8>>;
  ui: ResolvedUiSettings;
  // --- 1-color base-generator state (v2 share hashes) ---
  /** Base hex color (`#RRGGBB`) the palette was generated from. */
  baseHex?: string;
  appearance?: ThemeAppearance;
  /** Tint strength 0..1. */
  tintStrength?: number;
  /** Manually overridden required tokens (absent tokens follow the generator). */
  requiredOverrides?: Partial<Record<RequiredKey, Rgba8>>;
  /** Alias of `overrides` in v2 hashes. */
  optionalOverrides?: Partial<Record<OptionalKey, Rgba8>>;
}

export type ShareState = ThemeShareData;
export type SharePayload = ThemeShareData;

export interface ShareInput {
  name?: string;
  required?: Partial<Record<RequiredKey, ColorValue | null | undefined>>;
  overrides?: Partial<Record<OptionalKey, ColorValue | null | undefined>> | null;
  /** Alias of `overrides` (wins when both are given). */
  optionalOverrides?: Partial<Record<OptionalKey, ColorValue | null | undefined>> | null;
  ui?: UiSettings | null;
  // --- 1-color base-generator state ---
  baseHex?: string;
  appearance?: ThemeAppearance;
  tintStrength?: number;
  requiredOverrides?: Partial<Record<RequiredKey, ColorValue | null | undefined>> | null;
}

function bytesToBase64Url(bytes: Uint8Array): string {
  let binary = '';
  const chunk = 0x8000;
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode(...bytes.subarray(i, i + chunk));
  }
  return btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/g, '');
}

function base64UrlToBytes(s: string): Uint8Array {
  const b64 = s.replace(/-/g, '+').replace(/_/g, '/');
  const padded = b64 + '='.repeat((4 - (b64.length % 4)) % 4);
  const binary = atob(padded);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
  return bytes;
}

function normalizeBaseHexForShare(value: unknown): string | undefined {
  if (typeof value !== 'string' || value.trim() === '') return undefined;
  const trimmed = value.trim();
  const parsed = parseHex(trimmed) ?? parseHex(trimmed.startsWith('#') ? trimmed : `#${trimmed}`);
  return parsed ? toHex(parsed) : trimmed;
}

export function encodeShareHash(input: ShareInput): string {
  const overridesHex: Record<string, string> = {};
  const mergedOptional: Partial<Record<OptionalKey, ColorValue | null | undefined>> = {
    ...(input.overrides ?? {}),
    ...(input.optionalOverrides ?? {}),
  };
  for (const key of OPTIONAL_KEYS) {
    const v = tryToRgba(mergedOptional[key]);
    if (v) overridesHex[key] = toHex(v, true);
  }

  const requiredOverridesHex: Record<string, string> = {};
  if (input.requiredOverrides) {
    for (const key of REQUIRED_KEYS) {
      const v = tryToRgba(input.requiredOverrides[key]);
      if (v) requiredOverridesHex[key] = toHex(v, true);
    }
  }

  const baseHex = normalizeBaseHexForShare(input.baseHex);
  const appearance: ThemeAppearance | undefined =
    input.appearance === 'light' || input.appearance === 'dark'
      ? input.appearance
      : undefined;
  const tintStrength =
    typeof input.tintStrength === 'number' && Number.isFinite(input.tintStrength)
      ? clamp(input.tintStrength, 0, 1)
      : undefined;

  const hasBaseState =
    baseHex !== undefined ||
    appearance !== undefined ||
    tintStrength !== undefined ||
    input.requiredOverrides !== undefined ||
    input.optionalOverrides !== undefined;

  // Legacy (v1) payloads keep their exact shape when no base state is given;
  // v2 payloads additionally carry the base-generator state while still
  // including `required` / `overrides` for older decoders.
  const payload: Record<string, unknown> = {
    v: hasBaseState ? 2 : 1,
    name: input.name ?? '',
  };
  if (input.required !== undefined && input.required !== null) {
    const required = normalizeRequired(input.required);
    const requiredHex: Record<string, string> = {};
    for (const key of REQUIRED_KEYS) requiredHex[key] = toHex(required[key], true);
    payload.required = requiredHex;
  }
  payload.overrides = overridesHex;
  payload.ui = normalizeUiSettings(input.ui);
  if (hasBaseState) {
    if (baseHex !== undefined) payload.baseHex = baseHex;
    if (appearance !== undefined) payload.appearance = appearance;
    if (tintStrength !== undefined) payload.tintStrength = tintStrength;
    payload.requiredOverrides = requiredOverridesHex;
    payload.optionalOverrides = overridesHex;
  }
  const encoded = bytesToBase64Url(new TextEncoder().encode(JSON.stringify(payload)));
  return `#theme=${encoded}`;
}

export const createShareHash = encodeShareHash;

export function decodeShareHash(hash: string): ThemeShareData | null {
  if (typeof hash !== 'string' || hash.trim() === '') return null;
  try {
    let s = hash.trim();
    // Accept full URLs, `#theme=...`, `theme=...`, or the raw token.
    const hashIdx = s.lastIndexOf('#');
    if (hashIdx >= 0) s = s.slice(hashIdx + 1);
    const paramIdx = s.indexOf('theme=');
    if (paramIdx >= 0) s = s.slice(paramIdx + 'theme='.length);
    const ampIdx = s.indexOf('&');
    if (ampIdx >= 0) s = s.slice(0, ampIdx);
    s = s.trim();
    if (!s) return null;

    const json = new TextDecoder().decode(base64UrlToBytes(s));
    const data = JSON.parse(json) as Record<string, unknown>;
    if (!data || typeof data !== 'object') return null;

    const parseTokenMap = <K extends string>(
      rawMap: unknown,
      keys: readonly K[],
    ): Partial<Record<K, Rgba8>> => {
      const out: Partial<Record<K, Rgba8>> = {};
      if (!rawMap || typeof rawMap !== 'object') return out;
      const record = rawMap as Record<string, unknown>;
      for (const key of keys) {
        const raw = record[key];
        const parsed =
          typeof raw === 'string'
            ? parseHex(raw)
            : raw
              ? tryToRgba(raw as ColorValue)
              : null;
        if (parsed) out[key] = parsed;
      }
      return out;
    };

    const hasBaseState =
      'baseHex' in data ||
      'appearance' in data ||
      'tintStrength' in data ||
      'requiredOverrides' in data ||
      'optionalOverrides' in data;

    const requiredOverrides = parseTokenMap(data.requiredOverrides, REQUIRED_KEYS);

    // Optional overrides: legacy `overrides`, with v2 `optionalOverrides` winning.
    const overrides: Partial<Record<OptionalKey, Rgba8>> = {
      ...parseTokenMap(data.overrides, OPTIONAL_KEYS),
      ...parseTokenMap(data.optionalOverrides, OPTIONAL_KEYS),
    };

    const rawRequired = data.required as Record<string, unknown> | undefined;
    let required: RequiredTheme | null = null;
    if (rawRequired && typeof rawRequired === 'object') {
      const parsedRequired = {} as RequiredTheme;
      let complete = true;
      for (const key of REQUIRED_KEYS) {
        const raw = rawRequired[key];
        const parsed =
          typeof raw === 'string' ? parseHex(raw) : raw ? tryToRgba(raw as ColorValue) : null;
        if (!parsed) {
          complete = false;
          break;
        }
        parsedRequired[key] = parsed;
      }
      if (complete) {
        required = parsedRequired;
      } else if (!hasBaseState) {
        // Legacy hashes must carry a complete required palette.
        return null;
      }
    }
    if (!required) {
      if (!hasBaseState) return null;
      // v2 hash without a full `required` map: synthesize it from the
      // overrides so callers still get a complete palette object. The
      // studio recomputes non-overridden tokens from baseHex on load.
      required = normalizeRequired(requiredOverrides);
    }

    const rawUi = (data.ui ?? {}) as UiSettings;
    const ui = normalizeUiSettings({
      panel_opacity: typeof rawUi.panel_opacity === 'number' ? rawUi.panel_opacity : undefined,
      reduce_transparency: typeof rawUi.reduce_transparency === 'boolean' ? rawUi.reduce_transparency : undefined,
      border_strength: typeof rawUi.border_strength === 'number' ? rawUi.border_strength : undefined,
    });

    const result: ThemeShareData = {
      name: typeof data.name === 'string' ? data.name : '',
      required,
      overrides,
      ui,
    };
    if (hasBaseState) {
      const baseHex =
        typeof data.baseHex === 'string' ? normalizeBaseHexForShare(data.baseHex) : undefined;
      if (baseHex !== undefined) result.baseHex = baseHex;
      if (data.appearance === 'light' || data.appearance === 'dark') {
        result.appearance = data.appearance;
      }
      if (typeof data.tintStrength === 'number' && Number.isFinite(data.tintStrength)) {
        result.tintStrength = clamp(data.tintStrength, 0, 1);
      }
      result.requiredOverrides = requiredOverrides;
      result.optionalOverrides = { ...overrides };
    }
    return result;
  } catch {
    return null;
  }
}

export const parseShareHash = decodeShareHash;
