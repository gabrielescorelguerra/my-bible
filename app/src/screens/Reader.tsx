import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Pressable, ScrollView, ScrollViewInstance, Share, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { useStore } from '../store';
import { Icon } from '../components/Icon';
import { IconButton, UIText, Hairline, Sheet } from '../components/ui';
import { PassageSheet, VersionSheet, CommentSheet } from '../components/Sheets';
import { Comfort } from '../components/Comfort';
import { loadChapter, refLabel, verseKey, Ref } from '../data/bible';
import { BOOKS } from '../data/books';
import { versionById } from '../data/versions';
import { ReadWave, publishProgress } from '../geg/ui';
import { FONT, LINE_HEIGHTS, READ_FONTS, hlBg } from '../theme';
import { renderLinked, sup } from '../lib/linked';
import { useBack } from '../components/ui';
import { EASE_IN, EASE_OUT, dur, usePresence } from '../lib/anim';
import { bump, tap } from '../lib/haptics';

interface Props {
  onCompare: (r: { book: number; chapter: number; verse: number }) => void;
  onTabs: () => void;
  onSearch: () => void;
  onOpenRef: (r: Ref) => void;
  setNavHidden: (h: boolean) => void;
  /** Aviso flutuante (usado pela detecção de fala): referência a abrir em nova aba. */
  children?: React.ReactNode;
}

