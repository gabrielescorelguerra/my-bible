import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { Sheet, UIText, Hairline, IconButton } from './ui';
import { Icon } from './Icon';
import { useStore } from '../store';
import { BOOKS, DIVISION_COLORS, GROUPS_DIVISION, GROUPS_TESTAMENT, divisionOf } from '../data/books';
import { parseRef, refLabel } from '../data/bible';
import { VERSIONS } from '../data/versions';
import { READ_FONTS, FONT } from '../theme';
import { BookCell } from './BookCell';

/** Seletor de passagem: filtro por nome, livros agrupados (por testamento ou por divisão) e grade de capítulos. */
export function PassageSheet({ visible, onClose, book, chapter, onPick }: { visible: boolean; onClose: () => void; book: number; chapter: number; onPick: (b: number, c: number, v?: number) => void }) {
  const { theme, state, dispatch } = useStore();
  const [picked, setPicked] = useState<number | null>(null);
  const [q, setQ] = useState('');
  useEffect(() => { if (visible) { setPicked(null); setQ(''); } }, [visible]);
  const mode = state.settings.bookGroups;
  const groups = mode === 'divisao' ? GROUPS_DIVISION : GROUPS_TESTAMENT;
  const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const term = norm(q.trim());
  const direct = /\d/.test(q) && !/^\s*\d\s*[A-Za-zÀ-ÿ]*\s*$/.test(q) ? parseRef(q) : null; // "rom 8 28" abre direto
  const matches = term ? BOOKS.map((b, i) => ({ b, i })).filter(({ b }) => norm(b.name).includes(term) || norm(b.abbr).includes(term)) : [];

  const colorsOn = state.settings.groupColors;
  const divColor = (b: number) => { const c = DIVISION_COLORS[divisionOf(b)]; return theme.dark ? c[1] : c[0]; };
  const bst = state.settings.bookStyle, bcol = state.settings.bookColor;
  const bookRow = (idx: number, wide = false) => (
    <BookCell key={idx} idx={idx} current={idx === book} onPress={() => setPicked(idx)} style={wide ? 'lista' : bst} color={bcol} colors={colorsOn} />
  );
  return (
    <Sheet visible={visible} onClose={onClose} maxHeight={0.86} fill>
      {picked === null ? (
        <>
          <View style={{ paddingHorizontal: 20, paddingBottom: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderBottomColor: theme.line }}>
              <Icon name="search" size={18} color={theme.ink3} />
              <TextInput value={q} onChangeText={setQ} placeholder="Livro ou referência (rom, rm 8:28)" placeholderTextColor={theme.ink3}
                style={{ flex: 1, fontFamily: FONT.sans, fontSize: 15, color: theme.ink, height: 44 }} />
              {q ? <Pressable onPress={() => setQ('')} hitSlop={10}><Icon name="close" size={18} color={theme.ink3} /></Pressable> : null}
            </View>
            {!term && (
              <View style={{ flexDirection: 'row', gap: 18, paddingTop: 12 }}>
                {([['divisao', 'Por divisão'], ['testamento', 'Por testamento']] as const).map(([id, label]) => (
                  <Pressable key={id} onPress={() => dispatch({ type: 'settings', patch: { bookGroups: id } })} hitSlop={8}>
                    <UIText size={13} weight={mode === id ? 'semi' : 'med'} color={mode === id ? theme.ink : theme.ink3}
                      style={{ paddingBottom: 3, borderBottomWidth: 2, borderBottomColor: mode === id ? theme.accent : 'transparent' }}>{label}</UIText>
                  </Pressable>
                ))}
              </View>
            )}
          </View>
          <ScrollView keyboardShouldPersistTaps="handled">
            {term ? (
              <View style={{ paddingHorizontal: 12, paddingTop: 6 }}>
                {direct && (
                  <Pressable onPress={() => { onPick(direct.book, direct.chapter, direct.verse); onClose(); }} style={{ minHeight: 56, paddingHorizontal: 12, justifyContent: 'center' }}>
                    <UIText size={12} color={theme.ink3}>Ir para</UIText>
                    <UIText size={17} weight="semi" color={theme.accent}>{refLabel(direct.book, direct.chapter, direct.verse)}</UIText>
                  </Pressable>
                )}
                {direct ? null : matches.length ? matches.map(({ i }) => bookRow(i, true)) : <UIText color={theme.ink3} style={{ padding: 12 }}>Nenhum livro encontrado.</UIText>}
              </View>
            ) : groups.map((g) => (
              <View key={g.name}>
                <UIText size={12} weight="semi" color={colorsOn && mode === 'divisao' ? divColor(g.from) : theme.ink3} style={{ letterSpacing: 1, textTransform: 'uppercase', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 6 }}>{g.name}</UIText>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12 }}>
                  {Array.from({ length: g.to - g.from }, (_, i) => bookRow(g.from + i))}
                </View>
              </View>
            ))}
            <View style={{ height: 8 }} />
          </ScrollView>
        </>
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 8, paddingRight: 20 }}>
            <IconButton label="Voltar aos livros" onPress={() => setPicked(null)}><Icon name="back" color={theme.ink2} /></IconButton>
            <UIText size={18} weight="semi">{BOOKS[picked].name}</UIText>
          </View>
          <Hairline />
          <ScrollView contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', padding: 12 }}>
            {Array.from({ length: BOOKS[picked].chapters }, (_, i) => i + 1).map((c) => {
              const on = picked === book && c === chapter;
              return (
                <Pressable key={c} onPress={() => { onPick(picked, c); onClose(); }} style={{ width: `${100 / 6}%`, height: 52, alignItems: 'center', justifyContent: 'center' }}>
                  <UIText size={17} weight={on ? 'semi' : 'regular'} color={on ? theme.accent : theme.ink}>{c}</UIText>
                </Pressable>
              );
            })}
          </ScrollView>
        </>
      )}
    </Sheet>
  );
}

