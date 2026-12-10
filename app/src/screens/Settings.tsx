import React, { useState } from 'react';
import { Alert, Platform, Pressable, ScrollView, Switch, Text, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { UIText, Hairline, Segmented, Sheet } from '../components/ui';
import { VersionSheet } from '../components/Sheets';
import { Icon } from '../components/Icon';
import { versionById } from '../data/versions';
import { ACCENTS, CornersId, FONT, LINE_HEIGHTS, LineHeightId, READ_FONTS, ReadFontId, THEMES, ThemeId } from '../theme';
import { BUILTIN_PRESETS, DEFAULT_APPEARANCE, Preset, pickAppearance, sameAppearance } from '../presets';
import { sup } from '../lib/linked';

const isHex = (v: string) => /^#[0-9a-f]{6}$/i.test(v);
const lum = (h: string) => { const n = parseInt(h.slice(1), 16); return (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255; };
const PALETTE = ['#B4532A', '#D2691E', '#C9A227', '#8A9A2B', '#2E7D5B', '#1F8A8A', '#2F6F8F', '#3A5FB0', '#5B4FC4', '#7A4E8C', '#A33A5C', '#C0392B', '#E36A4F', '#E8A33D', '#6CC59B', '#4FB3D9', '#7F9FE6', '#A99BE0', '#E58AA8', '#6B6B6B'];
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
        <Text numberOfLines={4} style={{ fontFamily: rf.regular, fontSize: s.fontSize, lineHeight: lh, color: theme.ink, textAlign: s.align === 'justificado' ? 'justify' : 'left' }}>
          {num}Porque Deus amou o mundo de tal maneira que <Text style={{ backgroundColor: theme.hl[0] }}>deu o seu Filho unigênito</Text>, para que todo aquele que nele crê não pereça.{' '}
          <Text style={{ color: theme.accent, fontFamily: FONT.sansSemi, textDecorationLine: 'underline', fontSize: 14 }}>Rm 5:8</Text>
        </Text>
      </View>
    </View>
  );
}

