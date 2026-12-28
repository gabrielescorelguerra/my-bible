import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Animated, PanResponder, Platform, ScrollView, ScrollViewInstance, Share, Text, View, useWindowDimensions } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import * as Clipboard from 'expo-clipboard';
import { Touch } from '../components/Touch';
import { useStore } from '../store';
import { Icon } from '../components/Icon';
import { IconButton, UIText, Hairline, Sheet } from '../components/ui';
import { VersionSheet, CommentSheet } from '../components/Sheets';
import { PassageSheet } from '../components/PassageSheet';
import { Comfort } from '../components/Comfort';
import { loadChapter, refLabel, verseKey, Ref } from '../data/bible';
import { BOOKS } from '../data/books';
import { versionById } from '../data/versions';
import { ReadWave, publishProgress } from '../geg/ui';
import { onFocus, requestFocus, requestNotesMode, takeFocus } from '../lib/focus';
import { TOP_PIECES, ACTION_PIECES, fixOrder } from '../lib/layout';
import { FONT, LINE_HEIGHTS, READ_FONTS, hlBg, tileBg } from '../theme';
import { Dotted, webLines } from '../components/Dotted';
import { renderLinked, sup } from '../lib/linked';
import { useBack } from '../components/ui';
import { EASE_IN, EASE_OUT, dur } from '../lib/anim';
import { Reveal, usePanel } from '../lib/panel';
import { HlPaint, Paint, paintMs } from '../components/HlPaint';
import { Portal } from '../components/Portal';
import { bump, tap } from '../lib/haptics';

