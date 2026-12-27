import React from 'react';
import { View } from 'react-native';
import { Icon } from './Icon';
import { legible, tileBg } from '../theme';
import { Touch } from './Touch';
import { useStore } from '../store';
import { UIText } from './ui';
import { BOOKS, divisionOf } from '../data/books';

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
  const col = theme.cats[divisionOf(idx)];
  const b = BOOKS[idx];
  const eff: BookColor | null = !colors ? null : st === 'blocos' && cm !== 'contorno' ? 'fundo' : cm;
  const hue = colors && cm !== 'texto' ? mix(col, theme.bg, theme.dark ? 0.26 : 0.16) : undefined;
  const base = eff === 'fundo' ? hue! : eff === 'contorno' ? theme.bg : tileBg(theme);
  const bg = current ? mix(theme.accent, theme.bg, theme.dark ? 0.3 : 0.2) : base;
  const ink = current ? legible(theme.accent, { bg, ink: theme.ink }, 4.5) : eff === 'texto' ? legible(col, { bg, ink: theme.ink }) : theme.ink;
  const sub = legible(theme.ink2, { bg, ink: theme.ink }, 4.3);
  const marker = eff === 'barra' ? <View style={{ width: 4, height: 20, borderRadius: 2, backgroundColor: col }} />
    : eff === 'ponto' ? <View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: col }} /> : null;
  const box = { borderRadius: Math.min(theme.r.md, 12), backgroundColor: bg, borderWidth: eff === 'contorno' ? 1 : 0, borderColor: mix(col, theme.bg, 0.55) };
  const wrap = (children: React.ReactNode, style: object) => (
    <View style={{ width: CELL_WIDTH[st] as any, padding: 3 }}>
      <Touch haptic onPress={onPress} disabled={!onPress} accessibilityLabel={b.name} accessibilityState={{ selected: !!current }} style={[box, style]}>{children}</Touch>
    </View>
  );
  if (st === 'grade') return wrap(<>
    <UIText size={16} weight="bold" color={ink}>{b.abbr}</UIText>
    <UIText size={10.5} color={sub} numberOfLines={1}>{b.chapters} cap.</UIText>
  </>, { height: 58, alignItems: 'center', justifyContent: 'center', gap: 1 });
  if (st === 'blocos') return wrap(<>
    <UIText size={15} weight={current ? 'semi' : 'med'} color={ink} numberOfLines={1}>{b.name}</UIText>
    <UIText size={11.5} color={sub}>{b.chapters === 1 ? '1 capítulo' : `${b.chapters} capítulos`}</UIText>
  </>, { minHeight: 60, paddingHorizontal: 12, justifyContent: 'center', gap: 1 });
  if (st === 'lista') return wrap(<>
    {marker}
    <UIText size={16} weight={current ? 'semi' : 'med'} color={ink} style={{ flex: 1 }}>{b.name}</UIText>
    <UIText size={12} color={sub}>{b.chapters} cap.</UIText>
    <Icon name="chevR" size={16} color={sub} />
  </>, { flexDirection: 'row', alignItems: 'center', gap: 10, height: 50, paddingHorizontal: 12 });
  return wrap(<>
    {marker}
    <UIText size={15} weight={current ? 'semi' : 'med'} color={ink} numberOfLines={1} adjustsFontSizeToFit minimumFontScale={0.85} style={{ flexShrink: 1 }}>{b.name}</UIText>
  </>, { flexDirection: 'row', alignItems: 'center', gap: 9, height: 48, paddingHorizontal: 11 });
}
