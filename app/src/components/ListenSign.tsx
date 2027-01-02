import React, { useEffect, useRef } from 'react';
import { Animated, Easing, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { useStore } from '../store';
import { FONT, READ_FONTS, tileBg } from '../theme';
import { MOTION } from '../lib/anim';
import { pushLevel } from '../lib/listen';
import { Icon } from './Icon';
import { Touch } from './Touch';
import { UIText } from './ui';

/** Como o app mostra que está ouvindo. */
export type ListenUi = 'pulso' | 'onda' | 'linha' | 'topo';
export const LISTEN_UIS: { id: ListenUi; name: string; hint: string }[] = [
  { id: 'pulso', name: 'Pulso', hint: 'Microfone redondo; o halo cresce com a voz' },
  { id: 'onda', name: 'Onda', hint: 'Uma onda no centro, que se abre quando alguém fala' },
  { id: 'linha', name: 'Linha', hint: 'Só um traço na borda de baixo, que se alarga com a voz' },
  { id: 'topo', name: 'No topo', hint: 'O microfone fica na barra de cima; nada sobre o texto' },
];

const range = (v: Animated.Value, a: number, b: number) => v.interpolate({ inputRange: [0, 1], outputRange: [a, b] });

/** Halo atrás do microfone: cresce com a voz. */
export function Halo({ level, size }: { level: Animated.Value; size: number }) {
  const { theme } = useStore();
  return <Animated.View pointerEvents="none" style={{ position: 'absolute', width: size, height: size, borderRadius: size / 2, backgroundColor: theme.accent, opacity: range(level, 0.1, 0.3), transform: [{ scale: range(level, 0.9, 1.5) }] }} />;
}

/** O sinal flutuante. Tocar nele para de ouvir. 'topo' não desenha nada aqui: quem mostra é a barra de cima. */
export function ListenSign({ kind, level, hearing, onStop }: { kind: ListenUi; level: Animated.Value; hearing: boolean; onStop?: () => void }) {
  const { theme } = useStore();
  const label = 'Ouvindo. Toque para parar';
  if (kind === 'topo') return null;
  if (kind === 'linha') return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 26, alignItems: 'center', justifyContent: 'flex-end', opacity: hearing ? 1 : 0.4 }}>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 22, opacity: range(level, 0, 0.22), transform: [{ scaleX: range(level, 0.16, 1) }] }}>
        <Svg width="100%" height={22} viewBox="0 0 100 22" preserveAspectRatio="none"><Path d="M0 22C22 22 30 2 50 2S78 22 100 22Z" fill={theme.accent} /></Svg>
      </Animated.View>
      <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 0, height: 3, borderRadius: 2, backgroundColor: theme.accent, transform: [{ scaleX: range(level, 0.16, 1) }] }} />
      <Touch onPress={onStop} kind="texto" accessibilityLabel={label} style={{ width: 130, height: 26 }} />
    </View>
  );
  if (kind === 'onda') return (
    <View pointerEvents="box-none" style={{ position: 'absolute', left: 0, right: 0, bottom: 14, alignItems: 'center' }}>
      <Touch onPress={onStop} accessibilityLabel={label} style={{ width: 104, height: 36, borderRadius: 18, overflow: 'hidden', backgroundColor: theme.surface, elevation: 4, shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 10, shadowOffset: { width: 0, height: 3 }, alignItems: 'center', justifyContent: 'center', opacity: hearing ? 1 : 0.55 }}>
        <Waves level={level} />
      </Touch>
    </View>
  );
  return (
    <View pointerEvents="box-none" style={{ position: 'absolute', right: 16, bottom: 16, width: 46, height: 46, alignItems: 'center', justifyContent: 'center', opacity: hearing ? 1 : 0.55 }}>
      <Halo level={level} size={46} />
      <Touch onPress={onStop} accessibilityLabel={label} style={{ width: 46, height: 46, borderRadius: 23, backgroundColor: theme.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="mic" size={22} color={theme.bg} active />
      </Touch>
    </View>
  );
}

const W = 34; // comprimento de uma onda
const SINE = (() => { let d = 'M0 14'; for (let i = 0; i < 6; i++) d += `q${W / 4} ${i % 2 ? 22 : -22} ${W / 2} 0`; return d; })();
/** Duas ondas correndo: quase retas em silêncio, altas com a voz. */
function Waves({ level }: { level: Animated.Value }) {
  const { theme } = useStore();
  const t = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (MOTION.reduced) return;
    const a = Animated.loop(Animated.timing(t, { toValue: 1, duration: 1100, easing: Easing.linear, useNativeDriver: true }));
    a.start();
    return () => a.stop();
  }, []);
  return (
    <View style={{ width: 64, height: 28, overflow: 'hidden' }}>
      {([[0.35, -W, 0, 0.75], [1, 0, -W, 1]] as const).map(([op, x0, x1, k], i) => (
        <Animated.View key={i} style={{ position: 'absolute', left: 0, top: 0, opacity: op, transform: [{ translateX: range(t, x0, x1) }, { scaleY: range(level, 0.28, k) }] }}>
          <Svg width={W * 3} height={28} viewBox={`0 0 ${W * 3} 28`}><Path d={SINE} fill="none" stroke={theme.accent} strokeWidth={3.2} strokeLinecap="round" /></Svg>
        </Animated.View>
      ))}
    </View>
  );
}

const VOICE = [0.1, 0.55, 0.9, 0.5, 0.8, 0.35, 0.95, 0.6, 0.2, 0.05, 0.05, 0.05]; // uma frase e uma pausa
/** Demonstração em Ajustes: um pedaço da leitura com uma voz simulada. */
export function ListenDemo() {
  const { state, theme } = useStore();
  const kind = state.settings.listenUi;
  const rf = READ_FONTS[state.settings.readFont];
  const level = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    let i = 0;
    const id = setInterval(() => pushLevel(level, VOICE[i++ % VOICE.length]), 200);
    return () => clearInterval(id);
  }, []);
  return (
    <View style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 10 }}>
      <View pointerEvents="none" style={{ height: 196, borderWidth: 1, borderColor: theme.line, borderRadius: Math.min(theme.r.md, 16), overflow: 'hidden' }}>
        <View style={{ height: 50, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: 14, paddingRight: 8 }}>
          <View style={{ height: 30, borderRadius: Math.min(theme.r.md, 15), backgroundColor: tileBg(theme), paddingHorizontal: 12, justifyContent: 'center' }}><UIText size={14} weight="semi">João 3</UIText></View>
          {kind === 'topo' && <ListenTop level={level} />}
        </View>
        <Text numberOfLines={4} style={{ paddingHorizontal: 16, fontFamily: rf.regular, fontSize: 16, lineHeight: 26, color: theme.ink2 }}>
          <Text style={{ fontFamily: FONT.sansSemi, fontSize: 10, color: theme.ink3 }}>16 </Text>Porque Deus amou o mundo de tal maneira que deu o seu Filho unigênito, para que todo aquele que nele crê não pereça, mas tenha a vida eterna.
        </Text>
        <ListenSign kind={kind} level={level} hearing />
      </View>
    </View>
  );
}

/** Microfone da barra de cima enquanto ouve. */
export function ListenTop({ level }: { level: Animated.Value }) {
  const { theme } = useStore();
  return (
    <View style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }}>
      <Halo level={level} size={28} />
      <Icon name="mic" size={22} color={theme.accent} active />
    </View>
  );
}
