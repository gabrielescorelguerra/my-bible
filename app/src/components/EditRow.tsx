import React, { useRef, useState } from 'react';
import { Animated, PanResponder, PanResponderInstance, Platform, View } from 'react-native';
import { useStore } from '../store';
import { Icon } from './Icon';
import { bump, tap } from '../lib/haptics';
import { EASE_IN, dur } from '../lib/anim';

const RED = '#D64545';

/**
 * Fileira editável: cada peça aparece como no app, com um × para mostrar que pode sair.
 * Toque = tirar (a peça fica vermelha enquanto o dedo está nela). Segurar e arrastar de lado = mudar de lugar.
 */
export function EditRow({ ids, render, removable, onRemove, onChange, fixed = [], stretch = false }: {
  ids: string[];
  render: (id: string) => React.ReactNode;
  removable: (id: string) => boolean;
  onRemove: (id: string) => void;
  onChange: (ids: string[]) => void;
  fixed?: string[]; // peças que não se mexem (ex.: o espaço flexível)
  stretch?: boolean; // peças com a mesma largura (barra de abas)
}) {
  const { theme } = useStore();
  const geo = useRef<Record<string, { x: number; w: number }>>({}).current;
  const tx = useRef<Record<string, Animated.Value>>({}).current;
  const pans = useRef<Record<string, PanResponderInstance>>({}).current;
  const [press, setPress] = useState<string | null>(null);
  const [drag, setDrag] = useState<string | null>(null);
  const [ins, setIns] = useState<number | null>(null);
  const [leaving, setLeaving] = useState<string | null>(null); // peça tocada: fica vermelha, encolhe e só então sai
  const leave = useRef(new Animated.Value(1)).current;
  const leavingRef = useRef(false);
  const idsRef = useRef(ids); idsRef.current = ids;
  const cb = useRef({ removable, onRemove, onChange }); cb.current = { removable, onRemove, onChange };
  const st = useRef({ dragging: false });
  const get = (id: string) => (tx[id] ||= new Animated.Value(0));

  const target = (id: string, dx: number) => {
    const g = geo[id];
    const c = g.x + g.w / 2 + dx;
    const others = idsRef.current.filter((o) => o !== id && geo[o]);
    let to = 0;
    others.forEach((o) => { if (geo[o].x + geo[o].w / 2 < c) to++; });
    const x = to === 0 ? (others[0] ? geo[others[0]].x : 0) : geo[others[to - 1]].x + geo[others[to - 1]].w;
    return { to, x };
  };
  const goAway = (id: string) => {
    if (leavingRef.current) return;
    leavingRef.current = true; bump(); setLeaving(id); leave.setValue(1);
    Animated.sequence([
      Animated.delay(dur(260)),
      Animated.timing(leave, { toValue: 0, duration: dur(200), easing: EASE_IN, useNativeDriver: true }),
    ]).start(() => { leavingRef.current = false; setLeaving(null); cb.current.onRemove(id); });
  };
  const reset = (id: string) => { setPress(null); setDrag(null); setIns(null); get(id).setValue(0); };
  const pan = (id: string) => (pans[id] ||= PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => !st.current.dragging,
    onPanResponderGrant: () => { if (leavingRef.current) return; st.current.dragging = false; setPress(id); tap(); },
    onPanResponderMove: (_e, g) => {
      if (!st.current.dragging && Math.abs(g.dx) > 8) { st.current.dragging = true; setDrag(id); setPress(null); }
      if (st.current.dragging && geo[id]) { get(id).setValue(g.dx); setIns(target(id, g.dx).x); }
    },
    onPanResponderRelease: (_e, g) => {
      const was = st.current.dragging;
      reset(id); st.current.dragging = false;
      if (!was) { if (Math.abs(g.dy) < 10 && cb.current.removable(id)) goAway(id); return; }
      if (!geo[id]) return;
      const others = idsRef.current.filter((o) => o !== id);
      others.splice(target(id, g.dx).to, 0, id);
      if (others.join('|') !== idsRef.current.join('|')) { bump(); cb.current.onChange(others); }
    },
    onPanResponderTerminate: () => { reset(id); st.current.dragging = false; },
  }));

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5, position: 'relative' }}>
      {ids.map((id) => {
        const isFixed = fixed.includes(id);
        const pressed = press === id || leaving === id, dragging = drag === id;
        const can = !isFixed && removable(id);
        const wrapStyle = isFixed ? { flex: 1, minWidth: 8 } : stretch ? { flex: 1 } : undefined;
        return (
          <Animated.View key={id} onLayout={(e) => { geo[id] = { x: e.nativeEvent.layout.x, w: e.nativeEvent.layout.width }; }}
            style={[wrapStyle, { transform: [{ translateX: get(id) }, { scale: leaving === id ? leave : 1 }], ...(Platform.OS === 'web' ? ({ userSelect: 'none' } as object) : null), zIndex: dragging ? 5 : 0, opacity: leaving === id ? leave : dragging ? 0.92 : 1 }]}
            {...(isFixed ? {} : pan(id).panHandlers)}>
            {isFixed ? (
              <View style={{ height: 36, alignItems: 'center', justifyContent: 'center' }}>
                <View style={{ alignSelf: 'stretch', borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: theme.line }} />
              </View>
            ) : (
              <View style={{
                minHeight: 38, minWidth: stretch ? 0 : 34, paddingHorizontal: stretch ? 2 : 6, alignItems: 'center', justifyContent: 'center', borderRadius: Math.min(theme.r.sm + 2, 10),
                borderWidth: 1.5, borderStyle: 'dashed',
                borderColor: pressed ? RED : dragging ? theme.accent : theme.line,
                backgroundColor: pressed ? RED + '22' : dragging ? theme.soft : 'transparent',
              }}>
                <View style={{ opacity: pressed ? 0.45 : 1 }}>{render(id)}</View>
                {pressed && <View pointerEvents="none" style={{ position: 'absolute', left: 4, right: 4, top: '50%', height: 2, backgroundColor: RED, borderRadius: 1 }} />}
                {can && (
                  <View pointerEvents="none" style={{ position: 'absolute', top: -7, right: -7, width: 18, height: 18, borderRadius: 9, backgroundColor: pressed ? RED : theme.surface, borderWidth: 1.5, borderColor: RED, alignItems: 'center', justifyContent: 'center' }}>
                    <Icon name="close" size={11} color={pressed ? '#fff' : RED} strokeWidth={2.6} />
                  </View>
                )}
              </View>
            )}
          </Animated.View>
        );
      })}
      {ins !== null && <View pointerEvents="none" style={{ position: 'absolute', left: ins - 3, top: -2, bottom: -2, width: 3, borderRadius: 2, backgroundColor: theme.accent }} />}
    </View>
  );
}