export function VersionSheet({ visible, onClose, current, onPick, title = 'Versão' }: { visible: boolean; onClose: () => void; current: string; onPick: (id: string) => void; title?: string }) {
  const { theme } = useStore();
  return (
    <Sheet visible={visible} onClose={onClose} maxHeight={0.6}>
      <UIText size={12} weight="semi" color={theme.ink3} style={{ letterSpacing: 1, textTransform: 'uppercase', paddingHorizontal: 20, paddingVertical: 10 }}>{title}</UIText>
      {VERSIONS.map((v) => (
        <View key={v.id}>
          <Hairline />
          <Pressable onPress={() => { onPick(v.id); onClose(); }} style={{ paddingHorizontal: 20, minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <UIText weight="bold" size={13} color={theme.ink2} style={{ width: 40, letterSpacing: 0.5 }}>{v.code}</UIText>
            <UIText size={16} style={{ flex: 1 }}>{v.name}</UIText>
            {v.id === current && <Icon name="check" color={theme.accent} size={20} />}
          </Pressable>
        </View>
      ))}
    </Sheet>
  );
}

/** Edição de comentário de versículo. */
export function CommentSheet({ visible, onClose, refText, initial, onSave }: { visible: boolean; onClose: () => void; refText: string; initial: string; onSave: (t: string) => void }) {
  const { theme } = useStore();
  const [text, setText] = useState(initial);
  useEffect(() => { if (visible) setText(initial); }, [visible, initial]);
  return (
    <Sheet visible={visible} onClose={onClose} maxHeight={0.7}>
      <View style={{ paddingHorizontal: 20, paddingTop: 6 }}>
        <UIText size={12} weight="semi" color={theme.ink3} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>Comentário · {refText}</UIText>
        <TextInput value={text} onChangeText={setText} multiline autoFocus placeholder="Escreva seu comentário…" placeholderTextColor={theme.ink3}
          style={{ fontFamily: FONT.sans, fontSize: 16, lineHeight: 24, color: theme.ink, minHeight: 110, maxHeight: 220, paddingVertical: 12, textAlignVertical: 'top' }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 6 }}>
          {initial ? (
            <Pressable onPress={() => { onSave(''); onClose(); }} hitSlop={8} style={{ minHeight: 44, justifyContent: 'center' }}><UIText color={theme.ink2} weight="med" size={14}>Remover</UIText></Pressable>
          ) : <View />}
          <Pressable onPress={() => { onSave(text); onClose(); }} hitSlop={8} style={{ minHeight: 44, justifyContent: 'center' }}><UIText color={theme.accent} weight="semi" size={15}>Salvar</UIText></Pressable>
        </View>
      </View>
    </Sheet>
  );
}
