export type ThemeId = 'claro' | 'papel' | 'escuro' | 'preto' | 'tokyo' | 'nord' | 'floresta';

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
  r: { sm: number; md: number; lg: number }; // raios de canto (forma escolhida)
}

export const THEMES: Record<ThemeId, Omit<Theme, 'r'>> = {
  claro: {
    id: 'claro', name: 'Claro', dark: false,
    bg: '#FAF8F5', surface: '#FFFFFF', ink: '#1E1C19', ink2: '#6B665E', ink3: '#7A756D', line: '#E7E2D9',
    accent: '#B4532A', soft: '#EFE9E0', hl: ['#FBE7A1', '#CDE8C5', '#C9DDF3', '#DAD2F0'], scrim: 'rgba(30,28,25,0.28)',
  },
  papel: {
    id: 'papel', name: 'Papel', dark: false,
    bg: '#F3EAD7', surface: '#F9F2E3', ink: '#2B2417', ink2: '#6E6250', ink3: '#776C59', line: '#E0D4BB',
    accent: '#A4471F', soft: '#EADFC8', hl: ['#F4D982', '#C3DDB5', '#BBD3E8', '#D3C8E8'], scrim: 'rgba(43,36,23,0.30)',
  },
  escuro: {
    id: 'escuro', name: 'Escuro', dark: true,
    bg: '#141413', surface: '#1E1D1B', ink: '#E8E4DC', ink2: '#A29C90', ink3: '#7F7B73', line: '#2C2A27',
    accent: '#E09A63', soft: '#24221F', hl: ['#5A4B16', '#2F4A30', '#2B4560', '#443960'], scrim: 'rgba(0,0,0,0.55)',
  },
  tokyo: {
    id: 'tokyo', name: 'Tokyo Night', dark: true,
    bg: '#1A1B26', surface: '#20222F', ink: '#C0CAF5', ink2: '#8F98C4', ink3: '#767EA8', line: '#2B2E43',
    accent: '#FF9E64', soft: '#24283B', hl: ['#4A4530', '#2C4638', '#2A3F63', '#42365F'], scrim: 'rgba(8,9,15,0.60)',
  },
  preto: {
    id: 'preto', name: 'Preto', dark: true,
    bg: '#000000', surface: '#111111', ink: '#E6E3DC', ink2: '#9C978C', ink3: '#74716A', line: '#242321',
    accent: '#E09A63', soft: '#161514', hl: ['#574915', '#2D4A2F', '#2A4560', '#43395F'], scrim: 'rgba(0,0,0,0.7)',
  },
  nord: {
    id: 'nord', name: 'Nord', dark: true,
    bg: '#2E3440', surface: '#3B4252', ink: '#E5E9F0', ink2: '#AEB7C8', ink3: '#909AAC', line: '#434C5E',
    accent: '#88C0D0', soft: '#353C4A', hl: ['#6B6240', '#44614A', '#3F5F7D', '#5D4F7A'], scrim: 'rgba(20,24,32,0.6)',
  },
  floresta: {
    id: 'floresta', name: 'Floresta', dark: false,
    bg: '#F2F4EC', surface: '#FAFBF6', ink: '#1F2A22', ink2: '#5C6B60', ink3: '#68746A', line: '#DDE3D5',
    accent: '#3E7B52', soft: '#E6EBDD', hl: ['#F2E49A', '#BFE3C0', '#BCD8EA', '#D7CCEB'], scrim: 'rgba(31,42,34,0.3)',
  },
};

export type CornersId = 'reto' | 'suave' | 'redondo';
export const RADII: Record<CornersId, Theme['r']> = {
  reto: { sm: 0, md: 2, lg: 4 },
  suave: { sm: 4, md: 8, lg: 16 },
  redondo: { sm: 8, md: 16, lg: 24 },
};

