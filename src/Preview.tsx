import { useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react';
import { Badge, SegmentedControl } from '@mantine/core';
import {
  compositeOver,
  contrastRatio,
  isLight,
  relativeLuminance,
  toCssRgba,
  type ResolvedPalette,
} from './themeMath';

export type PreviewSceneId = 'dark' | 'light';
export type PreviewScene = PreviewSceneId;

export const PREVIEW_SCENES: { id: PreviewSceneId; label: string; description: string }[] = [
  { id: 'dark', label: '暗いVR空間', description: '暗いVR空間' },
  { id: 'light', label: '明るいVR空間', description: '明るいVR空間' },
];

export interface PreviewProps {
  palette: ResolvedPalette;
  scene?: PreviewSceneId;
  onSceneChange?: (scene: PreviewSceneId) => void;
  themeName?: string;
  reduceTransparency?: boolean;
}

const WEEKDAYS = ['日', '月', '火', '水', '木', '金', '土'];

/** Natural (unscaled) width of the 3-column wrist assembly. */
const WRIST_NATURAL_WIDTH = 870;
const MEDIA_DURATION_SEC = 225;

function useNow(intervalMs = 1000): Date {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const id = window.setInterval(() => setNow(new Date()), intervalMs);
    return () => window.clearInterval(id);
  }, [intervalMs]);
  return now;
}

/**
 * Map the resolved palette onto the wrist CSS variables consumed by
 * `.glass-panel` in styles.css (shadowless 4-step Liquid Glass).
 */
function paletteVars(palette: ResolvedPalette): CSSProperties {
  return {
    '--p-bg': toCssRgba(palette.panel_bg),
    '--p-sheen-top': toCssRgba(palette.glass_sheen_top),
    '--p-sheen-bot': toCssRgba(palette.glass_sheen_bottom),
    '--p-sheen-bottom': toCssRgba(palette.glass_sheen_bottom),
    '--p-border': toCssRgba(palette.border),
    '--p-edge-top': toCssRgba(palette.glass_edge_top),
    '--p-edge-bot': toCssRgba(palette.glass_edge_bottom),
    '--p-edge-bottom': toCssRgba(palette.glass_edge_bottom),
    '--p-text': toCssRgba(palette.text_primary),
    '--p-text-2': toCssRgba(palette.text_secondary),
    '--p-text-secondary': toCssRgba(palette.text_secondary),
    '--p-shadow': toCssRgba(palette.text_shadow),
    '--p-accent': toCssRgba(palette.accent),
    '--p-accent-text': toCssRgba(palette.accent_text),
    '--p-surface': toCssRgba(palette.surface),
    '--p-surface-muted': toCssRgba(palette.surface_muted),
    '--p-warning': toCssRgba(palette.warning),
    '--p-danger': toCssRgba(palette.danger),
    '--p-charging': toCssRgba(palette.charging),
  } as CSSProperties;
}

function formatClock(sec: number): string {
  const s = Math.max(0, Math.floor(sec));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}

function BoltIcon({ color, size = 11 }: { color: string; size?: number }) {
  return (
    <svg width={size} height={size + 2} viewBox="0 0 11 13" aria-hidden="true" style={{ display: 'block', flexShrink: 0 }}>
      <path d="M6.4 0.4 1 7.2h3.1L3.4 12.6 10 5.2H6.7L6.4 0.4Z" fill={color} />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Demo data (mirrors the FeatherOverlay wrist satellites)
// ---------------------------------------------------------------------------

interface ToastDef {
  id: string;
  dotVar: string;
  title: string;
  body: string;
}

const DEMO_TOASTS: ToastDef[] = [
  { id: 'battery', dotVar: 'var(--p-danger)', title: 'バッテリー残量低下', body: '右足 (T3) 18%' },
  { id: 'discord', dotVar: 'var(--p-accent)', title: 'Discord (将来拡張)', body: 'フレンド: みんな集まってるよ〜' },
  { id: 'notice', dotVar: 'var(--p-warning)', title: 'システム通知', body: '設定を保存しました' },
];

const TOAST_OPACITIES = [1.0, 0.85, 0.65];

interface BatteryDef {
  name: string;
  pct: number;
  colorVar: string;
  charging?: boolean;
}

const BATTERIES: BatteryDef[] = [
  { name: 'HMD', pct: 84, colorVar: 'var(--p-accent)' },
  { name: '左手', pct: 72, colorVar: 'var(--p-accent)' },
  { name: '右手', pct: 45, colorVar: 'var(--p-warning)' },
  { name: '腰 T1', pct: 91, colorVar: 'var(--p-charging)', charging: true },
  { name: '左足 T2', pct: 68, colorVar: 'var(--p-accent)' },
  { name: '右足 T3', pct: 18, colorVar: 'var(--p-danger)' },
];

// ---------------------------------------------------------------------------
// Small inline icons for the dock / transport controls
// ---------------------------------------------------------------------------

function PrevIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style={{ display: 'block' }}>
      <path d="M3 2.5v11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M13 2.8 5.5 8 13 13.2Z" fill="currentColor" />
    </svg>
  );
}

function NextIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true" style={{ display: 'block' }}>
      <path d="M13 2.5v11" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" />
      <path d="M3 2.8 10.5 8 3 13.2Z" fill="currentColor" />
    </svg>
  );
}

function PlayIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" style={{ display: 'block' }}>
      <path d="M4 2.4 13 8 4 13.6Z" fill="currentColor" />
    </svg>
  );
}

function PauseIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 16 16" aria-hidden="true" style={{ display: 'block' }}>
      <rect x="3" y="2.6" width="3.4" height="10.8" rx="1.2" fill="currentColor" />
      <rect x="9.6" y="2.6" width="3.4" height="10.8" rx="1.2" fill="currentColor" />
    </svg>
  );
}

function DesktopIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" style={{ display: 'block' }}>
      <rect x="2" y="3" width="16" height="11" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M7.5 17h5M10 14v3" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
    </svg>
  );
}

function KeyboardIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" style={{ display: 'block' }}>
      <rect x="1.5" y="5" width="17" height="10" rx="2" fill="none" stroke="currentColor" strokeWidth="1.6" />
      <path d="M4.5 8.2h.01M8 8.2h.01M11.5 8.2h.01M15 8.2h.01M5.5 12h9" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
    </svg>
  );
}

function ResetIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 20 20" aria-hidden="true" style={{ display: 'block' }}>
      <path d="M16.4 10a6.4 6.4 0 1 1-1.9-4.6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
      <path d="M16.8 2.6v3.4h-3.4" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

function GearIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 20 20" aria-hidden="true" style={{ display: 'block' }}>
      <circle cx="10" cy="10" r="2.6" fill="none" stroke="currentColor" strokeWidth="1.7" />
      <path
        d="M10 2.2v2.6M10 15.2v2.6M2.2 10h2.6M15.2 10h2.6M4.5 4.5l1.8 1.8M13.7 13.7l1.8 1.8M15.5 4.5l-1.8 1.8M6.3 13.7l-1.8 1.8"
        stroke="currentColor"
        strokeWidth="1.7"
        strokeLinecap="round"
      />
    </svg>
  );
}

function AlbumArt() {
  return (
    <svg
      width="48"
      height="48"
      viewBox="0 0 48 48"
      role="img"
      aria-label="All Of Me — Nao"
      style={{ display: 'block', borderRadius: 12, flexShrink: 0 }}
    >
      <defs>
        <linearGradient id="wrist-album-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--p-accent)" />
          <stop offset="100%" stopColor="var(--p-warning)" />
        </linearGradient>
      </defs>
      <rect width="48" height="48" rx="12" fill="url(#wrist-album-grad)" />
      <circle cx="34" cy="12" r="9" fill="#ffffff" opacity="0.22" />
      <circle cx="13" cy="38" r="11" fill="#ffffff" opacity="0.14" />
      <path
        d="M10 28c4-8 7-8 10 0s6 8 10 0 6-7 8-3"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.4"
        strokeLinecap="round"
        opacity="0.9"
      />
      <path d="M14 34h20" stroke="#ffffff" strokeWidth="2" strokeLinecap="round" opacity="0.55" />
    </svg>
  );
}

