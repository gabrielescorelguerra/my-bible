import React, { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';
import { useStore } from '../store';
import { UIText, Segmented, Hairline } from './ui';
import { THEMES, THEME_IDS, READ_FONTS, ReadFontId, LineHeightId } from '../theme';
import { Icon } from './Icon';

/** Controles de conforto de leitura: usados no painel "Aa" e em Ajustes. */
export function Comfort({ showFont = true, onLayout }: { showFont?: boolean; onLayout?: () => void }) {
  const { state, dispatch, theme } = useStore();
  const s = state.settings;
  const set = (patch: Partial<typeof s>) => dispatch({ type: 'settings', patch });
  const row = { paddingVertical: 14, flexDirection: 'row' as const, alignItems: 'center' as const, justifyContent: 'space-between' as const, minHeight: 56 };
  // o tema atual vem primeiro ao abrir; escolher outro não muda a ordem
  const [order] = useState(() => [s.theme, ...THEME_IDS.filter((id) => id !== s.theme)]);
  return (
    <View style={{ paddingHorizontal: 20 }}>
      <View style={row}>
        <UIText color={theme.ink2} size={14}>Tamanho do texto</UIText>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Pressable onPress={() => set({ fontSize: Math.max(14, s.fontSize - 1) })} hitSlop={8} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Diminuir texto">
            <UIText size={14} weight="med" color={theme.ink2}>A</UIText>
          </Pressable>
          <UIText weight="semi" style={{ width: 34, textAlign: 'center' }}>{s.fontSize}</UIText>
          <Pressable onPress={() => set({ fontSize: Math.min(30, s.fontSize + 1) })} hitSlop={8} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Aumentar texto">
            <UIText size={24} weight="med" color={theme.ink}>A</UIText>
          </Pressable>
        </View>
      </View>
      <Hairline />
      <View style={row}>
        <UIText color={theme.ink2} size={14}>Espaço entre linhas</UIText>
        <Segmented<LineHeightId> value={s.lineHeight} onChange={(v) => set({ lineHeight: v })}
          options={[{ id: 'justo', label: 'Justo' }, { id: 'normal', label: 'Normal' }, { id: 'amplo', label: 'Amplo' }]} />
      </View>
      <Hairline />
      <View style={row}>
        <UIText color={theme.ink2} size={14}>Tema</UIText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexShrink: 1, marginLeft: 16 }} contentContainerStyle={{ gap: 12, paddingVertical: 4 }}>
          {order.map((id) => (
            <Pressable key={id} onPress={() => set({ theme: id })} accessibilityLabel={`Tema ${THEMES[id].name}`} hitSlop={6}
              style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: THEMES[id].bg, borderWidth: 1, borderColor: theme.line, alignItems: 'center', justifyContent: 'center',
                ...(s.theme === id ? { borderWidth: 2, borderColor: theme.accent } : {}) }}>
              <View style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: THEMES[id].accent }} />
            </Pressable>
          ))}
        </ScrollView>
      </View>
      {showFont && (<>
        <Hairline />
        <View style={row}>
          <UIText color={theme.ink2} size={14}>Fonte</UIText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ flexShrink: 1, marginLeft: 16 }} contentContainerStyle={{ gap: 16, alignItems: 'center' }}>
            {(Object.keys(READ_FONTS) as ReadFontId[]).map((id) => (
              <Pressable key={id} onPress={() => set({ readFont: id })} hitSlop={8}>
                <UIText size={15} style={{ fontFamily: READ_FONTS[id].regular, color: s.readFont === id ? theme.accent : theme.ink3, paddingBottom: 2 }}>
                  {READ_FONTS[id].name.split(' ')[0]}
                </UIText>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      </>)}
      {onLayout && (<>
        <Hairline />
        <Pressable onPress={onLayout} accessibilityLabel="Organizar tela" style={row}>
          <UIText color={theme.ink2} size={14}>Organizar tela</UIText><Icon name="chevR" size={18} color={theme.ink3} />
        </Pressable>
      </>)}
    </View>
  );
}
