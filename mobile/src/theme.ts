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
  bg: '#F7F9FC', // Ferah porselen zemin
  surface: '#FFFFFF',
  surfaceAlt: '#EDF2F8',
  border: '#E4ECF4',
  text: '#10213A', // Gece laciverti mürekkep
  textMuted: '#5B6B82',
  primary: '#162947', // Kadro Baykuşu Gece Laciverti
  primarySoft: '#EBF1F8',
  primaryText: '#FFFFFF',
  heroBlue: '#0E74E8', // Modern canlı vitrin mavisi
  heroBlueInner: 'rgba(255, 255, 255, 0.14)',
  accent: '#15803D', // Onay Zümrüt Yeşili
  accentSoft: '#E9F8EE',
  gold: '#D49A00', // Altın Baykuş Tüyü
  goldSoft: '#FEF7E0',
  goldText: '#7A5400',
  success: '#15803D',
  successSoft: '#E9F8EE',
  mintCard: '#F2FBF5',
  mintBorder: '#C6EBD2',
  warning: '#C27803',
  warningSoft: '#FEF6E4',
  danger: '#C84B2A',
  dangerSoft: '#FDF1ED',
  terracotta: '#C84B2A',
  purple: '#162947',
  purpleSoft: '#FEF7E0',
  navy: '#0B2545',
  shadow: 'rgba(16, 33, 58, 0.06)',
};

export const DARK_THEME: ThemePalette = {
  mode: 'dark',
  bg: '#061224', // Gece Baykuşu Gökyüzü
  surface: '#0C203B',
  surfaceAlt: '#132C4E',
  border: '#1F3F6B',
  text: '#F8FAFC',
  textMuted: '#9FB3CC',
  primary: '#2B72C9',
  primarySoft: '#132F54',
  primaryText: '#FFFFFF',
  heroBlue: '#12468A',
  heroBlueInner: 'rgba(255, 255, 255, 0.10)',
  accent: '#22C55E',
  accentSoft: '#0B3529',
  gold: '#F5B700',
  goldSoft: '#2E2307',
  goldText: '#FFE082',
  success: '#22C55E',
  successSoft: '#0B3529',
  mintCard: '#0B2922',
  mintBorder: '#16533D',
  warning: '#F5B700',
  warningSoft: '#2E2307',
  danger: '#F06449',
  dangerSoft: '#3C1814',
  terracotta: '#E05A37',
  purple: '#F5B700',
  purpleSoft: '#292008',
  navy: '#081A33',
  shadow: 'rgba(0, 0, 0, 0.42)',
};
