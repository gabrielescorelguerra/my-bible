import React, { useEffect, useState } from 'react';
import { View } from 'react-native';
import { GegProvider, ProgressoOnda, Cobrinha } from '@geg-labs/native';
import { useStore } from '../store';
import { perfilDoEstilo } from './estilos';

/** Liga os componentes do GEG (cobrinha, onda) ao perfil do estilo escolhido. No Clássico não há perfil: usa o padrão. */
export function GegBridge({ children }: { children: React.ReactNode }) {
  const { state, theme } = useStore();
  const s = state.settings;
  const hex = /^#[0-9a-f]{6}$/i.test(s.accent) ? s.accent : undefined;
  const perfil = React.useMemo(() => perfilDoEstilo(s.style, hex), [s.style, hex]);
  return <GegProvider perfil={perfil} tema={theme.dark ? 'escuro' : 'claro'}>{children}</GegProvider>;
}

/** Cobrinha da casa atrás do cabeçalho (só nos estilos GEG que a usam). Fica discreta e não recebe toques. */
export function Snake({ height = 150 }: { height?: number }) {
  const { style, geg } = useStore();
  if (style.id === 'classico' || !geg || geg.cobrinha.posicao === 'nenhuma') return null;
  return <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, top: 0, height, overflow: 'hidden' }}><Cobrinha /></View>;
}

/* Progresso de leitura do capítulo: o Reader publica o valor; só este componente re-renderiza. */
const listeners = new Set<(v: number) => void>();
export const publishProgress = (v: number) => listeners.forEach((f) => f(v));

export function ReadWave() {
  const { style } = useStore();
  const [v, setV] = useState(0);
  useEffect(() => { listeners.add(setV); return () => { listeners.delete(setV); }; }, []);
  if (!style.wave) return null;
  return (
    <View style={{ paddingHorizontal: 20, height: 12, justifyContent: 'center' }}>
      <ProgressoOnda valor={v} rotulo="Progresso de leitura do capítulo" assenta />
    </View>
  );
}
