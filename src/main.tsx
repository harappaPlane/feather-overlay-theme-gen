import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Accordion,
  Badge,
  Button,
  ColorInput,
  ColorPicker,
  CopyButton,
  MantineProvider,
  SegmentedControl,
  Slider,
  Switch,
  TextInput,
  createTheme,
} from '@mantine/core';
import '@mantine/core/styles.css';
import './styles.css';

import { BUILTIN_THEMES, PRESET_LIST, QUICK_BASE_COLORS, type BuiltinThemeId } from './presets';
import Preview, { ContrastDiagnostics } from './Preview';
import {
  DEFAULT_BASE_HEX,
  DEFAULT_TINT_STRENGTH,
  generatePalette,
  type ThemeAppearance,
} from './colorGenerator';
import {
  OPTIONAL_KEYS,
  REQUIRED_KEYS,
  TOKEN_META,
  deriveOptionalPalette,
  encodeShareHash,
  formatToml,
  isLight,
  normalizeUiSettings,
  parseHex,
  resolvePalette,
  toHex,
  validateThemeNameDetailed,
  decodeShareHash,
  type OptionalKey,
  type RequiredKey,
  type RequiredTheme,
  type Rgba8,
  type ThemeShareData,
  type UiSettings,
} from './themeMath';

const theme = createTheme({
  fontFamily: "'IBM Plex Sans JP', 'Sora', sans-serif",
  headings: {
    fontFamily: "'Sora', 'IBM Plex Sans JP', sans-serif",
  },
  primaryColor: 'teal',
  defaultRadius: 'sm',
  radius: {
    xs: '4px',
    sm: '6px',
    md: '8px',
    lg: '12px',
    xl: '12px',
  },
  components: {
    Button: {
      defaultProps: {
        radius: 'md',
      },
    },
    Badge: {
      defaultProps: {
        radius: 'sm',
      },
    },
    SegmentedControl: {
      defaultProps: {
        radius: 'md',
      },
    },
  },
});

const CHARCOAL = BUILTIN_THEMES.charcoal;

function rgbaToInputHex(c: Rgba8): string {
  return toHex(c, c.a !== 255);
}

const FALLBACK_REQUIRED: RequiredTheme = Object.fromEntries(
  REQUIRED_KEYS.map((k) => [k, parseHex(CHARCOAL.required[k]) ?? { r: 0, g: 0, b: 0, a: 255 }]),
) as RequiredTheme;

function requiredStringsToRgba(record: Record<RequiredKey, string>): RequiredTheme {
  const out = { ...FALLBACK_REQUIRED };
  for (const key of REQUIRED_KEYS) {
    const parsed = parseHex(record[key] ?? '');
    if (parsed) out[key] = parsed;
  }
  return out;
}

/** Normalize any typed/picked hex to uppercase `#RRGGBB`; null when invalid. */
function normalizeBaseHex(value: string): string | null {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const parsed = parseHex(trimmed) ?? parseHex(trimmed.startsWith('#') ? trimmed : `#${trimmed}`);
  return parsed ? toHex(parsed) : null;
}

function initialBaseHex(share: ThemeShareData | null): string {
  if (share?.baseHex) {
    const normalized = normalizeBaseHex(share.baseHex);
    if (normalized) return normalized;
  }
  if (share) return toHex(share.required.accent);
  return CHARCOAL.baseHex;
}

function initialAppearance(share: ThemeShareData | null): ThemeAppearance {
  if (share?.appearance === 'light' || share?.appearance === 'dark') return share.appearance;
  if (share) return isLight(share.required.panel_bg) ? 'light' : 'dark';
  return CHARCOAL.appearance;
}

function initialTintStrength(share: ThemeShareData | null): number {
  const t = share?.tintStrength;
  return typeof t === 'number' && Number.isFinite(t)
    ? Math.min(1, Math.max(0, t))
    : DEFAULT_TINT_STRENGTH;
}

function requiredThemeToStrings(required: RequiredTheme): Record<RequiredKey, string> {
  const out = {} as Record<RequiredKey, string>;
  for (const key of REQUIRED_KEYS) out[key] = rgbaToInputHex(required[key]);
  return out;
}

/**
 * Initial required overrides for the editor:
 * - no share: the exact Charcoal preset colors (fidelity 100%),
 * - legacy share: every shared color (exact reproduction),
 * - v2 share: only the stored overrides (the rest regenerates from baseHex).
 */
