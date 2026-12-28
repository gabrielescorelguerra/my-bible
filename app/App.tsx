import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, PanResponder, StyleSheet, View } from 'react-native';
import { SafeAreaProvider, useSafeAreaInsets } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold } from '@expo-google-fonts/plus-jakarta-sans';
import { StoreProvider, useStore } from './src/store';
import { BottomNav, TabId } from './src/components/BottomNav';
import { Reader } from './src/screens/Reader';
import { LayoutScreen } from './src/screens/Layout';
import { Compare } from './src/screens/Compare';
import { TabsScreen } from './src/screens/Tabs';
import { Search } from './src/screens/Search';
import { NotesScreen } from './src/screens/Notes';
import { NoteEditor } from './src/screens/NoteEditor';
import { GegBridge } from './src/geg/ui';
import { PortalHost } from './src/components/Portal';
import { UndoToast } from './src/components/UndoToast';
import { Listener } from './src/components/Listener';
import { SettingsScreen } from './src/screens/Settings';
import { Ref } from './src/data/bible';
import { activateKeepAwakeAsync, deactivateKeepAwake } from 'expo-keep-awake';
import { requestFocus } from './src/lib/focus';
import { EASE_IN, EASE_OUT, dur, enter, shift } from './src/lib/anim';
import { bump, tap } from './src/lib/haptics';

type Route =
  | { name: 'compare'; book: number; chapter: number; verse: number }
  | { name: 'tabs' }
  | { name: 'search' }
  | { name: 'note'; id: string }
  | { name: 'layout' };

interface Layer { key: string; route: Route; anim: Animated.Value; closing: boolean }
const TAB_IDS: TabId[] = ['ler', 'notas', 'ajustes'];

