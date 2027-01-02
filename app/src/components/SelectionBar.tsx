import React from 'react';
import { ScrollView, View, ViewStyle } from 'react-native';
import { useStore } from '../store';
import { Theme, hlBg, tileBg } from '../theme';
import { Reveal } from '../lib/panel';
import { Touch } from './Touch';
import { UIText } from './ui';
import { Icon, IconName } from './Icon';
import { lum } from './ColorSheet';

/** Formato da barra de seleção (cores de grifo e ações). */
export type BarStyle = 'painel' | 'compacta' | 'ilha' | 'junto';
export const BAR_STYLES: { id: BarStyle; name: string; hint: string }[] = [
  { id: 'painel', name: 'Painel', hint: 'Cores com nome e ações com rótulo, na largura toda' },
  { id: 'compacta', name: 'Compacta', hint: 'Uma linha só: cores e ícones. Cobre menos texto' },
  { id: 'ilha', name: 'Ilha', hint: 'Cartão solto da borda, com cores grandes' },
  { id: 'junto', name: 'Junto ao texto', hint: 'Balão ao lado do versículo, sem nada embaixo' },
];
export interface BarAction { id: string; icon: IconName; label: string; on: boolean; fn: () => void }
interface Props {
  kind: BarStyle;
  open: boolean; // cores à mostra
  current?: number; // cor que a seleção já tem
  canRemove: boolean;
  onColor: (i: number | null) => void;
  actions: BarAction[];
}

/** Moldura de cada formato: posição, cantos e sombra. `pad` é a área do sistema embaixo. */
export function barFrame(kind: BarStyle, theme: Theme, pad: number): ViewStyle {
  const shadow = { elevation: 10, shadowColor: '#000', shadowOpacity: 0.14, shadowRadius: 16 };
  const base: ViewStyle = { position: 'absolute', backgroundColor: theme.surface, borderColor: theme.line, ...shadow };
  if (kind === 'ilha') return { ...base, left: 12, right: 12, bottom: pad + 12, borderWidth: 1, borderRadius: Math.max(theme.r.lg, 8), shadowOffset: { width: 0, height: 6 } };
  if (kind === 'junto') return { ...base, borderWidth: 1, borderRadius: Math.max(Math.min(theme.r.lg, 22), 6), shadowOffset: { width: 0, height: 5 } };
  // preso à borda: 40 de sobra para a mola não descolar dela
  return { ...base, left: 0, right: 0, bottom: -40, paddingBottom: pad + (kind === 'compacta' ? 40 : 44), borderTopWidth: 1, borderLeftWidth: 1, borderRightWidth: 1, borderTopLeftRadius: theme.r.lg, borderTopRightRadius: theme.r.lg, shadowOffset: { width: 0, height: -4 } };
}

export function SelectionBar(p: Props) {
  if (p.kind === 'compacta') return <Compact {...p} />;
  if (p.kind === 'ilha') return <Island {...p} />;
  if (p.kind === 'junto') return <Bubble {...p} />;
  return <Panel {...p} />;
}

/** Bolinha de cor: a área de toque é maior que o desenho. */
function Dot({ i, size, hit, current, onColor }: { i: number; size: number; hit: number; current?: number; onColor: (i: number) => void }) {
  const { state, theme } = useStore();
  const c = state.hlPalette[i];
  const cur = current === i;
  return (
    <Touch kind="peca" onPress={() => onColor(i)} accessibilityLabel={`Grifar: ${c.name}`} accessibilityState={{ selected: cur }} style={{ width: hit, height: hit, borderRadius: hit / 2, alignItems: 'center', justifyContent: 'center' }}>
      {cur && <View style={{ position: 'absolute', width: size + 8, height: size + 8, borderRadius: size, borderWidth: 2, borderColor: theme.ink }} />}
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: c.color, alignItems: 'center', justifyContent: 'center' }}>
        {cur && <Icon name="check" size={Math.round(size * 0.56)} color={lum(c.color) > 0.55 ? '#1a1a1a' : '#fff'} strokeWidth={2.6} />}
      </View>
    </Touch>
  );
}
function Erase({ size, hit, onPress }: { size: number; hit: number; onPress: () => void }) {
  const { theme } = useStore();
  return (
    <Touch kind="peca" onPress={onPress} accessibilityLabel="Remover grifo" style={{ width: hit, height: hit, borderRadius: hit / 2, alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: size, height: size, borderRadius: size / 2, backgroundColor: tileBg(theme), alignItems: 'center', justifyContent: 'center' }}>
        <Icon name="erase" size={Math.round(size * 0.6)} color={theme.ink2} />
      </View>
    </Touch>
  );
}
/** Cores em linha: centradas quando cabem, roláveis quando não. */
function Dots({ size, hit, current, canRemove, onColor, center, pad = 10 }: Pick<Props, 'current' | 'canRemove' | 'onColor'> & { size: number; hit: number; center?: boolean; pad?: number }) {
  const { state } = useStore();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} keyboardShouldPersistTaps="handled" contentContainerStyle={{ flexGrow: 1, justifyContent: center ? 'space-evenly' : 'flex-start', paddingHorizontal: pad }}>
      {state.hlPalette.map((_, i) => <Dot key={i} i={i} size={size} hit={hit} current={current} onColor={onColor} />)}
      {canRemove && <Erase size={size} hit={hit} onPress={() => onColor(null)} />}
    </ScrollView>
  );
}
function IconAction({ a, flex, w = 42, h = 48 }: { a: BarAction; flex?: boolean; w?: number; h?: number }) {
  const { theme } = useStore();
  return (
    <Touch kind="peca" onPress={a.fn} accessibilityLabel={a.label} style={{ width: flex ? undefined : w, flex: flex ? 1 : undefined, height: h, borderRadius: Math.min(theme.r.md, 14), alignItems: 'center', justifyContent: 'center', backgroundColor: a.on ? theme.soft : 'transparent' }}>
      <Icon name={a.icon} size={22} color={a.on ? theme.accent : theme.ink2} active={a.on && a.id === 'save'} />
    </Touch>
  );
}
function Labeled({ actions }: { actions: BarAction[] }) {
  const { theme } = useStore();
  return (
    <View style={{ flexDirection: 'row', paddingHorizontal: 8, paddingTop: 8 }}>
      {actions.map((a) => (
        <Touch key={a.id} onPress={a.fn} accessibilityLabel={a.label} style={{ flex: 1, height: 56, alignItems: 'center', justifyContent: 'center', gap: 3, borderRadius: theme.r.md, backgroundColor: a.on ? theme.soft : 'transparent' }}>
          <Icon name={a.icon} size={22} color={a.on ? theme.accent : theme.ink2} active={a.on && a.id === 'save'} />
          <UIText size={10.5} weight="med" color={a.on ? theme.accent : theme.ink2} numberOfLines={1}>{a.label}</UIText>
        </Touch>
      ))}
    </View>
  );
}

