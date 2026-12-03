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

export function parseRef(text: string): Ref | null {
  REF_RE.lastIndex = 0;
  const m = REF_RE.exec(text.trim());
  return m ? toRef(m) : null;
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

export function searchText(version: string, query: string, limit = 60): { book: number; chapter: number; verse: number; text: string }[] {
  const q = norm(query);
  if (q.length < 3) return [];
  const res: { book: number; chapter: number; verse: number; text: string }[] = [];
  for (let b = 0; b < BOOKS.length && res.length < limit; b++) {
    const chs = loadBook(version, b);
    for (let c = 0; c < chs.length && res.length < limit; c++)
      for (let v = 0; v < chs[c].length; v++)
        if (norm(chs[c][v]).includes(q)) {
          res.push({ book: b, chapter: c + 1, verse: v + 1, text: chs[c][v] });
          if (res.length >= limit) break;
        }
  }
  return res;
}
