// 1-color base palette auto-generator.
// Pure functions: one base hex color -> a 10-shade scale + all 10 required
// FeatherOverlay tokens. No DOM / React dependencies, so it can run in Node.

import {
  clamp,
  contrastRatio,
  isLight,
  parseHex,
  toHex,
  type RequiredTheme,
  type Rgba8,
} from './themeMath';

export type ThemeAppearance = 'dark' | 'light';

export interface GenerateOptions {
  baseHex: string; // e.g. "#5DCAA5"
  appearance: ThemeAppearance;
  tintStrength?: number; // 0.0..1.0 (default 0.25)
}

export interface GeneratedTheme {
  scale: Rgba8[]; // 10 shades (0 lightest .. 9 darkest)
  scaleHex: string[]; // #RRGGBB strings
  accentIndex: number; // index in 0..9 closest to base color
  required: RequiredTheme; // all 10 required FeatherOverlay tokens
}

export interface Hsl {
  h: number; // 0..360
  s: number; // 0..1
  l: number; // 0..1
}

export interface Rgb {
  r: number;
  g: number;
  b: number;
}

export const DEFAULT_BASE_HEX = '#5DCAA5';
export const DEFAULT_TINT_STRENGTH = 0.25;

/** Lightness of the 10 generated shades (0 = lightest .. 9 = darkest). */
export const SCALE_LIGHTNESSES: readonly number[] = [
  0.95, 0.86, 0.77, 0.68, 0.59, 0.5, 0.41, 0.32, 0.26, 0.2,
];

