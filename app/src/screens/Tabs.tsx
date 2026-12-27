import React from 'react';
import { ScrollView, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Touch } from '../components/Touch';
import { useStore } from '../store';
import { IconButton, UIText, Hairline } from '../components/ui';
import { Icon } from '../components/Icon';
import { loadChapter, refLabel } from '../data/bible';
import { versionById } from '../data/versions';
import { READ_FONTS } from '../theme';

export function TabsScreen({ onClose }: { onClose: () => void }) {
  const { state, dispatch, theme } = useStore();
  const insets = useSafeAreaInsets();
  const rf = READ_FONTS[state.settings.readFont];
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <View style={{ paddingTop: insets.top, height: 56 + insets.top, flexDirection: 'row', alignItems: 'center', paddingLeft: 8, paddingRight: 12 }}>
        <IconButton label="Voltar" onPress={onClose}><Icon name="back" color={theme.ink} /></IconButton>
        <UIText size={22} weight="bold" style={{ flex: 1 }}>Abas</UIText>
        <Touch onPress={() => { dispatch({ type: 'newTab' }); onClose(); }} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, minHeight: 44, paddingHorizontal: 8 }} accessibilityLabel="Nova aba">
          <Icon name="plus" size={20} color={theme.accent} /><UIText color={theme.accent} weight="semi" size={14}>Nova</UIText>
        </Touch>
      </View>
      <ScrollView>
        {state.tabs.map((t) => {
          const cur = t.id === state.active;
          const first = loadChapter(t.version, t.book, t.chapter)[0] ?? '';
          return (
            <View key={t.id}>
              <Hairline />
              <Touch onPress={() => { dispatch({ type: 'selectTab', id: t.id }); onClose(); }} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 14, paddingLeft: 20, paddingRight: 8, gap: 8 }}>
                {cur && <View style={{ position: 'absolute', left: 0, top: 12, bottom: 12, width: 3, backgroundColor: theme.accent, borderTopRightRadius: 2, borderBottomRightRadius: 2 }} />}
                <View style={{ flex: 1 }}>
                  <UIText size={16} weight="semi">{refLabel(t.book, t.chapter)} <UIText size={13} color={theme.ink3}>{versionById(t.version).code}</UIText></UIText>
                  <UIText numberOfLines={1} size={14} color={theme.ink2} style={{ fontFamily: rf.regular, marginTop: 2 }}>{first}</UIText>
                </View>
                {state.tabs.length > 1 && (
                  <IconButton label="Fechar aba" onPress={() => dispatch({ type: 'closeTab', id: t.id })}><Icon name="close" size={20} color={theme.ink3} /></IconButton>
                )}
              </Touch>
            </View>
          );
        })}
        <Hairline />
      </ScrollView>
    </View>
  );
}
