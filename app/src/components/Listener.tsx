import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, View } from 'react-native';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useStore } from '../store';
import { UIText } from './ui';
import { Icon } from './Icon';
import { usePresence } from '../lib/anim';
import { parseSpoken } from '../lib/speech';
import { loadChapter, Ref, refLabel } from '../data/bible';
import { tap } from '../lib/haptics';

const key = (r: Ref) => `${r.book}:${r.chapter}:${r.verse ?? 0}`;

/** Escuta continuamente (só com o app aberto) e oferece abrir o versículo que foi dito. */
export function Listener({ onOpen }: { onOpen: (r: Ref) => void }) {
  const { state, dispatch, theme } = useStore();
  const on = state.settings.listen && Platform.OS === 'android';
  const onRef = useRef(on);
  onRef.current = on;
  const [found, setFound] = useState<Ref | null>(null);
  const shown = useRef<{ k: string; at: number }>({ k: '', at: 0 });
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hide = useRef<ReturnType<typeof setTimeout> | null>(null);

  const start = () => {
    if (!onRef.current) return;
    try {
      ExpoSpeechRecognitionModule.start({ lang: 'pt-BR', interimResults: true, continuous: true, androidIntentOptions: { EXTRA_LANGUAGE_MODEL: 'web_search' } });
    } catch { /* tenta de novo no próximo 'end' */ }
  };

  useEffect(() => {
    if (!on) return;
    let cancelled = false;
    ExpoSpeechRecognitionModule.requestPermissionsAsync().then((p) => {
      if (cancelled) return;
      if (!p.granted) dispatch({ type: 'settings', patch: { listen: false } }); else start();
    }).catch(() => dispatch({ type: 'settings', patch: { listen: false } }));
    return () => { cancelled = true; try { ExpoSpeechRecognitionModule.abort(); } catch {} setFound(null); };
  }, [on]);

  useSpeechRecognitionEvent('end', () => { if (onRef.current) setTimeout(start, 400); });
  useSpeechRecognitionEvent('error', (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') dispatch({ type: 'settings', patch: { listen: false } }); });
  useSpeechRecognitionEvent('result', (e) => {
    const text = e.results[0]?.transcript;
    if (!text) return;
    const ref = parseSpoken(text, (b, c) => loadChapter('acf', b, c).length);
    if (!ref) return;
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => {
      const k = key(ref), now = Date.now();
      if (shown.current.k === k && now - shown.current.at < 20000) return;
      shown.current = { k, at: now };
      tap();
      setFound(ref);
      if (hide.current) clearTimeout(hide.current);
      hide.current = setTimeout(() => setFound(null), 15000);
    }, 800);
  });

  const last = useRef<Ref | null>(null);
  if (found) last.current = found;
  const p = usePresence(!!found, 240, 160);
  const r = last.current;
  if (!p.mounted || !r) return null;
  return (
    <Animated.View pointerEvents="box-none" style={{ position: 'absolute', left: 16, right: 16, bottom: 14, opacity: p.v, transform: [{ translateY: p.v.interpolate({ inputRange: [0, 1], outputRange: [16, 0] }) }] }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.line, borderRadius: theme.r.md, paddingLeft: 16, paddingRight: 4, minHeight: 56 }}>
        <View style={{ flex: 1, paddingVertical: 8 }}>
          <UIText size={15} weight="semi" numberOfLines={1}>{refLabel(r.book, r.chapter, r.verse)}</UIText>
          <UIText size={12} color={theme.ink3}>detectado</UIText>
        </View>
        <Pressable onPress={() => { setFound(null); onOpen(r); }} style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' }} accessibilityLabel="Abrir em nova aba">
          <UIText size={14} weight="semi" color={theme.accent}>Abrir em nova aba</UIText>
        </Pressable>
        <Pressable onPress={() => setFound(null)} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Dispensar">
          <Icon name="close" size={20} color={theme.ink3} />
        </Pressable>
      </View>
    </Animated.View>
  );
}
