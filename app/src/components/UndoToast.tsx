import React, { useEffect, useRef } from 'react';
import { Animated, View } from 'react-native';
import { Touch } from './Touch';
import { useStore } from '../store';
import { legible } from '../theme';
import { UIText } from './ui';
import { usePresence, shift } from '../lib/anim';
import { tap } from '../lib/haptics';

/** Aviso curto com "Desfazer" para o que muda na hora (grifo, nota, aba). Some sozinho em 6 s. */
export function UndoToast() {
  const { state, dispatch, theme } = useStore();
  const u = state.undo;
  const last = useRef(u);
  if (u) last.current = u;
  const p = usePresence(!!u, 240, 160);
  useEffect(() => {
    if (!u) return;
    const t = setTimeout(() => dispatch({ type: 'undoClear' }), 6000);
    return () => clearTimeout(t);
  }, [u]);
  const cur = last.current;
  if (!p.mounted || !cur) return null;
  return (
    <Animated.View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: 14, opacity: p.v, transform: [{ translateY: p.v.interpolate({ inputRange: [0, 1], outputRange: [shift(16), 0] }) }] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: theme.ink, borderRadius: theme.r.md, paddingLeft: 16, paddingRight: 4, minHeight: 48 }}>
        <UIText style={{ flex: 1 }} size={14} weight="med" color={theme.bg}>{cur.label}</UIText>
        <Touch onPress={() => { tap(); dispatch({ type: 'undo' }); }} style={{ minHeight: 44, paddingHorizontal: 14, justifyContent: 'center' }} accessibilityLabel="Desfazer">
          <UIText size={14} weight="semi" color={legible(theme.accent, { bg: theme.ink, ink: theme.bg }, 4.5)}>Desfazer</UIText>
        </Touch>
      </View>
    </Animated.View>
  );
}
