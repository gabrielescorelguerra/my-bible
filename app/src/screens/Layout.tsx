import React, { useEffect } from 'react';
import { Pressable, ScrollView, Text, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { IconButton, Segmented, UIText } from '../components/ui';
import { Icon } from '../components/Icon';
import { EditRow } from '../components/EditRow';
import { ReadWave, publishProgress } from '../geg/ui';
import { ACTION_PIECES, DEFAULT_LAYOUT, NAV_PIECES, Piece, TOP_PIECES, fixOrder } from '../lib/layout';
import { versionById } from '../data/versions';
import { loadChapter } from '../data/bible';
import { BOOKS } from '../data/books';
import { READ_FONTS, hlBg } from '../theme';

const RED = '#D64545';

/**
 * Organizar tela: a tela da Bíblia aparece de verdade, em modo de edição.
 * Toque numa peça para tirá-la (ela fica vermelha), segure e arraste para mudar de lugar, toque em "+" para voltar com uma peça.
 */
export function LayoutScreen({ onBack }: { onBack: () => void }) {
  const { state, dispatch, theme, style, tab } = useStore();
  const insets = useSafeAreaInsets();
  const s = state.settings;
  const L = s.layout;
  const rf = READ_FONTS[s.readFont];
  const setL = (patch: Partial<typeof L>) => dispatch({ type: 'settings', patch: { layout: { ...L, ...patch } } });
  const top = fixOrder(L.top, TOP_PIECES), actions = fixOrder(L.actions, ACTION_PIECES), nav = fixOrder(L.nav, NAV_PIECES);
  useEffect(() => { publishProgress(0.42); return () => publishProgress(0); }, []);

  const topOff = (id: string) => L.off.includes(id) || (id === 'search' && !s.showSearch) || (id === 'tabs' && !s.showTabs) || (id === 'aa' && !s.showAa);
  const topVisible = top.filter((id) => id === 'spacer' || id === 'passage' || !topOff(id));
  const topHidden = top.filter((id) => !topVisible.includes(id));
  const setTopOn = (id: string, on: boolean) => {
    const patch: any = {};
    if (id === 'search') patch.showSearch = on; else if (id === 'tabs') patch.showTabs = on; else if (id === 'aa') patch.showAa = on;
    const off = on ? L.off.filter((x) => x !== id) : [...new Set([...L.off, id])];
    const vis = topVisible.filter((x) => x !== id);
    const order = [...vis, id, ...topHidden.filter((x) => x !== id)];
    dispatch({ type: 'settings', patch: { ...patch, layout: { ...L, off, top: order } }, undo: on ? undefined : `${TOP_PIECES.find((p) => p.id === id)!.label}: fora da tela` });
  };
  // com as cores já à vista, "Destacar" não aparece na leitura: também não aparece aqui
  const acts = actions.filter((id) => !(id === 'mark' && s.quickHighlight));
  const rest = actions.filter((id) => !acts.includes(id));
  const actVisible = acts.filter((id) => !L.actionsOff.includes(id));
  const actHidden = acts.filter((id) => L.actionsOff.includes(id));
  const prog = s.progress === 'auto' ? (style.wave ? 'onda' : 'nenhuma') : s.progress;

  const topPiece = (id: string) => {
    switch (id) {
      case 'passage': return <UIText size={16} weight="semi" numberOfLines={1}>{topVisible.length > 6 ? BOOKS[tab.book].abbr : BOOKS[tab.book].name} {tab.chapter} ⌄</UIText>;
      case 'version': return <UIText size={13} weight="med" color={theme.ink2}>{versionById(tab.version).code} ⌄</UIText>;
      case 'aa': return <Text style={{ fontFamily: rf.semi, fontSize: 18, color: theme.ink2 }}>A<Text style={{ fontSize: 13 }}>a</Text></Text>;
      default: { const p = TOP_PIECES.find((x) => x.id === id)!; return <Icon name={p.icon!} size={20} color={theme.ink2} />; }
    }
  };
  const actionTile = (id: string) => {
    const p = ACTION_PIECES.find((x) => x.id === id)!;
    return <View style={{ alignItems: 'center', gap: 2, paddingVertical: 2 }}><Icon name={p.icon!} size={20} color={theme.ink2} /><UIText size={10} weight="med" color={theme.ink2}>{p.label}</UIText></View>;
  };
  const navTile = (id: string) => {
    const p = NAV_PIECES.find((x) => x.id === id)!;
    return <View style={{ alignItems: 'center', gap: 2 }}><Icon name={p.icon!} size={20} color={id === 'ler' ? theme.accent : theme.ink3} active={id === 'ler'} />{s.navLabels && (s.navMode === 'todos' || id === 'ler') && <UIText size={10} weight="med" color={id === 'ler' ? theme.accent : theme.ink3}>{p.label}</UIText>}</View>;
  };

  const verses = loadChapter(tab.version, tab.book, tab.chapter).slice(0, 3);
  const progressEl = prog !== 'nenhuma' && (
    <View style={{ marginHorizontal: 10, marginVertical: 4 }}>
      <Pressable onPress={() => dispatch({ type: 'settings', patch: { progress: 'nenhuma' }, undo: 'Barra de progresso: fora da tela' })} accessibilityLabel="Tirar barra de progresso"
        style={({ pressed }) => ({ borderRadius: 8, borderWidth: 1.5, borderStyle: 'dashed', borderColor: pressed ? RED : theme.line, backgroundColor: pressed ? RED + '22' : 'transparent', paddingVertical: 2 })}>
        <View style={{ opacity: 1 }}><ReadWave /></View>
        <View pointerEvents="none" style={{ position: 'absolute', top: -7, right: -4, width: 18, height: 18, borderRadius: 9, backgroundColor: theme.surface, borderWidth: 1.5, borderColor: RED, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={11} color={RED} strokeWidth={2.6} /></View>
      </Pressable>
      <Pressable onPress={() => dispatch({ type: 'settings', patch: { progressPos: s.progressPos === 'topo' ? 'rodape' : 'topo' } })} hitSlop={8} style={{ alignSelf: 'flex-end', marginTop: 4, minHeight: 28, flexDirection: 'row', alignItems: 'center', gap: 4 }}>
        <UIText size={11.5} weight="semi" color={theme.accent}>{s.progressPos === 'topo' ? 'Mover para baixo' : 'Mover para cima'}</UIText>
      </Pressable>
    </View>
  );

  const Add = ({ label, icon, onPress }: { label: string; icon?: any; onPress: () => void }) => (
    <Pressable onPress={onPress} accessibilityLabel={`Adicionar ${label}`} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, height: 38, paddingHorizontal: 12, borderRadius: 19, borderWidth: 1.5, borderStyle: 'dashed', borderColor: theme.accent, backgroundColor: pressed ? theme.soft : 'transparent' })}>
      <UIText size={15} weight="semi" color={theme.accent}>+</UIText>
      {icon ? <Icon name={icon} size={16} color={theme.ink2} /> : null}
      <UIText size={13} weight="med" color={theme.ink2}>{label}</UIText>
    </Pressable>
  );
  const Label = ({ children }: { children: React.ReactNode }) => <UIText size={12} weight="semi" color={theme.ink3} style={{ letterSpacing: 1, textTransform: 'uppercase', paddingHorizontal: 20, paddingTop: 22, paddingBottom: 8 }}>{children}</UIText>;

  const hiddenCount = topHidden.length + actHidden.length + (prog === 'nenhuma' ? 1 : 0);
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <View style={{ paddingTop: insets.top, height: 52 + insets.top, flexDirection: 'row', alignItems: 'center', paddingLeft: 8, paddingRight: 8 }}>
        <IconButton label="Voltar" onPress={onBack}><Icon name="back" color={theme.ink} /></IconButton>
        <UIText size={17} weight="semi" style={{ flex: 1, marginLeft: 4 }}>Organizar tela</UIText>
        <Pressable onPress={() => dispatch({ type: 'settings', patch: { layout: DEFAULT_LAYOUT, showSearch: true, showTabs: true, showAa: true, progress: 'auto', progressPos: 'topo' }, undo: 'Tela restaurada' })} hitSlop={8} style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' }}>
          <UIText size={14} weight="med" color={theme.ink2}>Restaurar</UIText>
        </Pressable>
      </View>
      <ScrollView contentContainerStyle={{ paddingBottom: 60 }} showsVerticalScrollIndicator={false}>
        <UIText size={13} color={theme.ink2} style={{ paddingHorizontal: 20, paddingBottom: 12, lineHeight: 19 }}>
          É a sua tela de leitura. <UIText size={13} weight="semi">Toque</UIText> numa peça para tirar: ela fica <UIText size={13} weight="semi" color={RED}>vermelha</UIText> e riscada. <UIText size={13} weight="semi">Segure e arraste</UIText> de lado para mudar de lugar.
        </UIText>

        {/* a tela */}
        <View style={{ marginHorizontal: 16, borderRadius: theme.r.lg, borderWidth: 1, borderColor: theme.line, backgroundColor: theme.bg, overflow: 'hidden' }}>
          <View style={{ paddingHorizontal: 14, paddingTop: 16, paddingBottom: 8 }}>
            <EditRow ids={topVisible} fixed={['spacer']} render={topPiece} removable={(id) => id !== 'passage'} onRemove={(id) => setTopOn(id, false)}
              onChange={(ids) => dispatch({ type: 'settings', patch: { layout: { ...L, top: [...ids, ...topHidden] } } })} />
          </View>
          {s.progressPos === 'topo' && progressEl}
          <View style={{ paddingHorizontal: 18, paddingVertical: 8 }}>
            {verses.map((t, i) => (
              <Text key={i} numberOfLines={2} style={{ fontFamily: rf.regular, fontSize: 15, lineHeight: 23, color: theme.ink, marginBottom: 6 }}>
                <Text style={{ fontSize: 11, color: theme.ink3 }}>{i + 1} </Text>{t}
              </Text>
            ))}
          </View>
          {s.progressPos === 'rodape' && progressEl}

          <View style={{ borderTopWidth: 1, borderTopColor: theme.line, backgroundColor: theme.surface, paddingHorizontal: 12, paddingTop: 10, paddingBottom: 12 }}>
            <UIText size={10.5} weight="semi" color={theme.ink3} style={{ letterSpacing: 1, textTransform: 'uppercase', marginBottom: 8 }}>Ao tocar num versículo</UIText>
            <View style={{ flexDirection: 'row', gap: 6, marginBottom: 10 }}>
              {state.hlPalette.slice(0, 4).map((c, i) => <View key={i} style={{ height: 24, paddingHorizontal: 10, borderRadius: 12, backgroundColor: hlBg(c.color, theme), justifyContent: 'center' }}><UIText size={10.5} weight="semi">{c.name}</UIText></View>)}
            </View>
            <EditRow ids={actVisible} stretch render={actionTile} removable={() => true}
              onRemove={(id) => dispatch({ type: 'settings', patch: { layout: { ...L, actionsOff: [...L.actionsOff, id] } }, undo: `${ACTION_PIECES.find((p) => p.id === id)!.label}: fora da tela` })}
              onChange={(ids) => setL({ actions: [...rest, ...ids, ...actHidden] })} />
          </View>

          <View style={{ borderTopWidth: 1, borderTopColor: theme.line, paddingHorizontal: 12, paddingVertical: 10 }}>
            <EditRow ids={nav} stretch render={navTile} removable={() => false} onRemove={() => {}} onChange={(ids) => setL({ nav: ids })} />
          </View>
        </View>

        <Label>{hiddenCount ? 'Peças fora da tela · toque para colocar' : 'Todas as peças estão na tela'}</Label>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8, paddingHorizontal: 20 }}>
          {topHidden.map((id) => { const p = TOP_PIECES.find((x) => x.id === id) as Piece; return <Add key={id} label={p.label} icon={p.icon} onPress={() => setTopOn(id, true)} />; })}
          {actHidden.map((id) => { const p = ACTION_PIECES.find((x) => x.id === id) as Piece; return <Add key={id} label={`${p.label} (seleção)`} icon={p.icon} onPress={() => setL({ actionsOff: L.actionsOff.filter((x) => x !== id), actions: [...rest, ...actVisible, id, ...actHidden.filter((x) => x !== id)] })} />; })}
          {prog === 'nenhuma' && <Add label="Barra de progresso" onPress={() => dispatch({ type: 'settings', patch: { progress: style.id === 'classico' ? 'linha' : 'onda' } })} />}
        </View>

        <Label>Barra de progresso</Label>
        <View style={{ paddingHorizontal: 20, gap: 14 }}>
          <Segmented value={s.progress} onChange={(v) => dispatch({ type: 'settings', patch: { progress: v } })} options={[{ id: 'auto', label: 'Do estilo' }, { id: 'onda', label: 'Onda' }, { id: 'linha', label: 'Linha' }, { id: 'nenhuma', label: 'Nenhuma' }]} />
        </View>
        <Label>Rótulos das abas</Label>
        <View style={{ paddingHorizontal: 20 }}>
          <Segmented value={s.navLabels ? s.navMode : 'nenhum'} onChange={(v) => dispatch({ type: 'settings', patch: v === 'nenhum' ? { navLabels: false } : { navLabels: true, navMode: v as 'todos' | 'ativo' } })}
            options={[{ id: 'todos', label: 'Em todas' }, { id: 'ativo', label: 'Só na atual' }, { id: 'nenhum', label: 'Nenhum' }]} />
        </View>
      </ScrollView>
    </View>
  );
}