interface Props {
  onCompare: (r: { book: number; chapter: number; verse: number }) => void;
  onTabs: () => void;
  onSearch: () => void;
  onOpenRef: (r: Ref) => void;
  onSaved: () => void;
  onLayout: () => void;
  navH: number; // altura das abas de baixo, que o painel de seleção cobre
  covered: boolean; // outra tela por cima: o painel de seleção sai da frente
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

export function Reader({ onCompare, onTabs, onSearch, onOpenRef, onSaved, onLayout, navH, covered, children }: Props) {
  const { state, dispatch, theme, tab } = useStore();
  const insets = useSafeAreaInsets();
  const winW = Math.min(useWindowDimensions().width, Platform.OS === 'web' ? 440 : 9999);
  const { settings } = state;
  const L = settings.layout;
  const rf = READ_FONTS[settings.readFont];
  const verses = useMemo(() => loadChapter(tab.version, tab.book, tab.chapter), [tab.version, tab.book, tab.chapter]);
  const paras = useMemo(() => (settings.verseLayout === 'linhas' ? verses.map((_, i) => [i + 1]) : paragraphs(verses)), [verses, settings.verseLayout]);
  const scroll = useRef<ScrollViewInstance>(null);

  const slide = useRef(new Animated.Value(0)).current; // deslocamento horizontal do texto
  const fade = useRef(new Animated.Value(1)).current;
  const enterFrom = useRef(0); // lado de onde o novo capítulo entra (−1, 0, +1)
  const swiping = useRef(false);

  const [sel, setSel] = useState<number[]>([]);
  const [colorsOpen, setColorsOpen] = useState(false);
  const [paint, setPaint] = useState<Paint | null>(null); // grifo sendo pintado agora
  const [flash, setFlash] = useState<number | null>(null);
  const paraY = useRef<Record<number, number>>({});
  const paraEls = useRef<Record<number, any>>({});
  const paraH = useRef<Record<number, number>>({});
  const focusFn = useRef<() => void>(() => {});
  const paraLines = useRef<Record<number, { text: string; y: number; height: number; x?: number; width?: number }[]>>({});
  const viewH = useRef(600);
  const scrollY = useRef(0);
  const barH = useRef(170);
  const posTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [sheet, setSheet] = useState<null | 'passage' | 'version' | 'comfort' | 'comment'>(null);


  /** Posição (y) de um versículo no conteúdo, estimada pelas linhas medidas do parágrafo. */
  const yOfVerse = (v: number): number | null => {
    const pi = paras.findIndex((p) => p.includes(v));
    const lines = paraLines.current[pi], y0 = paraY.current[pi];
    if (pi < 0 || y0 === undefined) return null;
    let start = 0, total = 0;
    for (const x of paras[pi]) { if (x === v) start = total; total += numLen(x) + verses[x - 1].length + 2; }
    if (!lines?.length) { const h = paraH.current[pi]; return h ? y0 + (start / total) * h : null; } // sem medida de linhas (web): estima pelo tamanho do texto
    let acc = 0;
    for (const ln of lines) { acc += ln.text.length; if (acc > start) return y0 + ln.y; }
    return y0 + lines[lines.length - 1].y;
  };
  const numLen = (x: number) => (settings.verseNums === 'ocultos' ? 0 : String(x).length);
  const runFocus = (verse: number, tries = 0) => {
    const y = yOfVerse(verse);
    if (y === null) { if (tries < 12) setTimeout(() => runFocus(verse, tries + 1), 120); return; }
    scroll.current?.scrollTo({ y: Math.max(0, y - viewH.current / 2 + 30), animated: true });
    setFlash(verse);
    setTimeout(() => setFlash((f) => (f === verse ? null : f)), 3200);
  };
  focusFn.current = tryFocus;
  function tryFocus() { const r = takeFocus(tab.book, tab.chapter); if (r?.verse) runFocus(r.verse); return !!r?.verse; }
  /** Volta para o versículo que estava no topo (ao trocar de aba ou reabrir o app). */
  const restore = (verse: number, tries = 0) => {
    const y = yOfVerse(verse);
    if (y === null) { if (tries < 12) setTimeout(() => restore(verse, tries + 1), 80); return; }
    scroll.current?.scrollTo({ y: Math.max(0, y - 6), animated: false });
  };
  const restoreFn = useRef(restore); restoreFn.current = restore;
  /** Guarda o versículo do topo quando a rolagem para. */
  const savePos = () => {
    let at = 1;
    if (scrollY.current > 20) for (let v = 1; v <= verses.length; v++) { const y = yOfVerse(v); if (y === null || y > scrollY.current + 12) break; at = v; }
    dispatch({ type: 'tabPos', id: tab.id, at });
  };
  const savePosFn = useRef(savePos); savePosFn.current = savePos;
  useEffect(() => {
    setSel([]); setColorsOpen(false); setPaint(null);
    scroll.current?.scrollTo({ y: 0, animated: false });
    publishProgress(0); setFlash(null);
    // entrada do novo capítulo: vem do lado do gesto (ou só fade, se veio de um seletor)
    slide.setValue(enterFrom.current * 36);
    fade.setValue(0);
    Animated.parallel([
      Animated.timing(slide, { toValue: 0, duration: dur(240), easing: EASE_OUT, useNativeDriver: true }),
      Animated.timing(fade, { toValue: 1, duration: dur(200), easing: EASE_OUT, useNativeDriver: true }),
    ]).start();
    enterFrom.current = 0;
    if (posTimer.current) clearTimeout(posTimer.current);
    const at = tab.at ?? 1;
    const t = setTimeout(() => { if (!tryFocus() && at > 1) restoreFn.current(at); }, 90);
    return () => clearTimeout(t);
  }, [tab.id, tab.book, tab.chapter]);
  useEffect(() => onFocus(() => setTimeout(() => focusFn.current(), 80)), []);

  // o versículo tocado não fica escondido atrás da barra de seleção
  useEffect(() => {
    if (!sel.length) return;
    const v = sel[sel.length - 1];
    const t = setTimeout(() => {
      const y = yOfVerse(v);
      if (y === null) return;
      const room = viewH.current - (barH.current - navH) - lh * 2;
      if (y - scrollY.current > room) scroll.current?.scrollTo({ y: y - room + lh, animated: true });
    }, 260);
    return () => clearTimeout(t);
  }, [sel]);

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

  const weightFont = settings.weight === 'forte' ? rf.semi : rf.regular;
  const linesOf = (i: number) => (Platform.OS === 'web' ? webLines(paraEls.current[i], lh) : paraLines.current[i]); // o navegador não avisa as linhas; mede na hora
  const spans = (p: number[]) => { let from = 0; return p.map((v) => { const r = { v, text: verses[v - 1], from }; from += r.text.length; return r; }); };
  const verseNode = (v: number) => {
    const hlIdx = state.highlights[keyOf(v)];
    const painting = !!paint?.verses.includes(v); // a cor está sendo desenhada atrás; o texto a recebe no fim
    const selected = sel.includes(v) || flash === v;
    const saved = state.saved[keyOf(v)] !== undefined;
    const mark = settings.verseMark;
    const body = verses[v - 1];
    const numColor = saved ? theme.accent : hlIdx !== undefined ? theme.ink : theme.ink3;
    return (
      <Text key={v} onPress={() => toggle(v)} suppressHighlighting
        style={{
          backgroundColor: painting ? undefined : hlIdx !== undefined ? hlBg(state.hlPalette[hlIdx]?.color, theme) : selected && (mark === 'fundo' || flash === v) ? theme.soft : undefined,
          textDecorationLine: selected && mark === 'sublinhado' ? 'underline' : 'none',
        }}>
        {settings.verseNums === 'ocultos' ? null : settings.verseNums === 'alinhado'
          ? <Text style={{ fontFamily: FONT.sansSemi, fontSize: Math.round(fs * 0.62), color: numColor }}>{v}{'\u00A0\u00A0'}</Text>
          : <Text style={{ fontFamily: FONT.sansSemi, fontSize: Math.round(fs * 0.9), lineHeight: lh, color: numColor }}>{sup(v)}{'\u00A0'}</Text>}
        {body}{' '}
      </Text>
    );
  };

  const linkStyle = { color: theme.accent, fontFamily: FONT.sansSemi, textDecorationLine: 'underline' as const };
  const commentBlock = (v: number) => (
    <Touch key={'c' + v} onPress={() => { setSel([v]); setSheet('comment'); }}
      style={{ backgroundColor: theme.soft, borderRadius: theme.r.md, paddingVertical: 11, paddingHorizontal: 14, marginTop: -4, marginBottom: 20 }}>
      <UIText size={12} weight="semi" style={{ marginBottom: 2 }}>Meu comentário · v. {v}</UIText>
      <Text style={{ fontFamily: FONT.sans, fontSize: 14, lineHeight: 21, color: theme.ink2 }}>
        {renderLinked(state.comments[keyOf(v)], (r) => onOpenRef(r), linkStyle)}
      </Text>
    </Touch>
  );

  const quick = state.settings.quickHighlight;
  const selecting = sel.length > 0;
  selectingRef.current = selecting;
  const bar = usePanel(selecting && !covered, settings.barAnim, 300);
  // o painel sai com o conteúdo que tinha, sem encolher no caminho
  const heldSel = useRef<number[]>([]);
  if (sel.length) heldSel.current = sel;
  const heldOpen = useRef(false);
  if (sel.length) heldOpen.current = colorsOpen;
  const psel = heldSel.current;
  const heldRemove = useRef(false);
  if (sel.length) heldRemove.current = sel.some((v) => state.highlights[keyOf(v)] !== undefined);
  const paintTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (paintTimer.current) clearTimeout(paintTimer.current); }, []);
  /** Grifa (ou tira o grifo, sem cor) com a animação escolhida em Ajustes. */
  const highlight = (color: number | null) => {
    if (!sel.length) return;
    bump();
    const list = color === null ? sel.filter((v) => state.highlights[keyOf(v)] !== undefined) : sel;
    const anim = settings.hlAnim;
    const ms = anim === 'nenhuma' ? 0 : color === null ? dur(200) : paintMs(anim, settings.hlSpeed, list.reduce((n, v) => n + verses[v - 1].length, 0));
    if (paintTimer.current) clearTimeout(paintTimer.current);
    if (ms) {
      setPaint({ id: Date.now(), verses: list, anim, ms, to: color === null ? undefined : hlBg(state.hlPalette[color]?.color, theme), strong: color === null ? undefined : state.hlPalette[color]?.color,
        old: Object.fromEntries(list.map((v) => { const h = state.highlights[keyOf(v)]; return [v, h === undefined ? undefined : hlBg(state.hlPalette[h]?.color, theme)]; })) });
      paintTimer.current = setTimeout(() => setPaint(null), ms + 90);
    } else setPaint(null);
    dispatch({ type: 'highlight', keys: sel.map(keyOf), color });
    setSel([]); setColorsOpen(false);
  };
  const hide = bar.v.interpolate({ inputRange: [0, 0.5], outputRange: [1, 0], extrapolate: 'clamp' }); // um cabeçalho sai antes de o outro entrar
  const show = bar.v.interpolate({ inputRange: [0.5, 1], outputRange: [0, 1], extrapolate: 'clamp' });
  const actionOrder = fixOrder(L?.actions, ACTION_PIECES);
  const hlCurrent = psel.length && psel.every((v) => state.highlights[keyOf(v)] === state.highlights[keyOf(psel[0])]) ? state.highlights[keyOf(psel[0])] : undefined;

  const topOrder = fixOrder(L?.top, TOP_PIECES);
  const topOff = (id: string) => !!L?.off.includes(id) || (id === 'search' && !settings.showSearch) || (id === 'tabs' && !settings.showTabs) || (id === 'aa' && !settings.showAa);
  // nome comprido e muitos botões no topo: usa a abreviação em vez de cortar
  const topIcons = topOrder.filter((id) => !['passage', 'version', 'spacer'].includes(id) && !topOff(id)).length;
  const shortTitle = (BOOKS[tab.book].name.length + String(tab.chapter).length + 1) * 9.5 + topIcons * 46 + (topOff('version') ? 0 : 72) + 62 > winW;
  const pill = Math.min(theme.r.md, 19);
  const renderTop = (id: string) => {
    switch (id) {
      case 'spacer': return <View key={id} style={{ flex: 1 }} />;
      case 'passage': return (
        <Touch key={id} onPress={() => setSheet('passage')} hitSlop={4} style={{ flexDirection: 'row', alignItems: 'center', gap: 4, height: 38, paddingLeft: 12, paddingRight: 8, borderRadius: pill, backgroundColor: tileBg(theme), flexShrink: 1 }} accessibilityLabel="Escolher livro e capítulo">
          <UIText size={17} weight="semi" numberOfLines={1} style={{ flexShrink: 1 }}>{shortTitle ? BOOKS[tab.book].abbr : BOOKS[tab.book].name} {tab.chapter}</UIText>
          <Icon name="chevDown" size={16} color={theme.ink3} strokeWidth={2} />
        </Touch>);
      case 'version': return (
        <Touch key={id} onPress={() => setSheet('version')} hitSlop={4} style={{ flexDirection: 'row', alignItems: 'center', gap: 3, height: 38, paddingLeft: 10, paddingRight: 7, borderRadius: pill, backgroundColor: tileBg(theme), marginLeft: 4 }} accessibilityLabel="Escolher versão">
          <UIText size={14} weight="med" color={theme.ink2}>{versionById(tab.version).code}</UIText>
          <Icon name="chevDown" size={14} color={theme.ink3} strokeWidth={2} />
        </Touch>);
      case 'search': return <IconButton key={id} label="Buscar" onPress={onSearch}><Icon name="search" color={theme.ink2} /></IconButton>;
      case 'tabs': return (
        <IconButton key={id} label="Abas" onPress={onTabs}>
          <Icon name="tabs" color={theme.ink2} />
          <UIText size={10} weight="semi" color={theme.accent} style={{ position: 'absolute', top: 6, right: 6 }}>{state.tabs.length}</UIText>
        </IconButton>);
      case 'aa': return (
        <IconButton key={id} label="Conforto de leitura" onPress={() => setSheet('comfort')}>
          <Text style={{ fontFamily: rf.semi, fontSize: 19, color: theme.ink2, letterSpacing: -0.4 }}>A<Text style={{ fontSize: 14 }}>a</Text></Text>
        </IconButton>);
      case 'listen': return (
        <IconButton key={id} label={settings.listen ? 'Parar de ouvir' : 'Ouvir versículos'} onPress={() => dispatch({ type: 'settings', patch: { listen: !settings.listen } })}>
          <Icon name="mic" color={settings.listen ? theme.accent : theme.ink2} active={settings.listen} />
        </IconButton>);
      case 'saved': return (
        <IconButton key={id} label="Versículos salvos" onPress={() => { requestNotesMode('salvos'); onSaved(); }}>
          <Icon name="bookmark" color={theme.ink2} />
        </IconButton>);
      default: return null;
    }
  };

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <View style={{ paddingTop: insets.top }}>
        {bar.mounted && (
          <Animated.View pointerEvents={selecting ? 'auto' : 'none'} style={{ position: 'absolute', left: 0, right: 0, top: insets.top, zIndex: 1, opacity: show, height: 52, flexDirection: 'row', alignItems: 'center', paddingLeft: 8, paddingRight: 20 }}>
            <IconButton label="Limpar seleção" onPress={() => { setSel([]); setColorsOpen(false); }}><Icon name="close" color={theme.ink} /></IconButton>
            <UIText weight="semi" size={15} style={{ marginLeft: 4 }}>{psel.length} {psel.length > 1 ? 'versículos' : 'versículo'}</UIText>
            <UIText size={13} color={theme.ink2} style={{ marginLeft: 8 }}>{psel.length ? refLabel(tab.book, tab.chapter, psel[0], psel[psel.length - 1]) : ''}</UIText>
          </Animated.View>
        )}
          <Animated.View pointerEvents={selecting ? 'none' : 'auto'} style={{ opacity: hide, height: 52, flexDirection: 'row', alignItems: 'center', paddingLeft: 12, paddingRight: 8, gap: 2 }}>
            {topOrder.filter((id) => id === 'spacer' || id === 'passage' || !topOff(id)).map(renderTop)}
          </Animated.View>
      </View>

      {settings.progressPos === 'topo' && <Animated.View style={{ opacity: hide }}><ReadWave /></Animated.View>}
      <Animated.View style={{ flex: 1, opacity: fade, transform: [{ translateX: slide }] }} {...pan.panHandlers}>
      <ScrollView ref={scroll} onLayout={(e) => { viewH.current = e.nativeEvent.layout.height; }} scrollEventThrottle={48} onScroll={(e) => { const { contentOffset: o, contentSize: c, layoutMeasurement: l } = e.nativeEvent; const max = c.height - l.height; scrollY.current = o.y; if (posTimer.current) clearTimeout(posTimer.current); posTimer.current = setTimeout(() => savePosFn.current(), 700); publishProgress(max > 0 ? Math.min(1, Math.max(0, o.y / max)) : 0); }} contentContainerStyle={{ paddingHorizontal: ({ estreita: 16, normal: 24, larga: 36 } as const)[settings.margins], paddingTop: 10, paddingBottom: 210 }} showsVerticalScrollIndicator={false}>
        {paras.map((p, i) => (
          <View key={i} onLayout={(e) => { paraY.current[i] = e.nativeEvent.layout.y; paraH.current[i] = e.nativeEvent.layout.height; }}>
            {p.some((v) => sel.includes(v) || paint?.verses.includes(v)) && !!linesOf(i)?.length && (
              <HlPaint key={`p${fs}-${lh}-${weightFont}`} paint={paint} lines={linesOf(i)!} verses={spans(p).filter(({ v }) => sel.includes(v) || paint?.verses.includes(v))} fs={fs} justify={settings.align === 'justificado'} textStyle={{ fontFamily: weightFont, fontSize: fs, lineHeight: lh }} />
            )}
            <Text ref={(r: any) => { paraEls.current[i] = r; }} onTextLayout={(e) => { paraLines.current[i] = e.nativeEvent.lines.map((l) => ({ text: l.text, y: l.y, height: l.height, x: l.x, width: l.width })); }} style={{ fontFamily: weightFont, fontSize: fs, lineHeight: lh, color: theme.ink, marginBottom: settings.verseLayout === 'linhas' ? 8 : 18, textAlign: settings.align === 'justificado' ? 'justify' : 'left' }}>{p.map(verseNode)}</Text>
            {settings.verseMark === 'pontilhado' && p.some((v) => sel.includes(v) || flash === v) && !!linesOf(i)?.length && (
              <Dotted key={`${fs}-${lh}-${weightFont}`} lines={linesOf(i)!} base={rf.base} verses={spans(p).filter(({ v }) => sel.includes(v) || flash === v)} fs={fs} color={theme.ink} justify={settings.align === 'justificado'}
                textStyle={{ fontFamily: weightFont, fontSize: fs, lineHeight: lh }} />
            )}
            {p.filter((v) => state.comments[keyOf(v)]).map(commentBlock)}
          </View>
        ))}
        <Hairline style={{ marginTop: 6 }} />
        <View style={{ flexDirection: 'row', gap: 10, paddingTop: 16 }}>
          <Touch onPress={() => goChapter(-1)} style={{ flex: 1, minHeight: 52, paddingHorizontal: 12, borderRadius: Math.min(theme.r.md, 16), backgroundColor: tileBg(theme), flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Icon name="chevL" size={18} color={theme.ink3} /><UIText size={14} color={theme.ink2} weight="med" numberOfLines={1} style={{ flexShrink: 1 }}>{prevLabel}</UIText>
          </Touch>
          <Touch onPress={() => goChapter(1)} style={{ flex: 1, minHeight: 52, paddingHorizontal: 12, borderRadius: Math.min(theme.r.md, 16), backgroundColor: tileBg(theme), flexDirection: 'row', alignItems: 'center', justifyContent: 'flex-end', gap: 6 }}>
            <UIText size={14} color={theme.accent} weight="semi" numberOfLines={1} style={{ flexShrink: 1 }}>{nextLabel}</UIText><Icon name="chevR" size={18} color={theme.accent} />
          </Touch>
        </View>
      </ScrollView>
      </Animated.View>
      {settings.progressPos === 'rodape' && <ReadWave />}

      {children}

      {bar.mounted && (
        <Portal>
        <Animated.View pointerEvents={selecting ? 'auto' : 'none'} onLayout={(e) => { barH.current = e.nativeEvent.layout.height - 40; }} style={[{ position: 'absolute', left: 0, right: 0, bottom: -40 /* sobra para a mola não descolar da borda */, backgroundColor: theme.surface, borderTopWidth: 1, borderLeftWidth: 1, borderRightWidth: 1, borderColor: theme.line, borderTopLeftRadius: theme.r.lg, borderTopRightRadius: theme.r.lg, paddingBottom: insets.bottom + 44, elevation: 10, shadowColor: '#000', shadowOpacity: 0.12, shadowRadius: 14, shadowOffset: { width: 0, height: -4 } }, bar.style]}>
          <View style={{ alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: theme.line, marginTop: 8 }} />
          <Reveal open={heldOpen.current || quick}>
            <View style={{ paddingTop: 10 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 10 }}>
                <UIText size={12} weight="semi" color={theme.ink3} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>Grifar</UIText>
                {heldRemove.current && (
                  <Touch hitSlop={8} accessibilityLabel="Remover grifo" onPress={() => highlight(null)}
                    style={{ minHeight: 30, paddingHorizontal: 12, borderRadius: 15, borderWidth: 1, borderColor: theme.line, justifyContent: 'center' }}>
                    <UIText size={12.5} weight="semi" color={theme.ink2}>Remover grifo</UIText>
                  </Touch>
                )}
              </View>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingBottom: 4 }}>
                {state.hlPalette.map((c, i) => {
                  const cur = hlCurrent === i;
                  return (
                    <Touch key={i} accessibilityLabel={`Grifar: ${c.name}`}
                      onPress={() => highlight(i)}
                      style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 42, paddingLeft: 8, paddingRight: 14, borderRadius: 21, backgroundColor: hlBg(c.color, theme), borderWidth: cur ? 2 : 1, borderColor: cur ? theme.ink : 'transparent' }}>
                      <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c.color, alignItems: 'center', justifyContent: 'center' }}>
                        {cur && <Icon name="check" size={16} color={lumOf(c.color) > 0.55 ? '#1a1a1a' : '#fff'} strokeWidth={2.6} />}
                      </View>
                      <UIText size={13} weight="semi" color={theme.ink} numberOfLines={1} style={{ maxWidth: 96 }}>{c.name || 'Sem nome'}</UIText>
                    </Touch>
                  );
                })}
              </ScrollView>
            </View>
          </Reveal>
          <View style={{ flexDirection: 'row', paddingHorizontal: 8, paddingTop: 8 }}>
            {actionOrder.filter((id) => !(L?.actionsOff ?? []).includes(id) && !(id === 'mark' && quick)).map((id) => {
              const savedAll = psel.length > 0 && psel.every((v) => state.saved[keyOf(v)] !== undefined);
              const defs: Record<string, [any, string, () => void, boolean]> = {
                mark: ['mark', 'Destacar', () => setColorsOpen((o) => !o), colorsOpen],
                comment: ['comment', 'Comentar', () => setSheet('comment'), false],
                save: ['bookmark', savedAll ? 'Salvo' : 'Salvar', () => { bump(); dispatch({ type: 'saveVerses', keys: sel.map(keyOf), on: !savedAll }); setSel([]); setColorsOpen(false); }, savedAll],
                copy: ['copy', 'Copiar', async () => { try { await Clipboard.setStringAsync(`${selText()}\n— ${selRef} (${versionById(tab.version).code})`); } catch {} setSel([]); }, false],
                compare: ['rows', 'Comparar', () => { onCompare({ book: tab.book, chapter: tab.chapter, verse: first }); }, false],
                share: ['share', 'Enviar', () => { Share.share({ message: `${selText()}\n— ${selRef} (${versionById(tab.version).code})` }).catch(() => {}); }, false],
              };
              const [icon, label, fn, on] = defs[id];
              return (
                <Touch key={id} onPress={fn} accessibilityLabel={label} style={{ flex: 1, height: 56, alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: theme.r.md, backgroundColor: on ? theme.soft : 'transparent' }}>
                  <Icon name={icon} size={22} color={on ? theme.accent : theme.ink2} active={on && id === 'save'} />
                  <UIText size={10.5} weight="med" color={on ? theme.accent : theme.ink2}>{label}</UIText>
                </Touch>
              );
            })}
          </View>
        </Animated.View>
        </Portal>
      )}

      <PassageSheet visible={sheet === 'passage'} onClose={() => setSheet(null)} book={tab.book} chapter={tab.chapter} onPick={(b, c, v) => { if (b === tab.book && c === tab.chapter && !v) scroll.current?.scrollTo({ y: 0, animated: true }); else dispatch({ type: 'goto', book: b, chapter: c }); if (v) setTimeout(() => requestFocus({ book: b, chapter: c, verse: v }), 250); }} />
      <VersionSheet visible={sheet === 'version'} onClose={() => setSheet(null)} current={tab.version} onPick={(id) => dispatch({ type: 'tabVersion', version: id })} />
      <Sheet visible={sheet === 'comfort'} onClose={() => setSheet(null)} maxHeight={0.7}><Comfort onLayout={() => { setSheet(null); setTimeout(onLayout, 180); }} /></Sheet>
      <CommentSheet visible={sheet === 'comment'} onClose={() => { setSheet(null); }} refText={selRef}
        initial={sel.length === 1 ? state.comments[keyOf(first)] ?? '' : ''}
        onSave={(t) => { if (sel.length) dispatch({ type: 'comment', key: keyOf(first), text: t }); setSel([]); }} />
    </View>
  );
}

const lumOf = (hex: string) => { if (!/^#[0-9a-f]{6}$/i.test(hex)) return 0.5; const n = parseInt(hex.slice(1), 16); return (0.299 * ((n >> 16) & 255) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
