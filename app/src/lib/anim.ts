import { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';

export const EASE_OUT = Easing.out(Easing.cubic);
export const EASE_IN = Easing.in(Easing.cubic);

/** Movimento do estilo ativo (perfil do GEG: preciso, equilibrado, expressivo) e preferência de movimento reduzido. */
export const MOTION = { k: 1, shift: 1, spring: false, reduced: false };
export const setMotion = (m: Partial<typeof MOTION>) => { Object.assign(MOTION, m); };
/** Duração ajustada ao perfil; com movimento reduzido, no máximo 150 ms. */
export const dur = (ms: number) => (MOTION.reduced ? Math.min(ms, 150) : Math.round(ms * MOTION.k));
/** Deslocamento ajustado ao perfil; zero com movimento reduzido. */
export const shift = (px: number) => (MOTION.reduced ? 0 : px * MOTION.shift);
/** Entrada: com o perfil expressivo, usa mola; senão, curva desacelerada. */
export function enter(v: Animated.Value, ms = 240, toValue = 1) {
  if (MOTION.spring && !MOTION.reduced) return Animated.spring(v, { toValue, stiffness: 260, damping: 19, mass: 1, useNativeDriver: true });
  return Animated.timing(v, { toValue, duration: dur(ms), easing: EASE_OUT, useNativeDriver: true });
}

/** Mantém o componente montado durante a animação de saída. v vai de 0 (fora) a 1 (dentro). */
export function usePresence(visible: boolean, inMs = 240, outMs = 170) {
  const v = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);
  useEffect(() => {
    if (visible) {
      setMounted(true);
      enter(v, inMs).start();
    } else {
      Animated.timing(v, { toValue: 0, duration: dur(outMs), easing: EASE_IN, useNativeDriver: true }).start(({ finished }) => {
        if (finished) setMounted(false);
      });
    }
  }, [visible]);
  return { mounted, v };
}
