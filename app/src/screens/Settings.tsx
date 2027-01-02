import React, { useRef, useState } from 'react';
import { Animated, Platform, ScrollView, StyleSheet, Switch, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Touch } from '../components/Touch';
import { useStore } from '../store';
import { IconButton, UIText, Hairline, Segmented, Sheet } from '../components/ui';
import { VersionSheet } from '../components/Sheets';
import { ICON_SETS, Icon, IconChoice, IconName, iconSetOf } from '../components/Icon';
import { BAR_STYLES } from '../components/SelectionBar';
import { LISTEN_UIS, ListenDemo } from '../components/ListenSign';
import { BookGroups, GROUP_MODES } from '../components/BookGroups';
import { versionById } from '../data/versions';
import { ACCENTS, CornersId, FONT, LINE_HEIGHTS, LineHeightId, READ_FONTS, ReadFontId, THEMES, THEME_IDS, ThemeId, hlBg, CAT_SCHEMES, legible, resolveCats, tileBg } from '../theme';
import { BUILTIN_PRESETS, DEFAULT_APPEARANCE, Preset, pickAppearance, sameAppearance } from '../presets';
import { sup } from '../lib/linked';
import { shift, usePresence } from '../lib/anim';
import { STYLES, STYLE_IDS, StyleId, temaGeg } from '../geg/estilos';
import { Snake } from '../geg/ui';
import { HlDemo } from '../components/HlDemo';
import { HL_ANIMS } from '../components/HlPaint';
import { BAR_ANIMS } from '../lib/panel';
import { ColorSheet, isHex, lum } from '../components/ColorSheet';
import { BOOKS, GROUPS_DIVISION } from '../data/books';
import { BookColor, BookStyle } from '../components/BookCell';

const MARGINS = { estreita: 16, normal: 24, larga: 36 } as const;

/** Linha de configuração: título e apoio à esquerda, controle à direita. */
function Row({ title, hint, children, stack = false }: { title: string; hint?: string; children: React.ReactNode; stack?: boolean }) {
  const { theme } = useStore();
  return (
    <View style={{ paddingHorizontal: 20, paddingVertical: 12, minHeight: 56, flexDirection: stack ? 'column' : 'row', alignItems: stack ? 'stretch' : 'center', justifyContent: 'space-between', gap: stack ? 12 : 16 }}>
      <View style={{ flexShrink: 1 }}>
        <UIText size={15}>{title}</UIText>
        {hint ? <UIText size={12} color={theme.ink3} style={{ marginTop: 2, lineHeight: 17 }}>{hint}</UIText> : null}
      </View>
      {children}
    </View>
  );
}

function Section({ title }: { title: string }) {
  const { theme } = useStore();
  return <UIText size={12} weight="semi" color={theme.ink3} style={{ letterSpacing: 1, textTransform: 'uppercase', paddingHorizontal: 20, paddingTop: 28, paddingBottom: 4 }}>{title}</UIText>;
}

/** Um tema em miniatura: fundo, texto, destaque e as cores dos livros. */
function ThemeTile({ id }: { id: ThemeId }) {
  const { state, dispatch, theme } = useStore();
  const s = state.settings;
  const base = THEMES[id];
  const t = temaGeg(s.style, base.dark, undefined, false, base)?.theme ?? base; // Claro e Escuro mudam com o estilo
  const on = s.theme === id;
  return (
    <View style={{ width: '33.33%', padding: 6 }}>
      <Touch onPress={() => dispatch({ type: 'settings', patch: { theme: id } })} accessibilityRole="button" accessibilityLabel={`Tema ${base.name}`} accessibilityState={{ selected: on }} style={{}}>
        <View style={{ height: 84, borderRadius: Math.min(theme.r.md, 14), backgroundColor: t.bg, borderWidth: on ? 2 : 1, borderColor: on ? theme.accent : theme.line, padding: on ? 9 : 10, justifyContent: 'space-between' }}>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' }}>
            <Text style={{ fontFamily: READ_FONTS[s.readFont].regular, fontSize: 21, lineHeight: 28, color: t.ink }}>Aa</Text>
            {on ? <Icon name="check" size={18} color={t.accent} strokeWidth={2.4} /> : <View style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: t.accent }} />}
          </View>
          <View style={{ flexDirection: 'row', gap: 3 }}>
            {[0, 1, 4, 3, 6, 2, 5].map((i) => <View key={i} style={{ flex: 1, height: 6, borderRadius: 3, backgroundColor: base.cats[i] }} />)}
          </View>
        </View>
        <UIText size={12.5} weight={on ? 'semi' : 'med'} color={on ? theme.ink : theme.ink2} numberOfLines={1} style={{ marginTop: 5, marginBottom: 4, textAlign: 'center' }}>{base.name}</UIText>
      </Touch>
    </View>
  );
}

/** Prévia ao vivo: mostra como o texto fica com as escolhas atuais. */
function Preview() {
  const { state, theme } = useStore();
  const s = state.settings;
  const rf = READ_FONTS[s.readFont];
  const lh = Math.round(s.fontSize * LINE_HEIGHTS[s.lineHeight]);
  const num = s.verseNums === 'ocultos' ? null : s.verseNums === 'alinhado'
    ? <Text style={{ fontFamily: FONT.sansSemi, fontSize: Math.round(s.fontSize * 0.62), color: theme.ink3 }}>16 </Text>
    : <Text style={{ fontFamily: FONT.sansSemi, fontSize: Math.round(s.fontSize * 0.9), lineHeight: lh, color: theme.ink3 }}>{sup(16)}{' '}</Text>;
  return (
    <View style={{ backgroundColor: theme.bg, paddingHorizontal: 12, paddingTop: 8, paddingBottom: 10 }}>
      <View style={{ backgroundColor: theme.soft, borderRadius: theme.r.md, paddingVertical: 14, paddingHorizontal: Math.min(MARGINS[s.margins], 28) }}>
        <Text numberOfLines={3} style={{ fontFamily: s.weight === 'forte' ? rf.semi : rf.regular, fontSize: s.fontSize, lineHeight: lh, color: theme.ink, textAlign: s.align === 'justificado' ? 'justify' : 'left' }}>
          {num}Porque Deus amou o mundo de tal maneira que <Text style={{ backgroundColor: hlBg(state.hlPalette[0]?.color, theme) }}>deu o seu Filho</Text>.{' '}
          <Text style={{ color: theme.accent, fontFamily: FONT.sansSemi, textDecorationLine: 'underline', fontSize: 14 }}>Rm 5:8</Text>
        </Text>
      </View>
    </View>
  );
}

