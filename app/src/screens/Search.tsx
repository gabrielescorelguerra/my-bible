import React, { useEffect, useState } from 'react';
import { ScrollView, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Touch } from '../components/Touch';
import { useStore } from '../store';
import { IconButton, UIText, Hairline } from '../components/ui';
import { Icon } from '../components/Icon';
import { Hit, parseRef, searchText, refLabel, Ref } from '../data/bible';
import { FONT, READ_FONTS } from '../theme';
import { versionById } from '../data/versions';

/** Texto do resultado com o que foi buscado em destaque; começa perto do termo se ele estiver longe. */
function marked(r: Hit, style: { fontFamily: string; color: string }) {
  const first = r.marks[0]?.[0] ?? 0;
  let from = 0;
  if (first > 110) from = r.text.indexOf(' ', first - 50) + 1;
  const out: React.ReactNode[] = from ? ['… '] : [];
  let at = from;
  r.marks.forEach(([a, b], i) => {
    if (a < at) return;
    out.push(r.text.slice(at, a), <Text key={i} style={style}>{r.text.slice(a, b)}</Text>);
    at = b;
  });
  out.push(r.text.slice(at));
  return out;
}

export function Search({ onBack, onPick }: { onBack: () => void; onPick: (r: Ref) => void }) {
  const { theme, tab, state } = useStore();
  const insets = useSafeAreaInsets();
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Hit[]>([]);
  const [total, setTotal] = useState(0);
  const [busy, setBusy] = useState(false);
  const ref = parseRef(q);
  const rf = READ_FONTS[state.settings.readFont];

  useEffect(() => {
    if (q.trim().length < 2) { setResults([]); setTotal(0); setBusy(false); return; }
    let off = false;
    setBusy(true);
    const h = setTimeout(async () => {
      const r = await searchText(tab.version, q, () => off);
      if (off) return;
      setResults(r.hits); setTotal(r.total); setBusy(false);
    }, 250);
    return () => { off = true; clearTimeout(h); };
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
          <Touch onPress={() => onPick(ref)} style={{ paddingHorizontal: 20, minHeight: 56, justifyContent: 'center', borderBottomWidth: 1, borderBottomColor: theme.line }}>
            <UIText size={12} weight="semi" color={theme.ink3} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>Ir para</UIText>
            <UIText size={17} weight="semi" color={theme.accent}>{refLabel(ref.book, ref.chapter, ref.verse, ref.verseEnd)}</UIText>
          </Touch>
        )}
        {total > 0 && (
          <UIText size={12} color={theme.ink3} style={{ paddingHorizontal: 20, paddingTop: 12, paddingBottom: 2 }}>
            {total === 1 ? '1 versículo' : `${total} versículos`} em {versionById(tab.version).code}{total > results.length ? ` · mostrando os ${results.length} primeiros` : ''}
          </UIText>
        )}
        {results.map((r, i) => (
          <Touch key={i} onPress={() => onPick({ book: r.book, chapter: r.chapter, verse: r.verse })} style={{ paddingHorizontal: 20, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: theme.line }}>
            <UIText size={13} weight="semi" color={theme.ink2}>{refLabel(r.book, r.chapter, r.verse)}</UIText>
            <UIText numberOfLines={3} style={{ fontFamily: rf.regular, fontSize: 16, lineHeight: 23, marginTop: 3 }}>{marked(r, { fontFamily: rf.semi, color: theme.accent })}</UIText>
          </Touch>
        ))}
        {q.trim().length >= 2 && !busy && !results.length && !ref && (
          <UIText color={theme.ink3} style={{ padding: 20 }}>Nada encontrado em {versionById(tab.version).code}. Confira a grafia ou tente uma palavra só.</UIText>
        )}
        {q.trim().length < 2 && !ref && (
          <UIText color={theme.ink3} size={14} style={{ padding: 20, lineHeight: 21 }}>Digite uma referência, como “Rm 8:28” ou “Salmos 23”, ou palavras do versículo, como “boas novas”.</UIText>
        )}
      </ScrollView>
    </View>
  );
}
