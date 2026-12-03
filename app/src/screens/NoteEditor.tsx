import React, { useEffect, useRef, useState } from 'react';
import { Alert, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { IconButton, UIText } from '../components/ui';
import { Icon } from '../components/Icon';
import { refLabel, Ref } from '../data/bible';
import { versionById } from '../data/versions';
import { renderLinked } from '../lib/linked';
import { noteQuote, fmtDate } from './Notes';
import { FONT, READ_FONTS } from '../theme';

export function NoteEditor({ id, onBack, onOpenRef, onOpenPassage }: { id: string; onBack: () => void; onOpenRef: (r: Ref) => void; onOpenPassage: (r: Ref) => void }) {
  const { state, dispatch, theme } = useStore();
  const insets = useSafeAreaInsets();
  const note = state.notes.find((n) => n.id === id);
  const rf = READ_FONTS[state.settings.readFont];
  const [text, setText] = useState(note?.text ?? '');
  const [editing, setEditing] = useState(!note?.text);
  const textRef = useRef(text);
  textRef.current = text;

  // salva ao sair; nota vazia é descartada
  useEffect(() => () => {
    const t = textRef.current.trim();
    const n = state.notes.find((x) => x.id === id);
    if (!n) return;
    if (!t) dispatch({ type: 'noteDelete', id });
    else if (t !== n.text) dispatch({ type: 'noteSave', note: { ...n, text: t, updated: Date.now() } });
  }, []);

  if (!note) return null;
  const linkStyle = { color: theme.accent, fontFamily: FONT.sansSemi, textDecorationLine: 'underline' as const };
  const confirmDelete = () => Alert.alert('Excluir nota?', 'Esta ação não pode ser desfeita.', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Excluir', style: 'destructive', onPress: () => { setText(''); textRef.current = ''; dispatch({ type: 'noteDelete', id }); onBack(); } },
  ]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <View style={{ paddingTop: insets.top, height: 52 + insets.top, flexDirection: 'row', alignItems: 'center', paddingLeft: 4, paddingRight: 8 }}>
        <Pressable onPress={onBack} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingRight: 8 }} accessibilityLabel="Voltar para notas">
          <Icon name="back" color={theme.ink2} /><UIText color={theme.ink2} weight="med" size={15}>Notas</UIText>
        </Pressable>
        <View style={{ flex: 1 }} />
        {editing && text.trim() ? (
          <Pressable onPress={() => setEditing(false)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 }}><UIText color={theme.accent} weight="semi">Concluir</UIText></Pressable>
        ) : null}
        <IconButton label="Abrir passagem" onPress={() => onOpenPassage({ book: note.book, chapter: note.chapter, verse: note.v1 })}><Icon name="open" color={theme.ink2} size={22} /></IconButton>
        <IconButton label="Excluir nota" onPress={confirmDelete}><Icon name="trash" color={theme.ink2} size={22} /></IconButton>
      </View>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 60 }}>
        <View style={{ marginHorizontal: 24, marginTop: 8, paddingLeft: 12, borderLeftWidth: 2, borderLeftColor: theme.line }}>
          <UIText size={11.5} weight="semi" color={theme.ink3} style={{ letterSpacing: 0.7, textTransform: 'uppercase', marginBottom: 4 }}>
            {refLabel(note.book, note.chapter, note.v1, note.v2)} · {versionById(state.settings.version).code}
          </UIText>
          <Text style={{ fontFamily: rf.regular, fontSize: 13.5, lineHeight: 20, color: theme.ink3 }} numberOfLines={5}>{noteQuote(note, state.settings.version)}</Text>
        </View>
        <View style={{ paddingHorizontal: 24, paddingTop: 24 }}>
          {editing ? (
            <TextInput autoFocus value={text} onChangeText={setText} multiline placeholder="Escreva sua nota…" placeholderTextColor={theme.ink3}
              style={{ fontFamily: rf.regular, fontSize: 19, lineHeight: 31, color: theme.ink, padding: 0, textAlignVertical: 'top', minHeight: 200 }} />
          ) : (
            <Pressable onPress={() => setEditing(true)}>
              <Text style={{ fontFamily: rf.regular, fontSize: 19, lineHeight: 31, color: theme.ink }}>{renderLinked(text, onOpenRef, linkStyle)}</Text>
            </Pressable>
          )}
          <UIText size={12} color={theme.ink3} style={{ marginTop: 22 }}>{fmtDate(note.created)}{note.updated !== note.created ? ` · editada ${fmtDate(note.updated)}` : ''}</UIText>
        </View>
      </ScrollView>
    </View>
  );
}
