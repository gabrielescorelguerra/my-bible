import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import Svg, { Defs, LinearGradient, Rect, Stop } from 'react-native-svg';
import { GegProvider, ProgressoOnda, Cobrinha } from '@geg-labs/native';
import { useStore } from '../store';
import { isBaseTheme } from '../theme';
import { perfilDoEstilo } from './estilos';

/** Liga os componentes do GEG (cobrinha, onda) ao perfil do estilo escolhido. No Clássico não há perfil: usa o padrão. */
export function GegBridge({ children }: { children: React.ReactNode }) {
  const { state, theme } = useStore();
  const s = state.settings;
  // cor escolhida ou tema próprio: a cobrinha e a onda acompanham
  const hex = s.accent !== 'tema' || !isBaseTheme(s.theme) ? theme.accent : undefined;
  const perfil = React.useMemo(() => perfilDoEstilo(s.style, hex), [s.style, hex]);
  return <GegProvider perfil={perfil} tema={theme.dark ? 'escuro' : 'claro'}>{children}</GegProvider>;
}

/** Cobrinha da casa atrás do cabeçalho (só nos estilos GEG que a usam). Fica discreta e não recebe toques. */
export function Snake({ height = 150 }: { height?: number }) {
  const { style, geg, theme } = useStore();
  if (style.id === 'classico' || !geg || geg.cobrinha.posicao === 'nenhuma') return null;
  return <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height, overflow: 'hidden' }}>
    <Cobrinha />
    <Svg width="100%" height={height} style={{ position: 'absolute', left: 0, top: 0 }}>
      <Defs><LinearGradient id="some" x1="0" y1="0" x2="0" y2="1"><Stop offset="0.35" stopColor={theme.bg} stopOpacity={0} /><Stop offset="1" stopColor={theme.bg} stopOpacity={1} /></LinearGradient></Defs>
      <Rect x="0" y="0" width="100%" height={height} fill="url(#some)" />
    </Svg>
  </View>;
}

/* Progresso de leitura do capítulo: o Reader publica o valor; só este componente re-renderiza. */
const listeners = new Set<(v: number) => void>();
export const publishProgress = (v: number) => listeners.forEach((f) => f(v));

/** Barra de progresso de leitura: onda (GEG), linha fina ou nenhuma. Posição (topo/rodapé) é decidida por quem a coloca. */
export function ReadWave() {
  const { style, state, theme } = useStore();
  const [v, setV] = useState(0);
  useEffect(() => { listeners.add(setV); return () => { listeners.delete(setV); }; }, []);
  const p = state.settings.progress;
  const mode = p === 'auto' ? (style.wave ? 'onda' : 'nenhuma') : p;
  if (mode === 'nenhuma') return null;
  if (mode === 'linha') {
    return (
      <View style={{ paddingHorizontal: 20, height: 12, justifyContent: 'center' }} accessibilityRole="progressbar" accessibilityLabel="Progresso de leitura do capítulo" accessibilityValue={{ min: 0, max: 100, now: Math.round(v * 100) }}>
        <View style={{ height: 3, borderRadius: 2, backgroundColor: theme.line, overflow: 'hidden' }}>
          <View style={{ width: `${Math.round(v * 1000) / 10}%`, height: '100%', borderRadius: 2, backgroundColor: theme.accent }} />
        </View>
      </View>
    );
  }
  return (
    <View style={{ paddingHorizontal: 20, height: 12, justifyContent: 'center' }}>
      <ProgressoOnda valor={v} rotulo="Progresso de leitura do capítulo" assenta />
    </View>
  );
}
