import React, { useState } from 'react';
import { Text, TextStyle } from 'react-native';
import { FONT } from '../theme';

export interface TLine { text: string; y: number; height: number; x?: number; width?: number; ink?: { y: number; height: number } /* só web: altura que o fundo do texto ocupa */ }
export interface Seg { li: number; verse: number; x: number; width: number; line: TLine }

const NUM = /([⁰¹²³⁴⁵⁶⁷⁸⁹]+\u00A0|\d+\u00A0\u00A0)/;
/** Mesmo texto da linha, com os números de versículo no tamanho em que aparecem, para medir certo. */
const styled = (t: string, fs: number, lh: number) => t.split(NUM).map((p, i) => {
  if (i % 2 === 0) return p;
  const plain = /\d/.test(p[0]) && !/[¹²³]/.test(p[0]);
  return <Text key={i} style={{ fontFamily: FONT.sansSemi, fontSize: Math.round(fs * (plain ? 0.62 : 0.9)), ...(plain ? null : { lineHeight: lh }) }}>{p}</Text>;
});
const nb = (t: string) => t.replace(/ $/, '\u00A0'); // espaço no fim não entra na medida; o fixo entra

/**
 * Onde cada versículo cai no parágrafo, linha por linha. O sistema só informa as linhas; o começo e o fim do trecho
 * saem de textos invisíveis (`probe`, para desenhar junto). `num` inclui o número do versículo e o espaço do fim.
 */
export function useSegments({ lines, verses, textStyle, justify, fs, num = false }: { lines: TLine[]; verses: { v: number; text: string; from: number }[]; textStyle: TextStyle; justify: boolean; fs: number; num?: boolean }) {
  const [w, setW] = useState<Record<string, number>>({});
  const full = lines.map((l) => l.text).join('');
  const raw: { li: number; verse: number; pre: string; seg: string; line: string; last: boolean }[] = [];
  verses.forEach(({ v, text: t, from }) => {
    let start = full.indexOf(t.slice(0, 24), from);
    if (start < 0) return;
    let end = Math.min(full.length, start + t.length);
    if (num) { while (start > 0 && /[\u00A0\d⁰¹²³⁴⁵⁶⁷⁸⁹]/.test(full[start - 1])) start--; if (full[end] === ' ') end++; }
    let off = 0;
    lines.forEach((l, li) => {
      const ls = off, le = off + l.text.length;
      off = le;
      const a = Math.max(start, ls), b = Math.min(end, le);
      if (b <= a) return;
      const cut = l.text.slice(a - ls, b - ls);
      const seg = num && b < le ? nb(cut) : cut.replace(/\s+$/, '');
      if (seg) raw.push({ li, verse: v, pre: l.text.slice(0, a - ls), seg, line: l.text.replace(/\s+$/, ''), last: li === lines.length - 1 });
    });
  });
  const need = new Set<string>();
  raw.forEach((s) => { need.add(s.pre + s.seg); need.add(s.seg); if (justify && !s.last) need.add(s.line); });
  const probe = [...need].filter((k) => k && w[k] === undefined).map((k) => (
    <Text key={k} numberOfLines={1} onLayout={(e) => { const width = e.nativeEvent.layout.width; setW((p) => (p[k] === width ? p : { ...p, [k]: width })); }}
      style={[textStyle, { position: 'absolute', left: 0, top: 0, opacity: 0 }]}>{styled(k, fs, textStyle.lineHeight ?? fs * 1.6)}</Text>
  ));
  const segs: Seg[] = [];
  raw.forEach((s) => {
    const A = w[s.pre + s.seg], S = w[s.seg];
    if (A === undefined || S === undefined) return;
    const l = lines[s.li];
    const k = justify && !s.last && l.width && w[s.line] ? l.width / w[s.line] : 1;
    segs.push({ li: s.li, verse: s.verse, x: (l.x ?? 0) + (A - S) * k, width: S * k, line: l });
  });
  return { probe, segs, ready: raw.length > 0 && segs.length === raw.length };
}
