export interface ThemePalette {
  mode: 'light' | 'dark';
  bg: string;
  surface: string;
  surfaceAlt: string;
  border: string;
  text: string;
  textMuted: string;
  primary: string;
  primarySoft: string;
  primaryText: string;
  heroBlue: string;
  heroBlueInner: string;
  accent: string;
  accentSoft: string;
  gold: string;
  goldSoft: string;
  goldText: string;
  success: string;
  successSoft: string;
  mintCard: string;
  mintBorder: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  terracotta: string;
  purple: string;
  purpleSoft: string;
  navy: string;
  shadow: string;
}

export const LIGHT_THEME: ThemePalette = {
  mode: 'light',
  bg: '#F8F7F4', // Özgün sıcak fildişi Kadro Baykuşu zemini
  surface: '#FFFFFF',
  surfaceAlt: '#F1EFE9',
  border: '#E5E2D9',
  text: '#0F1F38', // Gece mürekkebi
  textMuted: '#5C677A',
  primary: '#0B2545', // Kadro Baykuşu Gece Laciverti
  primarySoft: '#EAF0F7',
  primaryText: '#FFFFFF',
  heroBlue: '#0B2545', // Kadro Baykuşu Özgün Gece Laciverti Vitrin
  heroBlueInner: 'rgba(245, 183, 0, 0.12)', // Altın baykuş cam katmanı
  accent: '#0F766E', // Baykuş Zümrüt-Turkuazı
  accentSoft: '#E6F7F5',
  gold: '#D99B00', // Kadro Baykuşu Altını
  goldSoft: '#FEF7DF',
  goldText: '#785000',
  success: '#0F766E',
  successSoft: '#E6F7F5',
  mintCard: '#F4FBF9',
  mintBorder: '#BFE8E2',
  warning: '#B45309',
  warningSoft: '#FEF3DF',
  danger: '#B91C1C',
  dangerSoft: '#FDECEC',
  terracotta: '#B45309', // Sıcak kehribar acil vurgusu
  purple: '#0B2545',
  purpleSoft: '#FEF7DF',
  navy: '#0B2545',
  shadow: 'rgba(11, 37, 69, 0.06)',
};

export const DARK_THEME: ThemePalette = {
  mode: 'dark',
  bg: '#061224', // Gece Baykuşu Gökyüzü
  surface: '#0C203B',
  surfaceAlt: '#132C4E',
  border: '#1F3F6B',
  text: '#F8FAFC',
  textMuted: '#9FB3CC',
  primary: '#F5B700',
  primarySoft: '#163259',
  primaryText: '#0B2545',
  heroBlue: '#0C254A',
  heroBlueInner: 'rgba(245, 183, 0, 0.12)',
  accent: '#14B8A6',
  accentSoft: '#0B3532',
  gold: '#F5B700',
  goldSoft: '#2E2307',
  goldText: '#FFE082',
  success: '#14B8A6',
  successSoft: '#0B3532',
  mintCard: '#0A272B',
  mintBorder: '#155459',
  warning: '#F5B700',
  warningSoft: '#2E2307',
  danger: '#F87171',
  dangerSoft: '#3C151B',
  terracotta: '#F59E0B',
  purple: '#F5B700',
  purpleSoft: '#292008',
  navy: '#081A33',
  shadow: 'rgba(0, 0, 0, 0.42)',
};
