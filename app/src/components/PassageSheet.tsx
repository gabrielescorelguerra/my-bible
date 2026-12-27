import React, { useEffect, useRef, useState } from 'react';
import { Animated, ScrollView, ScrollViewInstance, TextInput, View } from 'react-native';
import { useStore } from '../store';
import { BOOKS, divisionOf } from '../data/books';
import { loadChapter, parseRef, refLabel, verseKey } from '../data/bible';
import { FONT, blend, hlBg, legible, tileBg } from '../theme';
import { dur, enter, shift } from '../lib/anim';
import { Sheet, UIText, Segmented } from './ui';
import { Touch } from './Touch';
import { Icon } from './Icon';
import { BookCell } from './BookCell';
import { BookGroups, GROUP_MODES } from './BookGroups';

const COLS = 5, CELL = 58;

/**
 * Seletor de passagem. No topo, a trilha Livro, Capítulo, Versículo mostra o que já foi escolhido e leva a
 * qualquer etapa num toque; embaixo, as opções da etapa. Abre com a passagem atual preenchida.
 */
export function PassageSheet({ visible, onClose, book, chapter, onPick }: { visible: boolean; onClose: () => void; book: number; chapter: number; onPick: (b: number, c: number, v?: number) => void }) {
  const { theme, state, dispatch, tab } = useStore();
  const s = state.settings;
  const [step, setStep] = useState(0);
  const [b, setB] = useState(book);
  const [c, setC] = useState<number | null>(chapter);
  const [hit, setHit] = useState<number | null>(null); // número recém-tocado: acende antes de avançar
  const [q, setQ] = useState('');
  const slide = useRef(new Animated.Value(1)).current;
  const dir = useRef(1);
  const scroll = useRef<ScrollViewInstance>(null);
  const placed = useRef(false);
  const headH = useRef(0);
  const wait = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => {
    if (wait.current) clearTimeout(wait.current);
    if (visible) { setStep(0); setB(book); setC(chapter); setQ(''); setHit(null); slide.setValue(1); placed.current = false; }
  }, [visible]);
  useEffect(() => () => { if (wait.current) clearTimeout(wait.current); }, []);

  const go = (n: number) => {
    if (n === step) return;
    dir.current = n > step ? 1 : -1;
    placed.current = false;
    slide.setValue(0);
    setHit(null); setQ(''); setStep(n);
    enter(slide, 240).start();
  };
  const done = (bk: number, ch: number, v?: number) => { onPick(bk, ch, v); onClose(); };
  /** Mostra a escolha acesa por um instante e segue. */
  const after = (n: number, f: () => void) => { if (hit !== null) return; setHit(n); wait.current = setTimeout(f, dur(120)); };
  const pickBook = (i: number) => {
    setB(i);
    const one = BOOKS[i].chapters === 1;
    if (one && !s.versePick) { done(i, 1); return; }
    setC(one ? 1 : i === book ? chapter : null);
    go(one ? 2 : 1);
  };
  const back = () => go(step === 2 && BOOKS[b].chapters === 1 ? 0 : step - 1);

  const norm = (t: string) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
  const term = norm(q.trim());
  const direct = /\d/.test(q) && !/^\s*\d\s*[A-Za-zÀ-ÿ]*\s*$/.test(q) ? parseRef(q) : null; // "rom 8 28" abre direto
  const matches = term ? BOOKS.map((x, i) => ({ x, i })).filter(({ x }) => norm(x.name).includes(term) || norm(x.abbr).includes(term)) : [];

  const rad = Math.min(theme.r.md, 14);
  const hue = s.groupColors ? theme.cats[divisionOf(b)] : theme.accent;
  const crumbs = [
    { cap: 'Livro', val: BOOKS[b].name, ok: true, label: 'Escolher livro', flex: 1.5 },
    { cap: 'Capítulo', val: c === null ? null : String(c), ok: true, label: 'Escolher capítulo', flex: 1 },
    ...(s.versePick ? [{ cap: 'Versículo', val: null, ok: c !== null, label: 'Escolher versículo', flex: 1 }] : []),
  ];

  const numbers = (n: number, cur: number | null, onTap: (i: number) => void, label: string) => {
    const cell = tileBg(theme);
    return (
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', paddingHorizontal: 13 }}>
        {Array.from({ length: n }, (_, i) => i + 1).map((i) => {
          const on = hit !== null ? i === hit : i === cur;
          const mark = label === 'Versículo' && c !== null ? state.highlights[verseKey(b, c, i)] : undefined;
          return (
            <View key={i} style={{ width: `${100 / COLS}%`, height: CELL, padding: 3 }}>
              <Touch haptic kind="peca" onPress={() => after(i, () => onTap(i))} accessibilityLabel={`${label} ${i}`} accessibilityState={{ selected: on }}
                style={{ flex: 1, borderRadius: rad, alignItems: 'center', justifyContent: 'center', backgroundColor: on ? hue : cell }}>
                <UIText size={17} weight={on ? 'bold' : 'med'} color={on ? legible(theme.bg, { bg: hue, ink: theme.dark ? '#000000' : '#FFFFFF' }) : theme.ink}>{i}</UIText>
                {mark !== undefined && <View style={{ position: 'absolute', bottom: 6, width: 14, height: 4, borderRadius: 2, backgroundColor: state.hlPalette[mark]?.color ?? hlBg(undefined, theme) }} />}
              </Touch>
            </View>
          );
        })}
      </View>
    );
  };

  return (
    <Sheet visible={visible} onClose={onClose} onBack={step > 0 ? back : undefined} maxHeight={0.88} fill>
      <View style={{ flexDirection: 'row', gap: 6, paddingHorizontal: 16, paddingBottom: 12 }}>
        {crumbs.map((x, i) => {
          const on = i === step;
          const bg = on ? blend(theme.accent, theme.bg, theme.dark ? 0.26 : 0.16) : tileBg(theme);
          return (
            <Touch key={x.cap} haptic disabled={!x.ok} onPress={() => go(i)} accessibilityLabel={x.label} accessibilityState={{ selected: on, disabled: !x.ok }}
              style={{ flex: x.flex, height: 56, borderRadius: rad, paddingHorizontal: 12, justifyContent: 'center', backgroundColor: bg, opacity: x.ok ? 1 : 0.5 }}>
              <UIText size={11.5} weight="med" color={legible(on ? theme.accent : theme.ink2, { bg, ink: theme.ink }, 4.5)}>{x.cap}</UIText>
              <UIText size={x.val ? 16 : 14} weight={x.val ? 'semi' : 'regular'} color={x.val ? theme.ink : theme.ink2} numberOfLines={1} style={{ lineHeight: 21 }}>{x.val ?? 'Escolher'}</UIText>
            </Touch>
          );
        })}
      </View>

      {step === 0 && (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8, marginHorizontal: 16, marginBottom: 8, paddingLeft: 14, height: 46, borderRadius: rad, backgroundColor: tileBg(theme) }}>
          <Icon name="search" size={18} color={theme.ink2} />
          <TextInput value={q} onChangeText={setQ} placeholder="Livro ou referência (rm 8:28)" placeholderTextColor={theme.ink2} returnKeyType="go"
            onSubmitEditing={() => { if (direct) done(direct.book, direct.chapter, direct.verse); else if (matches.length === 1) pickBook(matches[0].i); }}
            style={{ flex: 1, fontFamily: FONT.sans, fontSize: 15, color: theme.ink, height: 46 }} />
          {q ? <Touch kind="peca" onPress={() => setQ('')} accessibilityLabel="Limpar" style={{ width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' }}><Icon name="close" size={18} color={theme.ink2} /></Touch> : null}
        </View>
      )}
      {step === 2 && c !== null && (
        <Touch haptic onPress={() => done(b, c)} accessibilityLabel="Ler do começo"
          style={{ flexDirection: 'row', alignItems: 'center', gap: 10, marginHorizontal: 16, marginBottom: 8, height: 50, paddingHorizontal: 16, borderRadius: rad, backgroundColor: theme.accent }}>
          <Icon name="book" size={20} color={theme.bg} />
          <UIText size={15} weight="semi" color={theme.bg} style={{ flex: 1 }}>Ler {refLabel(b, c)} do começo</UIText>
          <Icon name="chevR" size={18} color={theme.bg} />
        </Touch>
      )}

      <Animated.View style={{ flex: 1, opacity: slide, transform: [{ translateX: slide.interpolate({ inputRange: [0, 1], outputRange: [dir.current * shift(36), 0] }) }] }}>
        <ScrollView key={step} ref={scroll} keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingTop: 4, paddingBottom: 28 }}
          onContentSizeChange={() => {
            // capítulo atual já à vista, mesmo em Salmos
            if (step === 1 && !placed.current && b === book) { placed.current = true; scroll.current?.scrollTo({ y: Math.max(0, (Math.floor((chapter - 1) / COLS) - 2) * CELL), animated: false }); }
          }}>
          {step === 0 && (term ? (
            <View style={{ paddingHorizontal: 13 }}>
              {direct ? (
                <View style={{ padding: 3 }}>
                  <Touch haptic onPress={() => done(direct.book, direct.chapter, direct.verse)} style={{ minHeight: 60, paddingHorizontal: 16, borderRadius: rad, backgroundColor: theme.accent, flexDirection: 'row', alignItems: 'center' }}>
                    <View style={{ flex: 1 }}>
                      <UIText size={12} color={theme.bg}>Ir para</UIText>
                      <UIText size={17} weight="semi" color={theme.bg}>{refLabel(direct.book, direct.chapter, direct.verse)}</UIText>
                    </View>
                    <Icon name="chevR" size={18} color={theme.bg} />
                  </Touch>
                </View>
              ) : matches.length ? matches.map(({ i }) => <BookCell key={i} idx={i} current={i === book} onPress={() => pickBook(i)} style="lista" color={s.bookColor} colors={s.groupColors} />)
                : <UIText color={theme.ink2} style={{ padding: 12 }}>Nenhum livro encontrado.</UIText>}
            </View>
          ) : (
            <>
              <View onLayout={(e) => { headH.current = e.nativeEvent.layout.height; }} style={{ paddingHorizontal: 16, paddingBottom: 4, alignItems: 'flex-start' }}>
                <Segmented value={s.bookGroups} onChange={(v) => dispatch({ type: 'settings', patch: { bookGroups: v } })} options={GROUP_MODES} />
              </View>
              <BookGroups current={b} onPick={pickBook} onCurrentY={(y) => {
                if (placed.current) return;
                placed.current = true;
                if (y > 60) requestAnimationFrame(() => scroll.current?.scrollTo({ y: headH.current + y + 8, animated: false }));
              }} />
            </>
          ))}
          {step === 1 && numbers(BOOKS[b].chapters, c, (n) => { setC(n); if (s.versePick) go(2); else done(b, n); }, 'Capítulo')}
          {step === 2 && c !== null && numbers(loadChapter(tab.version, b, c).length, null, (v) => done(b, c, v), 'Versículo')}
        </ScrollView>
      </Animated.View>
    </Sheet>
  );
}
