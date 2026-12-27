import { BOOKS } from '../data/books';
import type { Ref } from '../data/bible';

const norm = (s: string) => s.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');

/** Distância de edição (com early-exit por limite). */
function lev(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let prev = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const cur = [i];
    let min = i;
    for (let j = 1; j <= b.length; j++) {
      const v = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      cur[j] = v;
      if (v < min) min = v;
    }
    if (min > max) return max + 1;
    prev = cur;
  }
  return prev[b.length];
}

/** Aproxima o som: o reconhecedor troca letras parecidas (ph/f, ss/ç, lh/li, h mudo, y/i, k/c…). */
const phon = (s: string) => s.replace(/ph/g, 'f').replace(/th/g, 't').replace(/ch/g, 'x').replace(/y/g, 'i').replace(/k/g, 'c').replace(/w/g, 'u').replace(/h/g, '').replace(/(.)\1+/g, '$1').replace(/z$/, 's');

// nomes de livros -> índice, por prefixo numérico (0 = sem número)
const KEYS: Record<string, Record<number, number>> = {};
const add = (key: string, prefix: number, idx: number) => { (KEYS[key] ||= {})[prefix] = idx; };
BOOKS.forEach((b, i) => {
  const m = norm(b.name).match(/^(\d)\s+(.+)$/);
  if (m) add(m[2].split(' ')[0], Number(m[1]), i); else add(norm(b.name).split(' ')[0], 0, i);
});
const alias = (a: string, to: string) => { const i = BOOKS.findIndex((b) => norm(b.name) === to); if (i >= 0) add(a, 0, i); };
alias('salmo', 'salmos'); alias('canticos', 'cantares'); alias('cantico', 'cantares'); alias('revelacao', 'apocalipse');
alias('apocalipse', 'apocalipse'); alias('proverbio', 'proverbios'); alias('lamentacao', 'lamentacoes'); alias('salmista', 'salmos');
alias('eclesiastes', 'eclesiastes'); alias('atos', 'atos'); alias('oseias', 'oseias'); alias('osias', 'oseias');
// variações comuns de transcrição
const ALT: [string, string][] = [
  ['joao', 'joao'], ['jao', 'joao'], ['joan', 'joao'], ['felipenses', 'filipenses'], ['filipense', 'filipenses'], ['efezios', 'efesios'], ['corintio', 'corintios'], ['corintos', 'corintios'],
  ['tesalonicenses', 'tessalonicenses'], ['timoteu', 'timoteo'], ['timoteos', 'timoteo'], ['galatas', 'galatas'], ['galata', 'galatas'], ['ebreus', 'hebreus'], ['abreus', 'hebreus'],
  ['mateu', 'mateus'], ['matheus', 'mateus'], ['lucas', 'lucas'], ['marco', 'marcos'], ['genesis', 'genesis'], ['genesi', 'genesis'], ['exodo', 'exodo'], ['levitico', 'levitico'],
  ['numeros', 'numeros'], ['deuteronomio', 'deuteronomio'], ['josue', 'josue'], ['juizes', 'juizes'], ['reis', 'reis'], ['cronicas', 'cronicas'], ['neemias', 'neemias'], ['proverbios', 'proverbios'],
  ['isaias', 'isaias'], ['jeremias', 'jeremias'], ['ezequiel', 'ezequiel'], ['daniel', 'daniel'], ['obadias', 'obadias'], ['jonas', 'jonas'], ['miqueias', 'miqueias'], ['habacuque', 'habacuque'],
  ['sofonias', 'sofonias'], ['ageu', 'ageu'], ['zacarias', 'zacarias'], ['malaquias', 'malaquias'], ['romanos', 'romanos'], ['tiago', 'tiago'], ['pedro', 'pedro'], ['judas', 'judas'],
  ['filemon', 'filemom'], ['filemom', 'filemom'], ['tito', 'tito'], ['colossenses', 'colossenses'], ['colosenses', 'colossenses'],
];
ALT.forEach(([a, to]) => { const k = KEYS[to]; if (k) Object.entries(k).forEach(([p, i]) => add(a, Number(p), i)); });
const KEY_LIST = Object.keys(KEYS);
const PHON_KEYS = KEY_LIST.map((k) => [k, phon(k)] as const);

