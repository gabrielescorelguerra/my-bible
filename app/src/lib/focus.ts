import type { Ref } from '../data/bible';

/** Pedido para o leitor rolar até um versículo e deixá-lo no centro da tela (usado pela fala e pelos Salvos). */
let pending: Ref | null = null;
const subs = new Set<() => void>();
export const requestFocus = (r: Ref) => { if (!r.verse) return; pending = r; subs.forEach((f) => f()); };
export const takeFocus = (book: number, chapter: number): Ref | null => {
  if (pending && pending.book === book && pending.chapter === chapter) { const r = pending; pending = null; return r; }
  return null;
};
export const onFocus = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };

/** Qual parte da aba Notas abrir (ex.: "salvos" vindo do atalho do topo). */
let notesMode: string | null = null;
const nsubs = new Set<(m: string) => void>();
export const requestNotesMode = (m: string) => { notesMode = m; nsubs.forEach((f) => f(m)); };
export const takeNotesMode = () => { const m = notesMode; notesMode = null; return m; };
export const onNotesMode = (f: (m: string) => void) => { nsubs.add(f); return () => { nsubs.delete(f); }; };
