import React, { useEffect, useState } from 'react';
import { Pressable, ScrollView, Switch, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { Hairline, IconButton, Segmented, UIText } from '../components/ui';
import { Icon } from '../components/Icon';
import { DragList } from '../components/DragList';
import { ReadWave } from '../geg/ui';
import { ACTION_PIECES, DEFAULT_LAYOUT, NAV_PIECES, Piece, TOP_PIECES, fixOrder } from '../lib/layout';
import { publishProgress } from '../geg/ui';
import { versionById } from '../data/versions';

/** Tela "Organizar tela": arraste as peças para mudar a posição; o olho mostra ou esconde. */
export function LayoutScreen({ onBack }: { onBack: () => void }) {
  const { state, dispatch, theme } = useStore();
  const insets = useSafeAreaInsets();
  const s = state.settings;
  const L = s.layout;
  const [scrollOn, setScrollOn] = useState(true);
  const setL = (patch: Partial<typeof L>) => dispatch({ type: 'settings', patch: { layout: { ...L, ...patch } } });
  const top = fixOrder(L.top, TOP_PIECES), actions = fixOrder(L.actions, ACTION_PIECES), nav = fixOrder(L.nav, NAV_PIECES);

  const topOff = (id: string) => L.off.includes(id) || (id === 'search' && !s.showSearch) || (id === 'tabs' && !s.showTabs) || (id === 'aa' && !s.showAa);
  const setTopOn = (id: string, on: boolean) => {
    if (id === 'search') dispatch({ type: 'settings', patch: { showSearch: on } });
    else if (id === 'tabs') dispatch({ type: 'settings', patch: { showTabs: on } });
    else if (id === 'aa') dispatch({ type: 'settings', patch: { showAa: on } });
    if (['listen', 'saved', 'version'].includes(id)) setL({ off: on ? L.off.filter((x) => x !== id) : [...L.off, id] });
  };
  const actionOff = (id: string) => L.actionsOff.includes(id);

  const row = (p: Piece, handle: React.ReactNode, active: boolean, on: boolean | null, toggle?: (v: boolean) => void) => (
    <View style={{ height: 56, flexDirection: 'row', alignItems: 'center', paddingLeft: 8, paddingRight: 16, backgroundColor: active ? theme.soft : theme.bg, borderBottomWidth: 1, borderBottomColor: theme.line, opacity: on === false ? 0.55 : 1 }}>
      {p.id === 'spacer' ? (
        <View style={{ flex: 1, marginLeft: 12, flexDirection: 'row', alignItems: 'center', gap: 10 }}>
          <View style={{ flex: 1, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: theme.ink3 }} />
          <UIText size={12} color={theme.ink3}>esquerda ↑ · direita ↓</UIText>
          <View style={{ flex: 1, borderTopWidth: 1.5, borderStyle: 'dashed', borderColor: theme.ink3 }} />
        </View>
      ) : (
        <View style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 12, marginLeft: 12 }}>
          <View style={{ width: 28, alignItems: 'center' }}>{p.icon ? <Icon name={p.icon} size={20} color={theme.ink2} /> : <UIText size={13} weight="semi" color={theme.ink2}>{p.id === 'aa' ? 'Aa' : p.id === 'version' ? versionById(s.version).code : p.id === 'passage' ? 'Jo' : ''}</UIText>}</View>
          <View style={{ flex: 1 }}>
            <UIText size={15} numberOfLines={1}>{p.label}</UIText>
            {p.hint ? <UIText size={11.5} color={theme.ink3} numberOfLines={1}>{p.hint}</UIText> : null}
          </View>
        </View>
      )}
      {toggle && !p.fixed ? (
        <Pressable onPress={() => toggle(!on)} hitSlop={8} accessibilityLabel={on ? `Esconder ${p.label}` : `Mostrar ${p.label}`} style={{ width: 40, height: 44, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={on ? 'eye' : 'eyeOff'} size={20} color={on ? theme.accent : theme.ink3} />
        </Pressable>
      ) : null}
      {handle}
    </View>
  );
  const handleIcon = (h: React.ReactNode) => (
    <View style={{ position: 'relative', width: 44, height: 56 }}>
      <View pointerEvents="none" style={{ position: 'absolute', inset: 0, alignItems: 'center', justifyContent: 'center' }}><Icon name="grip" size={22} color={theme.ink3} /></View>
      {h}
    </View>
  );

  const preview = (
    <View style={{ marginHorizontal: 20, marginTop: 6, borderRadius: theme.r.md, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.bg, overflow: 'hidden' }}>
      <View style={{ height: 46, flexDirection: 'row', alignItems: 'center', paddingHorizontal: 14, gap: 12 }}>
        {top.filter((id) => id === 'spacer' || !topOff(id)).map((id) => {
          if (id === 'spacer') return <View key={id} style={{ flex: 1 }} />;
          const p = TOP_PIECES.find((x) => x.id === id)!;
          if (id === 'passage') return <UIText key={id} size={14} weight="semi">João 3</UIText>;
          if (id === 'version') return <UIText key={id} size={12} color={theme.ink2}>{versionById(s.version).code}</UIText>;
          if (id === 'aa') return <UIText key={id} size={14} weight="semi" color={theme.ink2}>Aa</UIText>;
          return <Icon key={id} name={p.icon!} size={18} color={theme.ink2} />;
        })}
      </View>
      {s.progressPos === 'topo' && <ReadWave />}
      <View style={{ paddingHorizontal: 14, paddingVertical: 8, gap: 6 }}>
        {[88, 96, 70].map((w, i) => <View key={i} style={{ height: 6, width: `${w}%`, borderRadius: 3, backgroundColor: theme.line }} />)}
      </View>
      {s.progressPos === 'rodape' && <ReadWave />}
      <View style={{ height: 36, flexDirection: 'row', borderTopWidth: 1, borderTopColor: theme.line }}>
        {nav.map((id, i) => { const p = NAV_PIECES.find((x) => x.id === id)!; return <View key={id} style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}><Icon name={p.icon!} size={18} color={i === 0 ? theme.accent : theme.ink3} /></View>; })}
      </View>
    </View>
  );

  const Section = ({ title, hint }: { title: string; hint?: string }) => (
    <View style={{ paddingHorizontal: 20, paddingTop: 26, paddingBottom: 8 }}>
      <UIText size={12} weight="semi" color={theme.ink3} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>{title}</UIText>
      {hint ? <UIText size={12.5} color={theme.ink3} style={{ marginTop: 4, lineHeight: 18 }}>{hint}</UIText> : null}
    </View>
  );
  useEffect(() => { publishProgress(0.42); return () => publishProgress(0); }, []);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <View style={{ paddingTop: insets.top, height: 52 + insets.top, flexDirection: 'row', alignItems: 'center', paddingLeft: 8, paddingRight: 8 }}>
        <IconButton label="Voltar" onPress={onBack}><Icon name="back" color={theme.ink} /></IconButton>
        <UIText size={17} weight="semi" style={{ flex: 1, marginLeft: 4 }}>Organizar tela</UIText>
        <Pressable onPress={() => { dispatch({ type: 'settings', patch: { layout: DEFAULT_LAYOUT, showSearch: true, showTabs: true, showAa: true, progressPos: 'topo' } }); }} hitSlop={8} style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' }}>
          <UIText size={14} weight="med" color={theme.ink2}>Restaurar</UIText>
        </Pressable>
      </View>
      <ScrollView scrollEnabled={scrollOn} contentContainerStyle={{ paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
        {preview}

        <Section title="Barra do topo" hint="Segure o ícone ⋮⋮ e arraste. O que fica antes do “espaço” vai para a esquerda; o que fica depois, para a direita." />
        <DragList ids={top} setScrollEnabled={setScrollOn} onChange={(ids) => setL({ top: ids })}
          render={(id, handle, active) => { const p = TOP_PIECES.find((x) => x.id === id)!; return row(p, handleIcon(handle), active, id === 'spacer' ? null : !topOff(id), (v) => setTopOn(id, v)); }} />

        <Section title="Ao selecionar versículos" hint="Ordem dos botões que aparecem embaixo ao tocar num versículo." />
        <DragList ids={actions} setScrollEnabled={setScrollOn} onChange={(ids) => setL({ actions: ids })}
          render={(id, handle, active) => { const p = ACTION_PIECES.find((x) => x.id === id)!; return row(p, handleIcon(handle), active, !actionOff(id), (v) => setL({ actionsOff: v ? L.actionsOff.filter((x) => x !== id) : [...L.actionsOff, id] })); }} />

        <Section title="Barra inferior" hint="Ordem das abas do app." />
        <DragList ids={nav} setScrollEnabled={setScrollOn} onChange={(ids) => setL({ nav: ids })}
          render={(id, handle, active) => { const p = NAV_PIECES.find((x) => x.id === id)!; return row(p, handleIcon(handle), active, null); }} />
        <View style={{ paddingHorizontal: 20, paddingTop: 16, gap: 10 }}>
          <UIText size={14}>Rótulos das abas</UIText>
          <Segmented value={s.navLabels ? s.navMode : 'nenhum'} onChange={(v) => dispatch({ type: 'settings', patch: v === 'nenhum' ? { navLabels: false } : { navLabels: true, navMode: v as 'todos' | 'ativo' } })}
            options={[{ id: 'todos', label: 'Em todas' }, { id: 'ativo', label: 'Só na atual' }, { id: 'nenhum', label: 'Nenhum' }]} />
        </View>

        <Section title="Progresso de leitura" hint="Mostra quanto do capítulo você já rolou." />
        <View style={{ paddingHorizontal: 20, gap: 16 }}>
          <View style={{ gap: 8 }}>
            <UIText size={14}>Estilo</UIText>
            <Segmented value={s.progress} onChange={(v) => dispatch({ type: 'settings', patch: { progress: v } })} options={[{ id: 'auto', label: 'Do estilo' }, { id: 'onda', label: 'Onda' }, { id: 'linha', label: 'Linha' }, { id: 'nenhuma', label: 'Nenhuma' }]} />
          </View>
          <View style={{ gap: 8 }}>
            <UIText size={14}>Posição</UIText>
            <Segmented value={s.progressPos} onChange={(v) => dispatch({ type: 'settings', patch: { progressPos: v } })} options={[{ id: 'topo', label: 'Embaixo do topo' }, { id: 'rodape', label: 'Acima das abas' }]} />
          </View>
        </View>
      </ScrollView>
    </View>
  );
}
