import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { AccessibilityInfo } from 'react-native';
import type { HlAnim, HlSpeed } from './components/HlPaint';
import type { BarAnim } from './lib/panel';
import type { IconChoice } from './components/Icon';
import type { BarStyle } from './components/SelectionBar';
import type { ListenUi } from './components/ListenSign';
import { THEMES, Theme, ACCENTS, RADII, FONT, HL, resolveCats } from './theme';
import { STYLES, StyleInfo, temaGeg, GegResult } from './geg/estilos';
import { setMotion } from './lib/anim';
import { Appearance, DEFAULT_APPEARANCE, Preset, pickAppearance } from './presets';
import { BOOKS } from './data/books';
import { setHapticsEnabled } from './lib/haptics';
import { DEFAULT_LAYOUT, LayoutCfg } from './lib/layout';

export interface Settings extends Appearance {
  version: string;
  compare: string[]; // versões exibidas na comparação
  haptics: boolean;
  listen: boolean; // detecção de fala (microfone)
  hlAnim: HlAnim; // como a cor do grifo chega ao texto
  hlSpeed: HlSpeed;
  barAnim: BarAnim; // como o painel de cores entra
  barStyle: BarStyle; // formato da barra que aparece ao tocar num versículo
  iconSet: IconChoice;
  listenUi: ListenUi; // como o app mostra que está ouvindo
  quickHighlight: boolean; // cores de grifo direto na seleção
  listenSens: 0 | 1 | 2; // sensibilidade da fala: normal, alta, máxima
  keepAwake: boolean; // tela acesa durante a leitura
  versePick: boolean; // depois do capítulo, o seletor pergunta o versículo
  layout: LayoutCfg; // ordem e visibilidade das peças da tela
}
export interface HlColor { color: string; name: string }
export const DEFAULT_HL: HlColor[] = [
  { color: '#F2C94C', name: 'Amarelo' }, { color: '#6FCF7F', name: 'Verde' }, { color: '#5B9BE0', name: 'Azul' }, { color: '#9B7FE0', name: 'Lilás' },
];
export interface TabState { id: string; book: number; chapter: number; version: string; at?: number /* versículo no topo da tela, para voltar de onde parou */ }
export interface Note { id: string; book: number; chapter: number; v1?: number; v2?: number; text: string; created: number; updated: number }
export interface State {
  ready: boolean;
  settings: Settings;
  tabs: TabState[];
  active: string;
  highlights: Record<string, number>; // chave "livro:cap:vers" -> índice da cor
  comments: Record<string, string>;
  notes: Note[];
  presets: Preset[]; // presets do usuário
  undo: { label: string; prev: Partial<State> } | null; // última mudança desfazível (não é salva)
  saved: Record<string, number>; // versículos salvos: chave -> quando
  hlPalette: HlColor[]; // cores de grifo (índice = valor em highlights), com nome/categoria
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const initial = (): State => {
  const id = uid();
  return {
    ready: false,
    settings: { ...DEFAULT_APPEARANCE, version: 'acf', compare: ['acf', 'ara', 'kjv'], haptics: true, listen: false, quickHighlight: true, hlAnim: 'caneta', hlSpeed: 'normal', barAnim: 'subir', barStyle: 'painel', iconSet: 'auto', listenUi: 'pulso', listenSens: 1, keepAwake: false, versePick: true, layout: DEFAULT_LAYOUT },
    tabs: [{ id, book: 42, chapter: 3, version: 'acf' }],
    active: id,
    highlights: {},
    comments: {},
    notes: [],
    presets: [],
    hlPalette: DEFAULT_HL,
    saved: {},
    undo: null,
  };
};

type Action =
  | { type: 'hydrate'; state: Partial<State> }
  | { type: 'settings'; patch: Partial<Settings>; undo?: string }
  | { type: 'tabPos'; id: string; at: number }
  | { type: 'goto'; book: number; chapter: number }
  | { type: 'tabVersion'; version: string }
  | { type: 'newTab'; book?: number; chapter?: number; version?: string }
  | { type: 'selectTab'; id: string }
  | { type: 'closeTab'; id: string }
  | { type: 'highlight'; keys: string[]; color: number | null }
  | { type: 'hlEdit'; index: number; patch: Partial<HlColor> }
  | { type: 'hlAdd'; color: string; name: string }
  | { type: 'hlRemove'; index: number }
  | { type: 'comment'; key: string; text: string }
  | { type: 'noteSave'; note: Note }
  | { type: 'noteDelete'; id: string; silent?: boolean }
  | { type: 'applyAppearance'; appearance: Appearance }
  | { type: 'savePreset'; id: string; name: string }
  | { type: 'deletePreset'; id: string }
  | { type: 'saveVerses'; keys: string[]; on: boolean }
  | { type: 'undo' }
  | { type: 'undoClear' };

function reducer(s: State, a: Action): State {
  if (a.type === 'undo') return s.undo ? { ...s, ...s.undo.prev, undo: null } : s;
  if (a.type === 'undoClear') return s.undo ? { ...s, undo: null } : s;
  let n = base(s, a);
  if (n === s) return s;
  if (a.type === 'tabPos') return n;
  // se o mesmo dado mudou de novo, o "Desfazer" antigo apagaria a mudança nova: some com ele
  if (s.undo && (Object.keys(s.undo.prev) as (keyof State)[]).some((k) => n[k] !== s[k])) n = { ...n, undo: null };
  if (a.type === 'settings') return a.undo ? { ...n, undo: { label: a.undo, prev: { settings: s.settings } } } : n;
  if (a.type === 'applyAppearance') return { ...n, undo: { label: 'Aparência trocada', prev: { settings: s.settings } } };
  if (a.type === 'deletePreset') return { ...n, undo: { label: 'Preset excluído', prev: { presets: s.presets } } };
  // o que muda na hora ganha um aviso com "Desfazer" (estilo GEG)
  if (a.type === 'highlight' && a.keys.some((k) => s.highlights[k] !== undefined)) return { ...n, undo: { label: a.color === null ? 'Grifo removido' : 'Grifo alterado', prev: { highlights: s.highlights } } };
  if (a.type === 'saveVerses') return { ...n, undo: { label: a.on ? 'Versículo salvo' : 'Removido dos salvos', prev: { saved: s.saved } } };
  if (a.type === 'noteDelete' && !a.silent) return { ...n, undo: { label: 'Nota excluída', prev: { notes: s.notes } } };
  if (a.type === 'closeTab') return { ...n, undo: { label: 'Aba fechada', prev: { tabs: s.tabs, active: s.active } } };
  if (a.type === 'hlRemove') return { ...n, undo: { label: 'Cor removida', prev: { hlPalette: s.hlPalette, highlights: s.highlights } } };
  return n;
}

function base(s: State, a: Action): State {
  switch (a.type) {
    case 'hydrate': {
      const m = { ...s, ...a.state, ready: true, settings: { ...s.settings, ...(a.state.settings ?? {}) } };
      if (!m.tabs.length) m.tabs = s.tabs;
      if (!m.tabs.some((t) => t.id === m.active)) m.active = m.tabs[0].id;
      return m;
    }
    case 'settings':
      return { ...s, settings: { ...s.settings, ...a.patch } };
    case 'goto':
      return { ...s, tabs: s.tabs.map((t) => (t.id === s.active ? { ...t, book: a.book, chapter: a.chapter, at: undefined } : t)) };
    case 'tabPos': {
      const t = s.tabs.find((x) => x.id === a.id);
      return !t || (t.at ?? 1) === a.at ? s : { ...s, tabs: s.tabs.map((x) => (x.id === a.id ? { ...x, at: a.at } : x)) };
    }
    case 'tabVersion':
      return { ...s, settings: { ...s.settings, version: a.version }, tabs: s.tabs.map((t) => (t.id === s.active ? { ...t, version: a.version } : t)) };
    case 'newTab': {
      const cur = s.tabs.find((t) => t.id === s.active)!;
      const id = uid();
      return { ...s, tabs: [...s.tabs, { id, book: a.book ?? cur.book, chapter: a.chapter ?? cur.chapter, version: a.version ?? cur.version }], active: id };
    }
    case 'selectTab':
      return { ...s, active: a.id };
    case 'closeTab': {
      if (s.tabs.length <= 1) return s;
      const i = s.tabs.findIndex((t) => t.id === a.id);
      const tabs = s.tabs.filter((t) => t.id !== a.id);
      return { ...s, tabs, active: s.active === a.id ? tabs[Math.max(0, i - 1)].id : s.active };
    }
    case 'highlight': {
      const h = { ...s.highlights };
      a.keys.forEach((k) => (a.color === null ? delete h[k] : (h[k] = a.color!)));
      return { ...s, highlights: h };
    }
    case 'hlEdit': return { ...s, hlPalette: s.hlPalette.map((c, i) => (i === a.index ? { ...c, ...a.patch } : c)) };
    case 'hlAdd': return s.hlPalette.length >= 8 ? s : { ...s, hlPalette: [...s.hlPalette, { color: a.color, name: a.name }] };
    case 'hlRemove': {
      if (s.hlPalette.length <= 1) return s;
      const h: Record<string, number> = {};
      Object.entries(s.highlights).forEach(([k, v]) => { if (v !== a.index) h[k] = v > a.index ? v - 1 : v; });
      return { ...s, hlPalette: s.hlPalette.filter((_, i) => i !== a.index), highlights: h };
    }
    case 'comment': {
      const c = { ...s.comments };
      if (a.text.trim()) c[a.key] = a.text.trim();
      else delete c[a.key];
      return { ...s, comments: c };
    }
    case 'noteSave': {
      const exists = s.notes.some((n) => n.id === a.note.id);
      return { ...s, notes: exists ? s.notes.map((n) => (n.id === a.note.id ? a.note : n)) : [a.note, ...s.notes] };
    }
    case 'applyAppearance':
      return { ...s, settings: { ...s.settings, ...DEFAULT_APPEARANCE, ...a.appearance } };
    case 'savePreset': {
      const p: Preset = { id: a.id, name: a.name.trim().slice(0, 28) || 'Meu preset', hint: 'Seu preset', appearance: pickAppearance(s.settings) };
      return { ...s, presets: [...s.presets.filter((x) => x.id !== a.id), p].slice(-12) };
    }
    case 'deletePreset':
      return { ...s, presets: s.presets.filter((x) => x.id !== a.id) };
    case 'saveVerses': {
      const sv = { ...s.saved };
      a.keys.forEach((k) => (a.on ? (sv[k] = Date.now()) : delete sv[k]));
      return { ...s, saved: sv };
    }
    case 'noteDelete':
      return s.notes.some((n) => n.id === a.id) ? { ...s, notes: s.notes.filter((n) => n.id !== a.id) } : s;
    default:
      return s;
  }
}

const KEY = 'my-bible/state/v1';
type Ctx = { state: State; dispatch: React.Dispatch<Action>; theme: Theme; tab: TabState; newId: () => string; style: StyleInfo; geg: GegResult | null };
const StoreCtx = createContext<Ctx>(null as unknown as Ctx);
export const useStore = () => useContext(StoreCtx);

export function StoreProvider({ children }: { children: React.ReactNode }) {
  const [state, dispatch] = useReducer(reducer, undefined, initial);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((raw) => {
        const parsed = raw ? JSON.parse(raw) : {};
        // valida referências salvas (evita livro/capítulo inexistente)
        if (parsed.tabs) parsed.tabs = parsed.tabs.filter((t: TabState) => BOOKS[t.book] && t.chapter >= 1 && t.chapter <= BOOKS[t.book].chapters);
        dispatch({ type: 'hydrate', state: parsed });
      })
      .catch(() => dispatch({ type: 'hydrate', state: {} }));
  }, []);

  useEffect(() => {
    if (!state.ready) return;
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const { ready, undo, ...rest } = state;
      AsyncStorage.setItem(KEY, JSON.stringify(rest)).catch(() => {});
    }, 400);
  }, [state]);

  useEffect(() => { setHapticsEnabled(state.settings.haptics !== false); }, [state.settings.haptics]);

  const [reduced, setReduced] = useState(false);
  useEffect(() => {
    AccessibilityInfo.isReduceMotionEnabled?.().then(setReduced).catch(() => {});
    const sub = AccessibilityInfo.addEventListener?.('reduceMotionChanged', setReduced);
    return () => sub?.remove?.();
  }, []);

  const value = useMemo<Ctx>(() => {
    const tab = state.tabs.find((t) => t.id === state.active) ?? state.tabs[0];
    const base = THEMES[state.settings.theme] ?? THEMES.claro;
    const style = STYLES[state.settings.style] ?? STYLES.classico;
    const ac = ACCENTS[state.settings.accent];
    const hex = /^#[0-9a-f]{6}$/i.test(state.settings.accent);
    const marca = hex ? state.settings.accent : ac ? (base.dark ? ac.dark : ac.light) : undefined;
    const geg = temaGeg(style.id, base.dark, marca, reduced, base);
    const colored: Theme = geg ? geg.theme : { ...base, accent: marca ?? base.accent, r: RADII[state.settings.corners] ?? RADII.suave };
    const theme: Theme = { ...colored, cats: resolveCats(colored, state.settings.catScheme, state.settings.catColors) };
    // movimento e fonte de interface seguem o estilo (módulos lidos pelos componentes)
    setMotion({ k: geg?.motion.k ?? 1, shift: geg?.motion.shift ?? 1, spring: geg?.motion.spring ?? false, reduced });
    const ui = style.uiFont === 'jakarta' ? ['PlusJakartaSans_500Medium', 'PlusJakartaSans_600SemiBold', 'PlusJakartaSans_700Bold', 'PlusJakartaSans_800ExtraBold'] : ['Inter_400Regular', 'Inter_500Medium', 'Inter_600SemiBold', 'Inter_700Bold'];
    HL.k = ({ suave: 0.7, normal: 1, forte: 1.4 } as const)[state.settings.hlStrength] ?? 1;
    [FONT.sans, FONT.sansMed, FONT.sansSemi, FONT.sansBold] = ui;
    return { state, dispatch, theme, tab, newId: uid, style, geg };
  }, [state, reduced]);
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}
