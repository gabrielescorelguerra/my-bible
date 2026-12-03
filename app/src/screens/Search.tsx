import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { IconButton, UIText, Hairline } from '../components/ui';
import { Icon } from '../components/Icon';
import { parseRef, searchText, refLabel, Ref } from '../data/bible';
import { FONT, READ_FONTS } from '../theme';

export function Search({ onBack, onPick }: { onBack: () => void; onPick: (r: Ref) => void }) {
  const { theme, tab, state } = useStore();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const [results, setResults] = useState<ReturnType<typeof searchText>>([]);
  const [busy, setBusy] = useState(false);
  const ref = parseRef(q);
  const rf = READ_FONTS[state.settings.readFont];

  useEffect(() => {
    if (q.trim().length < 3) { setResults([]); return; }
    setBusy(true);
    const h = setTimeout(() => { setResults(searchText(tab.version, q)); setBusy(false); }, 250);
    return () => clearTimeout(h);
  }, [q, tab.version]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <View style={{ paddingTop: insets.top, height: 56 + insets.top, flexDirection: 'row', alignItems: 'center', paddingLeft: 8, paddingRight: 20 }}>
        <IconButton label="Voltar" onPress={onBack}><Icon name="back" color={theme.ink} /></IconButton>
        <TextInput autoFocus value={q} onChangeText={setQ} placeholder="Referência (Jo 3:16) ou palavra" placeholderTextColor={theme.ink3} returnKeyType="search"
          style={{ flex: 1, fontFamily: FONT.sans, fontSize: 17, color: theme.ink, height: 44 }} />
        {q ? <IconButton label="Limpar" onPress={() => setQ('')}><Icon name="close" size={20} color={theme.ink3} /></IconButton> : null}
      </View>
      <Hairline />
      <ScrollView keyboardShouldPersistTaps="handled">
        {ref && (
          <Pressable onPress={() => onPick(ref)} style={{ paddingHorizontal: 20, minHeight: 56, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: theme.line }}>
            <UIText size={12} weight="semi" color={theme.ink3} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>Ir para</UIText>
            <UIText size={17} weight="semi" color={theme.accent}>{refLabel(ref.book, ref.chapter, ref.verse, ref.verseEnd)}</UIText>
          </Pressable>
        )}
        {results.map((r, i) => (
          <Pressable key={i} onPress={() => onPick({ book: r.book, chapter: r.chapter, verse: r.verse })} style={{ paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: theme.line }}>
            <UIText size={13} weight="semi" color={theme.ink2}>{refLabel(r.book, r.chapter, r.verse)}</UIText>
            <UIText numberOfLines={3} style={{ fontFamily: rf.regular, fontSize: 16, lineHeight: 23, marginTop: 3 }}>{r.text}</UIText>
          </Pressable>
        ))}
        {q.trim().length >= 3 && !busy && !results.length && !ref && (
          <UIText color={theme.ink3} style={{ padding: 20 }}>Nada encontrado em {tab.version.toUpperCase()}.</UIText>
        )}
        {q.trim().length < 3 && !ref && (
          <UIText color={theme.ink3} size={14} style={{ padding: 20, lineHeight: 21 }}>Digite uma referência, como “Rm 8:28” ou “Salmos 23”, ou pelo menos 3 letras de uma palavra.</UIText>
        )}
      </ScrollView>
    </View>
  );
}
