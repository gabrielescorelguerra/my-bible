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
import { Icon } from './Icon';

const TEXT = 'Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito,';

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
  const el = useRef<any>(null);
  const n = useRef(0);
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);
  const first = useRef(true);
  const bar = usePanel(panel, s.barAnim, 64);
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
    const ms = paintMs(s.hlAnim, s.hlSpeed, TEXT.length);
    timers.current.push(setTimeout(() => {
      setPanel(false);
      if (!ms) { setOn(true); return; }
      setPaint({ verses: [16], to, strong: color, old: {}, anim: s.hlAnim, ms, id: ++n.current });
      timers.current.push(setTimeout(() => { setOn(true); setPaint(null); }, ms + 90));
    }, 850));
  };
  useEffect(() => { if (first.current) { first.current = false; const t = setTimeout(play, 500); timers.current.push(t); return; } play(); }, [s.hlAnim, s.hlSpeed, s.barAnim, s.hlStrength]);
  const style = { fontFamily: font, fontSize: fs, lineHeight: lh };
  return (
    <View style={{ paddingHorizontal: 12, paddingTop: 8, paddingBottom: 10 }}>
      <Touch kind="peca" onPress={play} accessibilityLabel="Ver a animação de novo" style={{ borderWidth: 1, borderColor: theme.line, borderRadius: Math.min(theme.r.md, 16), overflow: 'hidden', paddingTop: 14, paddingHorizontal: 16, paddingBottom: 60 }}>
        <View>
          {lines.length > 0 && <HlPaint key={`${fs}-${lh}-${font}`} paint={paint} lines={lines} verses={[{ v: 16, text: TEXT, from: 0 }]} textStyle={style} justify={false} fs={fs} />}
          <Text ref={el} onTextLayout={(e) => { if (Platform.OS !== 'web') setLines(e.nativeEvent.lines.map((l) => ({ text: l.text, y: l.y, height: l.height, x: l.x, width: l.width }))); }} style={[style, { color: theme.ink }]}>
            <Text style={{ backgroundColor: on ? to : undefined }}><Text style={{ fontFamily: FONT.sansSemi, fontSize: Math.round(fs * 0.9), lineHeight: lh, color: theme.ink3 }}>{sup(16)}{'\u00A0'}</Text>{TEXT}</Text>
          </Text>
        </View>
        <UIText size={12.5} weight="med" color={theme.ink3} style={{ position: 'absolute', left: 16, bottom: 18 }}>Toque para ver de novo</UIText>
        {bar.mounted && (
          <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 52, overflow: 'visible' }}>
            <DemoBar style={bar.style} />
          </View>
        )}
      </Touch>
    </View>
  );
}

function DemoBar({ style }: { style: any }) {
  const { state, theme } = useStore();
  return (
    <Animated.View style={[{ height: 92, borderTopWidth: 1, borderColor: theme.line, borderTopLeftRadius: Math.min(theme.r.lg, 16), borderTopRightRadius: Math.min(theme.r.lg, 16), backgroundColor: theme.surface, flexDirection: 'row', gap: 12, paddingHorizontal: 16, paddingTop: 12 }, style]}>
      {state.hlPalette.slice(0, 6).map((c, i) => (
        <View key={i} style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: c.color, alignItems: 'center', justifyContent: 'center' }}>{i === 0 && <Icon name="check" size={15} color="#1a1a1a" strokeWidth={2.6} />}</View>
      ))}
    </Animated.View>
  );
}
