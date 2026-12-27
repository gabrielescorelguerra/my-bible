import React, { useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Note, useStore } from '../store';
import { IconButton, UIText, Hairline } from '../components/ui';
import { Icon } from '../components/Icon';
import { BOOKS } from '../data/books';
import { loadChapter, refLabel } from '../data/bible';
import { FONT, READ_FONTS, hlBg } from '../theme';
import { Segmented } from '../components/ui';
import type { Ref } from '../data/bible';
import { Snake } from '../geg/ui';
import { onNotesMode, takeNotesMode } from '../lib/focus';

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

export function NotesScreen({ onOpen, onNew, onGo }: { onOpen: (id: string) => void; onNew: () => void; onGo: (r: Ref) => void }) {
  const { state, theme, dispatch } = useStore();
  const insets = useSafeAreaInsets();
  const rf = READ_FONTS[state.settings.readFont];
  const [searching, setSearching] = useState(false);
  const [q, setQ] = useState('');
  const [mode, setMode] = useState<'notas' | 'grifos' | 'salvos'>('notas');
  useEffect(() => { const m = takeNotesMode(); if (m === 'salvos') setMode('salvos'); return onNotesMode((x) => { if (x === 'salvos') setMode('salvos'); }); }, []);
  const salvos = useMemo(() => Object.entries(state.saved).map(([k, at]) => { const [b, c, v] = k.split(':').map(Number); return { key: k, at, book: b, chapter: c, verse: v }; }).sort((x, y) => y.at - x.at), [state.saved]);
  const [cat, setCat] = useState<number | null>(null);
  const groups = useMemo(() => {
    const term = q.trim().toLowerCase();
    const list = state.notes.filter((n) => !term || n.text.toLowerCase().includes(term) || refLabel(n.book, n.chapter, n.v1, n.v2).toLowerCase().includes(term));
    const byBook = new Map<number, Note[]>();
    list.forEach((n) => byBook.set(n.book, [...(byBook.get(n.book) ?? []), n]));
    return [...byBook.entries()].sort((a, b) => a[0] - b[0]).map(([b, ns]) => [b, ns.sort((x, y) => y.updated - x.updated)] as const);
  }, [state.notes, q]);

  const grifos = useMemo(() => {
    const out: { idx: number; book: number; chapter: number; verse: number }[] = [];
    Object.entries(state.highlights).forEach(([k, idx]) => { const [b, c, v] = k.split(':').map(Number); out.push({ idx, book: b, chapter: c, verse: v }); });
    return out.sort((x, y) => x.book - y.book || x.chapter - y.chapter || x.verse - y.verse);
  }, [state.highlights]);
  const counts = state.hlPalette.map((_, i) => grifos.filter((g) => g.idx === i).length);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <Snake height={insets.top + 118} />
      <View style={{ paddingTop: insets.top, height: 52 + insets.top, flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', paddingRight: 8, paddingLeft: 20 }}>
        {searching ? (
          <TextInput autoFocus value={q} onChangeText={setQ} placeholder="Buscar nas notas" placeholderTextColor={theme.ink3} style={{ flex: 1, fontFamily: FONT.sans, fontSize: 16, color: theme.ink, height: 44 }} />
        ) : null}
        <IconButton label="Buscar notas" onPress={() => { setSearching((s) => !s); setQ(''); }}><Icon name={searching ? 'close' : 'search'} color={theme.ink2} /></IconButton>
        <IconButton label="Nova nota" onPress={onNew}><Icon name="plus" color={theme.accent} /></IconButton>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        <UIText size={30} weight="bold" style={{ paddingHorizontal: 20, paddingBottom: 10, letterSpacing: -0.6 }}>{mode === 'notas' ? 'Notas' : mode === 'grifos' ? 'Grifos' : 'Salvos'}</UIText>
        <View style={{ paddingHorizontal: 20, paddingBottom: 4, alignItems: 'flex-start' }}>
          <Segmented value={mode} onChange={setMode} options={[{ id: 'notas', label: 'Notas' }, { id: 'grifos', label: 'Grifos' }, { id: 'salvos', label: 'Salvos' }]} />
        </View>
        {mode === 'grifos' && (
          <View>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingVertical: 12 }}>
              {[null, ...state.hlPalette.map((_, i) => i)].map((i) => {
                const on = cat === i;
                const c = i === null ? null : state.hlPalette[i];
                return (
                  <Pressable key={String(i)} onPress={() => setCat(i)} style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 36, paddingHorizontal: 12, borderRadius: 18, borderWidth: on ? 2 : 1, borderColor: on ? theme.accent : theme.line }}>
                    {c && <View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: hlBg(c.color, theme) }} />}
                    <UIText size={13} weight={on ? 'semi' : 'med'} color={on ? theme.ink : theme.ink2}>{c ? `${c.name || 'Sem nome'} · ${counts[i!]}` : `Todos · ${grifos.length}`}</UIText>
                  </Pressable>
                );
              })}
            </ScrollView>
            {grifos.filter((g) => cat === null || g.idx === cat).map((g) => {
              const c = state.hlPalette[g.idx];
              const text = loadChapter(state.settings.version, g.book, g.chapter)[g.verse - 1] ?? '';
              return (
                <View key={`${g.book}:${g.chapter}:${g.verse}`}>
                  <Hairline />
                  <Pressable onPress={() => onGo({ book: g.book, chapter: g.chapter, verse: g.verse })} style={({ pressed }) => ({ paddingHorizontal: 20, paddingVertical: 14, opacity: pressed ? 0.6 : 1 })}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: hlBg(c?.color, theme) }} />
                      <UIText size={12} weight="semi" color={theme.ink2}>{refLabel(g.book, g.chapter, g.verse)}</UIText>
                      <UIText size={12} color={theme.ink3}>{c?.name}</UIText>
                    </View>
                    <Text numberOfLines={3} style={{ fontFamily: rf.regular, fontSize: 16, lineHeight: 24, color: theme.ink, backgroundColor: hlBg(c?.color, theme) }}>{text}</Text>
                  </Pressable>
                </View>
              );
            })}
            {!grifos.filter((g) => cat === null || g.idx === cat).length && (
              <UIText color={theme.ink3} size={15} style={{ paddingHorizontal: 20, paddingTop: 12, lineHeight: 22 }}>Nenhum versículo grifado aqui ainda. Selecione um versículo na leitura e escolha uma cor.</UIText>
            )}
          </View>
        )}
        {mode === 'salvos' && (
          <View>
            {salvos.map((g) => {
              const text = loadChapter(state.settings.version, g.book, g.chapter)[g.verse - 1] ?? '';
              return (
                <View key={g.key}>
                  <Hairline />
                  <View style={{ flexDirection: 'row', alignItems: 'flex-start' }}>
                    <Pressable onPress={() => onGo({ book: g.book, chapter: g.chapter, verse: g.verse })} style={({ pressed }) => ({ flex: 1, paddingLeft: 20, paddingVertical: 14, opacity: pressed ? 0.6 : 1 })}>
                      <UIText size={12} weight="semi" color={theme.accent} style={{ marginBottom: 6 }}>{refLabel(g.book, g.chapter, g.verse)} · {fmtDate(g.at)}</UIText>
                      <Text numberOfLines={4} style={{ fontFamily: rf.regular, fontSize: 16, lineHeight: 24, color: theme.ink }}>{text}</Text>
                    </Pressable>
                    <Pressable onPress={() => dispatch({ type: 'saveVerses', keys: [g.key], on: false })} accessibilityLabel={`Remover ${refLabel(g.book, g.chapter, g.verse)} dos salvos`} style={{ width: 48, height: 48, alignItems: 'center', justifyContent: 'center' }}>
                      <Icon name="bookmark" size={20} color={theme.accent} active />
                    </Pressable>
                  </View>
                </View>
              );
            })}
            {!salvos.length && <UIText color={theme.ink3} size={15} style={{ paddingHorizontal: 20, paddingTop: 12, lineHeight: 22 }}>Nenhum versículo salvo. Selecione um versículo na leitura e toque em Salvar.</UIText>}
          </View>
        )}
        {mode === 'notas' && !groups.length && (
          <UIText color={theme.ink3} size={15} style={{ paddingHorizontal: 20, paddingTop: 24, lineHeight: 22 }}>
            {state.notes.length ? 'Nenhuma nota corresponde à busca.' : 'Nenhuma nota ainda. Toque em + para anotar sobre o capítulo que você está lendo.'}
          </UIText>
        )}
        {mode === 'notas' && groups.map(([b, ns]) => (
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
