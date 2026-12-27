import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Touch } from '../components/Touch';
import { useStore } from '../store';
import { IconButton, Sheet, UIText, Hairline } from '../components/ui';
import { Icon } from '../components/Icon';
import { refLabel, Ref } from '../data/bible';
import { versionById } from '../data/versions';
import { renderLinked } from '../lib/linked';
import { noteQuote, fmtDate } from './Notes';
import { FONT, READ_FONTS } from '../theme';
import { EASE_OUT, dur } from '../lib/anim';

export function NoteEditor({ id, onBack, onOpenRef, onOpenPassage }: { id: string; onBack: () => void; onOpenRef: (r: Ref) => void; onOpenPassage: (r: Ref) => void }) {
  const { state, dispatch, theme } = useStore();
  const insets = useSafeAreaInsets();
  const note = state.notes.find((n) => n.id === id);
  const rf = READ_FONTS[state.settings.readFont];
  const [text, setText] = useState(note?.text ?? '');
  const [editing, setEditing] = useState(!note?.text);
  const [quoteOpen, setQuoteOpen] = useState(false);
  const [menu, setMenu] = useState(false);
  const gone = useRef(false);
  const textRef = useRef(text);
  textRef.current = text;
  const chev = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(chev, { toValue: quoteOpen ? 1 : 0, duration: dur(200), easing: EASE_OUT, useNativeDriver: true }).start(); }, [quoteOpen]);

  // salva ao sair; nota vazia é descartada
  useEffect(() => () => {
    if (gone.current) return;
    const t = textRef.current.trim();
    const n = state.notes.find((x) => x.id === id);
    if (!n) return;
    if (!t) dispatch({ type: 'noteDelete', id, silent: !n.text });
    else if (t !== n.text) dispatch({ type: 'noteSave', note: { ...n, text: t, updated: Date.now() } });
  }, []);

  // salva enquanto escreve (o sistema pode fechar o app no meio)
  useEffect(() => {
    if (!note || !text.trim() || text.trim() === note.text) return;
    const h = setTimeout(() => dispatch({ type: 'noteSave', note: { ...note, text: text.trim(), updated: Date.now() } }), 700);
    return () => clearTimeout(h);
  }, [text]);

  if (!note) return null;
  const linkStyle = { color: theme.accent, fontFamily: FONT.sansSemi, textDecorationLine: 'underline' as const };
  const passage: Ref = { book: note.book, chapter: note.chapter, verse: note.v1 };
  const remove = () => { gone.current = true; dispatch({ type: 'noteDelete', id }); onBack(); }; // dá para desfazer no aviso
  const bodyStyle = { fontFamily: rf.regular, fontSize: 20, lineHeight: 33, color: theme.ink };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <View style={{ paddingTop: insets.top, height: 52 + insets.top, flexDirection: 'row', alignItems: 'center', paddingLeft: 4, paddingRight: 8 }}>
        <Touch onPress={onBack} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 44, paddingRight: 8 }} accessibilityLabel="Voltar para notas">
          <Icon name="back" color={theme.ink2} /><UIText color={theme.ink2} weight="med" size={15}>Notas</UIText>
        </Touch>
        <View style={{ flex: 1 }} />
        {editing && text.trim() ? (
          <Touch onPress={() => setEditing(false)} style={{ minHeight: 44, justifyContent: 'center', paddingHorizontal: 10 }}><UIText color={theme.accent} weight="semi">Concluir</UIText></Touch>
        ) : null}
        <IconButton label="Mais opções" onPress={() => setMenu(true)}><Icon name="more" color={theme.ink2} /></IconButton>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: 80 }}>
        <Touch onPress={() => setQuoteOpen((o) => !o)} accessibilityLabel={quoteOpen ? 'Recolher passagem' : 'Mostrar passagem completa'}
          style={{ marginHorizontal: 24, marginTop: 4, paddingVertical: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <UIText size={12} weight="semi" color={theme.ink2} style={{ letterSpacing: 0.6, textTransform: 'uppercase' }}>
              {refLabel(note.book, note.chapter, note.v1, note.v2)} · {versionById(state.settings.version).code}
            </UIText>
            <Animated.View style={{ transform: [{ rotate: chev.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '180deg'] }) }] }}>
              <Icon name="chevDown" size={14} color={theme.ink3} strokeWidth={2} />
            </Animated.View>
          </View>
          <Text numberOfLines={quoteOpen ? undefined : 1} style={{ fontFamily: rf.regular, fontSize: 14, lineHeight: 21, color: theme.ink3, marginTop: 5 }}>
            {noteQuote(note, state.settings.version)}
          </Text>
        </Touch>
        <Hairline style={{ marginHorizontal: 24 }} />

        <View style={{ paddingHorizontal: 24, paddingTop: 22 }}>
          {editing ? (
            <TextInput autoFocus value={text} onChangeText={setText} multiline scrollEnabled={false} placeholder="Escreva sua nota…" placeholderTextColor={theme.ink3}
              style={[bodyStyle, { padding: 0, textAlignVertical: 'top', minHeight: 320 }]} />
          ) : (
            <Pressable onPress={() => setEditing(true)} style={{ minHeight: 320 }}>
              <Text style={bodyStyle}>{renderLinked(text, onOpenRef, linkStyle)}</Text>
            </Pressable>
          )}
        </View>
      </ScrollView>

      <View pointerEvents="none" style={{ position: 'absolute', left: 24, right: 24, bottom: insets.bottom + 10 }}>
        <UIText size={12} color={theme.ink3}>{fmtDate(note.created)}{note.updated !== note.created ? ` · editada ${fmtDate(note.updated)}` : ''}</UIText>
      </View>

      <Sheet visible={menu} onClose={() => setMenu(false)} maxHeight={0.4}>
        <Hairline />
        <Touch onPress={() => { setMenu(false); onOpenPassage(passage); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, minHeight: 56 }}>
          <Icon name="open" color={theme.ink2} size={22} /><UIText size={16}>Abrir passagem na leitura</UIText>
        </Touch>
        <Hairline />
        <Touch onPress={() => { setMenu(false); setTimeout(remove, 200); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 14, paddingHorizontal: 20, minHeight: 56 }}>
          <Icon name="trash" color={theme.accent} size={22} /><UIText size={16} color={theme.accent}>Excluir nota</UIText>
        </Touch>
      </Sheet>
    </View>
  );
}
