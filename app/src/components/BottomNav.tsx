import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { dur, shift, EASE_OUT } from '../lib/anim';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Touch } from './Touch';
import { useStore } from '../store';
import { Icon, IconName } from './Icon';
import { UIText } from './ui';
import { NAV_PIECES, fixOrder } from '../lib/layout';

export type TabId = 'ler' | 'notas' | 'ajustes';
const ITEMS: { id: TabId; label: string; icon: IconName }[] = [
  { id: 'ler', label: 'Ler', icon: 'book' },
  { id: 'notas', label: 'Notas', icon: 'note' },
  { id: 'ajustes', label: 'Ajustes', icon: 'set' },
];

export function BottomNav({ value, onChange }: { value: TabId; onChange: (t: TabId) => void }) {
  const { theme, state } = useStore();
  const labels = state.settings.navLabels;
  const onlyActive = state.settings.navMode === 'ativo';
  const order = fixOrder(state.settings.layout?.nav, NAV_PIECES);
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: theme.bg, borderTopWidth: 1, borderTopColor: theme.line, paddingBottom: insets.bottom }}>
      {order.map((id) => ITEMS.find((x) => x.id === id)!).map((it) => {
        const on = it.id === value;
        return (
          <Touch key={it.id} onPress={() => onChange(it.id)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={it.label}
            style={{ flex: 1, height: 58, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
            <Icon name={it.icon} color={on ? theme.accent : theme.ink3} active={on} />
            {labels && <NavLabel text={it.label} on={on} onlyActive={onlyActive} />}
          </Touch>
        );
      })}
    </View>
  );
}

/** Nome da aba. Nos estilos GEG, só a aba atual mostra o nome (aparece com suavidade). */
function NavLabel({ text, on, onlyActive }: { text: string; on: boolean; onlyActive: boolean }) {
  const { theme } = useStore();
  const v = useRef(new Animated.Value(on || !onlyActive ? 1 : 0)).current;
  useEffect(() => {
    if (!onlyActive) { v.setValue(1); return; }
    Animated.timing(v, { toValue: on ? 1 : 0, duration: dur(on ? 220 : 140), easing: EASE_OUT, useNativeDriver: true }).start();
  }, [on, onlyActive]);
  return (
    <Animated.View style={{ height: 14, opacity: v, transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [shift(4), 0] }) }] }}>
      <UIText size={10.5} weight={on ? 'semi' : 'med'} color={on ? theme.accent : theme.ink3}>{text}</UIText>
    </Animated.View>
  );
}
