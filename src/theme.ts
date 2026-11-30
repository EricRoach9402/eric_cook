import { Platform, TextStyle } from 'react-native';

/** Colours sampled from the Figma file "好好吃飯". */
export const colors = {
  bg: '#f8f6ef',
  ink: '#263d32',
  muted: '#73776c',
  mutedAlt: '#74786e',
  rule: '#dddcd0',
  sage: '#e7ebdd',
  sageLight: '#f0f3e9',
  switchBg: '#ecede4',
  accent: '#bd502c',
  white: '#ffffff',
  paper: '#f6f4eb',
  tableHeader: '#eeeee5',
  input: '#fcfbf7',
  cancel: '#eaeadf',
  beige: '#ede9dd',
  step: '#f7f7f0',
};

export const SERIF = 'NotoSerifTC_600SemiBold';

const sansFamily = Platform.select({
  web: '"Noto Sans TC", "PingFang TC", "Microsoft JhengHei", system-ui, sans-serif',
  default: undefined,
});

/** Noto Serif TC SemiBold — headings. */
export const serif = (size: number, color: string = colors.ink): TextStyle => ({
  fontFamily: SERIF,
  fontSize: size,
  color,
});

/** System sans (PingFang TC on iOS, Noto Sans CJK on Android). */
export const sans = (
  size: number,
  color: string = colors.ink,
  weight: 'regular' | 'medium' | 'bold' = 'regular',
): TextStyle => ({
  fontFamily: sansFamily,
  fontSize: size,
  color,
  fontWeight: weight === 'bold' ? '700' : weight === 'medium' ? '500' : '400',
});

/** Breakpoint where the two-column desktop/tablet layout from Figma kicks in. */
export const WIDE = 1000;
