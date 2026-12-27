import React, { useState } from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Touch } from '../components/Touch';
import { useStore } from '../store';
import { IconButton, UIText, Hairline } from '../components/ui';
import { Icon } from '../components/Icon';
import { loadChapter, refLabel } from '../data/bible';
import { VERSIONS } from '../data/versions';
import { READ_FONTS } from '../theme';

export function Compare({ book, chapter, verse: v0, onBack }: { book: number; chapter: number; verse: number; onBack: () => void }) {
  const { state, dispatch, theme } = useStore();
  const insets = useSafeAreaInsets();
  const [verse, setVerse] = useState(v0);
  const rf = READ_FONTS[state.settings.readFont];
  const total = loadChapter('acf', book, chapter).length;
  const active = state.settings.compare;
  const toggle = (id: string) => {
    const next = active.includes(id) ? active.filter((x) => x !== id) : [...active, id];
    if (next.length) dispatch({ type: 'settings', patch: { compare: VERSIONS.map((v) => v.id).filter((x) => next.includes(x)) } });
  };
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <View style={{ paddingTop: insets.top, flexDirection: 'row', alignItems: 'center', height: 52 + insets.top, paddingLeft: 8, paddingRight: 8 }}>
        <IconButton label="Voltar" onPress={onBack}><Icon name="back" color={theme.ink} /></IconButton>
        <UIText size={17} weight="semi" style={{ flex: 1 }}>{refLabel(book, chapter, verse)}</UIText>
        <IconButton label="Versículo anterior" onPress={() => setVerse((v) => Math.max(1, v - 1))}><Icon name="chevL" color={verse > 1 ? theme.ink2 : theme.line} /></IconButton>
        <IconButton label="Próximo versículo" onPress={() => setVerse((v) => Math.min(total, v + 1))}><Icon name="chevR" color={verse < total ? theme.ink2 : theme.line} /></IconButton>
      </View>
      <View style={{ flexDirection: 'row', gap: 18, paddingHorizontal: 20, paddingVertical: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        {VERSIONS.map((v) => {
          const on = active.includes(v.id);
          return (
            <Touch key={v.id} onPress={() => toggle(v.id)} hitSlop={8} accessibilityLabel={`${on ? 'Ocultar' : 'Mostrar'} ${v.name}`}>
              <UIText size={14} weight={on ? 'semi' : 'med'} color={on ? theme.ink : theme.ink3}>{v.code}</UIText>
            </Touch>
          );
        })}
      </View>
      <Hairline />
      <ScrollView contentContainerStyle={{ paddingBottom: 40 }}>
        {active.map((id, i) => {
          const ver = VERSIONS.find((x) => x.id === id)!;
          const text = loadChapter(id, book, chapter)[verse - 1];
          return (
            <View key={id}>
              {i > 0 && <Hairline />}
              <View style={{ flexDirection: 'row', paddingHorizontal: 20, paddingVertical: 18 }}>
                <UIText size={12} weight="bold" color={theme.ink2} style={{ width: 50, paddingTop: 6, letterSpacing: 0.6 }}>{ver.code}</UIText>
                <UIText style={{ flex: 1, fontFamily: rf.regular, fontSize: 18, lineHeight: 28, color: text ? theme.ink : theme.ink3 }}>{text ?? 'Versículo não existe nesta versão.'}</UIText>
              </View>
            </View>
          );
        })}
      </ScrollView>
    </View>
  );
}