function Chip({ on, label, onPress }: { on: boolean; label: string; onPress: () => void }) {
  const { theme } = useStore();
  return (
    <Touch onPress={onPress} accessibilityLabel={label} style={{ height: 36, paddingHorizontal: 14, borderRadius: 18, borderWidth: on ? 2 : 1, borderColor: on ? theme.accent : theme.line, backgroundColor: on ? theme.soft : 'transparent', justifyContent: 'center' }}>
      <UIText size={13} weight={on ? 'semi' : 'med'} color={on ? theme.ink : theme.ink2}>{label}</UIText>
    </Touch>
  );
}

/** Lista de fontes: cada uma mostrada com um trecho do texto, no tamanho de leitura. */
function FontSheet({ visible, onClose }: { visible: boolean; onClose: () => void }) {
  const { state, dispatch, theme } = useStore();
  const s = state.settings;
  const lh = Math.round(Math.min(s.fontSize, 22) * LINE_HEIGHTS[s.lineHeight]);
  return (
    <Sheet visible={visible} onClose={onClose} maxHeight={0.88}>
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, paddingBottom: 6 }}>
        <UIText size={12} weight="semi" color={theme.ink3} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>Fonte do texto</UIText>
        <View style={{ flexDirection: 'row', alignItems: 'center' }}>
          <Touch onPress={() => dispatch({ type: 'settings', patch: { fontSize: Math.max(14, s.fontSize - 1) } })} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Diminuir texto"><UIText size={14} weight="med" color={theme.ink2}>A</UIText></Touch>
          <UIText weight="semi" style={{ width: 28, textAlign: 'center' }}>{s.fontSize}</UIText>
          <Touch onPress={() => dispatch({ type: 'settings', patch: { fontSize: Math.min(30, s.fontSize + 1) } })} style={{ width: 40, height: 40, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Aumentar texto"><UIText size={22} weight="med">A</UIText></Touch>
        </View>
      </View>
      <ScrollView showsVerticalScrollIndicator={false}>
        {(Object.keys(READ_FONTS) as ReadFontId[]).map((id) => {
          const f = READ_FONTS[id];
          const on = s.readFont === id;
          return (
            <View key={id}>
              <Hairline />
              <Touch onPress={() => dispatch({ type: 'settings', patch: { readFont: id } })} accessibilityLabel={`Fonte ${f.name}`} style={{ paddingHorizontal: 20, paddingVertical: 14, backgroundColor: on ? theme.soft : 'transparent' }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginBottom: 6 }}>
                  <UIText size={13} weight="semi" color={on ? theme.accent : theme.ink2}>{f.name} <UIText size={12} color={theme.ink3}>· {f.kind}</UIText></UIText>
                  {on && <Icon name="check" size={18} color={theme.accent} />}
                </View>
                <Text style={{ fontFamily: s.weight === 'forte' ? f.semi : f.regular, fontSize: Math.min(s.fontSize, 22), lineHeight: lh, color: theme.ink }}>
                  <Text style={{ fontFamily: FONT.sansSemi, fontSize: Math.round(Math.min(s.fontSize, 22) * 0.9), color: theme.ink3 }}>{sup(1)} </Text>
                  No princípio, Deus criou os céus e a terra. Deus disse: “Haja luz”, e houve luz.
                </Text>
              </Touch>
            </View>
          );
        })}
        <View style={{ height: 12 }} />
      </ScrollView>
    </Sheet>
  );
}

type PageId = 'estilo' | 'cores' | 'texto' | 'versiculos' | 'livros' | 'categorias' | 'grifos' | 'fala' | 'app';
const TITLES: Record<PageId, string> = { estilo: 'Estilo e presets', cores: 'Cores', texto: 'Texto', versiculos: 'Versículos', livros: 'Seletor de livros', categorias: 'Cores dos livros', grifos: 'Grifos', fala: 'Ouvir versículos', app: 'Celular e sobre' };
/** Páginas em que a prévia do texto ajuda a decidir. */
const WITH_PREVIEW: PageId[] = ['estilo', 'cores', 'texto', 'versiculos'];

