export type ThemeId = 'claro' | 'papel' | 'nevoa' | 'floresta' | 'amanhecer' | 'lavanda' | 'escuro' | 'preto' | 'cafe' | 'meianoite' | 'tokyo' | 'nord' | 'rose' | 'gruvbox' | 'mata';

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
  cats: string[]; // cor de cada divisão dos livros (Pentateuco … Apocalipse), já ajustada ao fundo
  scrim: string;
  r: { sm: number; md: number; lg: number }; // raios de canto (forma escolhida)
}

/** Os textos e as cores das divisões têm contraste de pelo menos 4,3:1 com o fundo. */
export const THEMES: Record<ThemeId, Omit<Theme, 'r'>> = {
  claro: {
    id: 'claro', name: 'Claro', dark: false,
    bg: '#FBF9F6', surface: '#FFFFFF', ink: '#1C1A17', ink2: '#625D55', ink3: '#787269', line: '#E8E3DA', accent: '#B4532A', soft: '#F1EBE1',
    cats: ['#B5561F', '#8A6A12', '#6A57AE', '#1F7480', '#3B7A3A', '#BE3144', '#2F5FAE', '#94479B', '#7C2D4A'], scrim: 'rgba(28,26,23,0.32)',
  },
  papel: {
    id: 'papel', name: 'Papel', dark: false,
    bg: '#F4EBD8', surface: '#FBF4E5', ink: '#2A2215', ink2: '#65583F', ink3: '#76694F', line: '#E0D3B7', accent: '#A0431B', soft: '#E9DDC3',
    cats: ['#A34A1C', '#80600F', '#65508F', '#2C6A70', '#4E6B2C', '#A8323A', '#34568F', '#80457E', '#6E2F3E'], scrim: 'rgba(42,34,21,0.32)',
  },
  nevoa: {
    id: 'nevoa', name: 'Névoa', dark: false,
    bg: '#F3F6F9', surface: '#FFFFFF', ink: '#18212B', ink2: '#54616F', ink3: '#687581', line: '#DDE4EB', accent: '#2C6E9B', soft: '#E4ECF3',
    cats: ['#AD5F2F', '#80701F', '#6460B4', '#1F7A8C', '#2F7D62', '#B83E56', '#2D62B5', '#8550A5', '#5B4A78'], scrim: 'rgba(24,33,43,0.32)',
  },
  floresta: {
    id: 'floresta', name: 'Floresta', dark: false,
    bg: '#F0F4EA', surface: '#FAFCF6', ink: '#1B2A20', ink2: '#526355', ink3: '#66766A', line: '#D8E1CF', accent: '#2F7A4C', soft: '#E1EAD6',
    cats: ['#A65E24', '#7C7219', '#5F6399', '#2B7568', '#3A7A34', '#A94040', '#35688F', '#86548A', '#6B3F50'], scrim: 'rgba(27,42,32,0.32)',
  },
  amanhecer: {
    id: 'amanhecer', name: 'Amanhecer', dark: false,
    bg: '#FAF4ED', surface: '#FFFAF3', ink: '#3F3A5C', ink2: '#686383', ink3: '#75708C', line: '#EADFD8', accent: '#9F5C75', soft: '#F2E6E1',
    cats: ['#A66044', '#976B29', '#7C67A0', '#3F7C8A', '#597C55', '#B4465F', '#286983', '#93609D', '#8A4A5C'], scrim: 'rgba(63,58,92,0.32)',
  },
  lavanda: {
    id: 'lavanda', name: 'Lavanda', dark: false,
    bg: '#F6F4FC', surface: '#FFFFFF', ink: '#231F36', ink2: '#5F5979', ink3: '#756F90', line: '#E4DFF1', accent: '#6B4FBB', soft: '#ECE7F9',
    cats: ['#AE5A3C', '#876C1E', '#6B4FBB', '#2B7489', '#3D7B55', '#B53A5E', '#3F5FBE', '#9A45A8', '#7A2F62'], scrim: 'rgba(35,31,54,0.32)',
  },
  escuro: {
    id: 'escuro', name: 'Escuro', dark: true,
    bg: '#161513', surface: '#201E1B', ink: '#EAE6DE', ink2: '#A9A397', ink3: '#857F75', line: '#2F2C28', accent: '#E39C64', soft: '#28251F',
    cats: ['#E8965A', '#D9B54A', '#B1A2EC', '#5FC0CC', '#84C77E', '#F2857F', '#82A8F0', '#D79AE0', '#F09CC0'], scrim: 'rgba(8,7,7,0.62)',
  },
  preto: {
    id: 'preto', name: 'Preto', dark: true,
    bg: '#000000', surface: '#121110', ink: '#ECE8E0', ink2: '#A8A297', ink3: '#817C73', line: '#292724', accent: '#E8A66E', soft: '#1B1917',
    cats: ['#E8965A', '#D9B54A', '#B1A2EC', '#5FC0CC', '#84C77E', '#F2857F', '#82A8F0', '#D79AE0', '#F09CC0'], scrim: 'rgba(0,0,0,0.62)',
  },
  cafe: {
    id: 'cafe', name: 'Café', dark: true,
    bg: '#1E1814', surface: '#29211B', ink: '#F0E4D6', ink2: '#B8A693', ink3: '#95846F', line: '#3A2F27', accent: '#E0A36A', soft: '#33281F',
    cats: ['#E89A62', '#D6B25A', '#B9A3D6', '#7DBDB8', '#A3BE74', '#E98873', '#93AEDB', '#CF9CC4', '#E79AA8'], scrim: 'rgba(10,8,7,0.62)',
  },
  meianoite: {
    id: 'meianoite', name: 'Meia-noite', dark: true,
    bg: '#0E1626', surface: '#162034', ink: '#E4EAF5', ink2: '#9FADC6', ink3: '#7C8AA5', line: '#243149', accent: '#7FB2F5', soft: '#1A2740',
    cats: ['#F0A070', '#E2C26A', '#B3A7F5', '#62C7D8', '#7ED0A0', '#F58C95', '#7FB2F5', '#D3A0EE', '#F3A0C6'], scrim: 'rgba(5,8,13,0.62)',
  },
  tokyo: {
    id: 'tokyo', name: 'Tokyo Night', dark: true,
    bg: '#1A1B26', surface: '#222436', ink: '#C8D3F5', ink2: '#9AA5CE', ink3: '#7982AB', line: '#2F3349', accent: '#FF9E64', soft: '#292E42',
    cats: ['#FF9E64', '#E0AF68', '#9D7CD8', '#7DCFFF', '#9ECE6A', '#F7768E', '#7AA2F7', '#BB9AF7', '#F5A6D0'], scrim: 'rgba(9,9,13,0.62)',
  },
  nord: {
    id: 'nord', name: 'Nord', dark: true,
    bg: '#2E3440', surface: '#3B4252', ink: '#ECEFF4', ink2: '#B8C2D4', ink3: '#97A2B6', line: '#465063', accent: '#88C0D0', soft: '#3A4354',
    cats: ['#D79A80', '#EBCB8B', '#B9A5D6', '#88C0D0', '#A3BE8C', '#E08A93', '#9BB8DC', '#C9A0C2', '#E3A9BD'], scrim: 'rgba(16,18,22,0.62)',
  },
  rose: {
    id: 'rose', name: 'Rosé Pine', dark: true,
    bg: '#191724', surface: '#211F30', ink: '#E0DEF4', ink2: '#A6A1C2', ink3: '#847F9E', line: '#302D44', accent: '#EBBCBA', soft: '#2A273C',
    cats: ['#EA9A7A', '#F6C177', '#C4A7E7', '#9CCFD8', '#95C2A0', '#EB6F92', '#7FB0D0', '#D5A0DC', '#EBBCBA'], scrim: 'rgba(9,8,13,0.62)',
  },
  gruvbox: {
    id: 'gruvbox', name: 'Gruvbox', dark: true,
    bg: '#282828', surface: '#32302F', ink: '#EBDBB2', ink2: '#BDAE93', ink3: '#A0917C', line: '#45403D', accent: '#FABD2F', soft: '#3A3634',
    cats: ['#FE8019', '#FABD2F', '#D3869B', '#8EC07C', '#B8BB26', '#FB6A55', '#83A598', '#CFA0C0', '#E8A0A8'], scrim: 'rgba(14,14,14,0.62)',
  },
  mata: {
    id: 'mata', name: 'Mata', dark: true,
    bg: '#111A15', surface: '#19251E', ink: '#E1ECE3', ink2: '#9DB3A3', ink3: '#7B9182', line: '#26372D', accent: '#7CC99A', soft: '#1F2F26',
    cats: ['#E5A06B', '#D8BF66', '#B3A9E0', '#6CC7C0', '#8FD08A', '#EE8F86', '#86B2E6', '#CE9FD8', '#EB9FB8'], scrim: 'rgba(6,9,7,0.62)',
  },
};
export const THEME_IDS = Object.keys(THEMES) as ThemeId[];
/** Claro e Escuro são os neutros de cada estilo; os outros têm as próprias cores em qualquer estilo. */
export const isBaseTheme = (id: ThemeId) => id === 'claro' || id === 'escuro';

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

