import React, { useEffect, useState } from 'react';
import { Text, TextInput, View } from 'react-native';
import { Touch } from './Touch';
import { useStore } from '../store';
import { Sheet, UIText } from './ui';
import { Icon } from './Icon';
import { FONT } from '../theme';

export const isHex = (v: string) => /^#[0-9a-f]{6}$/i.test(v);
export const lum = (h: string) => { const n = parseInt(h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
const PALETTE = ['#B4532A', '#D2691E', '#C9A227', '#8A9A2B', '#2E7D5B', '#1F8A8A', '#2F6F8F', '#3A5FB0', '#5B4FC4', '#7A4E8C', '#A33A5C', '#C0392B', '#E36A4F', '#E8A33D', '#6CC59B', '#4FB3D9', '#7F9FE6', '#A99BE0', '#E58AA8', '#6B6B6B'];

/** Escolha de cor: grade pronta + código #RRGGBB. */
export function ColorSheet({ visible, onClose, initial, title, onApply, preview }: { visible: boolean; onClose: () => void; initial: string; title: string; onApply: (hex: string) => void; preview?: (hex: string) => React.ReactNode }) {
  const { theme } = useStore();
  const [hex, setHex] = useState(initial);
  useEffect(() => { if (visible) setHex(isHex(initial) ? initial.toUpperCase() : '#B4532A'); }, [visible]);
  return (
    <Sheet visible={visible} onClose={onClose} maxHeight={0.7}>
      <View style={{ paddingHorizontal: 20, gap: 14 }}>
        <UIText size={12} weight="semi" color={theme.ink3} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>{title}</UIText>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
          {PALETTE.map((c) => {
            const on = hex.toLowerCase() === c.toLowerCase();
            return (
              <Touch key={c} onPress={() => setHex(c)} accessibilityLabel={`Cor ${c}`} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c, borderWidth: on ? 3 : 0, borderColor: theme.bg, alignItems: 'center', justifyContent: 'center' }}>
                {on && <Icon name="check" size={18} color={lum(c) > 0.5 ? '#000' : '#fff'} strokeWidth={2.4} />}
              </Touch>
            );
          })}
        </View>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
          <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: isHex(hex) ? hex : theme.line }} />
          <TextInput value={hex} onChangeText={(t) => setHex(t.startsWith('#') ? t : '#' + t)} autoCapitalize="characters" autoCorrect={false} maxLength={7} placeholder="#RRGGBB" placeholderTextColor={theme.ink3}
            style={{ flex: 1, fontFamily: FONT.sans, fontSize: 17, color: theme.ink, height: 48, borderBottomWidth: 1, borderBottomColor: theme.line }} />
          {isHex(hex) && (preview ? preview(hex) : <Text style={{ fontFamily: FONT.sansSemi, fontSize: 15, color: hex, textDecorationLine: 'underline' }}>Rm 5:8</Text>)}
        </View>
        <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
          <Touch disabled={!isHex(hex)} onPress={() => { onApply(hex.toUpperCase()); onClose(); }} style={{ minHeight: 44, justifyContent: 'center', opacity: isHex(hex) ? 1 : 0.4 }}>
            <UIText color={theme.accent} weight="semi" size={15}>Aplicar</UIText>
          </Touch>
        </View>
      </View>
    </Sheet>
  );
}