const UNITS: Record<string, number> = { um: 1, uma: 1, dois: 2, duas: 2, tres: 3, treis: 3, quatro: 4, cinco: 5, seis: 6, sete: 7, oito: 8, nove: 9, dez: 10, onze: 11, doze: 12, treze: 13, catorze: 14, quatorze: 14, quinze: 15, dezesseis: 16, dezasseis: 16, dezeseis: 16, dezessete: 17, dezassete: 17, dezesete: 17, dezoito: 18, dezenove: 19, dezanove: 19, zero: 0 };
const TENS: Record<string, number> = { vinte: 20, trinta: 30, quarenta: 40, cinquenta: 50, sessenta: 60, setenta: 70, oitenta: 80, noventa: 90 };
const HUNDREDS: Record<string, number> = { cem: 100, cento: 100, duzentos: 200, trezentos: 300, quatrocentos: 400, quinhentos: 500, seiscentos: 600, setecentos: 700, oitocentos: 800, novecentos: 900 };
const ORD: Record<string, number> = { primeiro: 1, primeira: 1, segundo: 2, segunda: 2, terceiro: 3, terceira: 3, primero: 1, premeiro: 1 };
const NUMWORDS = [...Object.keys(UNITS), ...Object.keys(TENS), ...Object.keys(HUNDREDS), ...Object.keys(ORD)];
const CH_WORDS = ['capitulo', 'capitulos', 'cap', 'capitolo'];
const VS_WORDS = ['versiculo', 'versiculos', 'verso', 'versos', 'vers', 'versi', 'versiculu'];
const FILLER = new Set(['de', 'do', 'da', 'dos', 'das', 'em', 'no', 'na', 'nos', 'nas', 'ponto', 'pontos', 'virgula', 'dois-pontos', 'livro', 'epistola', 'carta', 'apostolos', 'aos', 'ao', 'a', 'o', 'e', 'ate', 'ver', 'vamos', 'vai', 'abram', 'abra', 'abrir', 'abre', 'leia', 'ler', 'lemos', 'lendo', 'texto', 'passagem', 'o', 'esse', 'este', 'nesse', 'neste', 'mesmo', 'agora', 'pra', 'para', 'por', 'favor', 'gente', 'irmaos', 'irmao', 'estamos', 'esta', 'esta']);

type Tok = { w: string; n?: number; mark?: 'C' | 'V'; book?: { idx: Record<number, number>; score: number } };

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

/** Palavra mais próxima de uma lista (tolera erro de transcrição). */
function nearest(w: string, list: string[], tol: number): string | null {
  let best: string | null = null, bd = tol + 1;
  for (const k of list) { const d = lev(w, k, tol); if (d < bd) { bd = d; best = k; } }
  return best;
}

/** nível: 0 normal, 1 alta (mais tolerante), 2 máxima. */
function matchBook(w: string, level: number): { idx: Record<number, number>; score: number } | null {
  if (KEYS[w]) return { idx: KEYS[w], score: 1 };
  if (w.length < 4) return null;
  const tol = Math.min(level + (w.length >= 7 ? 1 : 0) + (w.length >= 10 ? 1 : 0), w.length >= 4 ? 3 : 0, level >= 1 ? 3 : 2);
  const pw = phon(w);
  let best: string | null = null, bd = 99;
  for (const [k, pk] of PHON_KEYS) {
    if (k.length < 4) continue;
    const t = Math.min(tol, Math.floor(k.length / 3));
    const d = Math.min(lev(w, k, t), lev(pw, pk, t));
    if (d <= t && d < bd) { bd = d; best = k; }
  }
  return best ? { idx: KEYS[best], score: Math.max(0.55, 0.9 - bd * 0.12) } : null;
}

export interface Found { ref: Ref; score: number; kind: 'full' | 'chapter' | 'verse'; pos: number }
export interface Ctx { book: number; chapter: number }