function Panel({ open, current, canRemove, onColor, actions }: Props) {
  const { state, theme } = useStore();
  return (
    <>
      <View style={{ alignSelf: 'center', width: 36, height: 4, borderRadius: 2, backgroundColor: theme.line, marginTop: 8 }} />
      <Reveal open={open}>
        <View style={{ paddingTop: 10 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, marginBottom: 10 }}>
            <UIText size={12} weight="semi" color={theme.ink3} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>Grifar</UIText>
            {canRemove && (
              <Touch hitSlop={8} accessibilityLabel="Remover grifo" onPress={() => onColor(null)}
                style={{ minHeight: 30, paddingHorizontal: 12, borderRadius: 15, borderWidth: 1, borderColor: theme.line, justifyContent: 'center' }}>
                <UIText size={12.5} weight="semi" color={theme.ink2}>Remover grifo</UIText>
              </Touch>
            )}
          </View>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingHorizontal: 20, paddingBottom: 4 }}>
            {state.hlPalette.map((c, i) => {
              const cur = current === i;
              return (
                <Touch key={i} accessibilityLabel={`Grifar: ${c.name}`} onPress={() => onColor(i)}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 8, height: 42, paddingLeft: 8, paddingRight: 14, borderRadius: 21, backgroundColor: hlBg(c.color, theme), borderWidth: cur ? 2 : 1, borderColor: cur ? theme.ink : 'transparent' }}>
                  <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: c.color, alignItems: 'center', justifyContent: 'center' }}>
                    {cur && <Icon name="check" size={16} color={lum(c.color) > 0.55 ? '#1a1a1a' : '#fff'} strokeWidth={2.6} />}
                  </View>
                  <UIText size={13} weight="semi" color={theme.ink} numberOfLines={1} style={{ maxWidth: 96 }}>{c.name || 'Sem nome'}</UIText>
                </Touch>
              );
            })}
          </ScrollView>
        </View>
      </Reveal>
      <Labeled actions={actions} />
    </>
  );
}

function Compact({ open, actions, ...c }: Props) {
  const { theme } = useStore();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', height: 64, paddingRight: 8, paddingLeft: open ? 0 : 8 }}>
      {open && (<>
        <View style={{ flex: 1 }}><Dots size={30} hit={42} pad={8} {...c} /></View>
        <View style={{ width: 1, height: 28, backgroundColor: theme.line, marginHorizontal: 4 }} />
      </>)}
      {actions.map((a) => <IconAction key={a.id} a={a} flex={!open} w={actions.length > 5 ? 38 : 42} />)}
    </View>
  );
}

function Island({ open, actions, ...c }: Props) {
  const { theme } = useStore();
  return (
    <View style={{ paddingBottom: 8 }}>
      <Reveal open={open}>
        <View style={{ paddingTop: 12 }}>
          <Dots size={38} hit={50} center {...c} />
          <View style={{ height: 1, backgroundColor: theme.line, marginTop: 10, marginHorizontal: 16 }} />
        </View>
      </Reveal>
      <Labeled actions={actions} />
    </View>
  );
}

function Bubble({ open, actions, ...c }: Props) {
  const { theme } = useStore();
  return (
    <View style={{ padding: 6 }}>
      {open && (<>
        <Dots size={30} hit={42} center pad={0} {...c} />
        <View style={{ height: 1, backgroundColor: theme.line, marginVertical: 4, marginHorizontal: 8 }} />
      </>)}
      <View style={{ flexDirection: 'row' }}>{actions.map((a) => <IconAction key={a.id} a={a} flex h={42} />)}</View>
    </View>
  );
}
