import React, { useState } from 'react';
import { Text, TextStyle, View } from 'react-native';
import Svg, { Line } from 'react-native-svg';

export interface TLine { text: string; y: number; height: number; x?: number; width?: number }

/**
 * Sublinhado pontilhado fino sob um trecho do parágrafo, desenhado por cima do texto (o texto não muda).
 * Usa as linhas medidas do parágrafo e mede, com textos invisíveis, onde o trecho começa e termina em cada linha.
 */
export function Dotted({ lines, verses, textStyle, color, justify, fs, base }: { lines: TLine[]; verses: { text: string; from: number /* onde começar a procurar */ }[]; textStyle: TextStyle; color: string; justify: boolean; fs: number; base: number }) {
  const [w, setW] = useState<Record<string, number>>({});
  const full = lines.map((l) => l.text).join('');
  const segs: { li: number; pre: string; seg: string; line: string; last: boolean }[] = [];
  verses.forEach(({ text: t, from }) => {
    const start = full.indexOf(t.slice(0, 24), from);
    if (start < 0) return;
    const end = Math.min(full.length, start + t.length);
    let off = 0;
    lines.forEach((l, li) => {
      const ls = off, le = off + l.text.length;
      off = le;
      const a = Math.max(start, ls), b = Math.min(end, le);
      if (b <= a) return;
      const seg = l.text.slice(a - ls, b - ls).replace(/\s+$/, '');
      if (!seg) return;
      segs.push({ li, pre: l.text.slice(0, a - ls), seg, line: l.text.replace(/\s+$/, ''), last: li === lines.length - 1 });
    });
  });
  const need = new Set<string>();
  segs.forEach((s) => { need.add(s.pre + s.seg); need.add(s.seg); if (justify && !s.last) need.add(s.line); });
  const hidden = [...need].filter((k) => k && w[k] === undefined);
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
      {hidden.map((k) => (
        <Text key={k} numberOfLines={1} onLayout={(e) => { const width = e.nativeEvent.layout.width; setW((p) => (p[k] === width ? p : { ...p, [k]: width })); }}
          style={[textStyle, { position: 'absolute', left: 0, top: 0, opacity: 0 }]}>{k}</Text>
      ))}
      {segs.map((s, i) => {
        const A = w[s.pre + s.seg], S = w[s.seg];
        if (A === undefined || S === undefined) return null;
        const l = lines[s.li];
        const k = justify && !s.last && l.width && w[s.line] ? l.width / w[s.line] : 1;
        const x = (l.x ?? 0) + (A - S) * k, width = S * k;
        const y = l.y + l.height / 2 + fs * (base + 0.17) - 2;
        return (
          <Svg key={i} width={Math.ceil(width) + 2} height={4} style={{ position: 'absolute', left: x, top: y }}>
            <Line x1={1} y1={2} x2={width} y2={2} stroke={color} strokeWidth={1.1} strokeLinecap="round" strokeDasharray="0.1 2.5" />
          </Svg>
        );
      })}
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
  lines.forEach((l) => { l.y -= (lh - l.height) / 2; l.height = lh; });
  return lines;
}
