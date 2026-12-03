import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { Sheet, UIText, Hairline, IconButton } from './ui';
import { Icon } from './Icon';
import { useStore } from '../store';
import { BOOKS, OT_COUNT } from '../data/books';
import { VERSIONS } from '../data/versions';
import { READ_FONTS, FONT } from '../theme';

/** Seletor de passagem: livros (AT/NT) e depois grade de capítulos. */
export function PassageSheet({ visible, onClose, book, chapter, onPick }: { visible: boolean; onClose: () => void; book: number; chapter: number; onPick: (b: number, c: number) => void }) {
  const { theme } = useStore();
  const [picked, setPicked] = useState<number | null>(null);
  useEffect(() => { if (visible) setPicked(null); }, [visible]);
  const group = (title: string, from: number, to: number) => (
    <View key={title}>
      <UIText size={12} weight="semi" color={theme.ink3} style={{ letterSpacing: 1, textTransform: 'uppercase', paddingHorizontal: 20, paddingTop: 16, paddingBottom: 6 }}>{title}</UIText>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 12 }}>
        {BOOKS.slice(from, to).map((b, i) => {
          const idx = from + i;
          return (
            <Pressable key={idx} onPress={() => setPicked(idx)} style={{ width: '50%', paddingVertical: 11, paddingHorizontal: 8 }}>
              <UIText size={16} weight={idx === book ? 'semi' : 'regular'} color={idx === book ? theme.accent : theme.ink}>{b.name}</UIText>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
  return (
    <Sheet visible={visible} onClose={onClose} maxHeight={0.82}>
      {picked === null ? (
        <ScrollView>{group('Antigo Testamento', 0, OT_COUNT)}{group('Novo Testamento', OT_COUNT, 66)}<View style={{ height: 8 }} /></ScrollView>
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