function Shell() {
  const { dispatch, theme, state, newId } = useStore();
  const insets = useSafeAreaInsets();
  const [tab, setTab] = useState<TabId>('ler');
  const [visited, setVisited] = useState<Record<TabId, boolean>>({ ler: true, notas: false, ajustes: false });
  const [layers, setLayers] = useState<Layer[]>([]);
  const layersRef = useRef<Layer[]>([]);
  layersRef.current = layers;
  const settingsBack = useRef<(() => boolean) | null>(null);
  useEffect(() => { if (state.settings.keepAwake) activateKeepAwakeAsync('leitura').catch(() => {}); else deactivateKeepAwake('leitura').catch(() => {}); return () => { deactivateKeepAwake('leitura').catch(() => {}); }; }, [state.settings.keepAwake]);

  const tabAnim = useRef<Record<TabId, Animated.Value>>({ ler: new Animated.Value(1), notas: new Animated.Value(0), ajustes: new Animated.Value(0) }).current;
  const navH = 58 + insets.bottom + 1;
  const navAnim = useRef(new Animated.Value(navH)).current;
  const navHidden = layers.length > 0;
  useEffect(() => {
    Animated.timing(navAnim, { toValue: navHidden ? 0 : navH, duration: dur(200), easing: EASE_OUT, useNativeDriver: false }).start();
  }, [navHidden, navH]);

  const changeTab = useCallback((next: TabId) => {
    if (next === tab) { if (next === 'ajustes') settingsBack.current?.(); return; } // tocar de novo volta à lista de ajustes
    tap();
    setVisited((v) => ({ ...v, [next]: true }));
    Animated.parallel([
      Animated.timing(tabAnim[tab], { toValue: 0, duration: dur(130), easing: EASE_IN, useNativeDriver: true }),
      Animated.timing(tabAnim[next], { toValue: 1, duration: dur(230), easing: EASE_OUT, useNativeDriver: true }),
    ]).start();
    setTab(next);
  }, [tab]);

  const push = useCallback((route: Route) => {
    const anim = new Animated.Value(0);
    setLayers((l) => [...l, { key: newId(), route, anim, closing: false }]);
    enter(anim, 280).start();
  }, []);

  const pop = useCallback(() => {
    const cur = layersRef.current;
    let i = cur.length - 1;
    while (i >= 0 && cur[i].closing) i--;
    if (i < 0) return;
    const L = cur[i];
    setLayers((l) => l.map((x) => (x.key === L.key ? { ...x, closing: true } : x)));
    Animated.timing(L.anim, { toValue: 0, duration: dur(210), easing: EASE_IN, useNativeDriver: true }).start(() => {
      setLayers((l) => l.filter((x) => x.key !== L.key));
    });
  }, []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (layersRef.current.some((l) => !l.closing)) { pop(); return true; }
      if (tab === 'ajustes' && settingsBack.current?.()) return true;
      if (tab !== 'ler') { changeTab('ler'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [tab, changeTab, pop]);

  const goRef = (r: Ref, newTab = false) => {
    if (newTab) dispatch({ type: 'newTab', book: r.book, chapter: r.chapter });
    else dispatch({ type: 'goto', book: r.book, chapter: r.chapter });
    bump();
    if (r.verse) setTimeout(() => requestFocus(r), 30);
    layersRef.current.forEach((l) => l.anim.stopAnimation());
    setLayers([]);
    if (tab !== 'ler') changeTab('ler');
  };

  const newNote = () => {
    const t = state.tabs.find((x) => x.id === state.active) ?? state.tabs[0];
    const id = newId();
    const now = Date.now();
    dispatch({ type: 'noteSave', note: { id, book: t.book, chapter: t.chapter, text: '', created: now, updated: now } });
    push({ name: 'note', id });
  };

  const edge = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => true,
      onPanResponderRelease: (_e, g) => { if (g.dx > 70 || g.vx > 0.6) { bump(); pop(); } },
    }),
  ).current;
  const active = layers.filter((l) => !l.closing);
  const topAnim = layers.length ? layers[layers.length - 1].anim : null;
  const baseStyle = topAnim
    ? { opacity: topAnim.interpolate({ inputRange: [0, 1], outputRange: [1, 0.55] }), transform: [{ translateX: topAnim.interpolate({ inputRange: [0, 1], outputRange: [0, -22] }) }] }
    : null;

  const renderTab = (id: TabId) => {
    if (!visited[id]) return null;
    const a = tabAnim[id];
    return (
      <Animated.View key={id} pointerEvents={tab === id ? 'auto' : 'none'} importantForAccessibility={tab === id ? 'auto' : 'no-hide-descendants'}
        style={[StyleSheet.absoluteFill, { opacity: a, transform: [{ translateY: a.interpolate({ inputRange: [0, 1], outputRange: [10, 0] }) }] }]}>
        {id === 'ler' && (
          <Reader onCompare={(r) => push({ name: 'compare', ...r })} onTabs={() => push({ name: 'tabs' })} onSearch={() => push({ name: 'search' })}
            onOpenRef={(r) => goRef(r, true)} onSaved={() => changeTab('notas')} onLayout={() => push({ name: 'layout' })} navH={navH} covered={active.length > 0 || tab !== 'ler'} />
        )}
        {id === 'notas' && <NotesScreen onOpen={(nid) => push({ name: 'note', id: nid })} onNew={newNote} onGo={(r) => goRef(r)} />}
        {id === 'ajustes' && <SettingsScreen backRef={settingsBack} onLayout={() => push({ name: 'layout' })} />}
      </Animated.View>
    );
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg, overflow: 'hidden' }}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <View style={{ flex: 1 }}>
        <Animated.View style={[{ flex: 1 }, baseStyle]} pointerEvents={active.length ? 'none' : 'auto'}>
          {TAB_IDS.map(renderTab)}
        </Animated.View>
        {layers.map((l) => (
          <Animated.View key={l.key} style={[StyleSheet.absoluteFill, { backgroundColor: theme.bg, opacity: l.anim, transform: [{ translateX: l.anim.interpolate({ inputRange: [0, 1], outputRange: [shift(44), 0] }) }] }]}>
            {l.route.name === 'compare' && <Compare book={l.route.book} chapter={l.route.chapter} verse={l.route.verse} onBack={pop} />}
            {l.route.name === 'tabs' && <TabsScreen onClose={pop} />}
            {l.route.name === 'layout' && <LayoutScreen onBack={pop} />}
            {l.route.name === 'search' && <Search onBack={pop} onPick={(r) => goRef(r)} />}
            {l.route.name === 'note' && <NoteEditor id={l.route.id} onBack={pop} onOpenRef={(r) => goRef(r, true)} onOpenPassage={(r) => goRef(r)} />}
            {!l.closing && <View {...edge.panHandlers} style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: 18 }} />}
          </Animated.View>
        ))}
        <Listener onOpen={(r, nt) => goRef(r, nt)} />
        <UndoToast />
      </View>
      <Animated.View style={{ height: navAnim, overflow: 'hidden' }}>
        <BottomNav value={tab} onChange={changeTab} />
      </Animated.View>
      <PortalHost />
    </View>
  );
}

