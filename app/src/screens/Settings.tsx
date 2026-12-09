import React, { useState } from 'react';
import { Pressable, ScrollView, Switch, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useStore } from '../store';
import { UIText, Hairline } from '../components/ui';
import { Comfort } from '../components/Comfort';
import { VersionSheet } from '../components/Sheets';
import { versionById } from '../data/versions';

export function SettingsScreen() {
  const { state, dispatch, theme } = useStore();
  const insets = useSafeAreaInsets();
  const [pick, setPick] = useState(false);
  const section = (t: string) => <UIText size={12} weight="semi" color={theme.ink3} style={{ letterSpacing: 1, textTransform: 'uppercase', paddingHorizontal: 20, paddingTop: 24, paddingBottom: 4 }}>{t}</UIText>;
  return (
    <View style={{ flex: 1, backgroundColor: theme.bg }}>
      <ScrollView contentContainerStyle={{ paddingTop: insets.top + 52, paddingBottom: 40 }}>
        <UIText size={30} weight="bold" style={{ paddingHorizontal: 20, letterSpacing: -0.6 }}>Ajustes</UIText>
        {section('Leitura')}
        <Comfort />
        <Hairline />
        <Pressable onPress={() => setPick(true)} style={{ paddingHorizontal: 20, minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <UIText color={theme.ink2} size={14}>Versão padrão</UIText>
          <UIText weight="semi">{versionById(state.settings.version).name}</UIText>
        </Pressable>
        <Hairline />
        <View style={{ paddingHorizontal: 20, minHeight: 56, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
          <View style={{ flex: 1, paddingRight: 16 }}>
            <UIText color={theme.ink2} size={14}>Vibração suave</UIText>
            <UIText color={theme.ink3} size={12} style={{ marginTop: 2 }}>Ao selecionar versículos e trocar de capítulo</UIText>
          </View>
          <Switch value={state.settings.haptics} onValueChange={(v) => dispatch({ type: 'settings', patch: { haptics: v } })}
            trackColor={{ false: theme.line, true: theme.accent }} thumbColor={theme.surface} />
        </View>
        <Hairline />
        {section('Sobre')}
        <UIText size={13} color={theme.ink2} style={{ paddingHorizontal: 20, paddingTop: 8, lineHeight: 20 }}>
          Minha Bíblia · versão 0.2{'\n'}Textos: ACF e AA (thiagobodruk/biblia), KJV e ASV (scrollmapper/bible_databases). Tudo funciona offline.
        </UIText>
      </ScrollView>
      <VersionSheet visible={pick} onClose={() => setPick(false)} current={state.settings.version} title="Versão padrão"
        onPick={(id) => dispatch({ type: 'tabVersion', version: id })} />
    </View>
  );
}