// ---------------------------------------------------------------------------
// Main preview
// ---------------------------------------------------------------------------

export default function Preview({ palette, scene, onSceneChange, themeName, reduceTransparency }: PreviewProps) {
  const [internalScene, setInternalScene] = useState<PreviewSceneId>('dark');
  const currentScene: PreviewSceneId = scene ?? internalScene;
  const setScene = (next: PreviewSceneId) => {
    setInternalScene(next);
    onSceneChange?.(next);
  };

  const now = useNow();
  const hh = String(now.getHours()).padStart(2, '0');
  const mm = String(now.getMinutes()).padStart(2, '0');
  const dateLabel = `${now.getMonth() + 1}/${now.getDate()} (${WEEKDAYS[now.getDay()]})`;

  // Toast stack
  const [toasts, setToasts] = useState<ToastDef[]>(DEMO_TOASTS);
  const dismissToast = (id: string) => setToasts((prev) => prev.filter((t) => t.id !== id));
  const restoreToasts = () => setToasts(DEMO_TOASTS);
  const clearToasts = () => setToasts([]);

  // Media capsule
  const [showMedia, setShowMedia] = useState(true);
  const [mediaExiting, setMediaExiting] = useState(false);
  const mediaTimeoutRef = useRef<number | null>(null);
  useEffect(() => {
    return () => {
      if (mediaTimeoutRef.current !== null) window.clearTimeout(mediaTimeoutRef.current);
    };
  }, []);
  const toggleMedia = () => {
    if (showMedia && !mediaExiting) {
      setMediaExiting(true);
      mediaTimeoutRef.current = window.setTimeout(() => {
        setShowMedia(false);
        setMediaExiting(false);
        mediaTimeoutRef.current = null;
      }, 150);
    } else if (mediaExiting || !showMedia) {
      if (mediaTimeoutRef.current !== null) window.clearTimeout(mediaTimeoutRef.current);
      mediaTimeoutRef.current = null;
      setMediaExiting(false);
      setShowMedia(true);
    }
  };
  const [playing, setPlaying] = useState(true);
  const [progressSec, setProgressSec] = useState(42);
  useEffect(() => {
    if (!playing || !showMedia) return;
    const id = window.setInterval(() => {
      setProgressSec((prev) => (prev + 1 >= MEDIA_DURATION_SEC ? 0 : prev + 1));
    }, 500);
    return () => window.clearInterval(id);
  }, [playing, showMedia]);
  const progressPct = Math.min(100, Math.max(0, (progressSec / MEDIA_DURATION_SEC) * 100));

  // Battery detail panel + center view
  const [showBattery, setShowBattery] = useState(true);
  const [view, setView] = useState<'main' | 'settings'>('main');
  const [keyboardActive, setKeyboardActive] = useState(false);

  const resetDemo = () => {
    restoreToasts();
    if (mediaTimeoutRef.current !== null) window.clearTimeout(mediaTimeoutRef.current);
    mediaTimeoutRef.current = null;
    setMediaExiting(false);
    setShowMedia(true);
    setPlaying(false);
    setProgressSec(42);
    setShowBattery(true);
    setView('main');
    setKeyboardActive(false);
  };

  // Responsive scaling: fit the fixed 870px assembly into the pane width.
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const innerRef = useRef<HTMLDivElement | null>(null);
  const [viewportWidth, setViewportWidth] = useState(0);
  const [naturalHeight, setNaturalHeight] = useState(0);

  useEffect(() => {
    const el = viewportRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) setViewportWidth(entry.contentRect.width);
    });
    ro.observe(el);
    setViewportWidth(el.clientWidth);
    return () => ro.disconnect();
  }, []);

  useLayoutEffect(() => {
    const el = innerRef.current;
    if (!el || typeof ResizeObserver === 'undefined') return;
    const measure = () => setNaturalHeight(el.offsetHeight);
    measure();
    const ro = new ResizeObserver(() => measure());
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  const scale = viewportWidth > 0 ? Math.min(1, viewportWidth / WRIST_NATURAL_WIDTH) : 1;
  const offsetX = Math.max(0, (viewportWidth - WRIST_NATURAL_WIDTH * scale) / 2);
  const viewportHeight = naturalHeight > 0 ? naturalHeight * scale : undefined;

  const settingRows: { label: string; key?: string; value: string }[] = [
    { label: 'テーマ', value: themeName?.trim() || 'charcoal' },
    { label: '透明度を下げる', key: 'reduce_transparency', value: reduceTransparency ? 'オン' : 'オフ' },
    { label: '画面サイズ', value: '1920 × 1080' },
    { label: 'キーボード', value: '表示' },
    { label: '利き手', value: '右手' },
    { label: 'VR入力をブロック', value: 'オフ' },
    { label: '言語', value: '日本語' },
  ];

  return (
    <div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 10, flexWrap: 'wrap' }}>
        <span style={{ fontSize: 12, fontWeight: 600, color: '#41505f' }}>背景シーン</span>
        <SegmentedControl
          aria-label="背景シーン"
          size="xs"
          value={currentScene}
          onChange={(v) => setScene(v as PreviewSceneId)}
          data={PREVIEW_SCENES.map((s) => ({ value: s.id, label: s.label }))}
          style={{ flex: '1 1 220px' }}
        />
      </div>

      <div
        className={`vr-stage ${currentScene === 'light' ? 'vr-stage-light' : 'vr-stage-dark'}`}
        style={paletteVars(palette)}
      >
        <div
          ref={viewportRef}
          className="wrist-scale-viewport"
          style={{ height: viewportHeight }}
        >
          <div
            ref={innerRef}
            className="wrist-scale-inner"
            style={{
              width: WRIST_NATURAL_WIDTH,
              left: offsetX,
              transform: `scale(${scale})`,
            }}
          >
            {/* ---------------------------------------------------------------- */}
            {/* Left column — toast stack (transparent container)              */}
            {/* ---------------------------------------------------------------- */}
            <div style={{ width: 254, flex: 'none', display: 'flex', flexDirection: 'column', gap: 10 }}>
              <div style={{ display: 'flex', alignItems: 'center', minHeight: 30 }}>
                {toasts.length > 0 ? (
                  <button
                    type="button"
                    className="glass-panel wrist-chip-btn"
                    style={{ borderRadius: 9999 }}
                    onClick={clearToasts}
                    aria-label="すべての通知を消去"
                  >
                    すべて消去
                  </button>
                ) : (
                  <button
                    type="button"
                    className="glass-panel wrist-chip-btn wrist-chip-btn--subtle"
                    style={{ borderRadius: 9999 }}
                    onClick={restoreToasts}
                    aria-label="デモ通知を復元"
                  >
                    トーストを復元
                  </button>
                )}
              </div>

              {toasts.map((toast, i) => (
                <div
                  key={toast.id}
                  className="glass-panel"
                  style={{
                    borderRadius: 16,
                    opacity: TOAST_OPACITIES[i] ?? 0.65,
                    padding: '12px 13px',
                    display: 'flex',
                    alignItems: 'flex-start',
                    gap: 10,
                  }}
                >
                  <span
                    aria-hidden="true"
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 999,
                      background: toast.dotVar,
                      flexShrink: 0,
                      marginTop: 5,
                    }}
                  />
                  <span style={{ minWidth: 0, flex: 1 }}>
                    <span style={{ display: 'block', fontSize: 13, fontWeight: 600, lineHeight: 1.35 }}>
                      {toast.title}
                    </span>
                    <span
                      className="wrist-text-2"
                      style={{ display: 'block', fontSize: 12, lineHeight: 1.45, marginTop: 2 }}
                    >
                      {toast.body}
                    </span>
                  </span>
                  <button
                    type="button"
                    className="wrist-icon-btn"
                    onClick={() => dismissToast(toast.id)}
                    aria-label={`${toast.title}を閉じる`}
                  >
                    ×
                  </button>
                </div>
              ))}

              {toasts.length === 0 && (
                <p className="wrist-text-2" style={{ margin: '6px 4px 0', fontSize: 12, lineHeight: 1.5 }}>
                  通知はありません
                </p>
              )}
            </div>

            {/* ---------------------------------------------------------------- */}
            {/* Center column — media capsule + clock/dock (or settings)       */}
            {/* ---------------------------------------------------------------- */}
            <div style={{ width: 310, flex: 'none', display: 'flex', flexDirection: 'column', gap: 12 }}>
              {showMedia && (
                <div
                  className={`glass-panel ${mediaExiting ? 'wrist-media-exit' : 'wrist-media-enter'}`}
                  style={{ borderRadius: 26, padding: '14px 16px 13px' }}
                >
                  <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                    <AlbumArt />
                    <span style={{ minWidth: 0, flex: 1 }}>
                      <span style={{ display: 'block', fontSize: 15, fontWeight: 600, lineHeight: 1.3 }}>
                        All Of Me
                      </span>
                      <span className="wrist-text-2" style={{ display: 'block', fontSize: 12, lineHeight: 1.4, marginTop: 1 }}>
                        Nao
                      </span>
                    </span>
                    <span
                      aria-hidden="true"
                      style={{
                        display: 'flex',
                        alignItems: 'flex-end',
                        gap: 2.5,
                        height: 16,
                        flexShrink: 0,
                        opacity: playing ? 1 : 0.35,
                      }}
                    >
                      {[10, 15, 7, 12].map((h, i) => (
                        <span
                          key={i}
                          style={{
                            width: 3,
                            height: h,
                            borderRadius: 999,
                            background: 'var(--p-accent)',
                            animation: playing ? `wrist-eq-bounce 900ms ease-in-out ${i * 130}ms infinite alternate` : 'none',
                          }}
                        />
                      ))}
                    </span>
                  </div>

                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginTop: 12 }}>
                    <button
                      type="button"
                      className="wrist-icon-btn"
                      aria-label="前の曲"
                      onClick={() => setProgressSec(0)}
                    >
                      <PrevIcon />
                    </button>
                    <button
                      type="button"
                      className="wrist-play-btn"
                      aria-label={playing ? '一時停止' : '再生'}
                      aria-pressed={playing}
                      onClick={() => setPlaying((prev) => !prev)}
                    >
                      {playing ? <PauseIcon /> : <PlayIcon />}
                    </button>
                    <button
                      type="button"
                      className="wrist-icon-btn"
                      aria-label="次の曲"
                      onClick={() => setProgressSec(MEDIA_DURATION_SEC)}
                    >
                      <NextIcon />
                    </button>
                    <span
                      className="mono wrist-text-2"
                      style={{ fontSize: 10.5, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap', marginLeft: 2 }}
                    >
                      {formatClock(progressSec)}
                    </span>
                    <input
                      type="range"
                      className="wrist-seek"
                      min={0}
                      max={MEDIA_DURATION_SEC}
                      step={1}
                      value={progressSec}
                      onChange={(e) => setProgressSec(Number(e.currentTarget.value))}
                      aria-label="再生位置"
                      style={{
                        flex: 1,
                        minWidth: 0,
                        background: `linear-gradient(90deg, var(--p-accent) ${progressPct}%, var(--p-surface-muted) ${progressPct}%)`,
                      }}
                    />
                    <span
                      className="mono wrist-text-2"
                      style={{ fontSize: 10.5, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
                    >
                      {formatClock(MEDIA_DURATION_SEC)}
                    </span>
                  </div>
                </div>
              )}

              {view === 'main' ? (
                <>
                  <div className="glass-panel" style={{ borderRadius: 22, padding: '15px 18px 14px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                      <span className="font-display wrist-text-2" style={{ fontSize: 12.5, fontVariantNumeric: 'tabular-nums' }}>
                        {dateLabel}
                      </span>
                      <span className="font-display wrist-text-2" style={{ fontSize: 12, opacity: 0.75 }} title="ライト外観">
                        L
                      </span>
                    </div>

                    <div
                      className="font-display"
                      role="img"
                      aria-label={`${hh}:${mm}`}
                      style={{
                        textAlign: 'center',
                        fontSize: 56,
                        lineHeight: 1.1,
                        fontWeight: 300,
                        letterSpacing: '0.02em',
                        fontVariantNumeric: 'tabular-nums',
                        marginTop: 8,
                      }}
                    >
                      {hh}
                      <span className="wrist-clock-colon">:</span>
                      {mm}
                    </div>

                    <div style={{ display: 'flex', justifyContent: 'flex-end', marginTop: 8 }}>
                      <button
                        type="button"
                        className={`wrist-bat-pill${showBattery ? ' is-open' : ''}`}
                        aria-pressed={showBattery}
                        aria-label="バッテリー詳細を開閉"
                        title="バッテリー詳細"
                        onClick={() => setShowBattery((prev) => !prev)}
                      >
                        <span
                          aria-hidden="true"
                          style={{ fontSize: 8, lineHeight: 1, color: 'var(--p-accent)' }}
                        >
                          ●
                        </span>
                        <span className="font-display" style={{ fontVariantNumeric: 'tabular-nums' }}>
                          84%
                        </span>
                      </button>
                    </div>
                  </div>

                  <div
                    className="glass-panel"
                    style={{
                      borderRadius: 9999,
                      padding: '7px 10px',
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                    }}
                    role="group"
                    aria-label="クイックアクション"
                  >
                    <button
                      type="button"
                      className="wrist-dock-btn"
                      aria-label="追加"
                      title="追加"
                      onClick={restoreToasts}
                    >
                      <span style={{ fontSize: 19, lineHeight: 1, fontWeight: 400 }}>+</span>
                    </button>

                    <button type="button" className="wrist-dock-btn" aria-label="デスクトップ" title="デスクトップ">
                      <DesktopIcon />
                      <span className="wrist-dock-dot" aria-hidden="true" />
                    </button>

                    <button
                      type="button"
                      className={`wrist-dock-btn${keyboardActive ? ' is-active' : ''}`}
                      aria-label="キーボード"
                      title="キーボード"
                      aria-pressed={keyboardActive}
                      onClick={() => setKeyboardActive((prev) => !prev)}
                    >
                      <KeyboardIcon />
                    </button>

                    <button
                      type="button"
                      className="wrist-dock-btn"
                      aria-label="リセット"
                      title="リセット"
                      onClick={resetDemo}
                    >
                      <ResetIcon />
                    </button>

                    <button
                      type="button"
                      className={`wrist-dock-btn${showMedia ? ' is-active' : ''}`}
                      aria-label="メディア"
                      title="メディア"
                      aria-pressed={showMedia && !mediaExiting}
                      onClick={toggleMedia}
                    >
                      <span style={{ fontSize: 17, lineHeight: 1 }}>♪</span>
                    </button>

                    <button
                      type="button"
                      className="wrist-dock-btn"
                      aria-label="設定"
                      title="設定"
                      onClick={() => setView('settings')}
                    >
                      <GearIcon />
                    </button>
                  </div>
                </>
              ) : (
                <div className="glass-panel wrist-settings-enter" style={{ borderRadius: 22, padding: '13px 16px 8px' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
                    <button
                      type="button"
                      className="wrist-icon-btn"
                      aria-label="戻る"
                      onClick={() => setView('main')}
                    >
                      <span style={{ fontSize: 16, lineHeight: 1 }}>←</span>
                    </button>
                    <span style={{ fontSize: 15, fontWeight: 600 }}>設定</span>
                  </div>
                  {settingRows.map((row) => (
                    <div
                      key={row.label}
                      style={{
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'space-between',
                        gap: 14,
                        padding: '9px 2px',
                        borderTop: '1px solid var(--p-border)',
                      }}
                    >
                      <span style={{ minWidth: 0 }}>
                        <span className="wrist-text-2" style={{ display: 'block', fontSize: 12, lineHeight: 1.35 }}>
                          {row.label}
                        </span>
                        {row.key && (
                          <span className="mono wrist-text-2" style={{ display: 'block', fontSize: 10, opacity: 0.8, marginTop: 1 }}>
                            {row.key}
                          </span>
                        )}
                      </span>
                      <span
                        style={{
                          fontSize: 12.5,
                          fontWeight: 600,
                          whiteSpace: 'nowrap',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          maxWidth: 170,
                        }}
                        title={row.value}
                      >
                        {row.value}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* ---------------------------------------------------------------- */}
            {/* Right column — battery detail grid                            */}
            {/* ---------------------------------------------------------------- */}
            <div style={{ width: 274, flex: 'none' }}>
              <div
                className={`glass-panel wrist-battery-panel${showBattery ? '' : ' is-off'}`}
                style={{ borderRadius: 22, padding: '15px 16px 16px', position: 'relative' }}
                aria-hidden={!showBattery}
              >
                <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', gap: 10 }}>
                  <span style={{ fontSize: 13, fontWeight: 600 }}>バッテリー</span>
                  <span className="wrist-text-2" style={{ fontSize: 11 }}>
                    6台のデバイス
                  </span>
                </div>

                <div
                  style={{
                    display: 'grid',
                    gridTemplateColumns: 'repeat(3, minmax(0, 1fr))',
                    gap: 8,
                    marginTop: 12,
                  }}
                >
                  {BATTERIES.map((bat) => (
                    <div key={bat.name} className="bat-tile">
                      <span
                        className="wrist-text-2"
                        style={{
                          display: 'flex',
                          alignItems: 'center',
                          justifyContent: 'center',
                          gap: 3,
                          fontSize: 10.5,
                          fontWeight: 600,
                          lineHeight: 1.25,
                        }}
                      >
                        {bat.charging && <BoltIcon color="var(--p-charging)" size={9} />}
                        {bat.name}
                      </span>
                      <span
                        className="font-display"
                        style={{
                          display: 'block',
                          fontSize: 16,
                          fontWeight: 600,
                          lineHeight: 1.25,
                          marginTop: 3,
                          fontVariantNumeric: 'tabular-nums',
                        }}
                      >
                        {bat.pct}%
                      </span>
                      <span
                        aria-hidden="true"
                        style={{
                          display: 'block',
                          height: 5,
                          borderRadius: 999,
                          background: 'var(--p-surface-muted)',
                          marginTop: 7,
                          overflow: 'hidden',
                        }}
                      >
                        <span
                          style={{
                            display: 'block',
                            width: `${bat.pct}%`,
                            height: '100%',
                            borderRadius: 999,
                            background: bat.colorVar,
                          }}
                        />
                      </span>
                    </div>
                  ))}
                </div>

                {/* Right-edge scroll track indicator */}
                <span
                  aria-hidden="true"
                  style={{
                    position: 'absolute',
                    right: 6,
                    top: 56,
                    width: 3,
                    height: 56,
                    borderRadius: 999,
                    background: 'var(--p-surface-muted)',
                    display: 'block',
                  }}
                >
                  <span
                    style={{
                      display: 'block',
                      width: '100%',
                      height: 20,
                      borderRadius: 999,
                      background: 'var(--p-accent)',
                      opacity: 0.65,
                    }}
                  />
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <p style={{ margin: '10px 2px 0', fontSize: 12, lineHeight: 1.6, color: '#5a6b7a' }}>
        リストウォッチの3カラムUIを再現しています。トーストの削除・再生コントロール・♪によるメディア表示切替・HMD
        バッテリー（84%）をクリックしたバッテリー詳細・歯車アイコンの設定画面を実際に操作できます。
      </p>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Contrast diagnostics
// ---------------------------------------------------------------------------

export interface ContrastCheck {
  id: string;
  label: string;
  tokenLabel: string;
  ratio: number;
  threshold: number;
  passed: boolean;
  foreground: string;
  background: string;
}

const MID_GREY = { r: 128, g: 128, b: 128, a: 255 };

export function computeContrastChecks(palette: ResolvedPalette): ContrastCheck[] {
  const effectiveBg = compositeOver(palette.panel_bg, MID_GREY);
  const entries: { id: string; label: string; tokenLabel: string; fg: ResolvedPalette[keyof ResolvedPalette]; bg: typeof effectiveBg | ResolvedPalette['accent']; threshold: number }[] = [
    {
      id: 'text_primary',
      label: 'プライマリテキスト',
      tokenLabel: 'text_primary / panel_bg',
      fg: palette.text_primary,
      bg: effectiveBg,
      threshold: 4.5,
    },
    {
      id: 'text_secondary',
      label: 'セカンダリテキスト',
      tokenLabel: 'text_secondary / panel_bg',
      fg: palette.text_secondary,
      bg: effectiveBg,
      threshold: 3.0,
    },
    {
      id: 'accent_text',
      label: 'アクセント上の文字',
      tokenLabel: 'accent_text / accent',
      fg: palette.accent_text,
      bg: palette.accent,
      threshold: 4.5,
    },
  ];
  return entries.map((e) => {
    const ratio = contrastRatio(e.fg, e.bg);
    return {
      id: e.id,
      label: e.label,
      tokenLabel: e.tokenLabel,
      ratio,
      threshold: e.threshold,
      passed: ratio >= e.threshold,
      foreground: toCssRgba(e.fg),
      background: toCssRgba(e.bg),
    };
  });
}

export function ContrastDiagnostics({ palette }: { palette: ResolvedPalette }) {
  const checks = computeContrastChecks(palette);
  const anyFail = checks.some((c) => !c.passed);
  const panelLight = isLight(palette.panel_bg);
  const panelLuminance = relativeLuminance(palette.panel_bg);

  return (
    <div>
      {anyFail && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 8,
            background: 'rgba(239, 159, 39, 0.14)',
            border: '1px solid rgba(184, 110, 0, 0.28)',
            color: '#8a5400',
            borderRadius: 8,
            padding: '8px 12px',
            fontSize: 12.5,
            fontWeight: 600,
            marginBottom: 12,
          }}
        >
          <span style={{ width: 8, height: 8, borderRadius: 999, background: '#b86e00', flexShrink: 0 }} />
          コントラスト不足の項目があります。文字色の調整をお勧めします。
        </div>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
        {checks.map((check) => (
          <div
            key={check.id}
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 12,
              background: '#ffffff',
              border: '1px solid #e5e7eb',
              borderRadius: 8,
              padding: '10px 12px',
            }}
          >
            <span style={{ display: 'inline-flex', borderRadius: 6, overflow: 'hidden', border: '1px solid rgba(0,0,0,0.08)', flexShrink: 0 }}>
              <span style={{ width: 22, height: 22, background: check.foreground, display: 'block' }} />
              <span style={{ width: 22, height: 22, background: check.background, display: 'block' }} />
            </span>
            <span style={{ minWidth: 0, flex: 1 }}>
              <span style={{ display: 'block', fontSize: 13, fontWeight: 600, color: '#1d2a38' }}>{check.label}</span>
              <span className="mono" style={{ display: 'block', fontSize: 11, color: '#6b7c8c' }}>
                {check.tokenLabel}
              </span>
            </span>
            <span
              className="font-display"
              style={{ fontSize: 15, fontWeight: 600, color: '#1d2a38', fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap' }}
            >
              {check.ratio.toFixed(2)}
              <span style={{ fontSize: 11, color: '#6b7c8c', fontWeight: 400 }}> : 1</span>
            </span>
            <Badge
              variant="light"
              radius="sm"
              color={check.passed ? 'teal' : 'orange'}
              style={{ minWidth: 64, textAlign: 'center' }}
            >
              {check.passed ? '良好' : `要確認 < ${check.threshold.toFixed(1)}`}
            </Badge>
          </div>
        ))}
      </div>

      <p style={{ margin: '10px 2px 0', fontSize: 11.5, lineHeight: 1.6, color: '#718293' }}>
        panel_bg 判定: {panelLight ? 'ライト' : 'ダーク'}（輝度 L {panelLuminance.toFixed(3)}）
      </p>
      <p style={{ margin: '4px 2px 0', fontSize: 11.5, lineHeight: 1.6, color: '#718293' }}>
        text_primary / text_secondary は panel_bg を中間グレー（#808080）に合成した背景との比較です（しきい値:
        プライマリ 4.5:1、セカンダリ 3.0:1、アクセント文字 4.5:1）。
      </p>
    </div>
  );
}
