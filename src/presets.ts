import type { RequiredKey } from './themeMath';
import type { ThemeAppearance } from './colorGenerator';

export type BuiltinThemeId = 'charcoal' | 'paper' | 'stone' | 'midnight';

export interface BuiltinTheme {
  id: BuiltinThemeId;
  /** Segmented-control label. */
  label: string;
  /** Japanese description shown in the studio. */
  description: string;
  /** Default value for the theme-name field when this preset is applied. */
  themeName: string;
  /** Base / accent hex used to (re)generate this preset's look automatically. */
  baseHex: string;
  /** Light / dark appearance of this preset. */
  appearance: ThemeAppearance;
  required: Record<RequiredKey, string>;
}

export const BUILTIN_THEMES: Record<BuiltinThemeId, BuiltinTheme> = {
  charcoal: {
    id: 'charcoal',
    label: 'Charcoal',
    description: '深いネイビーに静かなガラス質感を持たせた、標準のダークテーマです。',
    themeName: 'charcoal',
    baseHex: '#5DCAA5',
    appearance: 'dark',
    required: {
      panel_bg: '#1016248C',
      surface: '#FFFFFF14',
      surface_muted: '#FFFFFF0A',
      border: '#FFFFFF14',
      text_primary: '#F4F6FA',
      text_secondary: '#F4F6FA99',
      accent: '#5DCAA5',
      accent_text: '#0E141B',
      warning: '#EF9F27',
      danger: '#F09595',
    },
  },
  paper: {
    id: 'paper',
    label: 'Paper',
    description: '明るい室内でも読みやすい、温かみのあるペーパーライトテーマです。',
    themeName: 'paper',
    baseHex: '#1D8A6B',
    appearance: 'light',
    required: {
      panel_bg: '#F2F1ECB8',
      surface: '#1A1C2012',
      surface_muted: '#1A1C200A',
      border: '#1A1C2022',
      text_primary: '#1C1E22',
      text_secondary: '#1C1E2299',
      accent: '#1D8A6B',
      accent_text: '#F7F7F5',
      warning: '#B86E00',
      danger: '#C93B3B',
    },
  },
  stone: {
    id: 'stone',
    label: 'Stone',
    description: 'ウォームグレーの石材のような、落ち着いたダークテーマです。',
    themeName: 'stone',
    baseHex: '#8AB89F',
    appearance: 'dark',
    required: {
      panel_bg: '#23201CA6',
      surface: '#FAF6F016',
      surface_muted: '#FAF6F00C',
      border: '#FAF6F01A',
      text_primary: '#F6F2EC',
      text_secondary: '#F6F2EC99',
      accent: '#8AB89F',
      accent_text: '#1C1A17',
      warning: '#E3A64B',
      danger: '#E07A7A',
    },
  },
  midnight: {
    id: 'midnight',
    label: 'Midnight',
    description: '青みが強く、夜間の VR セッションに馴染む深いブルーテーマです。',
    themeName: 'midnight',
    baseHex: '#6CA8FF',
    appearance: 'dark',
    required: {
      panel_bg: '#0B1120B3',
      surface: '#DCE8FF14',
      surface_muted: '#DCE8FF0A',
      border: '#9BB8FF1F',
      text_primary: '#EFF4FF',
      text_secondary: '#EFF4FF99',
      accent: '#6CA8FF',
      accent_text: '#0B1120',
      warning: '#F2B34B',
      danger: '#F28B8B',
    },
  },
};

export const BUILTIN_PRESETS = BUILTIN_THEMES;

export const PRESET_LIST: BuiltinTheme[] = [
  BUILTIN_THEMES.charcoal,
  BUILTIN_THEMES.paper,
  BUILTIN_THEMES.stone,
  BUILTIN_THEMES.midnight,
];

export interface QuickBaseColor {
  name: string;
  label: string;
  hex: string;
  baseHex: string;
  value: string;
}

function quickBaseColor(name: string, hex: string): QuickBaseColor {
  return { name, label: name, hex, baseHex: hex, value: hex };
}

/** One-click base colors for the 1-color auto-generator. */
export const QUICK_BASE_COLORS: QuickBaseColor[] = [
  quickBaseColor('Teal', '#5DCAA5'),
  quickBaseColor('Ocean', '#6CA8FF'),
  quickBaseColor('Violet', '#9B8CFF'),
  quickBaseColor('Rose', '#F472B6'),
  quickBaseColor('Amber', '#F59E0B'),
  quickBaseColor('Sage', '#8AB89F'),
  quickBaseColor('Emerald', '#1D8A6B'),
];

export const QUICK_BASE_COLOR_PRESETS = QUICK_BASE_COLORS;