function finiteOr(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function clampChannel255(v: number): number {
  return Math.round(clamp(finiteOr(v, 0), 0, 255));
}

function normalizeHue(h: number): number {
  const x = finiteOr(h, 0) % 360;
  return x < 0 ? x + 360 : x;
}

/** Parse a hex string with or without a leading '#'; null when invalid. */
function tryParseHex(input: unknown): Rgba8 | null {
  if (typeof input !== 'string') return null;
  const trimmed = input.trim();
  return parseHex(trimmed) ?? parseHex(trimmed.startsWith('#') ? trimmed : `#${trimmed}`);
}

function parseBaseColor(baseHex: unknown): Rgba8 {
  return (
    tryParseHex(baseHex) ??
    parseHex(DEFAULT_BASE_HEX) ?? { r: 93, g: 202, b: 165, a: 255 }
  );
}

type RgbInput = { r: number; g: number; b: number };

function extractRgb(
  a: unknown,
  b?: unknown,
  c?: unknown,
): Rgb {
  if (typeof a === 'string') {
    const parsed = tryParseHex(a);
    return parsed ?? { r: 0, g: 0, b: 0 };
  }
  if (a !== null && typeof a === 'object') {
    const o = a as Partial<RgbInput>;
    return {
      r: clampChannel255(finiteOr(o.r, 0)),
      g: clampChannel255(finiteOr(o.g, 0)),
      b: clampChannel255(finiteOr(o.b, 0)),
    };
  }
  return {
    r: clampChannel255(finiteOr(a, 0)),
    g: clampChannel255(finiteOr(b, 0)),
    b: clampChannel255(finiteOr(c, 0)),
  };
}

/**
 * RGB -> HSL. Accepts `(r, g, b)` numbers (0..255), an `{r,g,b}` object,
 * or a `#RRGGBB` string. Achromatic colors return `h = 0, s = 0`;
 * `NaN` inputs are treated as 0 and channels are clamped to 0..255.
 */
export function rgbToHsl(r: number, g: number, b: number): Hsl;
export function rgbToHsl(color: Rgb | Rgba8 | string): Hsl;
export function rgbToHsl(a: unknown, b?: unknown, c?: unknown): Hsl {
  const { r, g, b: blue } = extractRgb(a, b, c);
  const rn = r / 255;
  const gn = g / 255;
  const bn = blue / 255;
  const max = Math.max(rn, gn, bn);
  const min = Math.min(rn, gn, bn);
  const delta = max - min;
  const l = (max + min) / 2;

  if (delta === 0) {
    return { h: 0, s: 0, l: clamp(l, 0, 1) };
  }

  const s = l > 0.5 ? delta / (2 - max - min) : delta / (max + min);
  let h: number;
  if (max === rn) {
    h = ((gn - bn) / delta + (gn < bn ? 6 : 0)) * 60;
  } else if (max === gn) {
    h = ((bn - rn) / delta + 2) * 60;
  } else {
    h = ((rn - gn) / delta + 4) * 60;
  }

  return { h: normalizeHue(h), s: clamp(s, 0, 1), l: clamp(l, 0, 1) };
}

/**
 * HSL -> RGB. Accepts `(h, s, l)` (h in degrees, s/l in 0..1) or an
 * `{h, s, l}` object. Hue is wrapped into 0..360; `NaN` becomes 0 and
 * s/l are clamped to 0..1.
 */
export function hslToRgb(h: number, s: number, l: number): Rgb;
export function hslToRgb(hsl: Hsl): Rgb;
export function hslToRgb(a: unknown, b?: unknown, c?: unknown): Rgb {
  let h: number;
  let s: number;
  let l: number;
  if (a !== null && typeof a === 'object') {
    const o = a as Partial<Hsl>;
    h = finiteOr(o.h, 0);
    s = finiteOr(o.s, 0);
    l = finiteOr(o.l, 0);
  } else {
    h = finiteOr(a, 0);
    s = finiteOr(b, 0);
    l = finiteOr(c, 0);
  }
  h = normalizeHue(h);
  s = clamp(s, 0, 1);
  l = clamp(l, 0, 1);

  const chroma = (1 - Math.abs(2 * l - 1)) * s;
  const x = chroma * (1 - Math.abs(((h / 60) % 2) - 1));
  const m = l - chroma / 2;

  let rn = 0;
  let gn = 0;
  let bn = 0;
  if (h < 60) {
    rn = chroma; gn = x;
  } else if (h < 120) {
    rn = x; gn = chroma;
  } else if (h < 180) {
    gn = chroma; bn = x;
  } else if (h < 240) {
    gn = x; bn = chroma;
  } else if (h < 300) {
    rn = x; bn = chroma;
  } else {
    rn = chroma; bn = x;
  }

  return {
    r: clampChannel255((rn + m) * 255),
    g: clampChannel255((gn + m) * 255),
    b: clampChannel255((bn + m) * 255),
  };
}

function hslToRgba(h: number, s: number, l: number, a = 255): Rgba8 {
  const { r, g, b } = hslToRgb(h, s, l);
  return { r, g, b, a: clampChannel255(a) };
}

/** Saturation for a scale shade: full chroma in the mid-tones, gently
 *  desaturated toward both extremes so light tints stay pastel and dark
 *  shades stay deep rather than muddy/neon. */
function scaleSaturation(s: number, l: number): number {
  if (s <= 0.001) return 0;
  const factor = clamp(1 - Math.abs(l - 0.52) * 0.7, 0.45, 1);
  return clamp(s * factor, 0, 0.85);
}

function withAlpha(color: Rgba8, a: number): Rgba8 {
  return { r: color.r, g: color.g, b: color.b, a: clampChannel255(a) };
}

/** Guarantee `isLight(panel_bg)` matches the requested appearance. The
 *  nominal lightnesses (0.09 / 0.95) already satisfy this; this is a
 *  defensive step so any hue/tint combination can never flip it. */
function ensurePanelAppearance(
  panel: Rgba8,
  h: number,
  s: number,
  appearance: ThemeAppearance,
): Rgba8 {
  const wantLight = appearance === 'light';
  if (isLight(panel) === wantLight) return panel;
  let l = rgbToHsl(panel.r, panel.g, panel.b).l;
  for (let i = 0; i < 24; i += 1) {
    l = clamp(l + (wantLight ? 0.05 : -0.05), 0, 1);
    const adjusted = hslToRgba(h, s, l, panel.a);
    if (isLight(adjusted) === wantLight) return adjusted;
    if (l <= 0 || l >= 1) break;
  }
  return wantLight
    ? hslToRgba(h, s, 1, panel.a)
    : hslToRgba(h, s, 0, panel.a);
}

function pickAccentText(
  h: number,
  s: number,
  tint: number,
  accent: Rgba8,
): Rgba8 {
  const inkSat = clamp(s * 0.35 * tint, 0, 0.28);
  const darkInk = hslToRgba(h, inkSat, 0.11, 0xff);
  const lightInkSat = clamp(s * 0.28 * tint, 0, 0.22);
  const lightInk = hslToRgba(h, lightInkSat, 0.97, 0xff);
  const darkRatio = contrastRatio(darkInk, accent);
  const lightRatio = contrastRatio(lightInk, accent);
  const best = darkRatio >= lightRatio ? darkInk : lightInk;
  const bestRatio = Math.max(darkRatio, lightRatio);
  if (bestRatio >= 4.5) return best;
  // Defensive fallback: pure black / white always yields >= ~4.58:1
  // against any accent (the worse-case luminance makes both equal).
  const pureBlack: Rgba8 = { r: 0, g: 0, b: 0, a: 255 };
  const pureWhite: Rgba8 = { r: 255, g: 255, b: 255, a: 255 };
  return contrastRatio(pureBlack, accent) >= contrastRatio(pureWhite, accent)
    ? pureBlack
    : pureWhite;
}

function normalizeOptions(
  arg: GenerateOptions | string,
  appearanceArg?: ThemeAppearance,
  tintArg?: number,
): Required<GenerateOptions> {
  const opts: GenerateOptions =
    typeof arg === 'string'
      ? { baseHex: arg, appearance: appearanceArg ?? 'dark', tintStrength: tintArg }
      : arg;
  const appearance: ThemeAppearance =
    opts.appearance === 'light' ? 'light' : 'dark';
  const tintStrength = clamp(
    finiteOr(opts.tintStrength, DEFAULT_TINT_STRENGTH),
    0,
    1,
  );
  return {
    baseHex: typeof opts.baseHex === 'string' ? opts.baseHex : DEFAULT_BASE_HEX,
    appearance,
    tintStrength,
  };
}

/** Generate the 10-shade scale and the 10 required tokens from one base color. */
export function generatePalette(options: GenerateOptions): GeneratedTheme;
export function generatePalette(
  baseHex: string,
  appearance?: ThemeAppearance,
  tintStrength?: number,
): GeneratedTheme;
export function generatePalette(
  arg: GenerateOptions | string,
  appearanceArg?: ThemeAppearance,
  tintArg?: number,
): GeneratedTheme {
  const { baseHex, appearance, tintStrength: tint } = normalizeOptions(
    arg,
    appearanceArg,
    tintArg,
  );
  const base = parseBaseColor(baseHex);
  const { h, s, l } = rgbToHsl(base.r, base.g, base.b);

  // 10-shade scale, preserving hue.
  const scale: Rgba8[] = SCALE_LIGHTNESSES.map((li) =>
    hslToRgba(h, scaleSaturation(s, li), li, 0xff),
  );
  const scaleHex = scale.map((c) => toHex(c));

  // Index of the shade closest (RGB distance) to the base color.
  let accentIndex = 0;
  let bestDistance = Number.POSITIVE_INFINITY;
  scale.forEach((c, i) => {
    const d =
      (c.r - base.r) ** 2 + (c.g - base.g) ** 2 + (c.b - base.b) ** 2;
    if (d < bestDistance) {
      bestDistance = d;
      accentIndex = i;
    }
  });

  const dark = appearance === 'dark';
  const warning = parseHex(dark ? '#EF9F27' : '#B86E00') ?? { r: 239, g: 159, b: 39, a: 255 };
  const danger = parseHex(dark ? '#F09595' : '#C93B3B') ?? { r: 240, g: 149, b: 149, a: 255 };

  let panelBg: Rgba8;
  let surface: Rgba8;
  let surfaceMuted: Rgba8;
  let border: Rgba8;
  let textPrimary: Rgba8;

  if (dark) {
    const panelSat = clamp(s * 0.45 * tint, 0, 0.32);
    panelBg = ensurePanelAppearance(
      hslToRgba(h, panelSat, 0.09, 0xa6),
      h,
      panelSat,
      appearance,
    );
    const whiteSat = clamp(s * 0.22 * tint, 0, 0.14);
    const white = hslToRgba(h, whiteSat, 0.97, 0xff);
    surface = withAlpha(white, 0x14);
    surfaceMuted = withAlpha(white, 0x0a);
    border = hslToRgba(h, clamp(s * 0.3 * tint, 0, 0.18), 0.96, 0x18);
    textPrimary = hslToRgba(h, clamp(s * 0.28 * tint, 0, 0.22), 0.96, 0xff);
  } else {
    const panelSat = clamp(s * 0.3 * tint, 0, 0.18);
    panelBg = ensurePanelAppearance(
      hslToRgba(h, panelSat, 0.95, 0xba),
      h,
      panelSat,
      appearance,
    );
    const ink = hslToRgba(h, clamp(s * 0.35 * tint, 0, 0.25), 0.11, 0xff);
    surface = withAlpha(ink, 0x12);
    surfaceMuted = withAlpha(ink, 0x0a);
    border = withAlpha(ink, 0x22);
    textPrimary = hslToRgba(h, clamp(s * 0.35 * tint, 0, 0.25), 0.12, 0xff);
  }

  // Accent: a clear shade of the base hue. Dark themes take a mid-light
  // shade (readable on the dark panel); light themes take a deeper shade
  // (readable on the light panel, darkened further until it reaches
  // 4.5:1 against panel_bg where possible).
  const accentSat = s < 0.08 ? s : clamp(s, 0.35, 0.88);
  let accentL = dark ? clamp(l, 0.55, 0.7) : clamp(l, 0.3, 0.45);
  let accent = hslToRgba(h, accentSat, accentL, 0xff);
  if (dark) {
    let guard = 0;
    while (contrastRatio(accent, panelBg) < 3.0 && accentL < 0.84 && guard < 24) {
      accentL = clamp(accentL + 0.03, 0, 1);
      accent = hslToRgba(h, accentSat, accentL, 0xff);
      guard += 1;
    }
  } else {
    let guard = 0;
    while (contrastRatio(accent, panelBg) < 4.5 && accentL > 0.18 && guard < 24) {
      accentL = clamp(accentL - 0.02, 0, 1);
      accent = hslToRgba(h, accentSat, accentL, 0xff);
      guard += 1;
    }
  }

  const accentText = pickAccentText(h, s, tint, accent);
  const textSecondary: Rgba8 = { ...textPrimary, a: 0x99 };

  const required: RequiredTheme = {
    panel_bg: panelBg,
    surface,
    surface_muted: surfaceMuted,
    border,
    text_primary: textPrimary,
    text_secondary: textSecondary,
    accent,
    accent_text: accentText,
    warning,
    danger,
  };

  return { scale, scaleHex, accentIndex, required };
}

/** The 10 generated shades only. */
export function generateScale(
  baseHex: string,
  appearance?: ThemeAppearance,
  tintStrength?: number,
): Rgba8[] {
  return generatePalette(baseHex, appearance, tintStrength).scale;
}

/** Just the 10 required tokens from a base color. */
export function generateRequiredTheme(
  options: GenerateOptions,
): RequiredTheme {
  return generatePalette(options).required;
}

// Aliases (same generator under commonly expected names).
export const generateTheme = generatePalette;
export const generateBasePalette = generatePalette;
export const generateColorPalette = generatePalette;
export const generateFromBaseColor = generatePalette;