export function SettingsScreen() {
  const { state, dispatch, theme, newId } = useStore();
  const insets = useSafeAreaInsets();
  const s = state.settings;
  const [pickVersion, setPickVersion] = useState(false);
  const [naming, setNaming] = useState(false);
  const [custom, setCustom] = useState(false);
  const [hex, setHex] = useState('#B4532A');
  const [name, setName] = useState('');
  const set = (patch: Partial<typeof s>) => dispatch({ type: 'settings', patch });

  const current = pickAppearance(s);
  const allPresets: Preset[] = [...BUILTIN_PRESETS, ...state.presets];
  const matched = allPresets.find((p) => sameAppearance(p.appearance, current));
  const sw = (on: boolean, fn: (v: boolean) => void) => (
    <Switch value={on} onValueChange={fn} trackColor={{ false: theme.line, true: theme.accent }} thumbColor={theme.surface} />
  );

  const confirmReset = () => Alert.alert('Restaurar padrão?', 'A aparência volta ao preset Clássico. Seus presets, notas e destaques não mudam.', [
    { text: 'Cancelar', style: 'cancel' },
    { text: 'Restaurar', onPress: () => dispatch({ type: 'applyAppearance', appearance: DEFAULT_APPEARANCE }) },
  ]);

  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView stickyHeaderIndices={[1]} contentContainerStyle={{ paddingTop: insets.top + 8, paddingBottom: 48 }} showsVerticalScrollIndicator={false}>
        <UIText size={30} weight="bold" style={{ paddingHorizontal: 20, paddingTop: 8, paddingBottom: 6, letterSpacing: -0.6 }}>Ajustes</UIText>
        <Preview />

        <Section title="Presets" />
        <UIText size={12} color={theme.ink3} style={{ paddingHorizontal: 20, paddingBottom: 10 }}>
          Combinações prontas de tema, fonte e espaçamento. Agora: <UIText size={12} weight="semi" color={theme.ink2}>{matched ? matched.name : 'Personalizado'}</UIText>
        </UIText>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 20, gap: 12 }}>
          {allPresets.map((p) => {
            const t = THEMES[p.appearance.theme];
            const on = matched?.id === p.id;
            return (
              <Pressable key={p.id} onPress={() => dispatch({ type: 'applyAppearance', appearance: p.appearance })} accessibilityLabel={`Preset ${p.name}`}
                style={{ width: 124, borderRadius: theme.r.md, backgroundColor: t.bg, borderWidth: on ? 2 : 1, borderColor: on ? theme.accent : theme.line, padding: 12, height: 104, justifyContent: 'space-between' }}>
                <Text style={{ fontFamily: READ_FONTS[p.appearance.readFont].regular, fontSize: 26, color: t.ink }}>Aa<Text style={{ color: ACCENTS[p.appearance.accent] ? (t.dark ? ACCENTS[p.appearance.accent].dark : ACCENTS[p.appearance.accent].light) : t.accent }}>.</Text></Text>
                <View>
                  <UIText size={12.5} weight="semi" color={t.ink} numberOfLines={1}>{p.name}</UIText>
                  <UIText size={10.5} color={t.ink3} numberOfLines={1} style={{ marginTop: 1 }}>{p.hint}</UIText>
                </View>
                {on && <View style={{ position: 'absolute', top: 8, right: 8 }}><Icon name="check" size={16} color={theme.accent} /></View>}
              </Pressable>
            );
          })}
        </ScrollView>
        <View style={{ flexDirection: 'row', gap: 22, paddingHorizontal: 20, paddingTop: 14 }}>
          <Pressable onPress={() => { setName(''); setNaming(true); }} hitSlop={8} style={{ minHeight: 40, justifyContent: 'center' }}><UIText size={14} weight="semi" color={theme.accent}>Salvar atual como preset</UIText></Pressable>
          <Pressable onPress={confirmReset} hitSlop={8} style={{ minHeight: 40, justifyContent: 'center' }}><UIText size={14} weight="med" color={theme.ink2}>Restaurar padrão</UIText></Pressable>
        </View>
        {state.presets.length > 0 && (
          <View style={{ paddingTop: 4 }}>
            {state.presets.map((p) => (
              <View key={p.id}>
                <Hairline />
                <View style={{ flexDirection: 'row', alignItems: 'center', paddingLeft: 20, paddingRight: 8, minHeight: 48 }}>
                  <UIText style={{ flex: 1 }} size={14}>{p.name}</UIText>
                  <Pressable onPress={() => dispatch({ type: 'deletePreset', id: p.id })} hitSlop={6} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel={`Excluir preset ${p.name}`}>
                    <Icon name="trash" size={20} color={theme.ink3} />
                  </Pressable>
                </View>
              </View>
            ))}
            <Hairline />
          </View>
        )}

        <Section title="Aparência" />
        <Row title="Tema" stack>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14 }}>
            {(Object.keys(THEMES) as ThemeId[]).map((id) => {
              const t = THEMES[id];
              const on = s.theme === id;
              return (
                <Pressable key={id} onPress={() => set({ theme: id })} accessibilityLabel={`Tema ${t.name}`} style={{ width: 70, alignItems: 'center', gap: 6 }}>
                  <View style={{ width: 52, height: 52, borderRadius: theme.r.md, backgroundColor: t.bg, borderWidth: on ? 2 : 1, borderColor: on ? theme.accent : theme.line, alignItems: 'center', justifyContent: 'center' }}>
                    <Text style={{ fontFamily: READ_FONTS.literata.regular, fontSize: 19, color: t.ink }}>Aa</Text>
                  </View>
                  <UIText size={11.5} weight={on ? 'semi' : 'regular'} color={on ? theme.ink : theme.ink2} numberOfLines={1}>{t.name}</UIText>
                </Pressable>
              );
            })}
          </View>
        </Row>
        <Hairline />
        <Row title="Cor de destaque" hint="Usada em links, itens ativos e ações" stack>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 14, alignItems: 'center' }}>
            <Pressable onPress={() => set({ accent: 'tema' })} accessibilityLabel="Cor do tema" hitSlop={4}
              style={{ height: 32, paddingHorizontal: 12, borderRadius: 16, borderWidth: s.accent === 'tema' ? 2 : 1, borderColor: s.accent === 'tema' ? theme.accent : theme.line, justifyContent: 'center' }}>
              <UIText size={12.5} weight="med" color={theme.ink2}>Do tema</UIText>
            </Pressable>
            <Pressable onPress={() => { setHex(isHex(s.accent) ? s.accent : theme.accent); setCustom(true); }} accessibilityLabel="Cor personalizada" hitSlop={4}
              style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: isHex(s.accent) ? s.accent : undefined, borderWidth: isHex(s.accent) ? 3 : 1.5, borderColor: isHex(s.accent) ? theme.bg : theme.ink3, borderStyle: isHex(s.accent) ? 'solid' : 'dashed', alignItems: 'center', justifyContent: 'center' }}>
              {isHex(s.accent) ? <Icon name="check" size={16} color={lum(s.accent) > 0.5 ? '#000' : '#fff'} strokeWidth={2.4} /> : <UIText size={18} color={theme.ink3}>+</UIText>}
            </Pressable>
            {Object.entries(ACCENTS).map(([id, a]) => {
              const col = theme.dark ? a.dark : a.light;
              const on = s.accent === id;
              return (
                <Pressable key={id} onPress={() => set({ accent: id })} accessibilityLabel={`Cor ${a.name}`} hitSlop={4}
                  style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: col, alignItems: 'center', justifyContent: 'center', borderWidth: on ? 3 : 0, borderColor: theme.bg, outlineWidth: 0 }}>
                  {on && <Icon name="check" size={16} color={theme.dark ? '#000' : '#fff'} strokeWidth={2.4} />}
                </Pressable>
              );
            })}
          </View>
        </Row>
        <Hairline />
        <Row title="Formas" hint="Cantos de painéis, comentários e avisos">
          <Segmented<CornersId> value={s.corners} onChange={(v) => set({ corners: v })} options={[{ id: 'reto', label: 'Retos' }, { id: 'suave', label: 'Suaves' }, { id: 'redondo', label: 'Redondos' }]} />
        </Row>

        <Section title="Leitura" />
        <Row title="Tamanho do texto">
          <View style={{ flexDirection: 'row', alignItems: 'center' }}>
            <Pressable onPress={() => set({ fontSize: Math.max(14, s.fontSize - 1) })} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Diminuir texto"><UIText size={14} weight="med" color={theme.ink2}>A</UIText></Pressable>
            <UIText weight="semi" style={{ width: 34, textAlign: 'center' }}>{s.fontSize}</UIText>
            <Pressable onPress={() => set({ fontSize: Math.min(30, s.fontSize + 1) })} style={{ width: 44, height: 44, alignItems: 'center', justifyContent: 'center' }} accessibilityLabel="Aumentar texto"><UIText size={24} weight="med">A</UIText></Pressable>
          </View>
        </Row>
        <Hairline />
        <Row title="Fonte" hint="Toque para trocar; o texto da prévia muda na hora" stack>
          <View style={{ gap: 2 }}>
            {(Object.keys(READ_FONTS) as ReadFontId[]).map((id) => {
              const on = s.readFont === id;
              return (
                <Pressable key={id} onPress={() => set({ readFont: id })} style={{ flexDirection: 'row', alignItems: 'center', minHeight: 48, borderRadius: theme.r.sm, paddingHorizontal: 4 }} accessibilityLabel={`Fonte ${READ_FONTS[id].name}`}>
                  <View style={{ flex: 1 }}>
                    <Text style={{ fontFamily: READ_FONTS[id].regular, fontSize: 19, color: on ? theme.accent : theme.ink }}>{READ_FONTS[id].name}</Text>
                    <UIText size={11.5} color={theme.ink3}>{READ_FONTS[id].kind}</UIText>
                  </View>
                  {on && <Icon name="check" size={18} color={theme.accent} />}
                </Pressable>
              );
            })}
          </View>
        </Row>
        <Hairline />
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
        <Hairline />
        <Row title="Números dos versículos" stack>
          <Segmented value={s.verseNums} onChange={(v) => set({ verseNums: v })} options={[{ id: 'sobrescrito', label: 'Elevados' }, { id: 'alinhado', label: 'Na linha' }, { id: 'ocultos', label: 'Ocultos' }]} />
        </Row>

        <Section title="Interface" />
        <Row title="Rótulos na barra inferior" hint="Desligado, ficam só os ícones">{sw(s.navLabels, (v) => set({ navLabels: v }))}</Row>
        <Hairline />
        <Row title="Atalho de busca" hint="No topo da leitura">{sw(s.showSearch, (v) => set({ showSearch: v }))}</Row>
        <Hairline />
        <Row title="Atalho de abas" hint="No topo da leitura">{sw(s.showTabs, (v) => set({ showTabs: v }))}</Row>
        <Hairline />
        <Row title="Atalho de conforto de leitura (Aa)" hint="Tamanho, espaço e tema rápidos">{sw(s.showAa, (v) => set({ showAa: v }))}</Row>
        <Hairline />
        <Row title="Agrupar livros por" hint="No seletor de livros e capítulos">
          <Segmented value={s.bookGroups} onChange={(v) => set({ bookGroups: v })} options={[{ id: 'divisao', label: 'Divisão' }, { id: 'testamento', label: 'Testamento' }]} />
        </Row>
        <Hairline />
        <Row title="Cores nas divisões" hint="Cada divisão dos livros (Pentateuco, Profetas…) ganha uma cor no seletor">{sw(s.groupColors, (v) => set({ groupColors: v }))}</Row>
        <Hairline />
        <Row title="Vibração suave" hint="Ao selecionar versículos e trocar de capítulo">{sw(s.haptics, (v) => set({ haptics: v }))}</Row>

        <Section title="Detecção de fala" />
        <Row title="Ouvir e abrir versículos" hint={Platform.OS === 'android' ? 'Usa o microfone com o app aberto. Diga “João três dezesseis” e aparece um aviso para abrir em nova aba.' : 'Disponível apenas no app Android.'}>
          {sw(s.listen && Platform.OS === 'android', (v) => set({ listen: v }))}
        </Row>

        <Section title="Bíblia" />
        <Pressable onPress={() => setPickVersion(true)} style={{ paddingHorizontal: 20, minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <UIText size={15}>Versão padrão</UIText>
          <UIText weight="semi" color={theme.accent}>{versionById(s.version).name}</UIText>
        </Pressable>

        <Section title="Sobre" />
        <UIText size={13} color={theme.ink2} style={{ paddingHorizontal: 20, paddingTop: 8, lineHeight: 20 }}>
          Minha Bíblia · versão 0.4{'\n'}Textos: ACF e AA (thiagobodruk/biblia), KJV e ASV (scrollmapper/bible_databases), WEB (TehShrike/world-english-bible, domínio público). Tudo funciona offline.
        </UIText>
      </ScrollView>

      <VersionSheet visible={pickVersion} onClose={() => setPickVersion(false)} current={s.version} title="Versão padrão" onPick={(id) => dispatch({ type: 'tabVersion', version: id })} />
      <Sheet visible={custom} onClose={() => setCustom(false)} maxHeight={0.7}>
        <View style={{ paddingHorizontal: 20, gap: 14 }}>
          <UIText size={12} weight="semi" color={theme.ink3} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>Cor personalizada</UIText>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
            {PALETTE.map((c) => (
              <Pressable key={c} onPress={() => setHex(c)} accessibilityLabel={`Cor ${c}`} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: c, borderWidth: hex.toLowerCase() === c.toLowerCase() ? 3 : 0, borderColor: theme.bg, alignItems: 'center', justifyContent: 'center' }}>
                {hex.toLowerCase() === c.toLowerCase() && <Icon name="check" size={18} color={lum(c) > 0.5 ? '#000' : '#fff'} strokeWidth={2.4} />}
              </Pressable>
            ))}
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
            <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: isHex(hex) ? hex : theme.line }} />
            <TextInput value={hex} onChangeText={(t) => setHex(t.startsWith('#') ? t : '#' + t)} autoCapitalize="characters" autoCorrect={false} maxLength={7} placeholder="#RRGGBB" placeholderTextColor={theme.ink3}
              style={{ flex: 1, fontFamily: FONT.sans, fontSize: 17, color: theme.ink, height: 48, borderBottomWidth: 1, borderBottomColor: theme.line }} />
            <Text style={{ fontFamily: FONT.sansSemi, fontSize: 15, color: isHex(hex) ? hex : theme.ink3, textDecorationLine: 'underline' }}>Rm 5:8</Text>
          </View>
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end' }}>
            <Pressable disabled={!isHex(hex)} onPress={() => { set({ accent: hex.toUpperCase() }); setCustom(false); }} style={{ minHeight: 44, justifyContent: 'center', opacity: isHex(hex) ? 1 : 0.4 }}>
              <UIText color={theme.accent} weight="semi" size={15}>Aplicar</UIText>
            </Pressable>
          </View>
        </View>
      </Sheet>
      <Sheet visible={naming} onClose={() => setNaming(false)} maxHeight={0.5}>
        <View style={{ paddingHorizontal: 20 }}>
          <UIText size={12} weight="semi" color={theme.ink3} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>Salvar preset</UIText>
          <TextInput value={name} onChangeText={setName} autoFocus placeholder="Nome do preset" placeholderTextColor={theme.ink3} maxLength={28}
            style={{ fontFamily: FONT.sans, fontSize: 17, color: theme.ink, height: 52, borderBottomWidth: 1, borderBottomColor: theme.line }} />
          <View style={{ flexDirection: 'row', justifyContent: 'flex-end', paddingTop: 6 }}>
            <Pressable onPress={() => { dispatch({ type: 'savePreset', id: newId(), name: name || 'Meu preset' }); setNaming(false); }} style={{ minHeight: 44, justifyContent: 'center' }}>
              <UIText color={theme.accent} weight="semi" size={15}>Salvar</UIText>
            </Pressable>
          </View>
        </View>
      </Sheet>
    </View>
  );
}
