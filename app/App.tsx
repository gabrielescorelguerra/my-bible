import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, BackHandler, Easing, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useFonts } from 'expo-font';
import { StoreProvider, useStore } from './src/store';
import { BottomNav, TabId } from './src/components/BottomNav';
import { Reader } from './src/screens/Reader';
import { Compare } from './src/screens/Compare';
import { TabsScreen } from './src/screens/Tabs';
import { Search } from './src/screens/Search';
import { NotesScreen } from './src/screens/Notes';
import { NoteEditor } from './src/screens/NoteEditor';
import { SettingsScreen } from './src/screens/Settings';
import { Ref } from './src/data/bible';

type Route =
  | { name: 'compare'; book: number; chapter: number; verse: number }
  | { name: 'tabs' }
  | { name: 'search' }
  | { name: 'note'; id: string };

/** Tela empilhada com entrada suave. */
function Pushed({ children }: { children: React.ReactNode }) {
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => { Animated.timing(t, { toValue: 1, duration: 220, easing: Easing.out(Easing.cubic), useNativeDriver: true }).start(); }, []);
  return (
    <Animated.View style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0, opacity: t, transform: [{ translateX: t.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) }] }}>
      {children}
    </Animated.View>
  );
}

function Shell() {
  const { dispatch, theme, state, newId } = useStore();
  const [tab, setTab] = useState<TabId>('ler');
  const [stack, setStack] = useState<Route[]>([]);
  const [navHidden, setNavHidden] = useState(false);
  const push = (r: Route) => setStack((s) => [...s, r]);
  const pop = useCallback(() => setStack((s) => s.slice(0, -1)), []);

  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length) { pop(); return true; }
      if (tab !== 'ler') { setTab('ler'); return true; }
      return false;
    });
    return () => sub.remove();
  }, [stack.length, tab]);

  const goRef = (r: Ref, newTab = false) => {
    if (newTab) dispatch({ type: 'newTab', book: r.book, chapter: r.chapter });
    else dispatch({ type: 'goto', book: r.book, chapter: r.chapter });
    setStack([]);
    setTab('ler');
  };

  const newNote = () => {
    const t = state.tabs.find((x) => x.id === state.active) ?? state.tabs[0];
    const id = newId();
    const now = Date.now();
    dispatch({ type: 'noteSave', note: { id, book: t.book, chapter: t.chapter, text: '', created: now, updated: now } });
    push({ name: 'note', id });
  };

  const top = stack[stack.length - 1];
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <StatusBar style={theme.dark ? 'light' : 'dark'} />
      <View style={{ flex: 1 }}>
        <View style={{ flex: 1, display: tab === 'ler' ? 'flex' : 'none' }}>
          <Reader onCompare={(r) => push({ name: 'compare', ...r })} onTabs={() => push({ name: 'tabs' })} onSearch={() => push({ name: 'search' })}
            onOpenRef={(r) => goRef(r, true)} setNavHidden={setNavHidden} />
        </View>
        {tab === 'notas' && <NotesScreen onOpen={(id) => push({ name: 'note', id })} onNew={newNote} />}
        {tab === 'ajustes' && <SettingsScreen />}
        {top && (
          <Pushed key={stack.length + top.name}>
            {top.name === 'compare' && <Compare book={top.book} chapter={top.chapter} verse={top.verse} onBack={pop} />}
            {top.name === 'tabs' && <TabsScreen onClose={pop} />}
            {top.name === 'search' && <Search onBack={pop} onPick={(r) => goRef(r)} />}
            {top.name === 'note' && <NoteEditor id={top.id} onBack={pop} onOpenRef={(r) => goRef(r, true)} onOpenPassage={(r) => goRef(r)} />}
          </Pushed>
        )}
      </View>
      {!navHidden && !stack.length && <BottomNav value={tab} onChange={setTab} />}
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
  return <Shell />;
}
