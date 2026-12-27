import React from 'react';
import { Pressable, View } from 'react-native';
import { useStore } from '../store';
import { UIText } from './ui';
import { BOOKS, DIVISION_COLORS, divisionOf } from '../data/books';

export type BookStyle = 'colunas' | 'lista' | 'grade' | 'blocos';
export type BookColor = 'barra' | 'ponto' | 'fundo' | 'texto' | 'contorno';

/** Mistura duas cores hex (w = peso da primeira). */
export const mix = (a: string, b: string, w: number) => {
  if (!/^#[0-9a-f]{6}$/i.test(a) || !/^#[0-9a-f]{6}$/i.test(b)) return a;
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  const ch = (sh: number) => Math.round(((x >> sh) & 255) * w + ((y >> sh) & 255) * (1 - w));
  return '#' + [16, 8, 0].map((sh) => ch(sh).toString(16).padStart(2, '0')).join('');
};

export const CELL_WIDTH: Record<BookStyle, string> = { colunas: '50%', lista: '100%', grade: '25%', blocos: '50%' };

/** Um livro no seletor. O jeito de listar (bookStyle) e de colorir (bookColor) vêm de Ajustes. */
export function BookCell({ idx, current, onPress, style: st, color: cm, colors }: { idx: number; current?: boolean; onPress?: () => void; style: BookStyle; color: BookColor; colors: boolean }) {
  const { theme } = useStore();
  const c = DIVISION_COLORS[divisionOf(idx)];
  const col = theme.dark ? c[1] : c[0];
  const b = BOOKS[idx];
  const eff: BookColor | null = !colors ? null : st === 'blocos' && cm !== 'contorno' ? 'fundo' : cm;
  const tint = eff === 'fundo' ? mix(col, theme.bg, theme.dark ? 0.26 : 0.16) : undefined;
  const nameColor = current ? theme.accent : eff === 'texto' ? col : theme.ink;
  const rad = Math.min(theme.r.sm + 2, 8);
  const box = {
    backgroundColor: tint, borderRadius: eff === 'fundo' || eff === 'contorno' || st === 'blocos' || st === 'grade' ? rad : 0,
    borderWidth: eff === 'contorno' ? 1 : 0, borderColor: mix(col, theme.bg, 0.55),
  };
  const marker = eff === 'barra' ? <View style={{ width: 4, height: 18, borderRadius: 2, backgroundColor: col }} />
    : eff === 'ponto' ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: col, marginHorizontal: 1 }} /> : null;
  const wrap = (children: React.ReactNode, style: object) => (
    <View style={{ width: CELL_WIDTH[st] as any, padding: st === 'grade' || st === 'blocos' ? 3 : eff === 'contorno' || eff === 'fundo' ? 2 : 0 }}>
      <Pressable onPress={onPress} accessibilityLabel={b.name} style={({ pressed }) => [box, style, { opacity: pressed ? 0.6 : 1 }]}>{children}</Pressable>
    </View>
  );
  if (st === 'grade') {
    return wrap(<>
      <UIText size={16} weight="bold" color={nameColor}>{b.abbr}</UIText>
      <UIText size={10} color={theme.ink3} numberOfLines={1}>{b.chapters} cap.</UIText>
    </>, { height: 58, alignItems: 'center', justifyContent: 'center', gap: 1, backgroundColor: tint ?? theme.soft });
  }
  if (st === 'blocos') {
    return wrap(<>
      <UIText size={15} weight={current ? 'semi' : 'med'} color={nameColor} numberOfLines={1}>{b.name}</UIText>
      <UIText size={11} color={theme.ink3}>{b.chapters} cap.</UIText>
    </>, { minHeight: 58, paddingHorizontal: 12, paddingVertical: 8, justifyContent: 'center', backgroundColor: tint ?? theme.soft });
  }
  if (st === 'lista') {
    return wrap(<>
      {marker}
      <UIText size={16} weight={current ? 'semi' : 'regular'} color={nameColor} style={{ flex: 1 }}>{b.name}</UIText>
      <UIText size={12} color={theme.ink3}>{b.abbr} · {b.chapters}</UIText>
    </>, { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, paddingHorizontal: 12 });
  }
  return wrap(<>
    {marker}
    <UIText size={16} weight={current ? 'semi' : 'regular'} color={nameColor} numberOfLines={1} style={{ flexShrink: 1 }}>{b.name}</UIText>
  </>, { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: eff === 'contorno' || eff === 'fundo' ? 8 : 11, paddingHorizontal: 10 });
}
