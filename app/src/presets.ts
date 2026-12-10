import { CornersId, LineHeightId, ReadFontId, ThemeId } from './theme';

/** Tudo que muda a aparência e pode ser guardado num preset. */
export interface Appearance {
  theme: ThemeId;
  accent: string; // 'tema' ou chave de ACCENTS
  corners: CornersId;
  readFont: ReadFontId;
  fontSize: number;
  lineHeight: LineHeightId;
  margins: 'estreita' | 'normal' | 'larga';
  align: 'esquerda' | 'justificado';
  verseNums: 'sobrescrito' | 'alinhado' | 'ocultos';
  navLabels: boolean;
  showSearch: boolean;
  showTabs: boolean;
  showAa: boolean;
  groupColors: boolean; // cores nas divisões dos livros
  bookGroups: 'testamento' | 'divisao'; // como os livros são agrupados no seletor
}

export const APPEARANCE_KEYS: (keyof Appearance)[] = [
  'theme', 'accent', 'corners', 'readFont', 'fontSize', 'lineHeight', 'margins', 'align', 'verseNums', 'navLabels', 'showSearch', 'showTabs', 'showAa', 'bookGroups', 'groupColors',
];

export const DEFAULT_APPEARANCE: Appearance = {
  theme: 'claro', accent: 'tema', groupColors: true, corners: 'suave', readFont: 'literata', fontSize: 19, lineHeight: 'normal',
  margins: 'normal', align: 'esquerda', verseNums: 'sobrescrito', navLabels: true, showSearch: true, showTabs: true, showAa: true, bookGroups: 'divisao',
};

export interface Preset { id: string; name: string; hint: string; appearance: Appearance; builtin?: boolean }

const mk = (patch: Partial<Appearance>): Appearance => ({ ...DEFAULT_APPEARANCE, ...patch });

export const BUILTIN_PRESETS: Preset[] = [
  { id: 'classico', name: 'Clássico', hint: 'Claro, Literata, equilibrado', builtin: true, appearance: mk({}) },
  { id: 'noturno', name: 'Leitura noturna', hint: 'Escuro, Newsreader, linhas amplas', builtin: true,
    appearance: mk({ theme: 'escuro', readFont: 'newsreader', fontSize: 20, lineHeight: 'amplo', margins: 'larga' }) },
  { id: 'cafe', name: 'Papel e café', hint: 'Fundo de papel, texto justificado', builtin: true,
    appearance: mk({ theme: 'papel', readFont: 'source', align: 'justificado', margins: 'larga', accent: 'terracota' }) },
  { id: 'tokyo', name: 'Tokyo Night', hint: 'Azul-noite com laranja', builtin: true, appearance: mk({ theme: 'tokyo' }) },
  { id: 'foco', name: 'Foco', hint: 'Só o texto: sem rótulos e atalhos', builtin: true,
    appearance: mk({ navLabels: false, showSearch: false, showTabs: false, verseNums: 'alinhado', margins: 'larga', fontSize: 20 }) },
  { id: 'contraste', name: 'Alto contraste', hint: 'Preto puro, texto grande, cantos retos', builtin: true,
    appearance: mk({ theme: 'preto', accent: 'dourado', corners: 'reto', fontSize: 22, lineHeight: 'amplo' }) },
  { id: 'compacto', name: 'Compacto', hint: 'Mais texto por tela', builtin: true,
    appearance: mk({ theme: 'floresta', fontSize: 17, lineHeight: 'justo', margins: 'estreita', corners: 'reto' }) },
];

export const sameAppearance = (a: Appearance, b: Appearance) => APPEARANCE_KEYS.every((k) => a[k] === b[k]);
export const pickAppearance = (s: Appearance): Appearance => Object.fromEntries(APPEARANCE_KEYS.map((k) => [k, s[k]])) as unknown as Appearance;
