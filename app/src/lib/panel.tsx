import React, { useEffect, useRef, useState } from 'react';
import { Animated, View } from 'react-native';
import { EASE_IN, EASE_OUT, MOTION, dur } from './anim';

/** Como o painel de cores e ações entra ao tocar num versículo. */
export type BarAnim = 'subir' | 'mola' | 'surgir' | 'nenhuma';
export const BAR_ANIMS: { id: BarAnim; name: string }[] = [
  { id: 'subir', name: 'Deslizar' }, { id: 'mola', name: 'Mola' }, { id: 'surgir', name: 'Surgir' }, { id: 'nenhuma', name: 'Direto' },
];

/** Presença do painel no jeito escolhido: `style` vai no painel; `v` (0 a 1) acompanha o cabeçalho. */
export function usePanel(visible: boolean, kind: BarAnim, height: number) {
  const v = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);
  const k = MOTION.reduced && kind !== 'nenhuma' ? 'surgir' : kind;
  useEffect(() => {
    if (visible) setMounted(true);
    if (k === 'nenhuma') { v.stopAnimation(); v.setValue(visible ? 1 : 0); if (!visible) setMounted(false); return; }
    if (visible && k === 'mola') { Animated.spring(v, { toValue: 1, stiffness: 240, damping: 17, mass: 1, useNativeDriver: true }).start(); return; }
    Animated.timing(v, { toValue: visible ? 1 : 0, duration: dur(visible ? (k === 'surgir' ? 180 : 280) : 200), easing: visible ? EASE_OUT : EASE_IN, useNativeDriver: true })
      .start(({ finished }) => { if (finished && !visible) setMounted(false); });
  }, [visible]);
  const style = k === 'surgir' || k === 'nenhuma' ? { opacity: v } : { transform: [{ translateY: v.interpolate({ inputRange: [0, 1], outputRange: [height, 0] }) }] };
  return { mounted, v, style };
}

/** Abre e fecha mudando a altura com suavidade (as cores dentro do painel). */
export function Reveal({ open, children }: { open: boolean; children: React.ReactNode }) {
  const [h, setH] = useState(0);
  const [keep, setKeep] = useState(open);
  const a = useRef(new Animated.Value(open ? 1 : 0)).current;
  const first = useRef(true);
  useEffect(() => {
    if (first.current) { first.current = false; return; }
    if (open) setKeep(true);
    Animated.timing(a, { toValue: open ? 1 : 0, duration: dur(200), easing: EASE_OUT, useNativeDriver: false }).start(({ finished }) => { if (finished && !open) setKeep(false); });
  }, [open]);
  if (!open && !keep) return null;
  return (
    <Animated.View style={{ overflow: 'hidden', opacity: a, height: h ? a.interpolate({ inputRange: [0, 1], outputRange: [0, h] }) : undefined }}>
      <View onLayout={(e) => setH(Math.ceil(e.nativeEvent.layout.height))} style={h ? { position: 'absolute', left: 0, right: 0, top: 0 } : undefined}>{children}</View>
    </Animated.View>
  );
}