const rgbOf = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255]; };
const lumi = (h: string) => { const [r, g, b] = rgbOf(h).map((v) => { const x = v / 255; return x <= 0.03928 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
const contrast = (a: string, b: string) => { const x = lumi(a), y = lumi(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
export const blend = (a: string, b: string, w: number) => { const x = rgbOf(a), y = rgbOf(b); return '#' + x.map((v, i) => Math.round(v * w + y[i] * (1 - w)).toString(16).padStart(2, '0')).join(''); };

/** Fundo neutro das peças que se tocam (números, livros, botões): um degrau acima do fundo, sem borda. */
export const tileBg = (t: { bg: string; ink: string; dark: boolean }) => (/^#[0-9a-f]{6}$/i.test(t.bg) && /^#[0-9a-f]{6}$/i.test(t.ink) ? blend(t.ink, t.bg, t.dark ? 0.09 : 0.055) : t.bg);

/** Aproxima a cor da tinta do tema só o necessário para dar para ler sobre o fundo. */
export function legible(hex: string, t: { bg: string; ink: string }, min = 4.3): string {
  if (![hex, t.bg, t.ink].every((c) => /^#[0-9a-f]{6}$/i.test(c))) return hex;
  let out = hex;
  for (let w = 0.96; w > 0 && contrast(out, t.bg) < min; w -= 0.04) out = blend(hex, t.ink, w);
  return out;
}

/** Paletas das divisões dos livros. "tema" usa as cores do tema; as outras se ajustam ao fundo. */
export type CatScheme = 'tema' | 'vivas' | 'suaves' | 'terrosas' | 'arco' | 'destaque';
export const CAT_SCHEMES: { id: CatScheme; name: string }[] = [
  { id: 'tema', name: 'Do tema' }, { id: 'vivas', name: 'Vivas' }, { id: 'suaves', name: 'Suaves' },
  { id: 'terrosas', name: 'Terrosas' }, { id: 'arco', name: 'Arco-íris' }, { id: 'destaque', name: 'Só o destaque' },
];
const CAT_BASE: Partial<Record<CatScheme, string[]>> = {
  vivas: ['#F2600C', '#D9A400', '#7A3FF2', '#0097B2', '#12A150', '#E5173F', '#1F6BFF', '#C026D3', '#FF3D8B'],
  terrosas: ['#A6532B', '#9C7A2B', '#7D6A8C', '#4F7A7A', '#6B7F3F', '#9E3B32', '#566F94', '#8C5A6E', '#6E4A3A'],
  arco: ['#D93A3A', '#E0701A', '#C79A00', '#6E9E1E', '#1F9D5A', '#1597A5', '#2F6FDB', '#6A4FD6', '#B03FB0'],
};
export function resolveCats(t: { bg: string; ink: string; ink2: string; accent: string; cats: string[] }, scheme: CatScheme = 'tema', own: Record<string, string> = {}): string[] {
  return t.cats.map((c, i) => {
    if (own[i]) return legible(own[i], t, 3);
    if (scheme === 'destaque') return t.accent;
    if (scheme === 'suaves') return legible(blend(c, t.ink2, 0.5), t);
    return legible(CAT_BASE[scheme]?.[i] ?? c, t);
  });
}
