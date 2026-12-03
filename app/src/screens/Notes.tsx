import React, { useMemo, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Note, useStore } from '../store';
import { IconButton, UIText, Hairline } from '../components/ui';
import { Icon } from '../components/Icon';
import { BOOKS } from '../data/books';
import { loadChapter, refLabel } from '../data/bible';
import { FONT, READ_FONTS } from '../theme';

export const fmtDate = (t: number) => {
  const d = new Date(t);
  const m = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'][d.getMonth()];
  return `${d.getDate()} ${m}`;
};

export const noteQuote = (n: Note, version: string) => {
  const vs = loadChapter(version, n.book, n.chapter);
  if (!n.v1) return vs[0] ?? '';
  const out: string[] = [];
  for (let v = n.v1; v <= (n.v2 ?? n.v1); v++) if (vs[v - 1]) out.push(vs[v - 1]);
  return out.join(' ');
};

export function NotesScreen({ onOpen, onNew }: { onOpen: (id: string) => void; onNew: () => void }) {
  const { state, theme } = useStore();
  const insets = useSafeAreaInsets();
  const rf = READ_FONTS[state.settings.readFont];
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState('');
  const groups = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = state.notes.filter((n) => !term || n.text.toLowerCase().includes(term) || refLabel(n.book, n.chapter, n.v1, n.v2).toLowerCase().includes(term));
    const byBook = new Map<number, Note[]>();
    list.forEach((n) => byBook.set(n.book, [...(byBook.get(n.book) ?? []), n]));
    return [...byBook.entries()].sort((a, b) => a[0] - b[0]).map(([b, ns]) => [b, ns.sort((x, y) => y.updated - x.updated)] as const);
  }, [state.notes, q]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <View style={{ paddingTop: insets.top, height: 52 + insets.top, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 8, paddingLeft: 20 }}>
        {searching ? (
          <TextInput autoFocus value={q} onChangeText={setQ} placeholder="Buscar nas notas" placeholderTextColor={theme.ink3} style={{ flex: 1, fontFamily: FONT.sans, fontSize: 16, color: theme.ink, height: 44 }} />
        ) : null}
        <IconButton label="Buscar notas" onPress={() => { setSearching((s) => !s); setQ(''); }}><Icon name={searching ? 'close' : 'search'} color={theme.ink2} /></IconButton>
        <IconButton label="Nova nota" onPress={onNew}><Icon name="plus" color={theme.accent} /></IconButton>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <UIText size={30} weight="bold" style={{ paddingHorizontal: 20, paddingBottom: 6, letterSpacing: -0.6 }}>Notas</UIText>
        {!groups.length && (
          <UIText color={theme.ink3} size={15} style={{ paddingHorizontal: 20, paddingTop: 24, lineHeight: 22 }}>
            {state.notes.length ? 'Nenhuma nota corresponde à busca.' : 'Nenhuma nota ainda. Toque em + para anotar sobre o capítulo que você está lendo.'}
          </UIText>
        )}
        {groups.map(([b, ns]) => (
          <View key={b}>
            <UIText size={12} weight="semi" color={theme.ink3} style={{ letterSpacing: 1, textTransform: 'uppercase', paddingHorizontal: 20, paddingTop: 18, paddingBottom: 6 }}>{BOOKS[b].name}</UIText>
            {ns.map((n) => (
              <View key={n.id}>
                <Hairline />
                <Pressable onPress={() => onOpen(n.id)} style={({ pressed }) => ({ paddingHorizontal: 20, paddingTop: 16, paddingBottom: 15, opacity: pressed ? 0.6 : 1 })}>
                  <UIText numberOfLines={3} style={{ fontFamily: rf.regular, fontSize: 17, lineHeight: 25 }}>{n.text || 'Nota vazia'}</UIText>
                  <UIText numberOfLines={1} size={12} color={theme.ink3} style={{ marginTop: 8 }}>
                    <UIText size={12} weight="med" color={theme.ink2}>{refLabel(n.book, n.chapter, n.v1, n.v2)}</UIText> · {fmtDate(n.updated)} · {noteQuote(n, state.settings.version)}
                  </UIText>
                </Pressable>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>
    </View>
  );
}
