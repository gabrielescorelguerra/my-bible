import { useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';

export const EASE_OUT = Easing.out(Easing.cubic);
export const EASE_IN = Easing.in(Easing.cubic);

/** Mantém o componente montado durante a animação de saída. v vai de 0 (fora) a 1 (dentro). */
export function usePresence(visible: boolean, inMs = 240, outMs = 170) {
  const v = useRef(new Animated.Value(0)).current;
  const [mounted, setMounted] = useState(visible);
  useEffect(() => {
    if (visible) {
      setMounted(true);
      Animated.timing(v, { toValue: 1, duration: inMs, easing: EASE_OUT, useNativeDriver: true }).start();
    } else {
      Animated.timing(v, { toValue: 0, duration: outMs, easing: EASE_IN, useNativeDriver: true }).start(({ finished }) => {
        if (finished) setMounted(false);
      });
    }
  }, [visible]);
  return { mounted, v };
}
