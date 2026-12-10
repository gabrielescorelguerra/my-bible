import React, { createContext, useContext, useEffect, useMemo, useReducer, useRef } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { THEMES, Theme, ACCENTS, RADII } from './theme';
import { Appearance, DEFAULT_APPEARANCE, Preset, pickAppearance } from './presets';
import { BOOKS } from './data/books';
import { setHapticsEnabled } from './lib/haptics';

export interface Settings extends Appearance {
  version: string;
  compare: string[]; // versões exibidas na comparação
  haptics: boolean;
  listen: boolean; // detecção de fala (microfone)
  quickHighlight: boolean; // cores de grifo direto na seleção
}
export interface HlColor { color: string; name: string }
export const DEFAULT_HL: HlColor[] = [
  { color: '#F2C94C', name: 'Amarelo' }, { color: '#6FCF7F', name: 'Verde' }, { color: '#5B9BE0', name: 'Azul' }, { color: '#9B7FE0', name: 'Lilás' },
];
export interface TabState { id: string; book: number; chapter: number; version: string }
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
  hlPalette: HlColor[]; // cores de grifo (índice = valor em highlights), com nome/categoria
}

const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);

const initial = (): State => {
  const id = uid();
  return {
    ready: false,
    settings: { ...DEFAULT_APPEARANCE, version: 'acf', compare: ['acf', 'ara', 'kjv'], haptics: true, listen: false, quickHighlight: true },
    tabs: [{ id, book: 42, chapter: 3, version: 'acf' }],
    active: id,
    highlights: {},
    comments: {},
    notes: [],
    presets: [],
    hlPalette: DEFAULT_HL,
  };
};

type Action =
  | { type: 'hydrate'; state: Partial<State> }
  | { type: 'settings'; patch: Partial<Settings> }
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
  | { type: 'noteDelete'; id: string }
  | { type: 'applyAppearance'; appearance: Appearance }
  | { type: 'savePreset'; id: string; name: string }
  | { type: 'deletePreset'; id: string };

function reducer(s: State, a: Action): State {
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
      return { ...s, tabs: s.tabs.map((t) => (t.id === s.active ? { ...t, book: a.book, chapter: a.chapter } : t)) };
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
      return { ...s, settings: { ...s.settings, ...a.appearance } };
    case 'savePreset': {
      const p: Preset = { id: a.id, name: a.name.trim().slice(0, 28) || 'Meu preset', hint: 'Seu preset', appearance: pickAppearance(s.settings) };
      return { ...s, presets: [...s.presets.filter((x) => x.id !== a.id), p].slice(-12) };
    }
    case 'deletePreset':
      return { ...s, presets: s.presets.filter((x) => x.id !== a.id) };
    case 'noteDelete':
      return { ...s, notes: s.notes.filter((n) => n.id !== a.id) };
  }
}

const KEY = 'my-bible/state/v1';
type Ctx = { state: State; dispatch: React.Dispatch<Action>; theme: Theme; tab: TabState; newId: () => string };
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
      const { ready, ...rest } = state;
      AsyncStorage.setItem(KEY, JSON.stringify(rest)).catch(() => {});
    }, 400);
  }, [state]);

  useEffect(() => { setHapticsEnabled(state.settings.haptics !== false); }, [state.settings.haptics]);

  const value = useMemo<Ctx>(() => {
    const tab = state.tabs.find((t) => t.id === state.active) ?? state.tabs[0];
    const base = THEMES[state.settings.theme] ?? THEMES.claro;
    const ac = ACCENTS[state.settings.accent];
    const theme: Theme = { ...base, accent: /^#[0-9a-f]{6}$/i.test(state.settings.accent) ? state.settings.accent : ac ? (base.dark ? ac.dark : ac.light) : base.accent, r: RADII[state.settings.corners] ?? RADII.suave };
    return { state, dispatch, theme, tab, newId: uid };
  }, [state]);
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}