function initialRequiredOverrides(
  share: ThemeShareData | null,
): Partial<Record<RequiredKey, string>> {
  if (!share) return { ...CHARCOAL.required };
  if (share.requiredOverrides) {
    const out: Partial<Record<RequiredKey, string>> = {};
    for (const key of REQUIRED_KEYS) {
      const v = share.requiredOverrides[key];
      if (v) out[key] = rgbaToInputHex(v);
    }
    return out;
  }
  if (share.baseHex) {
    // v2 hash without an overrides map: keep only tokens that differ
    // from what the generator would produce for the stored base state.
    const generated = generatePalette({
      baseHex: initialBaseHex(share),
      appearance: initialAppearance(share),
      tintStrength: initialTintStrength(share),
    }).required;
    const out: Partial<Record<RequiredKey, string>> = {};
    for (const key of REQUIRED_KEYS) {
      if (toHex(share.required[key], true) !== toHex(generated[key], true)) {
        out[key] = rgbaToInputHex(share.required[key]);
      }
    }
    return out;
  }
  return requiredThemeToStrings(share.required);
}

function CopyIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="9" y="9" width="12" height="12" rx="2.5" />
      <path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1" />
    </svg>
  );
}

function CheckIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4 12.5 9.5 18 20 6.5" />
    </svg>
  );
}

function DownloadIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3v12" />
      <path d="m7 11 5 5 5-5" />
      <path d="M4 21h16" />
    </svg>
  );
}

function LinkIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M10 14a5 5 0 0 0 7.5.5l3-3a5 5 0 0 0-7-7l-1.7 1.7" />
      <path d="M14 10a5 5 0 0 0-7.5-.5l-3 3a5 5 0 0 0 7 7l1.7-1.7" />
    </svg>
  );
}

function Card({
  title,
  note,
  action,
  children,
  pad = 18,
}: {
  title: string;
  note?: string;
  action?: React.ReactNode;
  children: React.ReactNode;
  pad?: number;
}) {
  return (
    <section className="glass-card" style={{ padding: pad }}>
      <div className="section-header">
        <h2 className="section-title">{title}</h2>
        {action}
      </div>
      {note && <p className="section-note">{note}</p>}
      <div style={{ marginTop: 16 }}>{children}</div>
    </section>
  );
}