export default function App() {
  const [fontsLoaded] = useFonts({
    Inter_400Regular: require('./assets/fonts/Inter_400Regular.ttf'),
    Inter_500Medium: require('./assets/fonts/Inter_500Medium.ttf'),
    Inter_600SemiBold: require('./assets/fonts/Inter_600SemiBold.ttf'),
    Inter_700Bold: require('./assets/fonts/Inter_700Bold.ttf'),
    Literata_400Regular: require('./assets/fonts/Literata_400Regular.ttf'),
    Literata_400Regular_Italic: require('./assets/fonts/Literata_400Regular_Italic.ttf'),
    Literata_600SemiBold: require('./assets/fonts/Literata_600SemiBold.ttf'),
    SourceSerif4_400Regular: require('./assets/fonts/SourceSerif4_400Regular.ttf'),
    SourceSerif4_600SemiBold: require('./assets/fonts/SourceSerif4_600SemiBold.ttf'),
    Newsreader_400Regular: require('./assets/fonts/Newsreader_400Regular.ttf'),
    Newsreader_600SemiBold: require('./assets/fonts/Newsreader_600SemiBold.ttf'),
    PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold,
    Lora_400Regular: require('./assets/fonts/Lora_400Regular.ttf'),
    Lora_600SemiBold: require('./assets/fonts/Lora_600SemiBold.ttf'),
    Merriweather_400Regular: require('./assets/fonts/Merriweather_400Regular.ttf'),
    Merriweather_600SemiBold: require('./assets/fonts/Merriweather_600SemiBold.ttf'),
    EBGaramond_400Regular: require('./assets/fonts/EBGaramond_400Regular.ttf'),
    EBGaramond_600SemiBold: require('./assets/fonts/EBGaramond_600SemiBold.ttf'),
    CrimsonPro_400Regular: require('./assets/fonts/CrimsonPro_400Regular.ttf'),
    CrimsonPro_600SemiBold: require('./assets/fonts/CrimsonPro_600SemiBold.ttf'),
    AtkinsonHyperlegible_400Regular: require('./assets/fonts/AtkinsonHyperlegible_400Regular.ttf'),
    AtkinsonHyperlegible_700Bold: require('./assets/fonts/AtkinsonHyperlegible_700Bold.ttf'),
  });
  return (
    <SafeAreaProvider>
      <StoreProvider>
        <Gate fonts={fontsLoaded} />
      </StoreProvider>
    </SafeAreaProvider>
  );
}

function Gate({ fonts }: { fonts: boolean }) {
  const { state, theme } = useStore();
  if (!fonts || !state.ready) return <View style={{ flex: 1, backgroundColor: theme.bg }} />;
  return <GegBridge><Shell /></GegBridge>;
}
