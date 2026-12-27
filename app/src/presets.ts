import { CatScheme, CornersId, LineHeightId, ReadFontId, ThemeId } from './theme';

/** Tudo que muda a aparência e pode ser guardado num preset. */
import type { StyleId } from './geg/estilos';

export interface Appearance {
  style: StyleId; // estilo de interface: clássico ou GEG (ritmo, sóbrio, expressivo)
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
  bookGroups: 'divisao' | 'testamento' | 'ambos' | 'az'; // como os livros são agrupados no seletor
  catScheme: CatScheme; // paleta das divisões dos livros
  catColors: Record<string, string>; // cores próprias: índice da divisão -> cor
  bookSep: 'titulo' | 'linha' | 'faixa' | 'quadro' | 'abre'; // como um grupo se separa do outro
  navMode: 'todos' | 'ativo'; // rótulos da barra inferior: em todas as abas ou só na atual
  progress: 'auto' | 'onda' | 'linha' | 'nenhuma'; // barra de progresso de leitura (auto = a do estilo)
  progressPos: 'topo' | 'rodape';
  bookStyle: 'colunas' | 'lista' | 'grade' | 'blocos'; // jeito de listar os livros no seletor
  bookColor: 'barra' | 'ponto' | 'fundo' | 'texto' | 'contorno'; // como a cor da divisão aparece
  verseMark: 'pontilhado' | 'sublinhado' | 'fundo'; // como o versículo tocado aparece marcado
  verseLayout: 'paragrafo' | 'linhas'; // texto corrido ou um versículo por linha
  weight: 'normal' | 'forte'; // peso do texto bíblico
  hlStrength: 'suave' | 'normal' | 'forte'; // intensidade dos grifos
}

export const APPEARANCE_KEYS: (keyof Appearance)[] = [
  'style', 'theme', 'accent', 'corners', 'readFont', 'fontSize', 'lineHeight', 'margins', 'align', 'verseNums', 'navLabels', 'showSearch', 'showTabs', 'showAa', 'bookGroups', 'groupColors', 'navMode', 'progress', 'progressPos', 'bookStyle', 'bookColor', 'bookSep', 'catScheme', 'catColors', 'verseMark', 'verseLayout', 'weight', 'hlStrength',
];

export const DEFAULT_APPEARANCE: Appearance = {
  style: 'classico', theme: 'claro', accent: 'tema', groupColors: true, corners: 'suave', readFont: 'literata', fontSize: 19, lineHeight: 'normal',
  margins: 'normal', align: 'esquerda', verseNums: 'sobrescrito', navLabels: true, showSearch: true, showTabs: true, showAa: true, bookGroups: 'divisao',
  navMode: 'todos', progress: 'auto', progressPos: 'topo', bookStyle: 'colunas', bookColor: 'barra', bookSep: 'titulo', catScheme: 'tema', catColors: {}, verseMark: 'pontilhado', verseLayout: 'paragrafo', weight: 'normal', hlStrength: 'normal',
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
  { id: 'ritmo', name: 'GEG · Ritmo', hint: 'Laranja queimado, calmo, onda de leitura', builtin: true,
    appearance: mk({ style: 'ritmo', readFont: 'lora', margins: 'normal', lineHeight: 'normal' }) },
  { id: 'sobrio', name: 'GEG · Sóbrio', hint: 'Azul neutro, reto e rápido', builtin: true,
    appearance: mk({ style: 'sobrio', readFont: 'source', fontSize: 18, lineHeight: 'justo' }) },
  { id: 'expressivo', name: 'GEG · Expressivo', hint: 'Verde, cantos redondos, molas', builtin: true,
    appearance: mk({ style: 'expressivo', readFont: 'crimson', fontSize: 20, lineHeight: 'amplo' }) },
  { id: 'cafenoite', name: 'Café à noite', hint: 'Marrom escuro, calmo, Lora', builtin: true, appearance: mk({ style: 'ritmo', theme: 'cafe', readFont: 'lora', lineHeight: 'amplo' }) },
  { id: 'amanhecer', name: 'Amanhecer', hint: 'Rosado claro, EB Garamond', builtin: true, appearance: mk({ style: 'ritmo', theme: 'amanhecer', readFont: 'garamond', fontSize: 21 }) },
  { id: 'meianoite', name: 'Meia-noite', hint: 'Azul profundo, reto e nítido', builtin: true, appearance: mk({ style: 'sobrio', theme: 'meianoite', readFont: 'source' }) },
  { id: 'mata', name: 'Mata', hint: 'Verde escuro, cantos redondos', builtin: true, appearance: mk({ style: 'expressivo', theme: 'mata', readFont: 'crimson', fontSize: 20 }) },
];

export const sameAppearance = (a: Appearance, b: Appearance) => { const x = { ...DEFAULT_APPEARANCE, ...a }, y = { ...DEFAULT_APPEARANCE, ...b }; return APPEARANCE_KEYS.every((k) => JSON.stringify(x[k]) === JSON.stringify(y[k])); };
export const pickAppearance = (s: Appearance): Appearance => Object.fromEntries(APPEARANCE_KEYS.map((k) => [k, s[k]])) as unknown as Appearance;
