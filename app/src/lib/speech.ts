import { BOOKS } from '../data/books';
import type { Ref } from '../data/bible';

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

// nomes de livros -> índice, por prefixo numérico (0 = sem número)
const KEYS: Record<string, Record<number, number>> = {};
const add = (key: string, prefix: number, idx: number) => { (KEYS[key] ||= {})[prefix] = idx; };
BOOKS.forEach((b, i) => {
  const m = norm(b.name).match(/^(\d)\s+(.+)$/);
  if (m) add(m[2].split(' ')[0], Number(m[1]), i); else add(norm(b.name).split(' ')[0], 0, i);
});
const alias = (a: string, to: string) => { const i = BOOKS.findIndex((b) => norm(b.name) === to); if (i >= 0) add(a, 0, i); };
alias('salmo', 'salmos'); alias('canticos', 'cantares'); alias('cantico', 'cantares'); alias('revelacao', 'apocalipse');
alias('apocalipse', 'apocalipse'); alias('proverbio', 'proverbios'); alias('lamentacao', 'lamentacoes');

const UNITS: Record<string, number> = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, catorze: 14, quatorze: 14, quinze: 15, dezesseis: 16, dezasseis: 16, dezessete: 17, dezassete: 17, dezoito: 18, dezenove: 19, dezanove: 19, zero: 0 };
const TENS: Record<string, number> = { vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90 };
const HUNDREDS: Record<string, number> = { cem: 100, cento: 100, duzentos: 200, trezentos: 300, quatrocentos: 400, quinhentos: 500, seiscentos: 600, setecentos: 700, oitocentos: 800, novecentos: 900 };
const ORD: Record<string, number> = { primeiro: 1, primeira: 1, segundo: 2, segunda: 2, terceiro: 3, terceira: 3 };
const FILLER = new Set(['capitulo', 'capitulos', 'versiculo', 'versiculos', 'verso', 'versos', 'versiculo', 'de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'ponto', 'pontos', 'dois-pontos', 'livro', 'epistola', 'carta', 'apostolos']);

type Tok = { w: string; n?: number };

/** Junta número por extenso ("cento e dezesseis") em um só número. */
function numberAt(t: string[], i: number): { n: number; len: number } | null {
  let n = 0, j = i;
  if (HUNDREDS[t[j]] !== undefined) {
    n = HUNDREDS[t[j]]; j++;
    if (t[j] === 'e' && (TENS[t[j + 1]] !== undefined || (UNITS[t[j + 1]] ?? 99) < 20)) j++; else return { n, len: j - i };
  }
  if (TENS[t[j]] !== undefined) {
    n += TENS[t[j]]; j++;
    if (t[j] === 'e' && UNITS[t[j + 1]] !== undefined && UNITS[t[j + 1]] < 10 && UNITS[t[j + 1]] > 0) { n += UNITS[t[j + 1]]; j += 2; }
    return { n, len: j - i };
  }
  if (UNITS[t[j]] !== undefined) return { n: n + UNITS[t[j]], len: j + 1 - i };
  return j > i ? { n, len: j - i } : null;
}

/** Entende "João 3:16", "joão três dezesseis", "primeira coríntios capítulo 13 versículo 4"… */
export function parseSpoken(text: string, maxVerse?: (book: number, chapter: number) => number): Ref | null {
  const raw = norm(text).replace(/(\d)\s*[:.,]\s*(\d)/g, '$1 $2').replace(/[ºª°]/g, '').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  const toks: Tok[] = [];
  for (let i = 0; i < raw.length;) {
    const w = raw[i];
    if (/^\d+$/.test(w)) { toks.push({ w, n: Number(w) }); i++; continue; }
    if (ORD[w]) { toks.push({ w, n: ORD[w] }); i++; continue; }
    const num = numberAt(raw, i);
    if (num) { toks.push({ w: String(num.n), n: num.n }); i += num.len; continue; }
    if (!FILLER.has(w)) toks.push({ w });
    i++;
  }
  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    let book = -1, next = i + 1;
    if (t.n === undefined && KEYS[t.w]) {
      const prev = toks[i - 1];
      const prefix = prev?.n !== undefined && prev.n >= 1 && prev.n <= 3 ? prev.n : 0;
      book = KEYS[t.w][prefix] ?? (prefix ? undefined as any : KEYS[t.w][0]) ?? -1;
      if (prefix && KEYS[t.w][prefix] === undefined) book = KEYS[t.w][0] ?? -1;
    }
    if (book < 0) continue;
    const ch = toks[next], vs = toks[next + 1];
    if (ch?.n === undefined || ch.n < 1 || ch.n > BOOKS[book].chapters) continue;
    let verse: number | undefined;
    if (vs?.n !== undefined && vs.n >= 1) {
      const max = maxVerse ? maxVerse(book, ch.n) : 176;
      if (vs.n <= max) verse = vs.n;
    }
    return verse ? { book, chapter: ch.n, verse } : { book, chapter: ch.n };
  }
  return null;
}
