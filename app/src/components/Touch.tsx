import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, PressableProps, StyleProp, StyleSheet, ViewStyle } from 'react-native';
import { useStore } from '../store';
import { dur, EASE_OUT, MOTION } from '../lib/anim';
import { tap } from '../lib/haptics';

const APressable = Animated.createAnimatedComponent(Pressable);

type Props = Omit<PressableProps, 'style' | 'children'> & {
  children?: React.ReactNode;
  style?: StyleProp<ViewStyle>;
  /** peca: afunda e escurece; linha: escurece a faixa inteira; texto: realce arredondado em volta. Sem dizer, sai do próprio estilo. */
  kind?: 'peca' | 'linha' | 'texto';
  haptic?: boolean;
};

/** Tudo o que se toca no app usa este botão: responde na hora do toque, igual em todas as telas. */
export function Touch({ children, style, kind, haptic, onPress, onPressIn, onPressOut, disabled, ...rest }: Props) {
  const { theme } = useStore();
  const v = useRef(new Animated.Value(0)).current;
  const t0 = useRef(0);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (timer.current) clearTimeout(timer.current); }, []);
  const f = StyleSheet.flatten(style) ?? {};
  const radius = typeof f.borderRadius === 'number' ? f.borderRadius : 0;
  const edge = Math.max(Number(f.paddingHorizontal) || 0, Number(f.paddingLeft) || 0);
  const k = kind ?? (radius > 0 ? 'peca' : edge >= 14 ? 'linha' : 'texto');
  const to = (x: number, ms: number) => Animated.timing(v, { toValue: x, duration: dur(ms), easing: EASE_OUT, useNativeDriver: true }).start();
  const release = () => {
    // toque rápido: segura o realce um instante, senão nem dá para ver
    const left = 90 - (Date.now() - t0.current);
    if (timer.current) clearTimeout(timer.current);
    if (left > 0) timer.current = setTimeout(() => to(0, 200), left); else to(0, 200);
  };
  const scale = MOTION.reduced || k === 'linha' ? 1 : v.interpolate({ inputRange: [0, 1], outputRange: [1, 0.95] });
  return (
    <APressable accessibilityRole="button" {...rest} disabled={disabled}
      onPress={onPress ? (e) => { if (haptic) tap(); onPress(e); } : undefined}
      onPressIn={(e) => { t0.current = Date.now(); if (timer.current) clearTimeout(timer.current); to(1, 70); onPressIn?.(e); }}
      onPressOut={(e) => { release(); onPressOut?.(e); }}
      style={[f, { transform: [...((f.transform as any[]) ?? []), { scale }] }]}>
      <Animated.View pointerEvents="none" style={[k === 'texto' ? { position: 'absolute', top: 2, bottom: 2, left: -8, right: -8, borderRadius: 10 } : [StyleSheet.absoluteFill, { borderRadius: radius }],
        { backgroundColor: theme.ink, opacity: v.interpolate({ inputRange: [0, 1], outputRange: [0, theme.dark ? 0.14 : 0.09] }) }]} />
      {children}
    </APressable>
  );
}