/** Ajustes: uma lista curta de assuntos, cada um com o valor atual; tocar abre a página do assunto. */
export function SettingsScreen({ onLayout, backRef }: { onLayout: () => void; backRef: React.MutableRefObject<(() => boolean) | null> }) {
  const { state, dispatch, theme, newId } = useStore();
  const insets = useSafeAreaInsets();
  const s = state.settings;
  const [pickVersion, setPickVersion] = useState(false);
  const [naming, setNaming] = useState(false);
  const [fontOpen, setFontOpen] = useState(false);
  const [custom, setCustom] = useState(false);
  const [hlEdit, setHlEdit] = useState<number | null>(null); // -1 = nova cor
  const [hex, setHex] = useState('#B4532A');
  const [name, setName] = useState('');
  const set = (patch: Partial<typeof s>) => dispatch({ type: 'settings', patch });

  const current = pickAppearance(s);
  const allPresets: Preset[] = [...BUILTIN_PRESETS, ...state.presets];
  const matched = allPresets.find((p) => sameAppearance(p.appearance, current));
  const sw = (on: boolean, fn: (v: boolean) => void) => (
    <Switch value={on} onValueChange={fn} trackColor={{ false: theme.line, true: theme.accent }} thumbColor={theme.dark && !on ? theme.ink3 : '#FFFFFF'} {...({ activeThumbColor: '#FFFFFF' } as object)} />
  );

  const reset = () => dispatch({ type: 'applyAppearance', appearance: DEFAULT_APPEARANCE }); // dá para desfazer no aviso


  // página aberta; a última fica guardada para a animação de saída
  const [page, setPage] = useState<PageId | null>(null);
  const [from, setFrom] = useState<PageId | null>(null); // página que abriu esta (para voltar a ela)
  const [catEdit, setCatEdit] = useState<number | null>(null);
  const goBack = () => { setPage(from); setFrom(null); };
  const shown = useRef<PageId>('estilo');
  if (page) shown.current = page;
  const pg = usePresence(page !== null, 260, 190);
  backRef.current = page ? () => { goBack(); return true; } : null;
  const P = shown.current;

  const joined = (a: (string | false)[]) => a.filter(Boolean).join(' · ');
  type Item = { icon: IconName; title: string; value: string; go: () => void };
  const open = (id: PageId, icon: IconName, value: string): Item => ({ icon, title: TITLES[id], value, go: () => setPage(id) });
  const sections: { title: string; items: Item[] }[] = [
    { title: 'Aparência', items: [
      open('estilo', 'style', joined([STYLES[s.style].name, matched ? `preset ${matched.name}` : 'personalizado'])),
      open('cores', 'palette', joined([THEMES[s.theme].name, s.accent === 'tema' ? 'cor do tema' : ACCENTS[s.accent]?.name ?? 'cor própria'])),
      open('categorias', 'shelf', !s.groupColors ? 'Sem cor' : joined([CAT_SCHEMES.find((c) => c.id === s.catScheme)!.name, Object.keys(s.catColors).length > 0 && `${Object.keys(s.catColors).length} suas`])),
    ] },
    { title: 'Leitura', items: [
      open('texto', 'type', joined([READ_FONTS[s.readFont].name, `tamanho ${s.fontSize}`])),
      open('versiculos', 'verse', joined([s.verseLayout === 'linhas' ? 'Um por linha' : 'Texto corrido', { pontilhado: 'pontilhado', sublinhado: 'sublinhado', fundo: 'fundo' }[s.verseMark] + ' ao tocar'])),
      open('grifos', 'mark', state.hlPalette.map((c) => c.name).filter(Boolean).join(', ')),
      { icon: 'book', title: 'Versão da Bíblia', value: versionById(s.version).name, go: () => setPickVersion(true) },
    ] },
    { title: 'Navegação', items: [
      { icon: 'layout', title: 'Organizar tela', value: 'Tirar, colocar e mudar botões de lugar', go: onLayout },
      open('livros', 'rows', joined([GROUP_MODES.find((g) => g.id === s.bookGroups)!.label, { colunas: 'colunas', lista: 'lista', grade: 'grade', blocos: 'blocos' }[s.bookStyle]])),
    ] },
    { title: 'Mais', items: [
      open('fala', 'mic', s.listen ? 'Ligado' : 'Desligado'),
      open('app', 'phone', joined([s.keepAwake ? 'Tela sempre acesa' : 'Tela apaga sozinha', s.haptics ? 'com vibração' : 'sem vibração'])),
    ] },
  ];

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <Snake height={insets.top + 96} />
      <ScrollView style={{ marginTop: insets.top }} contentContainerStyle={{ paddingTop: 8, paddingBottom: 40 }} showsVerticalScrollIndicator={false}>
        <UIText size={30} weight="bold" style={{ paddingHorizontal: 20, paddingTop: 8, letterSpacing: -0.6 }}>Ajustes</UIText>
        {sections.map((g) => (
          <View key={g.title}>
            <Section title={g.title} />
            {g.items.map((it, i) => (
              <View key={it.title}>
                {i > 0 && <Hairline style={{ marginLeft: 60, marginRight: 20 }} />}
                <Touch onPress={it.go} accessibilityRole="button" accessibilityLabel={it.title} style={{ flexDirection: 'row', alignItems: 'center', gap: 16, paddingHorizontal: 20, minHeight: 62 }}>
                  <Icon name={it.icon} size={24} color={theme.accent} />
                  <View style={{ flex: 1 }}>
                    <UIText size={16} weight="med">{it.title}</UIText>
                    <UIText size={12.5} color={theme.ink3} numberOfLines={1} style={{ marginTop: 1 }}>{it.value}</UIText>
                  </View>
                  <Icon name="chevR" size={18} color={theme.ink3} />
                </Touch>
              </View>
            ))}
          </View>
        ))}
      </ScrollView>

      {pg.mounted && (
      <Animated.View style={[StyleSheet.absoluteFill, { backgroundColor: theme.bg, opacity: pg.v, transform: [{ translateX: pg.v.interpolate({ inputRange: [0, 1], outputRange: [shift(44), 0] }) }] }]}>
        <View style={{ paddingTop: insets.top, height: 52 + insets.top, flexDirection: 'row', alignItems: 'center', paddingLeft: 8, paddingRight: 20 }}>
          <IconButton label={from ? `Voltar a ${TITLES[from]}` : 'Voltar aos ajustes'} onPress={goBack}><Icon name="back" color={theme.ink} /></IconButton>
          <UIText size={17} weight="semi" style={{ marginLeft: 4 }}>{TITLES[P]}</UIText>
        </View>
        {WITH_PREVIEW.includes(P) && <Preview />}
        {P === 'grifos' && page === 'grifos' && <HlDemo />}
        {P === 'fala' && page === 'fala' && <ListenDemo />}
        {(P === 'livros' || P === 'categorias') && (
        <View style={{ marginHorizontal: 20, marginTop: 8, borderRadius: Math.min(theme.r.md, 14), borderWidth: 1, borderColor: theme.line, paddingBottom: 12, overflow: 'hidden' }}>
          <BookGroups sample current={s.bookGroups === 'testamento' ? 0 : 27} />
        </View>
        )}
        <ScrollView key={P} contentContainerStyle={{ paddingBottom: 48 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
        {P === 'estilo' && (<>
        <Section title="Estilo da interface" />
        <UIText size={12} color={theme.ink3} style={{ paddingHorizontal: 20, paddingBottom: 10, lineHeight: 17 }}>
          O Clássico é o visual original. Os outros usam o design system GEG Labs: cor, tipografia, forma e movimento próprios.
        </UIText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
          {STYLE_IDS.map((id) => {
            const st = STYLES[id];
            const dark = theme.dark;
            const g = temaGeg(id, dark, undefined, false, THEMES.claro);
            const t = g ? g.theme : THEMES[dark ? 'escuro' : 'claro'];
            const on = s.style === id;
            const uiFam = st.uiFont === 'jakarta' ? 'PlusJakartaSans_700Bold' : 'Inter_700Bold';
            return (
              <Touch key={id} onPress={() => set({ style: id })} accessibilityLabel={`Estilo ${st.name}`}
                style={{ width: 156, borderRadius: theme.r.md, backgroundColor: t.bg, borderWidth: on ? 2 : 1, borderColor: on ? theme.accent : theme.line, padding: 12, gap: 10 }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
                  <Text style={{ fontFamily: uiFam, fontSize: 15, color: t.ink }}>{st.name}</Text>
                  {on && <Icon name="check" size={16} color={theme.accent} />}
                </View>
                <View style={{ gap: 6 }}>
                  <View style={{ height: 6, width: '70%', borderRadius: 3, backgroundColor: t.accent }} />
                  <View style={{ height: 6, width: '95%', borderRadius: 3, backgroundColor: t.line }} />
                  <View style={{ height: 6, width: '82%', borderRadius: 3, backgroundColor: t.line }} />
                </View>
                <View style={{ height: 22, borderRadius: g ? g.theme.r.sm : 6, backgroundColor: t.soft, justifyContent: 'center', paddingHorizontal: 8 }}>
                  <Text style={{ fontFamily: uiFam, fontSize: 10.5, color: t.accent }}>Rm 5:8</Text>
                </View>
                <Text numberOfLines={4} style={{ fontFamily: 'Inter_400Regular', fontSize: 11, lineHeight: 15, color: t.ink2, minHeight: 60 }}>{st.hint}</Text>
              </Touch>
            );
          })}
        </ScrollView>
        <Section title="Ícones" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 14, paddingTop: 6 }}>
          {([{ id: 'auto', name: 'Do estilo', hint: `Agora: ${ICON_SETS.find((x) => x.id === iconSetOf('auto', s.style))!.name}` }, ...ICON_SETS] as { id: IconChoice; name: string; hint: string }[]).map((x) => {
            const on = s.iconSet === x.id;
            return (
              <View key={x.id} style={{ width: '50%', padding: 6 }}>
                <Touch onPress={() => set({ iconSet: x.id })} accessibilityRole="button" accessibilityLabel={`Ícones ${x.name}`} accessibilityState={{ selected: on }}
                  style={{ borderRadius: Math.min(theme.r.md, 14), borderWidth: on ? 2 : 1, borderColor: on ? theme.accent : theme.line, padding: on ? 11 : 12 }}>
                  <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 10 }}>
                    {(['book', 'note', 'mark', 'bookmark', 'mic'] as IconName[]).map((n, i) => <Icon key={n} name={n} size={22} color={i ? theme.ink2 : theme.accent} active={!i} set={iconSetOf(x.id, s.style)} />)}
                  </View>
                  <UIText size={13} weight={on ? 'semi' : 'med'} color={on ? theme.ink : theme.ink2}>{x.name}</UIText>
                  <UIText size={11.5} color={theme.ink3} numberOfLines={2} style={{ marginTop: 1, lineHeight: 15, minHeight: 30 }}>{x.hint}</UIText>
                </Touch>
              </View>
            );
          })}
        </View>
        <Section title="Presets" />
        <UIText size={12} color={theme.ink3} style={{ paddingHorizontal: 20, paddingBottom: 10 }}>
          Combinações prontas de tema, fonte e espaçamento. Agora: <UIText size={12} weight="semi" color={theme.ink2}>{matched ? matched.name : 'Personalizado'}</UIText>
        </UIText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
          {allPresets.map((p) => {
            const t = THEMES[p.appearance.theme];
            const on = matched?.id === p.id;
            return (
              <Touch key={p.id} onPress={() => dispatch({ type: 'applyAppearance', appearance: p.appearance })} accessibilityLabel={`Preset ${p.name}`}
                style={{ width: 124, borderRadius: theme.r.md, backgroundColor: t.bg, borderWidth: on ? 2 : 1, borderColor: on ? theme.accent : theme.line, padding: 12, height: 104, justifyContent: 'space-between' }}>
                <Text style={{ fontFamily: READ_FONTS[p.appearance.readFont].regular, fontSize: 26, color: t.ink }}>Aa<Text style={{ color: ACCENTS[p.appearance.accent] ? (t.dark ? ACCENTS[p.appearance.accent].dark : ACCENTS[p.appearance.accent].light) : t.accent }}>.</Text></Text>
                <View>
                  <UIText size={12.5} weight="semi" color={t.ink} numberOfLines={1}>{p.name}</UIText>
                  <UIText size={10.5} color={t.ink3} numberOfLines={1} style={{ marginTop: 1 }}>{p.hint}</UIText>
                </View>
                {on && <View style={{ position: 'absolute', top: 8, right: 8 }}><Icon name="check" size={16} color={theme.accent} /></View>}
              </Touch>
            );
          })}
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: 22, paddingHorizontal: 20, paddingTop: 14 }}>
          <Touch onPress={() => { setName(''); setNaming(true); }} hitSlop={8} style={{ minHeight: 40, justifyContent: 'center' }}><UIText size={14} weight="semi" color={theme.accent}>Salvar atual como preset</UIText></Touch>
          <Touch onPress={reset} hitSlop={8} style={{ minHeight: 40, justifyContent: 'center' }}><UIText size={14} weight="med" color={theme.ink2}>Restaurar padrão</UIText></Touch>
        </View>
        {state.presets.length > 0 && (
          <View style={{ paddingTop: 4 }}>
            {state.presets.map((p) => (
              <View key={p.id}>
                <Hairline />
                <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 8, minHeight: 48 }}>
                  <UIText style={{ flex: 1 }} size={14}>{p.name}</UIText>
                  <Touch onPress={() => dispatch({ type: 'deletePreset', id: p.id })} hitSlop={6} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={`Excluir preset ${p.name}`}>
                    <Icon name="trash" size={20} color={theme.ink3} />
                  </Touch>
                </View>
              </View>
            ))}
            <Hairline />
          </View>
        )}
        </>)}
        {P === 'cores' && (<>
        {([['Temas claros', false], ['Temas escuros', true]] as const).map(([title, dark]) => (
          <View key={title}>
            <Section title={title} />
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 14, paddingTop: 6 }}>
              {THEME_IDS.filter((id) => THEMES[id].dark === dark).map((id) => <ThemeTile key={id} id={id} />)}
            </View>
          </View>
        ))}
        <Section title="Destaque" />
        <Row title="Cor de destaque" hint="Usada em links, itens ativos e ações" stack>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, alignItems: 'center' }}>
            <Touch onPress={() => set({ accent: 'tema' })} accessibilityLabel="Cor do tema" hitSlop={4}
              style={{ height: 32, paddingHorizontal: 12, borderRadius: 16, borderWidth: s.accent === 'tema' ? 2 : 1, borderColor: s.accent === 'tema' ? theme.accent : theme.line, justifyContent: 'center' }}>
              <UIText size={12.5} weight="med" color={theme.ink2}>Do tema</UIText>
            </Touch>
            <Touch onPress={() => { setHex(isHex(s.accent) ? s.accent : theme.accent); setCustom(true); }} accessibilityLabel="Cor personalizada" hitSlop={4}
              style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: isHex(s.accent) ? s.accent : undefined, borderWidth: isHex(s.accent) ? 3 : 1.5, borderColor: isHex(s.accent) ? theme.bg : theme.ink3, borderStyle: isHex(s.accent) ? 'solid' : 'dashed', alignItems: 'center', justifyContent: 'center' }}>
              {isHex(s.accent) ? <Icon name="check" size={16} color={lum(s.accent) > 0.5 ? '#000' : '#fff'} strokeWidth={2.4} /> : <UIText size={18} color={theme.ink3}>+</UIText>}
            </Touch>
            {Object.entries(ACCENTS).map(([id, a]) => {
              const col = theme.dark ? a.dark : a.light;
              const on = s.accent === id;
              return (
                <Touch key={id} onPress={() => set({ accent: id })} accessibilityLabel={`Cor ${a.name}`} hitSlop={4}
                  style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: col, alignItems: 'center', justifyContent: 'center', borderWidth: on ? 3 : 0, borderColor: theme.bg, outlineWidth: 0 }}>
                  {on && <Icon name="check" size={16} color={theme.dark ? '#000' : '#fff'} strokeWidth={2.4} />}
                </Touch>
              );
            })}
          </View>
        </Row>
        <Hairline />
        {s.style === 'classico' && (<>
        <Row title="Formas" hint="Cantos de painéis, comentários e avisos">
          <Segmented<CornersId> value={s.corners} onChange={(v) => set({ corners: v })} options={[{ id: 'reto', label: 'Retos' }, { id: 'suave', label: 'Suaves' }, { id: 'redondo', label: 'Redondos' }]} />
        </Row>
        </>)}
        </>)}
        {P === 'texto' && (<>
        <Section title="Letra" />
        <Row title="Tamanho do texto">
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Touch onPress={() => set({ fontSize: Math.max(14, s.fontSize - 1) })} style={{ width: 44, height: 44, borderRadius: Math.min(theme.r.md, 14), backgroundColor: tileBg(theme), alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Diminuir texto"><UIText size={14} weight="med" color={theme.ink2}>A</UIText></Touch>
            <UIText weight="semi" style={{ width: 34, textAlign: 'center' }}>{s.fontSize}</UIText>
            <Touch onPress={() => set({ fontSize: Math.min(30, s.fontSize + 1) })} style={{ width: 44, height: 44, borderRadius: Math.min(theme.r.md, 14), backgroundColor: tileBg(theme), alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Aumentar texto"><UIText size={24} weight="med">A</UIText></Touch>
          </View>
        </Row>
        <Hairline />
        <Touch onPress={() => setFontOpen(true)} accessibilityLabel="Escolher fonte" style={{ paddingHorizontal: 20, minHeight: 64, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View>
            <UIText size={15}>Fonte</UIText>
            <UIText size={12} color={theme.ink3} style={{ marginTop: 2 }}>{READ_FONTS[s.readFont].kind}</UIText>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <Text style={{ fontFamily: READ_FONTS[s.readFont].regular, fontSize: 20, color: theme.accent }}>{READ_FONTS[s.readFont].name}</Text>
            <Icon name="chevR" size={18} color={theme.ink3} />
          </View>
        </Touch>
        <Hairline />
        <Row title="Peso do texto"><Segmented value={s.weight} onChange={(v) => set({ weight: v })} options={[{ id: 'normal', label: 'Normal' }, { id: 'forte', label: 'Mais forte' }]} /></Row>
        <Section title="Espaço" />
        <Row title="Espaço entre linhas">
          <Segmented<LineHeightId> value={s.lineHeight} onChange={(v) => set({ lineHeight: v })} options={[{ id: 'justo', label: 'Justo' }, { id: 'normal', label: 'Normal' }, { id: 'amplo', label: 'Amplo' }]} />
        </Row>
        <Hairline />
        <Row title="Margens do texto">
          <Segmented value={s.margins} onChange={(v) => set({ margins: v })} options={[{ id: 'estreita', label: 'Estreitas' }, { id: 'normal', label: 'Normais' }, { id: 'larga', label: 'Largas' }]} />
        </Row>
        <Hairline />
        <Row title="Alinhamento">
          <Segmented value={s.align} onChange={(v) => set({ align: v })} options={[{ id: 'esquerda', label: 'Esquerda' }, { id: 'justificado', label: 'Justificado' }]} />
        </Row>
        </>)}
        {P === 'versiculos' && (<>
        <Row title="Versículos" hint="Texto corrido (como livro) ou um versículo por linha"><Segmented value={s.verseLayout} onChange={(v) => set({ verseLayout: v })} options={[{ id: 'paragrafo', label: 'Corrido' }, { id: 'linhas', label: 'Por linha' }]} /></Row>
        <Hairline />
        <Row title="Números dos versículos" stack>
          <Segmented value={s.verseNums} onChange={(v) => set({ verseNums: v })} options={[{ id: 'sobrescrito', label: 'Elevados' }, { id: 'alinhado', label: 'Na linha' }, { id: 'ocultos', label: 'Ocultos' }]} />
        </Row>

        <Hairline />
        <Row title="Ao tocar num versículo" hint="Como ele aparece marcado" stack>
          <Segmented value={s.verseMark} onChange={(v) => set({ verseMark: v })} options={[{ id: 'pontilhado', label: 'Pontilhado' }, { id: 'sublinhado', label: 'Sublinhado' }, { id: 'fundo', label: 'Fundo' }]} />
        </Row>
        </>)}
        {P === 'livros' && (<>
        <Section title="Grupos" />
        <Row title="Agrupar por" stack>
          <View style={{ alignItems: 'flex-start' }}><Segmented value={s.bookGroups} onChange={(v) => set({ bookGroups: v })} options={GROUP_MODES} /></View>
        </Row>
        {s.bookGroups !== 'az' && (
          <Row title="Separação entre os grupos" stack>
            <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
              {([['titulo', 'Só o título'], ['linha', 'Linha'], ['faixa', 'Faixa'], ['quadro', 'Quadro'], ['abre', 'Abre e fecha']] as [typeof s.bookSep, string][]).map(([id, label]) => (
                <Chip key={id} on={s.bookSep === id} label={label} onPress={() => set({ bookSep: id })} />
              ))}
            </View>
          </Row>
        )}
        <Section title="Livros" />
        <Row title="Jeito de listar" stack>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {([['colunas', 'Colunas'], ['lista', 'Lista'], ['grade', 'Grade'], ['blocos', 'Blocos']] as [BookStyle, string][]).map(([id, label]) => (
              <Chip key={id} on={s.bookStyle === id} label={label} onPress={() => set({ bookStyle: id })} />
            ))}
          </View>
        </Row>
        <Hairline />
        <Touch onPress={() => { setFrom('livros'); setPage('categorias'); }} accessibilityRole="button" accessibilityLabel="Cores dos livros" style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingHorizontal: 20, minHeight: 56 }}>
          <UIText size={15}>Cores dos livros</UIText>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
            {s.groupColors ? theme.cats.map((c, i) => <View key={i} style={{ width: 10, height: 10, borderRadius: 5, backgroundColor: c }} />) : <UIText size={13} color={theme.ink3}>Sem cor</UIText>}
            <Icon name="chevR" size={18} color={theme.ink3} />
          </View>
        </Touch>
        <Hairline />
        <Section title="Ao escolher" />
        <Row title="Escolher o versículo" hint="Depois do capítulo, toque num versículo e ele abre no centro da tela">{sw(s.versePick, (v) => set({ versePick: v }))}</Row>
        </>)}
        {P === 'categorias' && (<>
        <Row title="Onde a cor aparece" stack>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            <Chip on={!s.groupColors} label="Sem cor" onPress={() => set({ groupColors: false })} />
            {([['barra', 'Barra'], ['ponto', 'Ponto'], ['fundo', 'Fundo'], ['texto', 'Texto'], ['contorno', 'Contorno']] as [BookColor, string][]).map(([id, label]) => (
              <Chip key={id} on={s.groupColors && s.bookColor === id} label={label} onPress={() => set({ groupColors: true, bookColor: id })} />
            ))}
          </View>
        </Row>
        {s.groupColors && (<>
        <Section title="Paleta" />
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 14, paddingTop: 6 }}>
          {CAT_SCHEMES.map((c) => {
            const on = s.catScheme === c.id;
            const cols = resolveCats({ ...theme, cats: THEMES[s.theme].cats }, c.id);
            return (
              <View key={c.id} style={{ width: '50%', padding: 6 }}>
                <Touch onPress={() => set({ catScheme: c.id })} accessibilityRole="button" accessibilityLabel={`Paleta ${c.name}`} accessibilityState={{ selected: on }}
                  style={{ borderRadius: Math.min(theme.r.md, 14), borderWidth: on ? 2 : 1, borderColor: on ? theme.accent : theme.line, padding: on ? 11 : 12, gap: 10 }}>
                  <View style={{ flexDirection: 'row', height: 18, borderRadius: 5, overflow: 'hidden' }}>{cols.map((x, i) => <View key={i} style={{ flex: 1, backgroundColor: x }} />)}</View>
                  <UIText size={13} weight={on ? 'semi' : 'med'} color={on ? theme.ink : theme.ink2}>{c.name}</UIText>
                </Touch>
              </View>
            );
          })}
        </View>
        <Section title="Cor de cada divisão" />
        <UIText size={12} color={theme.ink3} style={{ paddingHorizontal: 20, paddingBottom: 6, lineHeight: 17 }}>Toque para escolher a sua. Ela vale em todos os temas, clareando ou escurecendo só o necessário para dar para ler.</UIText>
        {GROUPS_DIVISION.map((g, i) => {
          const own = s.catColors[i];
          return (
            <View key={g.name}>
              {i > 0 && <Hairline style={{ marginLeft: 64 }} />}
              <View style={{ flexDirection: 'row', alignItems: 'center', paddingRight: 8 }}>
                <Touch onPress={() => setCatEdit(i)} accessibilityRole="button" accessibilityLabel={`Mudar cor de ${g.name}`} style={{ flex: 1, flexDirection: 'row', alignItems: 'center', gap: 16, paddingLeft: 20, minHeight: 56 }}>
                  <View style={{ width: 28, height: 28, borderRadius: 14, backgroundColor: theme.cats[i] }} />
                  <View style={{ flex: 1 }}>
                    <UIText size={15}>{g.name}</UIText>
                    <UIText size={12} color={theme.ink3} numberOfLines={1}>{own ? 'Cor sua' : 'Da paleta'}</UIText>
                  </View>
                </Touch>
                {own && (
                  <Touch onPress={() => { const { [i]: _, ...rest } = s.catColors; set({ catColors: rest }); }} accessibilityLabel={`Voltar ${g.name} à paleta`} style={{ minHeight: 44, paddingHorizontal: 12, justifyContent: 'center' }}>
                    <UIText size={13} weight="semi" color={theme.accent}>Voltar à paleta</UIText>
                  </Touch>
                )}
              </View>
            </View>
          );
        })}
        {Object.keys(s.catColors).length > 1 && (
          <Touch onPress={() => dispatch({ type: 'settings', patch: { catColors: {} }, undo: 'Cores suas removidas' })} style={{ paddingHorizontal: 20, minHeight: 52, justifyContent: 'center' }}>
            <UIText size={14} weight="semi" color={theme.accent}>Voltar todas à paleta</UIText>
          </Touch>
        )}
        </>)}
        </>)}
        {P === 'grifos' && (<>
        <Section title="Barra de grifar" />
        <Row title="Formato" hint={BAR_STYLES.find((b) => b.id === s.barStyle)?.hint} stack>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {BAR_STYLES.map((b) => <Chip key={b.id} on={s.barStyle === b.id} label={b.name} onPress={() => set({ barStyle: b.id })} />)}
          </View>
        </Row>
        {s.barStyle !== 'junto' && (
          <Row title="Como ela entra" stack>
            <Segmented value={s.barAnim} onChange={(v) => set({ barAnim: v })} options={BAR_ANIMS.map((a) => ({ id: a.id, label: a.name }))} />
          </Row>
        )}
        <Section title="Animação do grifo" />
        <Row title="Ao grifar" hint={HL_ANIMS.find((a) => a.id === s.hlAnim)?.hint} stack>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {HL_ANIMS.map((a) => <Chip key={a.id} on={s.hlAnim === a.id} label={a.name} onPress={() => set({ hlAnim: a.id })} />)}
          </View>
        </Row>
        {s.hlAnim !== 'nenhuma' && (
          <Row title="Velocidade" stack>
            <Segmented value={s.hlSpeed} onChange={(v) => set({ hlSpeed: v })} options={[{ id: 'rapida', label: 'Rápida' }, { id: 'normal', label: 'Normal' }, { id: 'lenta', label: 'Lenta' }]} />
          </Row>
        )}
        <Section title="Cores" />
        <Row title="Cores direto ao selecionar" hint="Ao tocar num versículo, as cores aparecem na hora, sem precisar tocar em “Destacar”">{sw(s.quickHighlight, (v) => set({ quickHighlight: v }))}</Row>
        <Hairline />
        <Row title="Intensidade dos grifos" stack>
          <Segmented value={s.hlStrength} onChange={(v) => set({ hlStrength: v })} options={[{ id: 'suave', label: 'Suave' }, { id: 'normal', label: 'Normal' }, { id: 'forte', label: 'Forte' }]} />
        </Row>
        <UIText size={12} color={theme.ink3} style={{ paddingHorizontal: 20, paddingTop: 6, paddingBottom: 8, lineHeight: 17 }}>
          Dê um nome a cada cor para usá-la como categoria (ex.: Fé, Esperança, Promessa). Em Notas › Grifos você vê os versículos agrupados por nome.
        </UIText>
        {state.hlPalette.map((c, i) => (
          <View key={i}>
            <Hairline />
            <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 8, minHeight: 56, gap: 12 }}>
              <Touch onPress={() => setHlEdit(i)} accessibilityLabel={`Mudar cor ${c.name}`} hitSlop={6}
                style={{ width: 36, height: 36, borderRadius: theme.r.sm, backgroundColor: hlBg(c.color, theme), borderWidth: 1, borderColor: theme.line }} />
              <TextInput value={c.name} onChangeText={(t) => dispatch({ type: 'hlEdit', index: i, patch: { name: t } })} maxLength={24} placeholder="Nome (categoria)" placeholderTextColor={theme.ink3}
                style={{ flex: 1, fontFamily: FONT.sans, fontSize: 16, color: theme.ink, height: 48 }} />
              {state.hlPalette.length > 1 && (
                <Touch onPress={() => dispatch({ type: 'hlRemove', index: i })}
                  style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={`Remover cor ${c.name}`}>
                  <Icon name="trash" size={20} color={theme.ink3} />
                </Touch>
              )}
            </View>
          </View>
        ))}
        <Hairline />
        {state.hlPalette.length < 8 && (
          <Touch onPress={() => setHlEdit(-1)} style={{ paddingHorizontal: 20, minHeight: 52, justifyContent: 'center' }}>
            <UIText size={14} weight="semi" color={theme.accent}>+ Adicionar cor</UIText>
          </Touch>
        )}

        </>)}
        {P === 'fala' && (<>
        <Row title="Ouvir e abrir versículos" hint={Platform.OS === 'android' ? 'Usa o microfone com o app aberto. Entende “João 3:16”, “capítulo 3 no versículo 16”, “versículo 16 de João 3” e até só “versículo 5” (no capítulo aberto).' : 'Disponível apenas no app Android.'}>
          {sw(s.listen && Platform.OS === 'android', (v) => set({ listen: v }))}
        </Row>
        <Hairline />
        <Row title="Sinal de escuta" hint={LISTEN_UIS.find((x) => x.id === s.listenUi)?.hint} stack>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {LISTEN_UIS.map((x) => <Chip key={x.id} on={s.listenUi === x.id} label={x.name} onPress={() => set({ listenUi: x.id })} />)}
          </View>
        </Row>
        <Hairline />
        <Row title="Sensibilidade" hint="Mais alta aceita erros de pronúncia e de transcrição, e capta melhor quem está longe. Se errar muito, volte para Normal." stack>
          <Segmented<'0' | '1' | '2'> value={String(s.listenSens) as '0' | '1' | '2'} onChange={(v) => set({ listenSens: Number(v) as 0 | 1 | 2 })} options={[{ id: '0', label: 'Normal' }, { id: '1', label: 'Alta' }, { id: '2', label: 'Máxima' }]} />
        </Row>
        <UIText size={12} color={theme.ink3} style={{ paddingHorizontal: 20, paddingBottom: 6, lineHeight: 17 }}>
          Toque no sinal para parar de ouvir. Ele cresce com o volume captado: se quase não mexe, aproxime o celular de quem fala ou da caixa de som.
        </UIText>

        </>)}
        {P === 'app' && (<>
        <Row title="Tela sempre acesa" hint="Não apaga enquanto o app está aberto (útil para pregar)">{sw(s.keepAwake, (v) => set({ keepAwake: v }))}</Row>
        <Hairline />
        <Row title="Vibração suave" hint="Ao selecionar versículos e trocar de capítulo">{sw(s.haptics, (v) => set({ haptics: v }))}</Row>

        <Section title="Sobre" />
        <UIText size={13} color={theme.ink2} style={{ paddingHorizontal: 20, paddingTop: 8, lineHeight: 20 }}>
          Minha Bíblia · versão 0.13.0{'\n'}Textos: ACF e AA (thiagobodruk/biblia), KJV e ASV (scrollmapper/bible_databases), WEB (TehShrike/world-english-bible, domínio público). Ícones: GEG Design, Lucide (ISC) e Phosphor (MIT). Tudo funciona offline.
        </UIText>
        </>)}
        </ScrollView>
      </Animated.View>
      )}

      <FontSheet visible={fontOpen} onClose={() => setFontOpen(false)} />
      <VersionSheet visible={pickVersion} onClose={() => setPickVersion(false)} current={s.version} title="Versão padrão" onPick={(id) => dispatch({ type: 'tabVersion', version: id })} />
      <ColorSheet visible={catEdit !== null} onClose={() => setCatEdit(null)} initial={catEdit !== null ? s.catColors[catEdit] ?? theme.cats[catEdit] : '#B4532A'} title={catEdit !== null ? `Cor de ${GROUPS_DIVISION[catEdit].name}` : 'Cor'}
        preview={(h) => <UIText size={14} weight="semi" color={legible(h, theme, 3)}>{BOOKS[GROUPS_DIVISION[catEdit ?? 0].from].name}</UIText>}
        onApply={(h) => { if (catEdit !== null) set({ catColors: { ...s.catColors, [catEdit]: h } }); }} />
      <ColorSheet visible={custom} onClose={() => setCustom(false)} initial={hex} title="Cor personalizada" onApply={(h) => set({ accent: h })} />
      <ColorSheet visible={hlEdit !== null} onClose={() => setHlEdit(null)} initial={hlEdit !== null && hlEdit >= 0 ? state.hlPalette[hlEdit]?.color ?? '#F2C94C' : '#F2C94C'} title="Cor do grifo"
        preview={(h) => <Text style={{ backgroundColor: hlBg(h, theme), color: theme.ink, fontFamily: FONT.sans, fontSize: 15, paddingHorizontal: 4 }}>texto grifado</Text>}
        onApply={(h) => { if (hlEdit === -1) dispatch({ type: 'hlAdd', color: h, name: 'Nova cor' }); else if (hlEdit !== null) dispatch({ type: 'hlEdit', index: hlEdit, patch: { color: h } }); }} />
      <Sheet visible={naming} onClose={() => setNaming(false)} maxHeight={0.5}>
        <View style={{ paddingHorizontal: 20 }}>
          <UIText size={12} weight="semi" color={theme.ink3} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>Salvar preset</UIText>
          <TextInput value={name} onChangeText={setName} autoFocus placeholder="Nome do preset" placeholderTextColor={theme.ink3} maxLength={28}
            style={{ fontFamily: FONT.sans, fontSize: 17, color: theme.ink, height: 52, borderBottomWidth: 1, borderBottomColor: theme.line }} />
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingTop: 6 }}>
            <Touch onPress={() => { dispatch({ type: 'savePreset', id: newId(), name: name || 'Meu preset' }); setNaming(false); }} style={{ minHeight: 44, justifyContent: 'center' }}>
              <UIText color={theme.accent} weight="semi" size={15}>Salvar</UIText>
            </Touch>
          </View>
        </View>
      </Sheet>
    </View>
  );
}