/** Cor de destaque: 'tema' usa a do tema; as outras têm variante para fundo claro e escuro. */
export const ACCENTS: Record<string, { name: string; light: string; dark: string }> = {
  terracota: { name: 'Terracota', light: '#B4532A', dark: '#E09A63' },
  azul: { name: 'Azul', light: '#2F5FAE', dark: '#7AA2F7' },
  verde: { name: 'Verde', light: '#3E7B52', dark: '#8BC9A0' },
  roxo: { name: 'Roxo', light: '#7048B8', dark: '#B79CF0' },
  vinho: { name: 'Vinho', light: '#9E2F4E', dark: '#E88AA4' },
  dourado: { name: 'Dourado', light: '#9A7000', dark: '#E5C06A' },
};

/** Fonte de interface. Os valores mudam com o estilo (Inter no Clássico/Sóbrio, Plus Jakarta Sans no Ritmo/Expressivo). */
export const FONT: { sans: string; sansMed: string; sansSemi: string; sansBold: string } = {
  sans: 'Inter_400Regular',
  sansMed: 'Inter_500Medium',
  sansSemi: 'Inter_600SemiBold',
  sansBold: 'Inter_700Bold',
};

export type ReadFontId = 'literata' | 'source' | 'newsreader' | 'lora' | 'merriweather' | 'garamond' | 'crimson' | 'atkinson';
type RF = { name: string; kind: string; regular: string; semi: string; italic: string; base: number /* do centro da linha até a base das letras, em em */ };
export const READ_FONTS: Record<ReadFontId, RF> = {
  literata: { name: 'Literata', kind: 'Serifada, confortável', regular: 'Literata_400Regular', semi: 'Literata_600SemiBold', italic: 'Literata_400Regular_Italic', base: 0.434 },
  source: { name: 'Source Serif', kind: 'Serifada, nítida', regular: 'SourceSerif4_400Regular', semi: 'SourceSerif4_600SemiBold', italic: 'SourceSerif4_400Regular', base: 0.35 },
  newsreader: { name: 'Newsreader', kind: 'Serifada, de jornal', regular: 'Newsreader_400Regular', semi: 'Newsreader_600SemiBold', italic: 'Newsreader_400Regular', base: 0.235 },
  lora: { name: 'Lora', kind: 'Serifada, calorosa', regular: 'Lora_400Regular', semi: 'Lora_600SemiBold', italic: 'Lora_400Regular', base: 0.366 },
  merriweather: { name: 'Merriweather', kind: 'Serifada, grande e aberta', regular: 'Merriweather_400Regular', semi: 'Merriweather_600SemiBold', italic: 'Merriweather_400Regular', base: 0.355 },
  garamond: { name: 'EB Garamond', kind: 'Clássica, estilo impresso', regular: 'EBGaramond_400Regular', semi: 'EBGaramond_600SemiBold', italic: 'EBGaramond_400Regular', base: 0.354 },
  crimson: { name: 'Crimson Pro', kind: 'Serifada, elegante', regular: 'CrimsonPro_400Regular', semi: 'CrimsonPro_600SemiBold', italic: 'CrimsonPro_400Regular', base: 0.341 },
  atkinson: { name: 'Atkinson', kind: 'Sem serifa, alta legibilidade', regular: 'AtkinsonHyperlegible_400Regular', semi: 'AtkinsonHyperlegible_700Bold', italic: 'AtkinsonHyperlegible_400Regular', base: 0.33 },
};

export const LINE_HEIGHTS = { justo: 1.5, normal: 1.68, amplo: 1.9 } as const;
export type LineHeightId = keyof typeof LINE_HEIGHTS;

/** Intensidade dos grifos (ajustada em Ajustes). */
export const HL = { k: 1 };

/** Cor base escolhida pelo usuário -> fundo suave de grifo, adequado ao tema (mistura com o fundo). */
export function hlBg(base: string | undefined, t: { bg: string; dark?: boolean }): string | undefined {
  if (!base || !/^#[0-9a-f]{6}$/i.test(base) || !/^#[0-9a-f]{6}$/i.test(t.bg)) return base;
  const w = Math.min(0.9, (t.dark ? 0.38 : 0.5) * HL.k);
  const a = parseInt(base.slice(1), 16), b = parseInt(t.bg.slice(1), 16);
  const ch = (sh: number) => Math.round(((a >> sh) & 255) * w + ((b >> sh) & 255) * (1 - w));
  return '#' + [16, 8, 0].map((sh) => ch(sh).toString(16).padStart(2, '0')).join('');
}
