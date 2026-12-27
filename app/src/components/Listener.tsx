import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, ScrollViewInstance, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { ExpoSpeechRecognitionModule, useSpeechRecognitionEvent } from 'expo-speech-recognition';
import { useStore } from '../store';
import { UIText } from './ui';
import { Icon } from './Icon';
import { shift, usePresence } from '../lib/anim';
import { bestRef, SPEECH_HINTS } from '../lib/speech';
import { loadChapter, Ref, refLabel } from '../data/bible';
import { versionById } from '../data/versions';
import { READ_FONTS } from '../theme';
import { tap } from '../lib/haptics';

const key = (r: Ref) => `${r.book}:${r.chapter}:${r.verse ?? 0}`;
const DEBOUNCE = [800, 600, 450];

/** Escuta continuamente (só com o app aberto) e oferece abrir o versículo que foi dito. */
export function Listener({ onOpen }: { onOpen: (r: Ref, newTab: boolean) => void }) {
  const { state, dispatch, theme, tab } = useStore();
  const insets = useSafeAreaInsets();
  const sens = state.settings.listenSens ?? 1;
  const on = state.settings.listen && Platform.OS === 'android';
  const onRef = useRef(on);
  onRef.current = on;
  const sensRef = useRef(sens);
  sensRef.current = sens;
  const tabRef = useRef(tab);
  tabRef.current = tab;
  const [sug, setSug] = useState<Ref | null>(null);
  const [recent, setRecent] = useState<Ref[]>([]);
  const [hearing, setHearing] = useState(false);
  const level = useRef(new Animated.Value(0)).current;
  const shown = useRef<{ k: string; at: number }>({ k: '', at: 0 });
  const lastFull = useRef<{ ref: Ref; at: number } | null>(null);
  const debounce = useRef<ReturnType<typeof setTimeout> | null>(null);
  const hide = useRef<ReturnType<typeof setTimeout> | null>(null);

  const start = () => {
    if (!onRef.current) return;
    try {
      ExpoSpeechRecognitionModule.start({
        lang: 'pt-BR', interimResults: true, continuous: true, maxAlternatives: 5,
        contextualStrings: SPEECH_HINTS,
        volumeChangeEventOptions: { enabled: true, intervalMillis: 200 },
        androidIntentOptions: { EXTRA_LANGUAGE_MODEL: 'free_form', EXTRA_SPEECH_INPUT_COMPLETE_SILENCE_LENGTH_MILLIS: 6000, EXTRA_SPEECH_INPUT_POSSIBLY_COMPLETE_SILENCE_LENGTH_MILLIS: 5000 },
      });
    } catch { /* tenta de novo no próximo 'end' */ }
  };

  useEffect(() => {
    if (!on) { setHearing(false); return; }
    let cancelled = false;
    ExpoSpeechRecognitionModule.requestPermissionsAsync().then((p) => {
      if (cancelled) return;
      if (!p.granted) dispatch({ type: 'settings', patch: { listen: false } }); else start();
    }).catch(() => dispatch({ type: 'settings', patch: { listen: false } }));
    return () => { cancelled = true; try { ExpoSpeechRecognitionModule.abort(); } catch {} setSug(null); setHearing(false); };
  }, [on]);

  // na prévia web não há microfone: permite simular uma sugestão (window.__sugerir({book,chapter,verse}))
  useEffect(() => { if (Platform.OS === 'web') (window as any).__sugerir = (r: Ref) => setSug(r); }, []);
  useSpeechRecognitionEvent('start', () => setHearing(true));
  useSpeechRecognitionEvent('end', () => { setHearing(false); if (onRef.current) setTimeout(start, 400); });
  useSpeechRecognitionEvent('volumechange', (e) => {
    Animated.timing(level, { toValue: Math.max(0, Math.min(1, (e.value + 2) / 11)), duration: 120, useNativeDriver: false }).start();
  });
  useSpeechRecognitionEvent('error', (e) => { if (e.error === 'not-allowed' || e.error === 'service-not-allowed') dispatch({ type: 'settings', patch: { listen: false } }); });
  useSpeechRecognitionEvent('result', (e) => {
    const texts = (e.results ?? []).map((r) => r.transcript).filter(Boolean);
    if (!texts.length) return;
    const t = tabRef.current;
    // se acabou de falar um livro/capítulo, "versículo 28" completa essa referência
    const prev = lastFull.current && Date.now() - lastFull.current.at < 30000 ? lastFull.current.ref : null;
    const found = bestRef(texts, { level: sensRef.current, ctx: prev ? { book: prev.book, chapter: prev.chapter } : { book: t.book, chapter: t.chapter }, maxVerse: (b, c) => loadChapter(t.version, b, c).length || 176 });
    if (!found) return;
    const ref = found.ref;
    if (debounce.current) clearTimeout(debounce.current);
    debounce.current = setTimeout(() => {
      const k = key(ref), now = Date.now();
      if (shown.current.k === k && now - shown.current.at < 20000) return;
      shown.current = { k, at: now };
      if (found.kind !== 'verse') lastFull.current = { ref, at: now };
      tap();
      setSug((cur) => { if (cur && key(cur) !== k) setRecent((r) => [cur, ...r.filter((x) => key(x) !== key(cur))].slice(0, 3)); return ref; });
      if (hide.current) clearTimeout(hide.current);
      hide.current = setTimeout(() => setSug(null), 25000);
    }, DEBOUNCE[sensRef.current] ?? 600);
  });

  const last = useRef<Ref | null>(null);
  if (sug) last.current = sug;
  const p = usePresence(!!sug, 260, 160);
  const r = last.current;
  const rf = READ_FONTS[state.settings.readFont];
  const chips = useRef<ScrollViewInstance>(null);
  const version = tab.version;
  const verses = r ? loadChapter(version, r.book, r.chapter) : [];
  const pick = (v: number) => { tap(); setSug((s) => (s ? { ...s, verse: v } : s)); if (hide.current) clearTimeout(hide.current); hide.current = setTimeout(() => setSug(null), 25000); };
  useEffect(() => { if (r?.verse) chips.current?.scrollTo({ x: Math.max(0, (r.verse - 1) * 46 - 120), animated: true }); }, [r?.verse, r?.chapter]);

  const bottom = insets.bottom + 10;
  return (
    <>
      {on && !sug && (
        <Pressable onPress={() => dispatch({ type: 'settings', patch: { listen: false } })} accessibilityLabel="Ouvindo. Toque para parar"
          style={{ position: 'absolute', right: 14, bottom: bottom + 64, flexDirection: 'row', alignItems: 'center', gap: 6, height: 30, paddingHorizontal: 10, borderRadius: 15, backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.line, opacity: hearing ? 1 : 0.55 }}>
          <Icon name="mic" size={15} color={theme.accent} />
          <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: 2, height: 14 }}>
            {[0.35, 0.6, 1, 0.6, 0.35].map((m, i) => (
              <Animated.View key={i} style={{ width: 3, borderRadius: 2, backgroundColor: theme.accent, height: level.interpolate({ inputRange: [0, 1], outputRange: [3, 3 + 11 * m] }) }} />
            ))}
          </View>
        </Pressable>
      )}
      {p.mounted && r && (
        <Animated.View pointerEvents="box-none" style={{ position: 'absolute', left: 12, right: 12, bottom, opacity: p.v, transform: [{ translateY: p.v.interpolate({ inputRange: [0, 1], outputRange: [shift(24), 0] }) }] }}>
          <View style={{ backgroundColor: theme.surface, borderWidth: 1, borderColor: theme.line, borderRadius: theme.r.lg, paddingTop: 12, elevation: 12, shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 16, shadowOffset: { width: 0, height: 6 } }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 16, paddingRight: 4 }}>
              <Icon name="mic" size={16} color={theme.accent} />
              <UIText size={11} weight="semi" color={theme.ink3} style={{ marginLeft: 8, letterSpacing: 1, textTransform: 'uppercase', flex: 1 }}>Ouvi · {versionById(version).code}</UIText>
              <Pressable onPress={() => setSug(null)} style={{ width: 40, height: 36, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Dispensar"><Icon name="close" size={18} color={theme.ink3} /></Pressable>
            </View>
            <View style={{ paddingHorizontal: 16, paddingBottom: 6 }}>
              <UIText size={22} weight="bold" numberOfLines={1} style={{ letterSpacing: -0.4 }}>{refLabel(r.book, r.chapter, r.verse)}</UIText>
              {r.verse ? (
                <Text numberOfLines={2} style={{ fontFamily: rf.regular, fontSize: 15, lineHeight: 22, color: theme.ink2, marginTop: 4 }}>{verses[r.verse - 1] ?? ''}</Text>
              ) : (
                <UIText size={13} color={theme.ink3} style={{ marginTop: 2 }}>Toque no versículo para ir direto a ele</UIText>
              )}
            </View>
            {verses.length > 0 && (
              <ScrollView ref={chips} onContentSizeChange={() => { if (r?.verse) chips.current?.scrollTo({ x: Math.max(0, (r.verse - 1) * 46 - 120), animated: false }); }} horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 12, paddingVertical: 6, gap: 6 }} style={{ flexGrow: 0 }}>
                {verses.map((_, i) => {
                  const on = r.verse === i + 1;
                  return (
                    <Pressable key={i} onPress={() => pick(i + 1)} accessibilityLabel={`Versículo ${i + 1}`}
                      style={{ minWidth: 40, height: 36, borderRadius: 18, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? theme.accent : 'transparent', borderWidth: 1, borderColor: on ? theme.accent : theme.line }}>
                      <UIText size={13} weight={on ? 'semi' : 'med'} color={on ? theme.bg : theme.ink2}>{i + 1}</UIText>
                    </Pressable>
                  );
                })}
              </ScrollView>
            )}
            {recent.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 2, gap: 12, alignItems: 'center' }} style={{ flexGrow: 0 }}>
                <UIText size={11.5} color={theme.ink3}>Antes:</UIText>
                {recent.map((x) => (
                  <Pressable key={key(x)} onPress={() => { setRecent((rr) => [r, ...rr.filter((y) => key(y) !== key(x))].slice(0, 3)); setSug(x); }} hitSlop={6}>
                    <UIText size={12.5} weight="med" color={theme.accent}>{refLabel(x.book, x.chapter, x.verse)}</UIText>
                  </Pressable>
                ))}
              </ScrollView>
            )}
            <View style={{ flexDirection: 'row', borderTopWidth: 1, borderTopColor: theme.line, marginTop: 8 }}>
              <Pressable onPress={() => { const x = r; setSug(null); onOpen(x, false); }} style={{ flex: 1, minHeight: 48, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Abrir nesta aba">
                <UIText size={14} weight="semi" color={theme.ink2}>Abrir aqui</UIText>
              </Pressable>
              <View style={{ width: 1, backgroundColor: theme.line }} />
              <Pressable onPress={() => { const x = r; setSug(null); onOpen(x, true); }} style={{ flex: 1.3, minHeight: 48, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Abrir em nova aba">
                <UIText size={14} weight="semi" color={theme.accent}>Abrir em nova aba</UIText>
              </Pressable>
            </View>
          </View>
        </Animated.View>
      )}
    </>
  );
}
