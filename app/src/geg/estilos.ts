import { criarTema, type Perfil } from '@geg-labs/core';
import { isBaseTheme, type Theme } from '../theme';

/** Estilos de interface: o Clássico é o visual original; os demais vêm do GEG Labs Design System (perfil v2). */
export type StyleId = 'classico' | 'ritmo' | 'sobrio' | 'expressivo';

export interface StyleInfo {
  id: StyleId;
  name: string;
  hint: string;
  perfil?: Perfil;
  uiFont: 'inter' | 'jakarta';
  /** barra inferior: 'ativa' mostra o nome só da aba atual */
  navLabels: 'todas' | 'ativa';
  /** sublinhado deslizante nas escolhas (Segmented) */
  underlineTabs: boolean;
  /** onda de progresso do capítulo sob o cabeçalho */
  wave: boolean;
  /** fator de velocidade, deslocamento e mola (do perfil de movimento) vêm do próprio perfil */
}

export const STYLES: Record<StyleId, StyleInfo> = {
  classico: { id: 'classico', name: 'Clássico', hint: 'Papel quente e terracota. O visual original.', uiFont: 'inter', navLabels: 'todas', underlineTabs: false, wave: false },
  ritmo: {
    id: 'ritmo', name: 'Ritmo', hint: 'Calmo e acolhedor, como o geg-tracker. Laranja queimado, cantos suaves.',
    uiFont: 'jakarta', navLabels: 'ativa', underlineTabs: true, wave: true,
    perfil: {
      nome: 'Minha Bíblia · Ritmo',
      marca: { primaria: '#D98242', sobrescrever: { claro: { primaria: '#A36031', 'primaria-texto': '#A36031', 'icone-inicio': '#D98242', 'icone-fim': '#A36031' }, escuro: { 'icone-inicio': '#D98242', 'icone-fim': '#A36031' } } },
      tipografia: { texto: 'jakarta' }, cabecalho: { estilo: 'expressivo' }, cobrinha: { posicao: 'atravessa', intensidade: 'sutil' },
      forma: { raio: 'suave', densidade: 'padrao', superficie: 'plana', agrupamento: 'lista' }, movimento: { perfil: 'equilibrado' },
    },
  },
  sobrio: {
    id: 'sobrio', name: 'Sóbrio', hint: 'Neutro, reto e rápido. Quase nenhum enfeite, para ler e estudar.',
    uiFont: 'inter', navLabels: 'todas', underlineTabs: true, wave: false,
    perfil: {
      nome: 'Minha Bíblia · Sóbrio', marca: { primaria: '#3F6C9E' }, neutros: 'fixos',
      tipografia: { texto: 'inter' }, cabecalho: { estilo: 'neutro' }, cobrinha: { posicao: 'nenhuma' },
      forma: { raio: 'reto', densidade: 'padrao', superficie: 'plana', agrupamento: 'lista' }, movimento: { perfil: 'preciso' },
    },
  },
  expressivo: {
    id: 'expressivo', name: 'Expressivo', hint: 'Verde vivo, cantos redondos, molas e a cobrinha em destaque.',
    uiFont: 'jakarta', navLabels: 'ativa', underlineTabs: true, wave: true,
    perfil: {
      nome: 'Minha Bíblia · Expressivo', marca: { primaria: '#1F8A5B' },
      tipografia: { texto: 'jakarta' }, cabecalho: { estilo: 'expressivo' }, cobrinha: { posicao: 'atravessa', intensidade: 'forte', escala: 'larga' },
      forma: { raio: 'suave', densidade: 'confortavel', superficie: 'elevada', agrupamento: 'hibrido' }, movimento: { perfil: 'expressivo' },
    },
  },
};
export const STYLE_IDS = Object.keys(STYLES) as StyleId[];

/** Perfil do estilo com a cor de marca trocada, se o usuário escolheu uma. */
export function perfilDoEstilo(id: StyleId, marca?: string): Perfil | undefined {
  const p = STYLES[id].perfil;
  if (!p || !marca) return p;
  return { ...p, marca: { primaria: marca } };
}

const hexOk = (v: string) => /^#[0-9a-f]{6}$/i.test(v);
const mix = (a: string, b: string, w: number) => {
  if (!hexOk(a) || !hexOk(b)) return a;
  const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16);
  const c = (s: number) => Math.round(((x >> s) & 255) * w + ((y >> s) & 255) * (1 - w));
  return '#' + [16, 8, 0].map((s) => c(s).toString(16).padStart(2, '0')).join('');
};

export interface GegResult { theme: Omit<Theme, 'r'> & { r: Theme['r'] }; motion: { k: number; shift: number; spring: boolean }; cobrinha: { opacidade: number; cor: string; posicao: string }; reduced: boolean }

/**
 * Tema do app a partir de um estilo GEG. Com Claro/Escuro, todas as cores vêm do design system.
 * Com um tema próprio (Papel, Nord…), as cores são as do tema e o estilo dá forma, fonte e movimento.
 */
export function temaGeg(id: StyleId, dark: boolean, marca: string | undefined, reduzido: boolean, base: Omit<Theme, 'r'>): GegResult | null {
  const perfil = perfilDoEstilo(id, marca);
  if (!perfil) return null;
  const t = criarTema(perfil, dark ? 'escuro' : 'claro', { reduzido });
  const c = t.cores as Record<string, string>;
  const soft = id === 'sobrio' ? c['neutro-tonal'] : c['primaria-suave'];
  const r = { reto: { sm: 4, md: 8, lg: 14 }, equilibrado: { sm: 8, md: 14, lg: 22 }, suave: { sm: 12, md: 20, lg: 28 } }[t.perfil.forma.raio];
  const m = t.movimento;
  return {
    theme: !isBaseTheme(base.id) ? { ...base, accent: marca ?? base.accent, r } : {
      ...base, id: dark ? 'escuro' : 'claro', name: dark ? 'Escuro' : 'Claro', dark,
      bg: c.fundo, surface: c.superficie, ink: c.texto, ink2: c['texto-2'], ink3: mix(c['texto-2'], c.fundo, dark ? 0.72 : 0.88), line: c.contorno,
      accent: dark ? c.primaria : c['primaria-texto'] ?? c.primaria, soft, scrim: dark ? 'rgba(0,0,0,0.6)' : 'rgba(24,18,12,0.34)', r, // o véu do pacote vem num formato de cor que o React Native não lê
    },
    motion: { k: m.duracao.curta / 200, shift: m.deslocamento / 16, spring: !!m.curva.enfase.mola && m.perfil === 'expressivo' },
    cobrinha: { opacidade: t.cobrinha.opacidade, cor: t.cobrinha.cor, posicao: t.cobrinha.posicao },
    reduced: m.reduzido,
  };
}
