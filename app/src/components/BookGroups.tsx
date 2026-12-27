import React, { useState } from 'react';
import { View } from 'react-native';
import { Touch } from './Touch';
import { useStore } from '../store';
import { Hairline, UIText } from './ui';
import { Icon } from './Icon';
import { BookCell, mix } from './BookCell';
import { BOOKS, BookGroup, GROUPS_DIVISION, GROUPS_TESTAMENT, divisionOf } from '../data/books';
import type { Appearance } from '../presets';
import { tap } from '../lib/haptics';

export const GROUP_MODES: { id: Appearance['bookGroups']; label: string }[] = [{ id: 'divisao', label: 'Divisões' }, { id: 'testamento', label: 'Testamentos' }, { id: 'ambos', label: 'Os dois' }, { id: 'az', label: 'A–Z' }];

/** Ordem alfabética sem contar o número ("1 Coríntios" fica no C). */
const AZ = BOOKS.map((_, i) => i).sort((a, b) => {
  const k = (i: number) => BOOKS[i].name.replace(/^(\d) (.*)$/, '$2 $1');
  return k(a).localeCompare(k(b), 'pt');
});

/** Os livros, agrupados e separados do jeito escolhido em Ajustes. `sample` mostra só um pedaço (prévia). */
export function BookGroups({ current, onPick, sample = false, onCurrentY }: { current?: number; onPick?: (i: number) => void; sample?: boolean; onCurrentY?: (y: number) => void /* altura do grupo do livro atual, para abrir já nele */ }) {
  const { state, theme } = useStore();
  const { bookGroups: mode, bookSep: sep, bookStyle, bookColor, groupColors } = state.settings;
  const all = mode === 'testamento' ? GROUPS_TESTAMENT : GROUPS_DIVISION;
  const [open, setOpen] = useState<string | null>(null); // null = o grupo do livro atual
  const cell = (i: number) => <BookCell key={i} idx={i} current={i === current} onPress={onPick ? () => onPick(i) : undefined} style={bookStyle} color={bookColor} colors={groupColors} />;
  const grid = (ids: number[], px = 13) => <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: px }}>{ids.map(cell)}</View>;

  if (mode === 'az') return <View style={{ paddingTop: 8 }}>{grid(sample ? AZ.slice(0, bookStyle === 'lista' ? 3 : 8) : AZ)}</View>;

  const groups: BookGroup[] = sample ? (mode === 'testamento' ? all : [all[4], all[5]]) : all;
  const openName = open ?? groups.find((g) => (current ?? groups[0].from) >= g.from && (current ?? groups[0].from) < g.to)?.name ?? groups[0].name;

  return (
    <View>
      {groups.map((g, gi) => {
        const col = groupColors && mode !== 'testamento' ? theme.cats[divisionOf(g.from)] : theme.ink2;
        const n = g.to - g.from;
        const ids = Array.from({ length: sample ? Math.min(n, bookStyle === 'grade' ? 4 : 2) : n }, (_, i) => g.from + i);
        const count = n === 1 ? '1 livro' : `${n} livros`;
        const label = (color = col) => <UIText size={12} weight="semi" color={color} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>{g.name}</UIText>;
        const big = mode === 'ambos' && (g.from === 0 || g.from === 39 || (sample && gi === 0)) && (
          <UIText size={18} weight="bold" style={{ paddingHorizontal: 20, paddingTop: gi ? 32 : 16, paddingBottom: 2, letterSpacing: -0.3 }}>{g.from < 39 ? 'Antigo Testamento' : 'Novo Testamento'}</UIText>
        );
        let body: React.ReactNode;
        if (sep === 'linha') body = (
          <View style={{ paddingTop: 20 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, paddingBottom: 8 }}>
              <View style={{ flex: 1, height: 1, backgroundColor: theme.line }} />{label()}<View style={{ flex: 1, height: 1, backgroundColor: theme.line }} />
            </View>
            {grid(ids)}
          </View>
        );
        else if (sep === 'faixa') body = (
          <View style={{ paddingTop: 16 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, height: 34, marginBottom: 6, backgroundColor: groupColors && mode !== 'testamento' ? mix(col, theme.bg, theme.dark ? 0.22 : 0.12) : theme.soft }}>
              {label()}<UIText size={12} color={theme.ink3}>{count}</UIText>
            </View>
            {grid(ids)}
          </View>
        );
        else if (sep === 'quadro') body = (
          <View style={{ marginHorizontal: 12, marginTop: 12, borderWidth: 1, borderColor: theme.line, borderRadius: Math.min(theme.r.md, 14), paddingTop: 12, paddingBottom: 6 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: 14, paddingBottom: 6 }}>{label()}<UIText size={12} color={theme.ink3}>{count}</UIText></View>
            {grid(ids, 4)}
          </View>
        );
        else if (sep === 'abre') {
          const on = openName === g.name;
          body = (
            <View>
              {!(mode === 'ambos' && big) && gi > 0 && <Hairline style={{ marginHorizontal: 20 }} />}
              <Touch onPress={() => { tap(); setOpen(on ? '' : g.name); }} accessibilityRole="button" accessibilityState={{ expanded: on }} accessibilityLabel={g.name}
                style={{ flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 20, minHeight: 56 }}>
                {groupColors && mode !== 'testamento' && <View style={{ width: 4, height: 24, borderRadius: 2, backgroundColor: col }} />}
                <View style={{ flex: 1 }}>
                  <UIText size={16} weight={on ? 'semi' : 'med'}>{g.name}</UIText>
                  {!on && <UIText size={12} color={theme.ink3} numberOfLines={1}>{n === 1 ? count : `${BOOKS[g.from].name} a ${BOOKS[g.to - 1].name} · ${count}`}</UIText>}
                </View>
                <View style={{ transform: [{ rotate: on ? '180deg' : '0deg' }] }}><Icon name="chevDown" size={18} color={theme.ink3} /></View>
              </Touch>
              {on && <View style={{ paddingBottom: 12 }}>{grid(ids)}</View>}
            </View>
          );
        } else body = <View><View style={{ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 6 }}>{label()}</View>{grid(ids)}</View>;
        const here = current !== undefined && current >= g.from && current < g.to;
        return <View key={g.name} onLayout={here && onCurrentY ? (e) => onCurrentY(e.nativeEvent.layout.y) : undefined}>{big}{body}</View>;
      })}
    </View>
  );
}
