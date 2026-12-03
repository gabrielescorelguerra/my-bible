import React, { useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, Keyboard, Modal, Pressable, StyleSheet, Text, TextProps, View, ViewStyle, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { FONT } from '../theme';

/** Texto de interface (sans). */
export function UIText({ weight = 'regular', size = 15, color, style, ...rest }: TextProps & { weight?: 'regular' | 'med' | 'semi' | 'bold'; size?: number; color?: string }) {
  const { theme } = useStore();
  const family = { regular: FONT.sans, med: FONT.sansMed, semi: FONT.sansSemi, bold: FONT.sansBold }[weight];
  return <Text {...rest} style={[{ fontFamily: family, fontSize: size, color: color ?? theme.ink }, style]} />;
}

/** Botão de ícone com alvo de toque de 44 px. */
export function IconButton({ onPress, children, style, label }: { onPress: () => void; children: React.ReactNode; style?: ViewStyle; label: string }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityLabel={label} hitSlop={2}
      style={({ pressed }) => [{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.5 : 1 }, style]}>
      {children}
    </Pressable>
  );
}

export function Hairline({ style }: { style?: ViewStyle }) {
  const { theme } = useStore();
  return <View style={[{ height: StyleSheet.hairlineWidth * 1.5, backgroundColor: theme.line }, style]} />;
}

/** Sheet inferior com fundo escurecido. */
export function Sheet({ visible, onClose, children, maxHeight = 0.8 }: { visible: boolean; onClose: () => void; children: React.ReactNode; maxHeight?: number }) {
  const { theme } = useStore();
  const insets = useSafeAreaInsets();
  const [shown, setShown] = useState(visible);
  const t = useRef(new Animated.Value(0)).current;
  const [kb, setKb] = useState(0);
  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', (e) => setKb(e.endCoordinates.height));
    const b = Keyboard.addListener('keyboardDidHide', () => setKb(0));
    return () => { a.remove(); b.remove(); };
  }, []);
  useEffect(() => {
    if (visible) {
      setShown(true);
      Animated.timing(t, { toValue: 1, duration: 240, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start();
    } else if (shown) {
      Animated.timing(t, { toValue: 0, duration: 180, easing: Easing.in(Easing.cubic), useNativeDriver: true }).start(() => setShown(false));
    }
  }, [visible]);
  if (!shown) return null;
  const H = Dimensions.get('window').height;
  return (
    <Modal transparent visible animationType="none" onRequestClose={onClose} statusBarTranslucent navigationBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.scrim, opacity: t }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fechar" />
      </Animated.View>
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <Animated.View
          style={{
            position: 'absolute', left: 0, right: 0, bottom: kb, maxHeight: H * maxHeight,
            backgroundColor: theme.bg, borderTopLeftRadius: 16, borderTopRightRadius: 16, paddingBottom: kb ? 8 : insets.bottom + 8,
            transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [H * 0.4, 0] }) }],
          }}>
          <View style={{ alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: theme.line, marginTop: 8, marginBottom: 6 }} />
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

/** Pilha de rótulos simples: texto selecionado em destaque + sublinhado de acento. */
export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  const { theme } = useStore();
  return (
    <View style={{ flexDirection: 'row', gap: 18 }}>
      {options.map((o) => (
        <Pressable key={o.id} onPress={() => onChange(o.id)} hitSlop={8}>
          <UIText size={14} weight={o.id === value ? 'semi' : 'med'} color={o.id === value ? theme.ink : theme.ink3}
            style={{ paddingBottom: 3, borderBottomWidth: 2, borderBottomColor: o.id === value ? theme.accent : 'transparent' }}>
            {o.label}
          </UIText>
        </Pressable>
      ))}
    </View>
  );
}

export function useBack(handler: (() => boolean) | null) {
  useEffect(() => {
    if (!handler) return;
    const sub = BackHandler.addEventListener('hardwareBackPress', handler);
    return () => sub.remove();
  }, [handler]);
}
