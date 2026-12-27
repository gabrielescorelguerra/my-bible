import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { Sheet, UIText, Hairline, IconButton, Segmented } from './ui';
import { Icon } from './Icon';
import { useStore } from '../store';
import { BOOKS } from '../data/books';
import { loadChapter, parseRef, refLabel } from '../data/bible';
import { VERSIONS } from '../data/versions';
import { READ_FONTS, FONT } from '../theme';
import { BookCell } from './BookCell';
import { BookGroups, GROUP_MODES } from './BookGroups';

/** Seletor de passagem em passos: livro, capítulo e (se ligado em Ajustes) versículo, que abre já centralizado. */
export function PassageSheet({ visible, onClose, book, chapter, onPick }: { visible: boolean; onClose: () => void; book: number; chapter: number; onPick: (b: number, c: number, v?: number) => void }) {
  const { theme, state, dispatch, tab } = useStore();
  const [picked, setPicked] = useState<number | null>(null);
  const [ch, setCh] = useState<number | null>(null);
  const [q, setQ] = useState('');
  useEffect(() => { if (visible) { setPicked(null); setCh(null); setQ(''); } }, [visible]);
  const s = state.settings;
  const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const term = norm(q.trim());
  const direct = /\d/.test(q) && !/^\s*\d\s*[A-Za-zÀ-ÿ]*\s*$/.test(q) ? parseRef(q) : null; // "rom 8 28" abre direto
  const matches = term ? BOOKS.map((b, i) => ({ b, i })).filter(({ b }) => norm(b.name).includes(term) || norm(b.abbr).includes(term)) : [];

  const done = (b: number, c: number, v?: number) => { onPick(b, c, v); onClose(); };
  const pickBook = (i: number) => { setPicked(i); setCh(BOOKS[i].chapters === 1 && s.versePick ? 1 : null); };
  const pickCh = (b: number, c: number) => (s.versePick ? setCh(c) : done(b, c));
  const back = () => { if (ch !== null && picked !== null && BOOKS[picked].chapters > 1) setCh(null); else { setCh(null); setPicked(null); } };
  const total = picked !== null && ch !== null ? loadChapter(tab.version, picked, ch).length : 0;

  const numbers = (n: number, cur: number | null, onTap: (i: number) => void, label: string) => (
    <ScrollView key={label} contentContainerStyle={{ flexDirection: 'row', flexWrap: 'wrap', padding: 12, paddingBottom: 24 }}>
      {Array.from({ length: n }, (_, i) => i + 1).map((i) => {
        const on = i === cur;
        return (
          <Pressable key={i} onPress={() => onTap(i)} accessibilityLabel={`${label} ${i}`} style={({ pressed }) => ({ width: `${100 / 6}%`, height: 52, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 })}>
            <View style={{ minWidth: 40, height: 40, paddingHorizontal: 4, borderRadius: Math.min(theme.r.md, 20), alignItems: 'center', justifyContent: 'center', backgroundColor: on ? theme.soft : 'transparent' }}>
              <UIText size={17} weight={on ? 'semi' : 'regular'} color={on ? theme.accent : theme.ink}>{i}</UIText>
            </View>
          </Pressable>
        );
      })}
    </ScrollView>
  );

  return (
    <Sheet visible={visible} onClose={onClose} onBack={picked !== null ? back : undefined} maxHeight={0.86} fill>
      {picked === null ? (
        <>
          <View style={{ paddingHorizontal: 20, paddingBottom: 6 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, borderBottomWidth: 1, borderBottomColor: theme.line }}>
              <Icon name="search" size={18} color={theme.ink3} />
              <TextInput value={q} onChangeText={setQ} placeholder="Livro ou referência (rom, rm 8:28)" placeholderTextColor={theme.ink3}
                style={{ flex: 1, fontFamily: FONT.sans, fontSize: 15, color: theme.ink, height: 44 }} />
              {q ? <Pressable onPress={() => setQ('')} hitSlop={10} accessibilityLabel="Limpar"><Icon name="close" size={18} color={theme.ink3} /></Pressable> : null}
            </View>
            {!term && (
              <View style={{ paddingTop: 12, alignItems: 'flex-start' }}>
                <Segmented value={s.bookGroups} onChange={(v) => dispatch({ type: 'settings', patch: { bookGroups: v } })} options={GROUP_MODES} />
              </View>
            )}
          </View>
          <ScrollView keyboardShouldPersistTaps="handled">
            {term ? (
              <View style={{ paddingHorizontal: 12, paddingTop: 6 }}>
                {direct && (
                  <Pressable onPress={() => done(direct.book, direct.chapter, direct.verse)} style={{ minHeight: 56, paddingHorizontal: 12, justifyContent: 'center' }}>
                    <UIText size={12} color={theme.ink3}>Ir para</UIText>
                    <UIText size={17} weight="semi" color={theme.accent}>{refLabel(direct.book, direct.chapter, direct.verse)}</UIText>
                  </Pressable>
                )}
                {direct ? null : matches.length ? matches.map(({ i }) => <BookCell key={i} idx={i} current={i === book} onPress={() => pickBook(i)} style="lista" color={s.bookColor} colors={s.groupColors} />)
                  : <UIText color={theme.ink3} style={{ padding: 12 }}>Nenhum livro encontrado.</UIText>}
              </View>
            ) : (
              <>
                {s.versePick && (
                  <Pressable onPress={() => { setPicked(book); setCh(chapter); }} accessibilityLabel="Escolher versículo deste capítulo" style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, minHeight: 48, opacity: pressed ? 0.6 : 1 })}>
                    <UIText size={14} color={theme.ink2}>Ir a um versículo de <UIText size={14} weight="semi" color={theme.accent}>{refLabel(book, chapter)}</UIText></UIText>
                    <Icon name="chevR" size={18} color={theme.ink3} />
                  </Pressable>
                )}
                <BookGroups current={book} onPick={pickBook} />
              </>
            )}
            <View style={{ height: 20 }} />
          </ScrollView>
        </>
      ) : (
        <>
          <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 8, paddingRight: 20, minHeight: 48 }}>
            <IconButton label={ch !== null && BOOKS[picked].chapters > 1 ? 'Voltar aos capítulos' : 'Voltar aos livros'} onPress={back}><Icon name="back" color={theme.ink2} /></IconButton>
            <View style={{ flex: 1 }}>
              <UIText size={18} weight="semi" numberOfLines={1}>{BOOKS[picked].name}{ch !== null ? ` ${ch}` : ''}</UIText>
              <UIText size={12} color={theme.ink3}>{ch !== null ? 'Escolha o versículo' : 'Escolha o capítulo'}</UIText>
            </View>
            {ch !== null && (
              <Pressable onPress={() => done(picked, ch)} hitSlop={8} style={({ pressed }) => ({ minHeight: 44, justifyContent: 'center', opacity: pressed ? 0.6 : 1 })}>
                <UIText size={14} weight="semi" color={theme.accent}>Ler do começo</UIText>
              </Pressable>
            )}
          </View>
          <Hairline style={{ marginTop: 6 }} />
          {ch === null
            ? numbers(BOOKS[picked].chapters, picked === book ? chapter : null, (c) => pickCh(picked, c), 'Capítulo')
            : numbers(total, null, (v) => done(picked, ch, v), 'Versículo')}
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
