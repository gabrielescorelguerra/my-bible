import React, { useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Keyboard, Modal, PanResponder, Pressable, StyleSheet, Text, TextProps, View, ViewStyle, Dimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { FONT } from '../theme';
import { usePresence, dur, EASE_OUT } from '../lib/anim';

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

/** Sheet inferior: entra deslizando, fecha tocando fora ou arrastando a alça para baixo. */
export function Sheet({ visible, onClose, children, maxHeight = 0.8, fill = false, onBack }: { visible: boolean; onClose: () => void; onBack?: () => void /* botão voltar do Android: um passo atrás em vez de fechar */; children: React.ReactNode; maxHeight?: number; fill?: boolean /* altura fixa: não encolhe quando o conteúdo muda */ }) {
  const { theme } = useStore();
  const insets = useSafeAreaInsets();
  const { mounted, v } = usePresence(visible, 260, 190);
  const drag = useRef(new Animated.Value(0)).current;
  const [kb, setKb] = useState(0);
  const [h, setH] = useState(0); // altura medida: a folha sobe inteira de fora da tela
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    const a = Keyboard.addListener('keyboardDidShow', (e) => setKb(e.endCoordinates.height));
    const b = Keyboard.addListener('keyboardDidHide', () => setKb(0));
    return () => { a.remove(); b.remove(); };
  }, []);
  useEffect(() => { if (visible) drag.setValue(0); }, [visible]);

  const pan = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onMoveShouldSetPanResponder: (_e, g) => Math.abs(g.dy) > 4,
      onPanResponderMove: (_e, g) => drag.setValue(Math.max(0, g.dy)),
      onPanResponderRelease: (_e, g) => {
        if (g.dy > 90 || g.vy > 0.9) closeRef.current();
        else Animated.spring(drag, { toValue: 0, useNativeDriver: true, bounciness: 0, speed: 20 }).start();
      },
      onPanResponderTerminate: () => Animated.spring(drag, { toValue: 0, useNativeDriver: true }).start(),
    }),
  ).current;

  if (!mounted) return null;
  const H = Dimensions.get('window').height;
  const dragFade = drag.interpolate({ inputRange: [0, 300], outputRange: [1, 0.4], extrapolate: 'clamp' });
  return (
    <Modal transparent visible animationType="none" onRequestClose={onBack ?? onClose} statusBarTranslucent navigationBarTranslucent>
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.scrim, opacity: Animated.multiply(v, dragFade) }]}>
        <Pressable style={StyleSheet.absoluteFill} onPress={onClose} accessibilityLabel="Fechar" />
      </Animated.View>
      <View style={StyleSheet.absoluteFill} pointerEvents="box-none">
        <Animated.View
          onLayout={(e) => { const x = Math.round(e.nativeEvent.layout.height); if (!h) setH(x); }}
          style={{
            position: 'absolute', left: 0, right: 0, bottom: kb, maxHeight: Math.min(H * maxHeight, H - kb - insets.top - 12), ...(fill ? { height: H * maxHeight } : null), opacity: h ? 1 : 0,
            backgroundColor: theme.bg, borderTopLeftRadius: theme.r.lg, borderTopRightRadius: theme.r.lg, paddingBottom: kb ? 8 : insets.bottom + 8,
            transform: [{ translateY: Animated.add(v.interpolate({ inputRange: [0, 1], outputRange: [h || H, 0] }), drag) }],
          }}>
          <View {...pan.panHandlers} style={{ height: 28, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Arraste para fechar">
            <View style={{ width: 36, height: 4, borderRadius: 2, backgroundColor: theme.line }} />
          </View>
          {children}
        </Animated.View>
      </View>
    </Modal>
  );
}

/** Escolha entre rótulos. Nos estilos GEG, o sublinhado desliza até a opção escolhida. */
export function Segmented<T extends string>({ value, options, onChange }: { value: T; options: { id: T; label: string }[]; onChange: (v: T) => void }) {
  const { theme, style } = useStore();
  const pos = useRef<Record<string, { x: number; w: number }>>({}).current;
  const x = useRef(new Animated.Value(0)).current;
  const w = useRef(new Animated.Value(0)).current;
  const first = useRef(true);
  const move = (animate: boolean) => {
    const p = pos[value as string];
    if (!p) return;
    if (!animate || first.current) { x.setValue(p.x); w.setValue(p.w); first.current = false; return; }
    Animated.parallel([
      Animated.timing(x, { toValue: p.x, duration: dur(220), easing: EASE_OUT, useNativeDriver: false }),
      Animated.timing(w, { toValue: p.w, duration: dur(220), easing: EASE_OUT, useNativeDriver: false }),
    ]).start();
  };
  useEffect(() => { move(true); }, [value]);
  const slide = style.underlineTabs;
  return (
    <View style={{ flexDirection: 'row', gap: 18 }}>
      {options.map((o) => (
        <Pressable key={o.id} onPress={() => onChange(o.id)} hitSlop={8} onLayout={(e) => { pos[o.id] = { x: e.nativeEvent.layout.x, w: e.nativeEvent.layout.width }; if (o.id === value) move(false); }}>
          <UIText size={14} weight={o.id === value ? 'semi' : 'med'} color={o.id === value ? theme.ink : theme.ink3}
            style={{ paddingBottom: 3, borderBottomWidth: 2, borderBottomColor: !slide && o.id === value ? theme.accent : 'transparent' }}>
            {o.label}
          </UIText>
        </Pressable>
      ))}
      {slide && <Animated.View pointerEvents="none" style={{ position: 'absolute', bottom: 0, height: 2, borderRadius: 1, backgroundColor: theme.accent, left: x, width: w }} />}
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
