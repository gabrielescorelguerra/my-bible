export type ThemeId = 'claro' | 'papel' | 'escuro' | 'tokyo';

export interface Theme {
  id: ThemeId;
  name: string;
  dark: boolean;
  bg: string;
  surface: string;
  ink: string;
  ink2: string;
  ink3: string;
  line: string;
  accent: string;
  soft: string; // superfície discreta (comentários, seleção)
  hl: string[]; // cores de destaque: amarelo, verde, azul, lavanda
  scrim: string;
}

export const THEMES: Record<ThemeId, Theme> = {
  claro: {
    id: 'claro', name: 'Claro', dark: false,
    bg: '#FAF8F5', surface: '#FFFFFF', ink: '#1E1C19', ink2: '#6B665E', ink3: '#9A948A', line: '#E7E2D9',
    accent: '#B4532A', soft: '#EFE9E0', hl: ['#FBE7A1', '#CDE8C5', '#C9DDF3', '#DAD2F0'], scrim: 'rgba(30,28,25,0.28)',
  },
  papel: {
    id: 'papel', name: 'Papel', dark: false,
    bg: '#F3EAD7', surface: '#F9F2E3', ink: '#2B2417', ink2: '#6E6250', ink3: '#9B8E78', line: '#E0D4BB',
    accent: '#A4471F', soft: '#EADFC8', hl: ['#F4D982', '#C3DDB5', '#BBD3E8', '#D3C8E8'], scrim: 'rgba(43,36,23,0.30)',
  },
  escuro: {
    id: 'escuro', name: 'Escuro', dark: true,
    bg: '#141413', surface: '#1E1D1B', ink: '#E8E4DC', ink2: '#A29C90', ink3: '#6E6A62', line: '#2C2A27',
    accent: '#E09A63', soft: '#24221F', hl: ['#5A4B16', '#2F4A30', '#2B4560', '#443960'], scrim: 'rgba(0,0,0,0.55)',
  },
  tokyo: {
    id: 'tokyo', name: 'Tokyo Night', dark: true,
    bg: '#1A1B26', surface: '#20222F', ink: '#C0CAF5', ink2: '#8F98C4', ink3: '#5F6690', line: '#2B2E43',
    accent: '#FF9E64', soft: '#24283B', hl: ['#4A4530', '#2C4638', '#2A3F63', '#42365F'], scrim: 'rgba(8,9,15,0.60)',
  },
};

export const FONT = {
  sans: 'Inter_400Regular',
  sansMed: 'Inter_500Medium',
  sansSemi: 'Inter_600SemiBold',
  sansBold: 'Inter_700Bold',
};

export type ReadFontId = 'literata' | 'source' | 'newsreader';
export const READ_FONTS: Record<ReadFontId, { name: string; regular: string; semi: string; italic: string }> = {
  literata: { name: 'Literata', regular: 'Literata_400Regular', semi: 'Literata_600SemiBold', italic: 'Literata_400Regular_Italic' },
  source: { name: 'Source Serif 4', regular: 'SourceSerif4_400Regular', semi: 'SourceSerif4_600SemiBold', italic: 'SourceSerif4_400Regular' },
  newsreader: { name: 'Newsreader', regular: 'Newsreader_400Regular', semi: 'Newsreader_600SemiBold', italic: 'Newsreader_400Regular' },
};

export const LINE_HEIGHTS = { justo: 1.5, normal: 1.68, amplo: 1.9 } as const;
export type LineHeightId = keyof typeof LINE_HEIGHTS;
