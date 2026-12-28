import React, { useEffect, useRef } from 'react';
import { Animated, Easing, TextStyle, View } from 'react-native';
import { TLine, useSegments } from '../lib/segments';
import { MOTION } from '../lib/anim';

/** Como a cor chega ao texto. */
export type HlAnim = 'caneta' | 'surgir' | 'encher' | 'pulso' | 'nenhuma';
export type HlSpeed = 'rapida' | 'normal' | 'lenta';
export const HL_ANIMS: { id: HlAnim; name: string; hint: string }[] = [
  { id: 'caneta', name: 'Caneta', hint: 'Pinta da esquerda para a direita, linha por linha' },
  { id: 'surgir', name: 'Surgir', hint: 'A cor aparece aos poucos' },
  { id: 'encher', name: 'Encher', hint: 'A cor sobe de baixo para cima em cada linha' },
  { id: 'pulso', name: 'Pulso', hint: 'Acende forte e se acalma' },
  { id: 'nenhuma', name: 'Sem animação', hint: 'A cor aparece na hora' },
];

/** Duração total. A caneta demora mais em textos longos, com teto para não fazer esperar. */
export function paintMs(anim: HlAnim, speed: HlSpeed, chars: number): number {
  if (anim === 'nenhuma') return 0;
  if (MOTION.reduced) return 150;
  const k = { rapida: 0.6, normal: 1, lenta: 1.7 }[speed];
  return Math.round(k * (anim === 'caneta' ? Math.min(900, Math.max(320, 200 + chars * 2.2)) : anim === 'pulso' ? 560 : 320));
}

export interface Paint { verses: number[]; to?: string /* sem cor = tirar o grifo */; strong?: string; old: Record<number, string | undefined>; anim: HlAnim; ms: number; id: number }

/**
 * Pinta (ou apaga) o grifo atrás do texto. Fica montado durante a seleção, já com o texto medido, e parte quando chega um `paint`.
 * No fim, a leitura devolve a cor ao próprio texto e este desenho sai.
 */
export function HlPaint({ paint, lines, verses, textStyle, justify, fs }: { paint: Paint | null; lines: TLine[]; verses: { v: number; text: string; from: number }[]; textStyle: TextStyle; justify: boolean; fs: number }) {
  const { probe, segs, ready } = useSegments({ lines, verses, textStyle, justify, fs, num: true });
  const t = useRef(new Animated.Value(0)).current;
  const ran = useRef(-1);
  useEffect(() => {
    if (!paint || !ready || ran.current === paint.id) return;
    ran.current = paint.id;
    t.setValue(0);
    Animated.timing(t, { toValue: 1, duration: paint.ms, easing: paint.anim === 'caneta' ? Easing.inOut(Easing.quad) : Easing.out(Easing.cubic), useNativeDriver: true }).start();
  }, [paint?.id, ready]);

  const kind: HlAnim = !paint?.to || MOTION.reduced ? 'surgir' : paint.anim;
  const mine = paint ? segs.filter((s) => paint.verses.includes(s.verse)) : [];
  const total = mine.reduce((n, s) => n + s.width, 0) || 1;
  let done = 0;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }}>
      {probe}
      {paint && mine.map((s, i) => {
        const a = done / total, b = Math.min(1, (done + s.width) / total);
        done += s.width;
        const y = s.line.ink?.y ?? s.line.y, height = s.line.ink?.height ?? s.line.height;
        const old = paint.old[s.verse];
        const clamp = 'clamp' as const;
        const move = kind === 'caneta' ? { transform: [{ translateX: t.interpolate({ inputRange: [a, Math.max(b, a + 0.001)], outputRange: [-s.width - 1, 0], extrapolate: clamp }) }] }
          : kind === 'encher' ? { transform: [{ translateY: t.interpolate({ inputRange: [0, 1], outputRange: [height + 1, 0] }) }] }
          : { opacity: t.interpolate(kind === 'pulso' ? { inputRange: [0, 0.3, 1], outputRange: [0, 1, 1] } : { inputRange: [0, 1], outputRange: [0, 1] }) };
        return (
          <View key={i} style={{ position: 'absolute', left: s.x, top: y, width: s.width, height, overflow: 'hidden' }}>
            {old ? <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: old, opacity: paint.to ? 1 : t.interpolate({ inputRange: [0, 1], outputRange: [1, 0] }) }} /> : null}
            {paint.to ? <Animated.View style={[{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: paint.to }, move]} /> : null}
            {paint.to && kind === 'pulso' ? <Animated.View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: paint.strong, opacity: t.interpolate({ inputRange: [0, 0.3, 1], outputRange: [0, 0.75, 0] }) }} /> : null}
          </View>
        );
      })}
    </View>
  );
}
