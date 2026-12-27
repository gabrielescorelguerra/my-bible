import { loaders } from './bibles/registry';
import { BOOKS } from './books';

const cache = new Map<string, string[][]>();

/** Capítulos de um livro (cada capítulo é uma lista de versículos). Carrega sob demanda. */
export function loadBook(version: string, book: number): string[][] {
  const key = `${version}:${book}`;
  let b = cache.get(key);
  if (!b) {
    b = loaders[version][book]();
    cache.set(key, b);
    if (cache.size > 24) cache.delete(cache.keys().next().value as string);
  }
  return b;
}

export function loadChapter(version: string, book: number, chapter: number): string[] {
  return loadBook(version, book)[chapter - 1] ?? [];
}

export const verseKey = (book: number, chapter: number, verse: number) => `${book}:${chapter}:${verse}`;

export const refLabel = (book: number, chapter: number, v1?: number, v2?: number) => {
  const base = `${BOOKS[book].name} ${chapter}`;
  if (!v1) return base;
  return v2 && v2 !== v1 ? `${base}:${v1}–${v2}` : `${base}:${v1}`;
};

export const shortRef = (book: number, chapter: number, v?: number) =>
  `${BOOKS[book].abbr} ${chapter}${v ? ':' + v : ''}`;

const norm = (s: string) =>
  s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]/g, '');

const bookIndex: Record<string, number> = {};
BOOKS.forEach((b, i) => {
  bookIndex[norm(b.name)] = i;
  bookIndex[norm(b.abbr)] = i;
});
Object.assign(bookIndex, { gen: 0, ex: 1, lev: 2, num: 3, deut: 4, jos: 5, sal: 18, prov: 19, isa: 22, mat: 39, mar: 40, luc: 41, joa: 42, jo: 42, rom: 44, apoc: 65, ap: 65 });

export interface Ref { book: number; chapter: number; verse?: number; verseEnd?: number }

const REF_RE = /(\d\s?[A-Za-zÀ-ÿ]+|[A-Za-zÀ-ÿ]+)\.?\s*(\d{1,3})(?:\s*[:.,]\s*(\d{1,3})(?:\s*[-–]\s*(\d{1,3}))?)?/g;

function toRef(m: RegExpExecArray | RegExpMatchArray): Ref | null {
  const book = bookIndex[norm(m[1])];
  if (book === undefined) return null;
  const chapter = parseInt(m[2], 10);
  if (chapter < 1 || chapter > BOOKS[book].chapters) return null;
  return { book, chapter, verse: m[3] ? parseInt(m[3], 10) : undefined, verseEnd: m[4] ? parseInt(m[4], 10) : undefined };
}

/** Referência digitada: aceita "Jo 3:16", "jo 3 16", "rm8.28" e só o nome do livro ("romanos"). */
export function parseRef(text: string): Ref | null {
  const t = text.trim().replace(/([A-Za-zÀ-ÿ]\.?\s*\d{1,3})\s+(\d{1,3})(?=\s*(?:[-–]|$))/, '$1:$2');
  REF_RE.lastIndex = 0;
  const m = REF_RE.exec(t);
  if (m) {
    const r = m.index === 0 ? toRef(m) : null;
    if (!r?.verse) return r;
    const n = loadChapter('acf', r.book, r.chapter).length; // versículo que não existe: abre só o capítulo
    if (r.verse > n) return { book: r.book, chapter: r.chapter };
    return { ...r, verseEnd: r.verseEnd && r.verseEnd > r.verse ? Math.min(r.verseEnd, n) : undefined };
  }
  const key = norm(t);
  const exact = bookIndex[key];
  if (exact !== undefined) return { book: exact, chapter: 1 };
  const i = key.length >= 3 ? BOOKS.findIndex((b) => norm(b.name).startsWith(key)) : -1;
  return i >= 0 ? { book: i, chapter: 1 } : null;
}

/** Encontra referências dentro de um texto livre (ex.: "ligar com Rm 5:8"). */
export function findRefs(text: string): { start: number; end: number; ref: Ref }[] {
  const out: { start: number; end: number; ref: Ref }[] = [];
  REF_RE.lastIndex = 0;
  let m: RegExpExecArray | null;
  while ((m = REF_RE.exec(text))) {
    const ref = toRef(m);
    if (ref) out.push({ start: m.index, end: m.index + m[0].length, ref });
  }
  return out;
}

/** Minúsculas sem acento, com o mesmo comprimento do texto original (os índices batem). */
const FOLD: Record<string, string> = {};
'àáâãä:a,èéêë:e,ìíîï:i,òóôõö:o,ùúûü:u,ç:c,ñ:n'.split(',').forEach((g) => { const [from, to] = g.split(':'); for (const ch of from) FOLD[ch] = to; });
export const fold = (s: string) => s.toLowerCase().replace(/[à-ü]/g, (c) => FOLD[c] ?? c);

export interface Hit { book: number; chapter: number; verse: number; text: string; marks: [number, number][] }
const isWord = (c: string | undefined) => !!c && /[a-z0-9]/.test(c);

/** Posição de um termo no começo de uma palavra (termos de até 3 letras precisam ser a palavra inteira). */
function findTerm(text: string, term: string, raw?: { text: string; term: string }): number {
  let i = text.indexOf(term);
  while (i >= 0) {
    if (!isWord(text[i - 1]) && (term.length > 3 || !(isWord(text[i + term.length]) || text[i + term.length] === '-')) && (!raw || raw.text.substr(i, term.length).toLowerCase() === raw.term)) return i;
    i = text.indexOf(term, i + 1);
  }
  return -1;
}

/**
 * Busca no texto sem travar a tela: varre alguns livros por vez.
 * Primeiro vêm os versículos com a frase exata; depois os que têm todas as palavras.
 */
export async function searchText(version: string, query: string, cancelled: () => boolean, limit = 80): Promise<{ hits: Hit[]; total: number }> {
  const phrase = fold(query).replace(/[^a-z0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim();
  // digitou com acento ("fé")? então o acento conta, para não trazer "fê-lo"
  const typed = query.toLowerCase().replace(/[^a-zà-ü0-9\s-]/g, ' ').replace(/\s+/g, ' ').trim();
  const accent = typed !== phrase && typed.length === phrase.length;
  const words = [...new Set(phrase.split(' '))].filter(Boolean);
  if (phrase.length < 2) return { hits: [], total: 0 };
  const exact: Hit[] = [], loose: Hit[] = [];
  let total = 0;
  for (let b = 0; b < BOOKS.length; b++) {
    if (b % 4 === 0) { await new Promise((r) => setTimeout(r, 0)); if (cancelled()) return { hits: [], total: 0 }; }
    loadBook(version, b).forEach((ch, c) => ch.forEach((text, v) => {
      const f = fold(text);
      const p = findTerm(f, phrase, accent ? { text, term: typed } : undefined);
      if (p >= 0) { total++; if (exact.length < limit) exact.push({ book: b, chapter: c + 1, verse: v + 1, text, marks: [[p, p + phrase.length]] }); return; }
      if (words.length < 2) return;
      const marks: [number, number][] = [];
      for (const w of words) { const k = findTerm(f, w); if (k < 0) return; marks.push([k, k + w.length]); }
      total++;
      if (loose.length < limit) loose.push({ book: b, chapter: c + 1, verse: v + 1, text, marks: marks.sort((x, y) => x[0] - y[0]) });
    }));
  }
  return { hits: [...exact, ...loose].slice(0, limit), total };
}
