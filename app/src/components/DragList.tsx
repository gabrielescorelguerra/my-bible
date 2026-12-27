import React, { useRef, useState } from 'react';
import { Animated, PanResponder, View } from 'react-native';
import { dur } from '../lib/anim';
import { tap, bump } from '../lib/haptics';

/** Lista reordenável por arrastar: cada linha recebe uma "alça" (handle) que o dedo segura. Linhas de altura fixa. */
export function DragList({ ids, render, onChange, rowH = 56, setScrollEnabled }: {
  ids: string[];
  render: (id: string, handle: React.ReactNode, active: boolean) => React.ReactNode;
  onChange: (ids: string[]) => void;
  rowH?: number;
  setScrollEnabled?: (on: boolean) => void;
}) {
  const offs = useRef<Record<string, Animated.Value>>({}).current;
  const get = (id: string) => (offs[id] ||= new Animated.Value(0));
  const st = useRef({ from: 0, to: 0 });
  const [active, setActive] = useState<string | null>(null);
  const idsRef = useRef(ids); idsRef.current = ids;
  const cb = useRef({ onChange, setScrollEnabled }); cb.current = { onChange, setScrollEnabled };
  const pans = useRef<Record<string, ReturnType<typeof PanResponder.create>>>({}).current;

  const finish = (id: string) => {
    const { from, to } = st.current;
    Animated.timing(get(id), { toValue: (to - from) * rowH, duration: dur(120), useNativeDriver: false }).start(() => {
      const next = [...idsRef.current];
      next.splice(from, 1); next.splice(to, 0, id);
      Object.values(offs).forEach((v) => v.setValue(0));
      setActive(null);
      cb.current.setScrollEnabled?.(true);
      if (from !== to) { bump(); cb.current.onChange(next); }
    });
  };
  const pan = (id: string) => (pans[id] ||= PanResponder.create({
    onStartShouldSetPanResponder: () => true,
    onMoveShouldSetPanResponder: () => true,
    onPanResponderTerminationRequest: () => false,
    onPanResponderGrant: () => {
      const i = idsRef.current.indexOf(id);
      st.current = { from: i, to: i };
      setActive(id); tap();
      cb.current.setScrollEnabled?.(false);
    },
    onPanResponderMove: (_e, g) => {
      const n = idsRef.current.length, from = st.current.from;
      const to = Math.max(0, Math.min(n - 1, Math.round(from + g.dy / rowH)));
      get(id).setValue(g.dy);
      if (to !== st.current.to) {
        st.current.to = to; tap();
        idsRef.current.forEach((o, k) => {
          if (o === id) return;
          const target = from < k && k <= to ? -rowH : to <= k && k < from ? rowH : 0;
          Animated.timing(get(o), { toValue: target, duration: dur(140), useNativeDriver: false }).start();
        });
      }
    },
    onPanResponderRelease: () => finish(id),
    onPanResponderTerminate: () => finish(id),
  }));

  return (
    <View style={{ height: ids.length * rowH }}>
      {ids.map((id) => (
        <Animated.View key={id} style={{ height: rowH, transform: [{ translateY: get(id) }], zIndex: active === id ? 10 : 0, elevation: active === id ? 6 : 0 }}>
          {render(id, <View {...pan(id).panHandlers} style={{ width: 44, height: rowH, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Arrastar para mudar a posição" />, active === id)}
        </Animated.View>
      ))}
    </View>
  );
}
