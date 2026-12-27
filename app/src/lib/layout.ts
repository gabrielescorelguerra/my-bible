import type { IconName } from '../components/Icon';

/** Peças que a pessoa pode reordenar e esconder. */
export interface Piece { id: string; label: string; hint?: string; icon?: IconName; fixed?: boolean }

/** Barra do topo da leitura. "spacer" é o espaço flexível: o que vem antes fica à esquerda, o que vem depois, à direita. */
export const TOP_PIECES: Piece[] = [
  { id: 'passage', label: 'Livro e capítulo', fixed: true },
  { id: 'version', label: 'Versão' },
  { id: 'spacer', label: 'Espaço', hint: 'Separa esquerda e direita', fixed: true },
  { id: 'search', label: 'Buscar', icon: 'search' },
  { id: 'tabs', label: 'Abas', icon: 'tabs' },
  { id: 'aa', label: 'Conforto de leitura (Aa)' },
  { id: 'listen', label: 'Ouvir (fala)', icon: 'mic' },
  { id: 'saved', label: 'Versículos salvos', icon: 'bookmark' },
];
export const ACTION_PIECES: Piece[] = [
  { id: 'mark', label: 'Destacar', icon: 'mark', hint: 'Só aparece se “cores direto” estiver desligado' },
  { id: 'comment', label: 'Comentar', icon: 'comment' },
  { id: 'save', label: 'Salvar', icon: 'bookmark' },
  { id: 'copy', label: 'Copiar', icon: 'copy' },
  { id: 'compare', label: 'Comparar', icon: 'rows' },
  { id: 'share', label: 'Enviar', icon: 'share' },
];
export const NAV_PIECES: Piece[] = [
  { id: 'ler', label: 'Ler', icon: 'book', fixed: true },
  { id: 'notas', label: 'Notas', icon: 'note' },
  { id: 'ajustes', label: 'Ajustes', icon: 'set' },
];

export interface LayoutCfg { top: string[]; off: string[]; actions: string[]; actionsOff: string[]; nav: string[] }
export const DEFAULT_LAYOUT: LayoutCfg = {
  top: TOP_PIECES.map((p) => p.id),
  off: ['listen', 'saved'],
  actions: ACTION_PIECES.map((p) => p.id),
  actionsOff: [],
  nav: NAV_PIECES.map((p) => p.id),
};

/** Garante que a lista tem todas as peças conhecidas (para quando o app ganha peças novas). */
export const fixOrder = (list: string[] | undefined, all: Piece[]): string[] => {
  const known = (list ?? []).filter((id) => all.some((p) => p.id === id));
  return [...known, ...all.map((p) => p.id).filter((id) => !known.includes(id))];
};
