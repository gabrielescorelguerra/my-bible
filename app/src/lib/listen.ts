import { Animated } from 'react-native';

/** Volume captado pelo microfone (0 a 1). Único para o app: o aviso de escuta e o botão do topo usam o mesmo. */
export const listenLevel = new Animated.Value(0);
/** Leva o volume ao valor novo sem tremer: sobe rápido e desce devagar. */
let prev = 0;
export const pushLevel = (v: Animated.Value, x: number) => {
  Animated.timing(v, { toValue: x, duration: x > prev ? 110 : 260, useNativeDriver: true }).start();
  prev = x;
};