/**
 * Procura referências bíblicas na fala: "João 3:16", "joão capítulo três no versículo dezesseis",
 * "versículo 16 de João 3", "primeira de coríntios 13 verso 4", "só o versículo 5" (usa o capítulo aberto)…
 * Tolera erros de transcrição ("felipenses", "dezeseis", "jao"). `level` aumenta a tolerância.
 */
export function findRefs(text: string, opts: { maxVerse?: (book: number, chapter: number) => number; ctx?: Ctx; level?: number } = {}): Found[] {
  const level = opts.level ?? 0;
  const raw = norm(text)
    .replace(/(\d)\s*[-–]\s*\d+/g, '$1')
    .replace(/(\d)\s*[:.,;h]\s*(\d)/g, '$1 $2')
    .replace(/[ºª°]/g, '').replace(/[^a-z0-9\s]/g, ' ').split(/\s+/).filter(Boolean);
  const toks: Tok[] = [];
  for (let i = 0; i < raw.length;) {
    let w = raw[i];
    if (/^\d+$/.test(w)) { toks.push({ w, n: Number(w) }); i++; continue; }
    if (ORD[w]) { toks.push({ w, n: ORD[w] }); i++; continue; }
    if (CH_WORDS.includes(w)) { toks.push({ w, mark: 'C' }); i++; continue; }
    if (VS_WORDS.includes(w) || (w.length >= 6 && nearest(w, VS_WORDS, 1) && w.startsWith('vers'))) { toks.push({ w, mark: 'V' }); i++; continue; }
    if (w.length >= 8 && nearest(w, CH_WORDS, 1) && w.startsWith('capit')) { toks.push({ w, mark: 'C' }); i++; continue; }
    const num = numberAt(raw, i);
    if (num) { toks.push({ w: String(num.n), n: num.n }); i += num.len; continue; }
    const b = FILLER.has(w) ? null : matchBook(w, level);
    if (b) { toks.push({ w, book: b }); i++; continue; }
    if (w.length >= 6 && level >= 0) { // número por extenso com erro de grafia
      const nw = nearest(w, NUMWORDS, 1);
      if (nw) { const k = ORD[nw] ?? UNITS[nw] ?? TENS[nw] ?? HUNDREDS[nw]; const nn = numberAt([nw, ...raw.slice(i + 1)], 0); toks.push({ w: String(nn?.n ?? k), n: nn?.n ?? k }); i += nn ? nn.len : 1; continue; }
    }
    if (!FILLER.has(w)) toks.push({ w });
    i++;
  }
  const maxV = (b: number, c: number) => (opts.maxVerse ? opts.maxVerse(b, c) : 176);
  const out: Found[] = [];
  const isN = (t?: Tok) => t !== undefined && t.n !== undefined;
  const isMark = (t: Tok | undefined, m: 'C' | 'V') => t?.mark === m;

  for (let i = 0; i < toks.length; i++) {
    const t = toks[i];
    if (!t.book) continue;
    const prev = toks[i - 1];
    const prefix = isN(prev) && prev!.n! >= 1 && prev!.n! <= 3 && !isMark(toks[i - 2], 'V') && !isMark(toks[i - 2], 'C') ? prev!.n! : 0;
    let book = t.book.idx[prefix];
    let score = t.book.score;
    if (book === undefined) {
      if (prefix) book = t.book.idx[0];
      if (book === undefined) { const first = [1, 2, 3].find((p) => t.book!.idx[p] !== undefined); book = first ? t.book.idx[first] : undefined as any; score *= 0.6; }
    }
    if (book === undefined || book < 0) continue;
    const bk = BOOKS[book];
    let j = i + 1;
    if (isMark(toks[j], 'C')) j++;
    let chapter: number | undefined, verse: number | undefined;
    const single = bk.chapters === 1;
    if (isN(toks[j])) {
      const n1 = toks[j].n!;
      if (single && !isMark(toks[j - 1], 'C')) { verse = n1; chapter = 1; j++; }
      else if (n1 >= 1 && n1 <= bk.chapters) {
        chapter = n1; j++;
        if (isMark(toks[j], 'V')) j++;
        if (isN(toks[j])) { const n2 = toks[j].n!; if (n2 >= 1 && n2 <= maxV(book, chapter)) verse = n2; else score *= 0.7; }
      }
    } else if (isMark(toks[j], 'V') && isN(toks[j + 1])) {
      // "capítulo 3 de João versículo 16"
      const c = toks[i - 1], cm = toks[i - 2];
      if (isN(c) && isMark(cm, 'C') && c!.n! >= 1 && c!.n! <= bk.chapters) { chapter = c!.n!; verse = toks[j + 1].n!; }
      else if (single) { chapter = 1; verse = toks[j + 1].n!; }
    }
    if (chapter === undefined) continue;
    // "versículo 16 de João 3" (verso antes do livro)
    if (verse === undefined) {
      const a = toks[i - 1 - (prefix ? 1 : 0)], m = toks[i - 2 - (prefix ? 1 : 0)];
      if (isN(a) && isMark(m, 'V') && a!.n! <= maxV(book, chapter)) { verse = a!.n!; score *= 0.95; }
    }
    out.push({ ref: verse ? { book, chapter, verse } : { book, chapter }, score: score * (verse ? 1 : 0.85), kind: verse ? 'full' : 'chapter', pos: i });
  }

  // só capítulo e/ou versículo, no livro que já está aberto ("agora o versículo 5", "capítulo 8 versículo 28")
  const c = opts.ctx;
  if (c) {
    for (let i = 0; i < toks.length; i++) {
      const t = toks[i];
      if (t.book) continue;
      if (isMark(t, 'V') && isN(toks[i + 1]) && !toks[i - 1]?.book && !(isN(toks[i - 1]) && isMark(toks[i - 2], 'V'))) {
        const v = toks[i + 1].n!;
        if (v >= 1 && v <= maxV(c.book, c.chapter) && !toks.some((x, k) => x.book && Math.abs(k - i) <= 3)) out.push({ ref: { book: c.book, chapter: c.chapter, verse: v }, score: 0.5, kind: 'verse', pos: i });
      } else if (isMark(t, 'C') && isN(toks[i + 1]) && !toks.some((x, k) => x.book && Math.abs(k - i) <= 3)) {
        const ch = toks[i + 1].n!;
        if (ch >= 1 && ch <= BOOKS[c.book].chapters) {
          let verse: number | undefined;
          const m = toks[i + 2], n = toks[i + 3];
          if (isMark(m, 'V') && isN(n) && n!.n! <= maxV(c.book, ch)) verse = n!.n!;
          out.push({ ref: verse ? { book: c.book, chapter: ch, verse } : { book: c.book, chapter: ch }, score: verse ? 0.55 : 0.4, kind: verse ? 'full' : 'chapter', pos: i });
        }
      }
    }
  }
  return out;
}

/** Melhor candidato entre várias hipóteses do reconhecedor: o mais completo e, entre iguais, o mais recente. */
export function bestRef(texts: string[], opts: Parameters<typeof findRefs>[1] = {}): Found | null {
  let best: Found | null = null;
  const rank = (f: Found) => f.score + (f.kind === 'full' ? 0.15 : 0) + f.pos * 0.002;
  texts.forEach((t, k) => {
    findRefs(t, opts).forEach((f) => { const g = { ...f, score: f.score - k * 0.03 }; if (!best || rank(g) > rank(best)) best = g; });
  });
  return best;
}

/** Compatível com o uso anterior: primeira referência completa. */
export function parseSpoken(text: string, maxVerse?: (book: number, chapter: number) => number): Ref | null {
  const f = findRefs(text, { maxVerse }).filter((x) => x.kind !== 'verse').sort((a, b) => a.pos - b.pos);
  return f[0]?.ref ?? null;
}

/** Palavras para ajudar o reconhecedor (vocabulário do app). */
export const SPEECH_HINTS: string[] = [...new Set([...BOOKS.map((b) => b.name), 'capítulo', 'versículo', 'verso', 'primeira', 'segunda', 'terceira', 'Salmo', 'Apocalipse'])];
