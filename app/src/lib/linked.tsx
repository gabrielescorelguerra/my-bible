import React from 'react';
import { Text } from 'react-native';
import { findRefs, Ref } from '../data/bible';

/** Quebra um texto livre em trechos, transformando referências (Rm 5:8) em links tocáveis. */
export function renderLinked(text: string, onRef: (r: Ref) => void, linkStyle: object) {
  const refs = findRefs(text);
  if (!refs.length) return text;
  const out: React.ReactNode[] = [];
  let last = 0;
  refs.forEach((r, i) => {
    if (r.start > last) out.push(text.slice(last, r.start));
    out.push(
      <Text key={i} style={linkStyle} onPress={() => onRef(r.ref)} suppressHighlighting>
        {text.slice(r.start, r.end)}
      </Text>,
    );
    last = r.end;
  });
  if (last < text.length) out.push(text.slice(last));
  return out;
}

const SUP = '⁰¹²³⁴⁵⁶⁷⁸⁹';
export const sup = (n: number) => String(n).replace(/\d/g, (d) => SUP[+d]);
