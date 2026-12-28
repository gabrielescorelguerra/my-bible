import React from 'react';
import { TextStyle, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';
import { TLine, useSegments } from '../lib/segments';

/** Sublinhado pontilhado fino sob um trecho do parágrafo, desenhado por cima do texto (o texto não muda). */
export function Dotted({ lines, verses, textStyle, color, justify, fs, base }: { lines: TLine[]; verses: { v: number; text: string; from: number /* onde começar a procurar */ }[]; textStyle: TextStyle; color: string; justify: boolean; fs: number; base: number }) {
  const { probe, segs } = useSegments({ lines, verses, textStyle, justify, fs });
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
      {probe}
      {segs.map((s, i) => (
        <Svg key={i} width={Math.ceil(s.width) + 2} height={4} style={{ position: 'absolute', left: s.x, top: s.line.y + s.line.height / 2 + fs * (base + 0.17) - 2 }}>
          <Line x1={1} y1={2} x2={s.width} y2={2} stroke={color} strokeWidth={1.1} strokeLinecap="round" strokeDasharray="0.1 2.5" />
        </Svg>
      ))}
    </View>
  );
}

/** Só na prévia web (o navegador não informa as linhas do texto): reconstrói as linhas a partir do DOM. */
export function webLines(el: any, lh: number): TLine[] | null {
  if (typeof document === 'undefined' || !el || !el.getBoundingClientRect) return null;
  const root = el.getBoundingClientRect();
  const walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
  const lines: TLine[] = [];
  let cur: (TLine & { top: number; bottom: number; right: number }) | null = null;
  let n: Node | null;
  while ((n = walker.nextNode())) {
    const t = n.textContent || '';
    for (let i = 0; i < t.length; i++) {
      const r = document.createRange();
      r.setStart(n, i); r.setEnd(n, i + 1);
      const b = r.getClientRects()[0];
      if (!b || b.width === 0 && t[i] !== ' ') { if (cur) cur.text += t[i]; continue; }
      if (!cur || b.top - cur.top > cur.height * 0.6) {
        cur = { text: '', y: b.top - root.top, height: 0, x: b.left - root.left, width: 0, top: b.top, bottom: b.bottom, right: b.right };
        lines.push(cur);
      }
      cur.text += t[i];
      cur.bottom = Math.max(cur.bottom, b.bottom); cur.right = Math.max(cur.right, b.right);
      cur.height = cur.bottom - cur.top; cur.width = cur.right - root.left - (cur.x ?? 0);
    }
  }
  // o navegador mede só as letras; aqui vira a linha inteira, como no Android
  lines.forEach((l) => { l.ink = { y: l.y, height: l.height }; l.y -= (lh - l.height) / 2; l.height = lh; });
  return lines;
}