/** Divide o capítulo em parágrafos (≥4 versículos, quebrando ao fim de frase). */
function paragraphs(verses: string[]): number[][] {
  const out: number[][] = [];
  let cur: number[] = [];
  verses.forEach((t, i) => {
    cur.push(i + 1);
    if ((cur.length >= 4 && /[.!?”"]\s*$/.test(t)) || cur.length >= 8) { out.push(cur); cur = []; }
  });
  if (cur.length) out.push(cur);
  return out;
}

export function Reader({ onCompare, onTabs, onSearch, onOpenRef, setNavHidden, children }: Props) {
  const { state, dispatch, theme, tab } = useStore();
  const insets = useSafeAreaInsets();
  const { settings } = state;
  const rf = READ_FONTS[settings.readFont];
  const verses = useMemo(() => loadChapter(tab.version, tab.book, tab.chapter), [tab.version, tab.book, tab.chapter]);
  const paras = useMemo(() => paragraphs(verses), [verses]);
  const scroll = useRef<ScrollViewInstance>(null);

  const slide = useRef(new Animated.Value(0)).current; // deslocamento horizontal do texto
  const fade = useRef(new Animated.Value(1)).current;
  const enterFrom = useRef(0); // lado de onde o novo capítulo entra (−1, 0, +1)
  const swiping = useRef(false);

  const [sel, setSel] = useState<number[]>([]);
  const [colorsOpen, setColorsOpen] = useState(false);
  const [sheet, setSheet] = useState<null | 'passage' | 'version' | 'comfort' | 'comment'>(null);

  useEffect(() => {
    setSel([]); setColorsOpen(false);
    scroll.current?.scrollTo({ y: 0, animated: false });
    // entrada do novo capítulo: vem do lado do gesto (ou só fade, se veio de um seletor)
    slide.setValue(enterFrom.current * 36);
    fade.setValue(0);
    Animated.parallel([
      Animated.timing(slide, { toValue: 0, duration: dur(240), easing: EASE_OUT, useNativeDriver: true }),
      Animated.timing(fade, { toValue: 1, duration: dur(200), easing: EASE_OUT, useNativeDriver: true }),
    ]).start();
    enterFrom.current = 0;
  }, [tab.id, tab.book, tab.chapter]);
  useEffect(() => { setNavHidden(sel.length > 0); return () => setNavHidden(false); }, [sel.length]);

  useBack(sel.length ? () => { setSel([]); setColorsOpen(false); return true; } : null);
  const toggle = useCallback((v: number) => { tap(); setSel((s) => (s.includes(v) ? s.filter((x) => x !== v) : [...s, v].sort((a, b) => a - b))); }, []);
  const keyOf = (v: number) => verseKey(tab.book, tab.chapter, v);
  const fs = settings.fontSize;
  const lh = Math.round(fs * LINE_HEIGHTS[settings.lineHeight]);
  const first = sel[0];
  const last = sel[sel.length - 1];
  const selRef = sel.length ? refLabel(tab.book, tab.chapter, first, last) : '';
  const selText = () => sel.map((v) => `${v} ${verses[v - 1]}`).join(' ');

  const goChapter = (d: number) => {
    let b = tab.book, c = tab.chapter + d;
    if (c < 1) { b = (b + 65) % 66; c = BOOKS[b].chapters; }
    else if (c > BOOKS[b].chapters) { b = (b + 1) % 66; c = 1; }
    enterFrom.current = d; // próximo entra pela direita, anterior pela esquerda
    dispatch({ type: 'goto', book: b, chapter: c });
  };

  // deslizar para os lados troca de capítulo
  const goRef = useRef(goChapter);
  goRef.current = goChapter;
  const selectingRef = useRef(false);
  const pan = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponder: (_e, g) => !selectingRef.current && Math.abs(g.dx) > 16 && Math.abs(g.dx) > Math.abs(g.dy) * 2,
      onPanResponderGrant: () => { swiping.current = true; },
      onPanResponderMove: (_e, g) => {
        slide.setValue(g.dx * 0.45);
        fade.setValue(1 - Math.min(Math.abs(g.dx) / 320, 0.5));
      },
      onPanResponderRelease: (_e, g) => {
        swiping.current = false;
        const go = Math.abs(g.dx) > 90 || Math.abs(g.vx) > 0.7;
        if (!go) {
          Animated.parallel([
            Animated.spring(slide, { toValue: 0, useNativeDriver: true, bounciness: 0, speed: 22 }),
            Animated.timing(fade, { toValue: 1, duration: dur(140), useNativeDriver: true }),
          ]).start();
          return;
        }
        const dir = g.dx < 0 ? 1 : -1; // arrastar para a esquerda = próximo
        Animated.parallel([
          Animated.timing(slide, { toValue: -dir * 60, duration: dur(110), easing: EASE_IN, useNativeDriver: true }),
          Animated.timing(fade, { toValue: 0, duration: dur(110), useNativeDriver: true }),
        ]).start(() => { bump(); goRef.current(dir); });
      },
      onPanResponderTerminate: () => {
        swiping.current = false;
        Animated.parallel([
          Animated.spring(slide, { toValue: 0, useNativeDriver: true }),
          Animated.timing(fade, { toValue: 1, duration: dur(140), useNativeDriver: true }),
        ]).start();
      },
    }),
  ).current;
  const prevLabel = tab.chapter > 1 ? `${BOOKS[tab.book].name} ${tab.chapter - 1}` : `${BOOKS[(tab.book + 65) % 66].name} ${BOOKS[(tab.book + 65) % 66].chapters}`;
  const nextLabel = tab.chapter < BOOKS[tab.book].chapters ? `${BOOKS[tab.book].name} ${tab.chapter + 1}` : `${BOOKS[(tab.book + 1) % 66].name} 1`;

  const verseNode = (v: number) => {
    const hlIdx = state.highlights[keyOf(v)];
    const selected = sel.includes(v);
    return (
      <Text key={v} onPress={() => toggle(v)} suppressHighlighting
        style={{
          backgroundColor: hlIdx !== undefined ? hlBg(state.hlPalette[hlIdx]?.color, theme) : selected ? theme.soft : undefined,
          textDecorationLine: selected ? 'underline' : 'none',
        }}>
        <Text style={{ fontFamily: FONT.sansSemi, fontSize: Math.round(fs * 0.9), lineHeight: lh, color: theme.ink3 }}>{sup(v)}</Text>
        {' '}{verses[v - 1]}{' '}
      </Text>
    );
  };

  const linkStyle = { color: theme.accent, fontFamily: FONT.sansSemi, textDecorationLine: 'underline' as const };
  const commentBlock = (v: number) => (
    <Pressable key={'c' + v} onPress={() => { setSel([v]); setSheet('comment'); }}
      style={{ backgroundColor: theme.soft, borderRadius: theme.r.md, paddingVertical: 11, paddingHorizontal: 14, marginTop: -4, marginBottom: 20 }}>
      <UIText size={12} weight="semi" style={{ marginBottom: 2 }}>Meu comentário · v. {v}</UIText>
      <Text style={{ fontFamily: FONT.sans, fontSize: 14, lineHeight: 21, color: theme.ink2 }}>
        {renderLinked(state.comments[keyOf(v)], (r) => onOpenRef(r), linkStyle)}
      </Text>
    </Pressable>
  );

  const quick = state.settings.quickHighlight;
  const selecting = sel.length > 0;
  selectingRef.current = selecting;
  const bar = usePresence(selecting, 220, 150);
  const hlCurrent = sel.length && sel.every((v) => state.highlights[keyOf(v)] === state.highlights[keyOf(first)]) ? state.highlights[keyOf(first)] : undefined;

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <View style={{ paddingTop: insets.top }}>
        {selecting ? (
          <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', paddingLeft: 8, paddingRight: 20 }}>
            <IconButton label="Limpar seleção" onPress={() => { setSel([]); setColorsOpen(false); }}><Icon name="close" color={theme.ink} /></IconButton>
            <UIText weight="semi" size={15} style={{ marginLeft: 4 }}>{sel.length} {sel.length > 1 ? 'versículos' : 'versículo'}</UIText>
            <UIText size={13} color={theme.ink2} style={{ marginLeft: 8 }}>{selRef}</UIText>
          </View>
        ) : (
          <View style={{ height: 52, flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 8 }}>
            <Pressable onPress={() => setSheet('passage')} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }} accessibilityLabel="Escolher livro e capítulo">
              <UIText size={17} weight="semi">{BOOKS[tab.book].name} {tab.chapter}</UIText>
              <Icon name="chevDown" size={16} color={theme.ink3} strokeWidth={2} />
            </Pressable>
            <Pressable onPress={() => setSheet('version')} hitSlop={8} style={{ flexDirection: 'row', alignItems: 'center', gap: 3, marginLeft: 16 }} accessibilityLabel="Escolher versão">
              <UIText size={14} weight="med" color={theme.ink2}>{versionById(tab.version).code}</UIText>
              <Icon name="chevDown" size={14} color={theme.ink3} strokeWidth={2} />
            </Pressable>
            <View style={{ flex: 1 }} />
            {settings.showSearch && <IconButton label="Buscar" onPress={onSearch}><Icon name="search" color={theme.ink2} /></IconButton>}
            {settings.showTabs && <IconButton label="Abas" onPress={onTabs}>
              <Icon name="tabs" color={theme.ink2} />
              <UIText size={10} weight="semi" color={theme.accent} style={{ position: 'absolute', top: 6, right: 6 }}>{state.tabs.length}</UIText>
            </IconButton>}
            {settings.showAa && <IconButton label="Conforto de leitura" onPress={() => setSheet('comfort')}>
              <Text style={{ fontFamily: rf.semi, fontSize: 19, color: theme.ink2, letterSpacing: -0.4 }}>A<Text style={{ fontSize: 14 }}>a</Text></Text>
            </IconButton>}
          </View>
        )}
      </View>

      {!selecting && <ReadWave />}
      <Animated.View style={{ flex: 1, opacity: fade, transform: [{ translateX: slide }] }} {...pan.panHandlers}>
      <ScrollView ref={scroll} scrollEventThrottle={48} onScroll={(e) => { const { contentOffset: o, contentSize: c, layoutMeasurement: l } = e.nativeEvent; const max = c.height - l.height; publishProgress(max > 0 ? Math.min(1, Math.max(0, o.y / max)) : 0); }} contentContainerStyle={{ paddingHorizontal: ({ estreita: 16, normal: 24, larga: 36 } as const)[settings.margins], paddingTop: 10, paddingBottom: 210 }} showsVerticalScrollIndicator={false}>
        {paras.map((p, i) => (
          <View key={i}>
            <Text style={{ fontFamily: rf.regular, fontSize: fs, lineHeight: lh, color: theme.ink, marginBottom: 18, textAlign: settings.align === 'justificado' ? 'justify' : 'left' }}>{p.map(verseNode)}</Text>
            {p.filter((v) => state.comments[keyOf(v)]).map(commentBlock)}
          </View>
        ))}
        <Hairline style={{ marginTop: 6 }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', paddingTop: 6 }}>
          <Pressable onPress={() => goChapter(-1)} style={{ minHeight: 52, justifyContent: 'center', flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <Icon name="chevL" size={18} color={theme.ink3} /><UIText size={14} color={theme.ink2} weight="med">{prevLabel}</UIText>
          </Pressable>
          <Pressable onPress={() => goChapter(1)} style={{ minHeight: 52, justifyContent: 'center', flexDirection: 'row', alignItems: 'center', gap: 2 }}>
            <UIText size={14} color={theme.accent} weight="semi">{nextLabel}</UIText><Icon name="chevR" size={18} color={theme.accent} />
          </Pressable>
        </View>
      </ScrollView>
      </Animated.View>

      {children}

      {bar.mounted && (
        <Animated.View style={{ position: 'absolute', left: 0, right: 0, bottom: 0, opacity: bar.v, transform: [{ translateY: bar.v.interpolate({ inputRange: [0, 1], outputRange: [40, 0] }) }], backgroundColor: theme.surface, borderTopWidth: 1, borderTopColor: theme.line, paddingBottom: insets.bottom }}>
          {(colorsOpen || quick) && (
            <View style={{ paddingHorizontal: 20, paddingTop: quick ? 10 : 14, paddingBottom: quick ? 10 : 16, borderBottomWidth: 1, borderBottomColor: theme.line }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: quick ? 6 : 12 }}>
                <UIText size={12} weight="semi" color={theme.ink3} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>Grifar {sel.length > 1 ? `${sel.length} versículos` : 'versículo'}</UIText>
                {sel.some((v) => state.highlights[keyOf(v)] !== undefined) && (
                  <Pressable hitSlop={8} accessibilityLabel="Remover grifo" onPress={() => { dispatch({ type: 'highlight', keys: sel.map(keyOf), color: null }); setSel([]); setColorsOpen(false); }}
                    style={{ minHeight: 32, justifyContent: 'center' }}>
                    <UIText size={13} weight="semi" color={theme.accent}>Remover grifo</UIText>
                  </Pressable>
                )}
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10 }}>
                {state.hlPalette.map((c, i) => {
                  const cur = hlCurrent === i;
                  return (
                    <Pressable key={i} accessibilityLabel={`Grifar: ${c.name}`}
                      onPress={() => { bump(); dispatch({ type: 'highlight', keys: sel.map(keyOf), color: i }); setSel([]); setColorsOpen(false); }}
                      style={({ pressed }) => ({ alignItems: 'center', gap: 5, opacity: pressed ? 0.6 : 1, minWidth: 64 })}>
                      <View style={{ width: '100%', height: quick ? 38 : 46, borderRadius: theme.r.sm, backgroundColor: hlBg(c.color, theme), borderWidth: cur ? 2 : 1, borderColor: cur ? theme.accent : theme.line, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 10 }}>
                        {cur ? <Icon name="check" size={18} color={theme.ink} /> : <Text style={{ fontFamily: rf.regular, fontSize: 16, color: theme.ink }}>Aa</Text>}
                      </View>
                      <UIText size={11} weight={cur ? 'semi' : 'med'} color={cur ? theme.ink : theme.ink2} numberOfLines={1} style={{ maxWidth: 84 }}>{c.name || 'Sem nome'}</UIText>
                    </Pressable>
                  );
                })}
              </ScrollView>
            </View>
          )}
          <View style={{ flexDirection: 'row', height: 58 }}>
            {([
              ...(quick ? [] : [['mark', 'Destacar', () => setColorsOpen((o) => !o), colorsOpen]]),
              ['comment', 'Comentar', () => setSheet('comment'), false],
              ['copy', 'Copiar', async () => { try { await Clipboard.setStringAsync(`${selText()}\n— ${selRef} (${versionById(tab.version).code})`); } catch {} setSel([]); }, false],
              ['rows', 'Comparar', () => { onCompare({ book: tab.book, chapter: tab.chapter, verse: first }); }, false],
              ['share', 'Enviar', () => { Share.share({ message: `${selText()}\n— ${selRef} (${versionById(tab.version).code})` }).catch(() => {}); }, false],
            ] as [any, string, () => void, boolean][]).map(([icon, label, fn, on]) => (
              <Pressable key={label} onPress={fn} style={({ pressed }) => ({ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 3, opacity: pressed ? 0.5 : 1 })}>
                <Icon name={icon} size={22} color={on ? theme.accent : theme.ink2} />
                <UIText size={10.5} weight="med" color={on ? theme.accent : theme.ink2}>{label}</UIText>
              </Pressable>
            ))}
          </View>
        </Animated.View>
      )}

      <PassageSheet visible={sheet === 'passage'} onClose={() => setSheet(null)} book={tab.book} chapter={tab.chapter} onPick={(b, c) => dispatch({ type: 'goto', book: b, chapter: c })} />
      <VersionSheet visible={sheet === 'version'} onClose={() => setSheet(null)} current={tab.version} onPick={(id) => dispatch({ type: 'tabVersion', version: id })} />
      <Sheet visible={sheet === 'comfort'} onClose={() => setSheet(null)} maxHeight={0.7}><Comfort /></Sheet>
      <CommentSheet visible={sheet === 'comment'} onClose={() => { setSheet(null); }} refText={selRef}
        initial={sel.length === 1 ? state.comments[keyOf(first)] ?? '' : ''}
        onSave={(t) => { if (sel.length) dispatch({ type: 'comment', key: keyOf(first), text: t }); setSel([]); }} />
    </View>
  );
}
