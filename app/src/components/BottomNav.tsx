import React from 'react';
import { Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { Icon, IconName } from './Icon';
import { UIText } from './ui';

export type TabId = 'ler' | 'notas' | 'ajustes';
const ITEMS: { id: TabId; label: string; icon: IconName }[] = [
  { id: 'ler', label: 'Ler', icon: 'book' },
  { id: 'notas', label: 'Notas', icon: 'note' },
  { id: 'ajustes', label: 'Ajustes', icon: 'set' },
];

export function BottomNav({ value, onChange }: { value: TabId; onChange: (t: TabId) => void }) {
  const { theme, state } = useStore();
  const labels = state.settings.navLabels;
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flexDirection: 'row', backgroundColor: theme.bg, borderTopWidth: 1, borderTopColor: theme.line, paddingBottom: insets.bottom }}>
      {ITEMS.map((it) => {
        const on = it.id === value;
        return (
          <Pressable key={it.id} onPress={() => onChange(it.id)} accessibilityRole="tab" accessibilityState={{ selected: on }} accessibilityLabel={it.label}
            style={{ flex: 1, height: 58, alignItems: 'center', justifyContent: 'center', gap: 3 }}>
            <Icon name={it.icon} color={on ? theme.accent : theme.ink3} active={on} />
            {labels && <UIText size={10.5} weight="med" color={on ? theme.accent : theme.ink3}>{it.label}</UIText>}
          </Pressable>
        );
      })}
    </View>
  );
}