function App() {
  // Read the share hash once, before any state initializers run.
  const initialShare = useMemo(() => decodeShareHash(window.location.hash), []);

  const [themeName, setThemeName] = useState(
    () => initialShare?.name?.trim() || CHARCOAL.themeName,
  );
  const [presetId, setPresetId] = useState<string>(() => {
    if (!initialShare) return CHARCOAL.id;
    const n = initialShare.name.trim().toLowerCase();
    return (PRESET_LIST.some((p) => p.id === n) ? n : '') as string;
  });
  // 1-color generator state. `baseHex` is the raw text in the hex field;
  // `validBaseHex` is the last valid color (drives picker + generation, so
  // partially typed hex values do not make the palette flicker).
  const [baseHex, setBaseHex] = useState(() => initialBaseHex(initialShare));
  const [validBaseHex, setValidBaseHex] = useState(
    () => normalizeBaseHex(initialBaseHex(initialShare)) ?? DEFAULT_BASE_HEX,
  );
  const [appearance, setAppearance] = useState<ThemeAppearance>(() =>
    initialAppearance(initialShare),
  );
  const [tintStrength, setTintStrength] = useState(() => initialTintStrength(initialShare));
  const [requiredOverrides, setRequiredOverrides] = useState<Partial<Record<RequiredKey, string>>>(
    () => initialRequiredOverrides(initialShare),
  );
  const [copiedShade, setCopiedShade] = useState<string | null>(null);
  const [overrideStrings, setOverrideStrings] = useState<Partial<Record<OptionalKey, string>>>(() => {
    if (!initialShare) return {};
    const out: Partial<Record<OptionalKey, string>> = {};
    for (const key of OPTIONAL_KEYS) {
      const v = initialShare.overrides[key];
      if (v) out[key] = rgbaToInputHex(v);
    }
    return out;
  });
  const [ui, setUi] = useState<UiSettings>(() =>
    initialShare ? normalizeUiSettings(initialShare.ui) : { panel_opacity: 1.0, reduce_transparency: false, border_strength: 1.0 },
  );

  // Auto-generated tokens from the base color; manual overrides win per token.
  const generated = useMemo(
    () => generatePalette({ baseHex: validBaseHex, appearance, tintStrength }),
    [validBaseHex, appearance, tintStrength],
  );
  const generatedRequiredStrings = useMemo(
    () => requiredThemeToStrings(generated.required),
    [generated],
  );
  const effectiveRequiredStrings = useMemo<Record<RequiredKey, string>>(
    () => ({ ...generatedRequiredStrings, ...requiredOverrides }),
    [generatedRequiredStrings, requiredOverrides],
  );
  const requiredRgba = useMemo(
    () => requiredStringsToRgba(effectiveRequiredStrings),
    [effectiveRequiredStrings],
  );
  const autoOptional = useMemo(() => deriveOptionalPalette(requiredRgba), [requiredRgba]);

  const requiredOverridesRgba = useMemo(() => {
    const out: Partial<Record<RequiredKey, Rgba8>> = {};
    for (const key of REQUIRED_KEYS) {
      const raw = requiredOverrides[key];
      if (raw) {
        const parsed = parseHex(raw);
        if (parsed) out[key] = parsed;
      }
    }
    return out;
  }, [requiredOverrides]);

  const overridesRgba = useMemo(() => {
    const out: Partial<Record<OptionalKey, Rgba8>> = {};
    for (const key of OPTIONAL_KEYS) {
      const raw = overrideStrings[key];
      if (raw) {
        const parsed = parseHex(raw);
        if (parsed) out[key] = parsed;
      }
    }
    return out;
  }, [overrideStrings]);

  const palette = useMemo(
    () => resolvePalette(requiredRgba, ui, overridesRgba),
    [requiredRgba, ui, overridesRgba],
  );

  const nameCheck = useMemo(() => validateThemeNameDetailed(themeName), [themeName]);

  const toml = useMemo(
    () => formatToml(themeName.trim() || 'untitled', requiredRgba, overridesRgba),
    [themeName, requiredRgba, overridesRgba],
  );

  const shareHash = useMemo(
    () =>
      encodeShareHash({
        name: themeName,
        required: requiredRgba,
        overrides: overridesRgba,
        optionalOverrides: overridesRgba,
        requiredOverrides: requiredOverridesRgba,
        baseHex: validBaseHex,
        appearance,
        tintStrength,
        ui,
      }),
    [themeName, requiredRgba, overridesRgba, requiredOverridesRgba, validBaseHex, appearance, tintStrength, ui],
  );

  const shareUrl = useMemo(
    () => `${window.location.origin}${window.location.pathname}${shareHash}`,
    [shareHash],
  );

  // Sync the share hash into the URL bar (without scrolling / history spam).
  useEffect(() => {
    try {
      window.history.replaceState(null, '', shareHash);
    } catch {
      // history manipulation can fail in sandboxed contexts; the URL is still copyable above.
    }
  }, [shareHash]);

  const applyPreset = (id: string) => {
    const preset = BUILTIN_THEMES[id as BuiltinThemeId];
    if (!preset) return;
    setPresetId(preset.id);
    setThemeName(preset.themeName);
    // Load the preset's exact built-in colors as required overrides so the
    // palette matches 100%; its baseHex/appearance drive regeneration when
    // the user later changes base/appearance/tint or clicks "再生成".
    const normalizedBase = normalizeBaseHex(preset.baseHex) ?? preset.baseHex;
    setBaseHex(normalizedBase);
    setValidBaseHex(normalizedBase);
    setAppearance(preset.appearance);
    setTintStrength(DEFAULT_TINT_STRENGTH);
    setRequiredOverrides({ ...preset.required });
    setOverrideStrings({});
  };

  const updateRequired = (key: RequiredKey, value: string) => {
    setRequiredOverrides((prev) => ({ ...prev, [key]: value }));
    setPresetId('');
  };

  const regenerateRequired = () => {
    setRequiredOverrides({});
  };

  const handleBaseHexInput = (value: string) => {
    setBaseHex(value);
    const normalized = normalizeBaseHex(value);
    if (normalized) {
      setValidBaseHex(normalized);
      setRequiredOverrides({});
    }
    setPresetId('');
  };

  const applyBaseHex = (value: string) => {
    const normalized = normalizeBaseHex(value) ?? value;
    setBaseHex(normalized);
    setValidBaseHex(normalized);
    setRequiredOverrides({});
    setPresetId('');
  };

  const handleAppearanceChange = (value: string) => {
    setAppearance(value === 'light' ? 'light' : 'dark');
    setRequiredOverrides({});
    setPresetId('');
  };

  const handleTintChange = (percent: number) => {
    setTintStrength(percent / 100);
    setRequiredOverrides({});
    setPresetId('');
  };

  const copyShadeHex = async (hex: string) => {
    try {
      await navigator.clipboard.writeText(hex);
    } catch {
      try {
        const ta = document.createElement('textarea');
        ta.value = hex;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        ta.remove();
      } catch {
        // Clipboard unavailable; the hex is still shown as feedback below.
      }
    }
    setCopiedShade(hex);
    window.setTimeout(() => {
      setCopiedShade((cur) => (cur === hex ? null : cur));
    }, 1600);
  };

  const setOverrideEnabled = (key: OptionalKey, enabled: boolean) => {
    setOverrideStrings((prev) => {
      const next = { ...prev };
      if (enabled) {
        next[key] = toHex(autoOptional[key], true);
      } else {
        delete next[key];
      }
      return next;
    });
    setPresetId('');
  };

  const resetOverride = (key: OptionalKey) => {
    setOverrideStrings((prev) => {
      const next = { ...prev };
      delete next[key];
      return next;
    });
  };

  const downloadToml = () => {
    const safe =
      themeName
        .trim()
        .replace(/[\\/:*?"<>|]/g, '-')
        .replace(/\s+/g, '-')
        .slice(0, 48) || 'theme';
    const blob = new Blob([toml], { type: 'text/toml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${safe}.toml`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  };

  const overrideCount = OPTIONAL_KEYS.filter((key) => key in overrideStrings).length;
  const activePreset = presetId ? BUILTIN_THEMES[presetId as BuiltinThemeId] : undefined;

  return (
    <div className="app-shell">
      <div className="studio-wrap">
        {/* Lightweight non-sticky title bar */}
        <header className="studio-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: 10, minWidth: 0 }}>
            <img src="/icon.svg" alt="FeatherOverlay" className="logo-mark" width={34} height={34} />
            <span className="brand-title">
              <span className="brand-title-primary">FeatherOverlay</span>
              <span className="brand-title-studio">Theme Studio</span>
            </span>
          </div>
        </header>

        <main className="studio-grid">
          {/* Left: controls */}
          <div className="studio-col">
            <section
              className="glass-card generator-card"
              style={{ padding: 18 }}
            >
              <h2 className="section-title">1. メインカラーから自動生成</h2>
              <p className="section-note">
                メインカラーを1色選ぶだけで、10段階のカラースケールと必須10トークンが自動生成されます（オプショナル10トークンも自動導出されます）。色や外観・ティントを変えると、必須10トークン・プレビュー・TOMLがすべてリアルタイムで更新されます。
              </p>
              <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 18 }}>
                <div style={{ display: 'flex', gap: 14, flexWrap: 'wrap', alignItems: 'flex-end' }}>
                  <div style={{ flex: '1 1 220px', minWidth: 0 }}>
                    <ColorInput
                      format="hex"
                      label={
                        <span>
                          <span className="token-label-key">base_color</span>
                          <span className="token-label-jp">メインカラー</span>
                        </span>
                      }
                      description="ベース色の hex（#RRGGBB）です。"
                      value={baseHex}
                      onChange={handleBaseHexInput}
                      error={
                        normalizeBaseHex(baseHex) ? undefined : '無効な色形式です（例: #5DCAA5）'
                      }
                      spellCheck={false}
                    />
                  </div>
                  <div style={{ flex: '1 1 180px', minWidth: 0 }}>
                    <span className="token-label-key" style={{ display: 'block', marginBottom: 5 }}>
                      appearance
                    </span>
                    <SegmentedControl
                      aria-label="外観（appearance）"
                      fullWidth
                      value={appearance}
                      onChange={handleAppearanceChange}
                      data={[
                        { value: 'dark', label: 'Dark' },
                        { value: 'light', label: 'Light' },
                      ]}
                    />
                  </div>
                </div>

                <div className="base-color-picker">
                  <ColorPicker
                    fullWidth
                    format="hex"
                    value={validBaseHex}
                    onChange={applyBaseHex}
                    aria-label="メインカラーピッカー"
                  />
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 4 }}>
                    <span className="token-label-key">tint</span>
                    <span style={{ fontSize: 12, color: '#6b7c8c' }}>色味の強さ</span>
                    <span
                      className="font-display"
                      style={{
                        marginLeft: 'auto',
                        fontSize: 13,
                        fontWeight: 600,
                        fontVariantNumeric: 'tabular-nums',
                        background: '#ffffff',
                        border: '1px solid #e5e7eb',
                        borderRadius: 6,
                        padding: '2px 10px',
                      }}
                    >
                      {Math.round(tintStrength * 100)}%
                    </span>
                  </div>
                  <Slider
                    aria-label="tint（色味の強さ）"
                    className="tint-slider"
                    color={validBaseHex}
                    style={{ '--tint-slider-color': validBaseHex } as CSSProperties}
                    min={0}
                    max={100}
                    step={1}
                    value={Math.round(tintStrength * 100)}
                    onChange={handleTintChange}
                  />
                  <p style={{ margin: '6px 2px 0', fontSize: 11.5, lineHeight: 1.55, color: '#718293' }}>
                    数値が高いほど、ベース色の色味が panel_bg やテキストへ強く寄ります。
                  </p>
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span className="token-label-key" style={{ fontSize: 12 }}>プリセットカラー</span>
                    <CopyButton value={shareUrl} timeout={2000}>
                      {({ copied, copy }) => (
                        <Button
                          size="xs"
                          radius="md"
                          variant="outline"
                          color="gray"
                          leftSection={copied ? <CheckIcon /> : <LinkIcon />}
                          onClick={copy}
                          style={{ marginLeft: 'auto' }}
                        >
                          {copied ? 'コピーしました' : 'Copy URL'}
                        </Button>
                      )}
                    </CopyButton>
                  </div>
                  <div className="preset-colors" style={{ marginTop: 10 }}>
                    <div className="preset-group">
                      <span className="preset-group-label">組み込み</span>
                      <div className="preset-chips">
                        {PRESET_LIST.map((preset) => {
                          const isActive = presetId === preset.id;
                          const dotHex = normalizeBaseHex(preset.baseHex) ?? preset.baseHex;
                          return (
                            <button
                              key={preset.id}
                              type="button"
                              className={`preset-chip${isActive ? ' is-active' : ''}`}
                              aria-pressed={isActive}
                              title={`${preset.label} ${dotHex}`}
                              onClick={() => applyPreset(preset.id)}
                            >
                              <span className="preset-dot" aria-hidden="true" style={{ background: dotHex }} />
                              {preset.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    <div className="preset-group">
                      <span className="preset-group-label">カラー</span>
                      <div className="preset-chips">
                        {QUICK_BASE_COLORS.map((chip) => {
                          const chipBase = normalizeBaseHex(chip.hex) ?? chip.hex;
                          const isActive = !presetId && chipBase === validBaseHex;
                          return (
                            <button
                              key={chip.hex}
                              type="button"
                              className={`preset-chip${isActive ? ' is-active' : ''}`}
                              aria-pressed={isActive}
                              title={`${chip.name} ${chip.hex}`}
                              onClick={() => applyBaseHex(chip.hex)}
                            >
                              <span className="preset-dot" aria-hidden="true" style={{ background: chip.hex }} />
                              {chip.name}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                    {activePreset && <p className="preset-description">{activePreset.description}</p>}
                  </div>
                </div>

                <div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 10, flexWrap: 'wrap' }}>
                    <span className="token-label-key" style={{ fontSize: 12 }}>生成パレット</span>
                    <span style={{ fontSize: 11.5, color: '#718293' }}>
                      スウォッチをクリックすると #RRGGBB をコピーします
                    </span>
                    <span
                      className="mono"
                      aria-live="polite"
                      style={{ marginLeft: 'auto', fontSize: 11.5, color: copiedShade ? '#128c6e' : '#8797a8' }}
                    >
                      {copiedShade ? `コピー: ${copiedShade}` : `accent ${generated.accentIndex} · ${generated.scaleHex[generated.accentIndex]}`}
                    </span>
                  </div>
                  <div className="shade-strip" role="group" aria-label="生成された10段階カラースケール">
                    {generated.scaleHex.map((hex, i) => (
                      <button
                        key={`${hex}-${i}`}
                        type="button"
                        className={`shade-swatch${i === generated.accentIndex ? ' is-accent' : ''}`}
                        style={{ background: hex }}
                        title={hex}
                        aria-label={`${hex} をコピー`}
                        onClick={() => void copyShadeHex(hex)}
                      >
                        {i === generated.accentIndex && <span className="shade-accent-dot" aria-hidden="true" />}
                        {copiedShade === hex && <span className="shade-copied" aria-hidden="true">✓</span>}
                      </button>
                    ))}
                  </div>
                  <div className="shade-index-row" aria-hidden="true">
                    {generated.scaleHex.map((hex, i) => (
                      <span
                        key={`${hex}-idx-${i}`}
                        className={i === generated.accentIndex ? 'is-accent' : undefined}
                      >
                        {i}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            <Card
              title="テーマ名"
              note="FeatherOverlay の themes.toml に [themes.<名前>] として出力されます。名前は空白のみ不可、UTF-8 で 64 バイト以内です。"
              pad={18}
            >
              <TextInput
                label={
                  <span>
                    <span className="token-label-key">themes.&lt;name&gt;</span>
                    <span className="token-label-jp">テーマ名</span>
                  </span>
                }
                placeholder="例: my-theme"
                value={themeName}
                onChange={(e) => setThemeName(e.currentTarget.value)}
                error={nameCheck.message ?? undefined}
                rightSection={
                  <span
                    className="mono"
                    style={{
                      fontSize: 11,
                      color: nameCheck.valid ? '#6b7c8c' : '#c92a2a',
                      paddingRight: 8,
                      fontVariantNumeric: 'tabular-nums',
                    }}
                  >
                    {nameCheck.bytes} / 64 bytes
                  </span>
                }
                rightSectionWidth={110}
                autoComplete="off"
                spellCheck={false}
              />
            </Card>

            <Card
              title="2. 微調整（オプション）"
              note="必須の 10 トークンです。各項目を直接編集できます。メインカラー・外観・ティントを変更すると自動で再生成されます。手動編集後に自動生成へ戻す場合は「メインカラーから再生成」を押してください。panel_bg の輝度でライト / ダークが判定され、オプショナルトークンの自動導出にも使われます。"
              action={
                <Button size="xs" variant="light" radius="md" onClick={regenerateRequired}>
                  メインカラーから再生成
                </Button>
              }
              pad={18}
            >
              <div className="color-grid">
                {REQUIRED_KEYS.map((key) => {
                  const value = effectiveRequiredStrings[key];
                  const invalid = !parseHex(value);
                  return (
                    <div key={key}>
                      <ColorInput
                        format="hexa"
                        label={
                          <span>
                            <span className="token-label-key">{key}</span>
                            <span className="token-label-jp">{TOKEN_META[key].label}</span>
                          </span>
                        }
                        description={TOKEN_META[key].description}
                        value={value}
                        onChange={(v) => updateRequired(key, v)}
                        error={invalid ? '無効な色形式です（例: #RRGGBBAA）' : undefined}
                        spellCheck={false}
                      />
                    </div>
                  );
                })}
              </div>
            </Card>

            <Card
              title="[ui] シミュレーション"
              note="本体の [ui] 設定（panel_opacity / reduce_transparency / border_strength）をプレビュー上で再現します。生成される TOML には含まれません。"
              pad={18}
            >
              <div style={{ display: 'flex', flexDirection: 'column', gap: 22 }}>
                <div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 4 }}>
                    <span className="token-label-key">panel_opacity</span>
                    <span style={{ fontSize: 12, color: '#6b7c8c' }}>パネルの不透明度</span>
                    <span
                      className="font-display"
                      style={{
                        marginLeft: 'auto',
                        fontSize: 13,
                        fontWeight: 600,
                        fontVariantNumeric: 'tabular-nums',
                        background: '#ffffff',
                        border: '1px solid #e5e7eb',
                        borderRadius: 6,
                        padding: '2px 10px',
                      }}
                    >
                      {(ui.panel_opacity ?? 1).toFixed(2)}
                    </span>
                  </div>
                  <Slider
                    aria-label="panel_opacity（パネルの不透明度）"
                    min={0.3}
                    max={1.0}
                    step={0.01}
                    value={ui.panel_opacity ?? 1.0}
                    onChange={(v) => setUi((prev) => ({ ...prev, panel_opacity: v }))}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#8797a8', marginTop: 3 }}>
                    <span className="font-display">0.30</span>
                    <span className="font-display">1.00</span>
                  </div>
                </div>

                <Switch
                  size="md"
                  checked={ui.reduce_transparency ?? false}
                  onChange={(e) => setUi((prev) => ({ ...prev, reduce_transparency: e.currentTarget.checked }))}
                  label={
                    <span>
                      <span className="token-label-key">reduce_transparency</span>
                      <span className="token-label-jp">透明度を下げる</span>
                    </span>
                  }
                  description="有効時は panel_bg のアルファに最低値（224）が適用され、ガラスの光沢（sheen）が半分になります。"
                />

                <div>
                  <div style={{ display: 'flex', alignItems: 'baseline', gap: 8, marginBottom: 4 }}>
                    <span className="token-label-key">border_strength</span>
                    <span style={{ fontSize: 12, color: '#6b7c8c' }}>ボーダーの強さ</span>
                    <span
                      className="font-display"
                      style={{
                        marginLeft: 'auto',
                        fontSize: 13,
                        fontWeight: 600,
                        fontVariantNumeric: 'tabular-nums',
                        background: '#ffffff',
                        border: '1px solid #e5e7eb',
                        borderRadius: 6,
                        padding: '2px 10px',
                      }}
                    >
                      × {(ui.border_strength ?? 1).toFixed(2)}
                    </span>
                  </div>
                  <Slider
                    aria-label="border_strength（ボーダーの強さ）"
                    min={0}
                    max={2}
                    step={0.05}
                    value={ui.border_strength ?? 1.0}
                    onChange={(v) => setUi((prev) => ({ ...prev, border_strength: v }))}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 11, color: '#8797a8', marginTop: 3 }}>
                    <span className="font-display">× 0.00</span>
                    <span className="font-display">× 2.00</span>
                  </div>
                </div>
              </div>
            </Card>

            <Accordion
              className="inspector-accordion optional-overrides-accordion"
              variant="separate"
              radius="lg"
              defaultValue={null}
            >
              <Accordion.Item value="optional-overrides">
                <Accordion.Control>
                  <span style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                    <span className="section-title">オプショナルトークンの上書き</span>
                    {overrideCount > 0 && (
                      <Badge variant="light" color="teal" radius="sm">
                        {overrideCount} 件上書き中
                      </Badge>
                    )}
                  </span>
                </Accordion.Control>
                <Accordion.Panel>
                  <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.65, color: '#5f7285' }}>
                    未指定のトークンは本体と同じロジックで自動導出されます（「自動」）。個別に上書きしたものだけが TOML に出力されます（「上書き」）。
                  </p>
                  <div className="color-grid optional-color-grid" style={{ marginTop: 14 }}>
                    {OPTIONAL_KEYS.map((key) => {
                      const enabled = key in overrideStrings;
                      const autoHex = toHex(autoOptional[key], true);
                      const value = enabled ? (overrideStrings[key] ?? autoHex) : autoHex;
                      const invalid = enabled && !parseHex(value);
                      return (
                        <div key={key} className="optional-token-cell">
                          <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10 }}>
                            <span style={{ minWidth: 0 }}>
                              <span className="token-label-key" style={{ display: 'block' }}>{key}</span>
                              <span style={{ display: 'block', fontSize: 11.5, color: '#6b7c8c', marginTop: 1 }}>
                                {TOKEN_META[key].label}
                              </span>
                            </span>
                            <Badge
                              variant="light"
                              radius="sm"
                              color={enabled ? 'teal' : 'gray'}
                              style={{ marginLeft: 'auto', flexShrink: 0 }}
                            >
                              {enabled ? '上書き' : '自動'}
                            </Badge>
                          </div>
                          <p style={{ margin: 0, fontSize: 12.5, lineHeight: 1.65, color: '#5f7285' }}>
                            {TOKEN_META[key].description}
                          </p>
                          <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
                            <Switch
                              size="sm"
                              checked={enabled}
                              onChange={(e) => setOverrideEnabled(key, e.currentTarget.checked)}
                              label="上書きする"
                              aria-label={`${key} の上書きを有効化`}
                            />
                            <Button
                              variant="subtle"
                              size="xs"
                              radius="md"
                              disabled={!enabled}
                              onClick={() => resetOverride(key)}
                            >
                              自動に戻す
                            </Button>
                            <span className="mono" style={{ fontSize: 11.5, color: '#6b7c8c', marginLeft: 'auto' }}>
                              自動: {autoHex}
                            </span>
                          </div>
                          <ColorInput
                            format="hexa"
                            disabled={!enabled}
                            aria-label={`${key} の上書き色`}
                            description={
                              enabled
                                ? 'この値が TOML に出力されます。'
                                : '自動導出された値のプレビューです。上書きを有効化すると編集できます。'
                            }
                            value={value}
                            onChange={(v) =>
                              setOverrideStrings((prev) => ({ ...prev, [key]: v }))
                            }
                            error={invalid ? '無効な色形式です（例: #RRGGBBAA）' : undefined}
                            spellCheck={false}
                          />
                        </div>
                      );
                    })}
                  </div>
                </Accordion.Panel>
              </Accordion.Item>
            </Accordion>
          </div>

          {/* Right: sticky preview / diagnostics / output */}
          <div className="studio-col sticky-pane">
            <section className="glass-card" style={{ padding: 18 }}>
              <h2 className="section-title">ライブプレビュー</h2>
              <p className="section-note">
                FeatherOverlay の3カラム・リストウォッチUI（トースト／メディア＋時計／バッテリー）を、選択した VR 背景シーン上で再現します。
              </p>
              <div style={{ marginTop: 16 }}>
                <Preview
                  palette={palette}
                  themeName={themeName.trim() || 'untitled'}
                  reduceTransparency={ui.reduce_transparency ?? false}
                />
              </div>
            </section>

            <Card title="コントラスト診断" pad={18}>
              <ContrastDiagnostics palette={palette} />
            </Card>

            <section className="glass-card" style={{ padding: 18 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap' }}>
                <h2 className="section-title">themes.toml</h2>
                <span className="mono" style={{ fontSize: 11, color: '#6b7c8c' }}>
                  [themes.{themeName.trim() || 'untitled'}]
                </span>
                {!nameCheck.valid && (
                  <Badge variant="light" color="red" radius="sm" style={{ marginLeft: 'auto' }}>
                    テーマ名を確認してください
                  </Badge>
                )}
              </div>
              <pre className="toml-output" style={{ marginTop: 14 }} aria-label="生成された themes.toml">
                {toml}
              </pre>
              <div style={{ display: 'flex', gap: 10, marginTop: 16, flexWrap: 'wrap' }}>
                <CopyButton value={toml} timeout={2000}>
                  {({ copied, copy }) => (
                    <Button
                      
                      leftSection={copied ? <CheckIcon /> : <CopyIcon />}
                      color={copied ? 'teal' : 'dark'}
                      variant="filled"
                      onClick={copy}
                    >
                      {copied ? 'コピーしました' : 'TOMLをコピー'}
                    </Button>
                  )}
                </CopyButton>
                <Button
                  
                  variant="light"
                  color="teal"
                  leftSection={<DownloadIcon />}
                  onClick={downloadToml}
                >
                  .toml保存
                </Button>
                <CopyButton value={shareUrl} timeout={2000}>
                  {({ copied, copy }) => (
                    <Button
                      
                      variant="outline"
                      color="gray"
                      leftSection={copied ? <CheckIcon /> : <LinkIcon />}
                      onClick={copy}
                    >
                      {copied ? 'URLをコピーしました' : '共有URLコピー'}
                    </Button>
                  )}
                </CopyButton>
              </div>
              <p style={{ margin: '14px 2px 0', fontSize: 12, lineHeight: 1.65, color: '#718293' }}>
                生成したテーブルを FeatherOverlay の <span className="mono">themes.toml</span> に追加してください。現在のテーマ状態は
                URL ハッシュ（<span className="mono">#theme=…</span>）に自動で同期され、共有URLからそのまま復元できます。
              </p>
            </section>

            <p style={{ margin: '2px 6px 0', fontSize: 11.5, lineHeight: 1.6, color: '#7d8fa3' }}>
              FeatherOverlay Theme Studio — 自動導出・輝度判定・コントラスト計算は本体（Rust core）のロジックをそのまま再現しています。
            </p>
          </div>
        </main>
      </div>
    </div>
  );
}

const rootEl = document.getElementById('root');
if (!rootEl) {
  throw new Error('Root element #root not found');
}

createRoot(rootEl).render(
  <MantineProvider theme={theme} defaultColorScheme="light">
    <App />
  </MantineProvider>,
);
