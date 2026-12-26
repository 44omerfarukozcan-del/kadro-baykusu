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
  accent: string;
  accentSoft: string;
  gold: string;
  goldSoft: string;
  goldText: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  purple: string;
  purpleSoft: string;
  navy: string;
  shadow: string;
}

export const LIGHT_THEME: ThemePalette = {
  mode: 'light',
  bg: '#F5F7FA', // Ay ışığı açık zemin
  surface: '#FFFFFF',
  surfaceAlt: '#EDF2F7',
  border: '#DAE3EE',
  text: '#0B1D35', // Gece mürekkebi
  textMuted: '#475569',
  primary: '#0E2F56', // Kadro Baykuşu Gece Laciverti
  primarySoft: '#E6EFF9',
  primaryText: '#FFFFFF',
  accent: '#059669', // Baykuş Gözü Zümrüt Yeşili
  accentSoft: '#E6F7F1',
  gold: '#D49A00', // Altın Baykuş Tüyü
  goldSoft: '#FEF7E0',
  goldText: '#7A5400',
  success: '#059669',
  successSoft: '#E6F7F1',
  warning: '#C87D00',
  warningSoft: '#FEF6E4',
  danger: '#DC2626',
  dangerSoft: '#FEECEC',
  purple: '#143A66', // Baykuş AI Bilge Gece Çiviti
  purpleSoft: '#FEF7E0', // Altın Bilgelik Vurgusu
  navy: '#0B2545', // Baykuş İkon Ana Laciverti
  shadow: 'rgba(11, 37, 69, 0.08)',
};

export const DARK_THEME: ThemePalette = {
  mode: 'dark',
  bg: '#061224', // Gece Baykuşu Gökyüzü
  surface: '#0C203B',
  surfaceAlt: '#132C4E',
  border: '#1F3F6B',
  text: '#F8FAFC',
  textMuted: '#9FB3CC',
  primary: '#2B72C9', // Parlak Gece Mavisi
  primarySoft: '#132F54',
  primaryText: '#FFFFFF',
  accent: '#10B981', // Parlak Zümrüt Baykuş Gözü
  accentSoft: '#0B3529',
  gold: '#F5B700', // Parlak Altın Baykuş Tüyü
  goldSoft: '#2E2307',
  goldText: '#FFE082',
  success: '#10B981',
  successSoft: '#0B3529',
  warning: '#F5B700',
  warningSoft: '#2E2307',
  danger: '#EF4444',
  dangerSoft: '#3C151B',
  purple: '#F5B700', // Gece Modunda Altın Baykuş AI Vurgusu
  purpleSoft: '#292008',
  navy: '#081A33',
  shadow: 'rgba(0, 0, 0, 0.42)',
};
