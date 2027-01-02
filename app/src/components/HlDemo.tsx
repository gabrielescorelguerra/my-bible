import React, { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Text, View } from 'react-native';
import { useStore } from '../store';
import { FONT, LINE_HEIGHTS, READ_FONTS, hlBg } from '../theme';
import { sup } from '../lib/linked';
import { usePanel } from '../lib/panel';
import { TLine } from '../lib/segments';
import { webLines } from './Dotted';
import { HlPaint, Paint, paintMs } from './HlPaint';
import { Touch } from './Touch';
import { UIText } from './ui';
import { BarAction, SelectionBar, barFrame } from './SelectionBar';

const TEXT = 'Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito,';

const K = 0.8; // a barra aparece um pouco menor que a real
const ACTIONS: BarAction[] = ([['comment', 'Comentar'], ['bookmark', 'Salvar'], ['copy', 'Copiar'], ['rows', 'Comparar'], ['share', 'Enviar']] as const).map(([icon, label]) => ({ id: icon, icon, label, on: false, fn: () => {} }));

/** Demonstração do grifo em Ajustes: repete a cena inteira (painel entra, cor escolhida, texto pintado) a cada mudança. */
export function HlDemo() {
  const { state, theme } = useStore();
  const s = state.settings;
  const rf = READ_FONTS[s.readFont];
  const fs = Math.min(s.fontSize, 22), lh = Math.round(fs * LINE_HEIGHTS[s.lineHeight]);
  const [panel, setPanel] = useState(false);
  const [paint, setPaint] = useState<Paint | null>(null);
  const [lines, setLines] = useState<TLine[]>([]);
  const [on, setOn] = useState(true);
  const [w, setW] = useState(0);
  const shownStyle = useRef(s.barStyle);
  const el = useRef<any>(null);
  const n = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const first = useRef(true);
  const bar = usePanel(panel, s.barAnim, 190);
  const color = state.hlPalette[0]?.color ?? '#F2D45C';
  const to = hlBg(color, theme);
  const font = s.weight === 'forte' ? rf.semi : rf.regular;
  const clear = () => { timers.current.forEach(clearTimeout); timers.current = []; };
  useEffect(() => clear, []);
  const play = () => {
    clear();
    const l = Platform.OS === 'web' ? webLines(el.current, lh) : null;
    if (l) setLines(l);
    setOn(false); setPaint(null); setPanel(true);
    const wait = shownStyle.current === s.barStyle ? 1100 : 2200; // formato novo: mais tempo para olhar
    shownStyle.current = s.barStyle;
    const ms = paintMs(s.hlAnim, s.hlSpeed, TEXT.length);
    timers.current.push(setTimeout(() => {
      setPanel(false);
      if (!ms) { setOn(true); return; }
      setPaint({ verses: [16], to, strong: color, old: {}, anim: s.hlAnim, ms, id: ++n.current });
      timers.current.push(setTimeout(() => { setOn(true); setPaint(null); }, ms + 90));
    }, wait));
  };
  useEffect(() => { if (first.current) { first.current = false; const t = setTimeout(play, 500); timers.current.push(t); return; } play(); }, [s.hlAnim, s.hlSpeed, s.barAnim, s.barStyle, s.hlStrength]);
  const style = { fontFamily: font, fontSize: fs, lineHeight: lh };
  return (
    <View style={{ paddingHorizontal: 12, paddingTop: 8, paddingBottom: 10 }}>
      <Touch kind="peca" onPress={play} accessibilityLabel="Ver a animação de novo" onLayout={(e) => setW(e.nativeEvent.layout.width - 2)} style={{ borderWidth: 1, borderColor: theme.line, borderRadius: Math.min(theme.r.md, 16), overflow: 'hidden', paddingTop: 14, paddingHorizontal: 16, paddingBottom: 130 }}>
        <View>
          {lines.length > 0 && <HlPaint key={`${fs}-${lh}-${font}`} paint={paint} lines={lines} verses={[{ v: 16, text: TEXT, from: 0 }]} textStyle={style} justify={false} fs={fs} />}
          <Text ref={el} onTextLayout={(e) => { if (Platform.OS !== 'web') setLines(e.nativeEvent.lines.map((l) => ({ text: l.text, y: l.y, height: l.height, x: l.x, width: l.width }))); }} style={[style, { color: theme.ink }]}>
            <Text style={{ backgroundColor: on ? to : undefined }}><Text style={{ fontFamily: FONT.sansSemi, fontSize: Math.round(fs * 0.9), lineHeight: lh, color: theme.ink3 }}>{sup(16)}{'\u00A0'}</Text>{TEXT}</Text>
          </Text>
        </View>
        <UIText size={12.5} weight="med" color={theme.ink3} style={{ position: 'absolute', left: 16, bottom: 18 }}>Toque para ver de novo</UIText>
        {bar.mounted && w > 0 && (
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, bottom: 0, width: w / K, height: 180, transformOrigin: 'bottom left', transform: [{ scale: K }] }}>
            <Animated.View style={[barFrame(s.barStyle, theme, 0), s.barStyle === 'junto' ? { left: 16, right: 16, bottom: 30, opacity: bar.v } : bar.style]}>
              <SelectionBar kind={s.barStyle} open current={0} canRemove={false} onColor={() => {}} actions={ACTIONS} />
            </Animated.View>
          </View>
        )}
      </Touch>
    </View>
  );
}
