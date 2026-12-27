import React, { useEffect, useState } from 'react';
import { ScrollView, TextInput, View } from 'react-native';
import { Sheet, UIText, Hairline } from './ui';
import { Icon } from './Icon';
import { Touch } from './Touch';
import { useStore } from '../store';
import { VERSIONS } from '../data/versions';
import { READ_FONTS, FONT } from '../theme';

export function VersionSheet({ visible, onClose, current, onPick, title = 'Versão' }: { visible: boolean; onClose: () => void; current: string; onPick: (id: string) => void; title?: string }) {
  const { theme } = useStore();
  return (
    <Sheet visible={visible} onClose={onClose} maxHeight={0.6}>
      <UIText size={12} weight="semi" color={theme.ink3} style={{ letterSpacing: 1, textTransform: 'uppercase', paddingHorizontal: 20, paddingVertical: 10 }}>{title}</UIText>
      {VERSIONS.map((v) => (
        <View key={v.id}>
          <Hairline />
          <Touch onPress={() => { onPick(v.id); onClose(); }} style={{ paddingHorizontal: 20, minHeight: 56, flexDirection: 'row', alignItems: 'center', gap: 14 }}>
            <UIText weight="bold" size={13} color={theme.ink2} style={{ width: 40, letterSpacing: 0.5 }}>{v.code}</UIText>
            <UIText size={16} style={{ flex: 1 }}>{v.name}</UIText>
            {v.id === current && <Icon name="check" color={theme.accent} size={20} />}
          </Touch>
        </View>
      ))}
    </Sheet>
  );
}

/** Edição de comentário de versículo. */
export function CommentSheet({ visible, onClose, refText, initial, onSave }: { visible: boolean; onClose: () => void; refText: string; initial: string; onSave: (t: string) => void }) {
  const { theme } = useStore();
  const [text, setText] = useState(initial);
  useEffect(() => { if (visible) setText(initial); }, [visible, initial]);
  return (
    <Sheet visible={visible} onClose={onClose} maxHeight={0.7}>
      <View style={{ paddingHorizontal: 20, paddingTop: 6 }}>
        <UIText size={12} weight="semi" color={theme.ink3} style={{ letterSpacing: 1, textTransform: 'uppercase' }}>Comentário · {refText}</UIText>
        <TextInput value={text} onChangeText={setText} multiline autoFocus placeholder="Escreva seu comentário…" placeholderTextColor={theme.ink3}
          style={{ fontFamily: FONT.sans, fontSize: 16, lineHeight: 24, color: theme.ink, minHeight: 110, maxHeight: 220, paddingVertical: 12, textAlignVertical: 'top' }} />
        <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingBottom: 6 }}>
          {initial ? (
            <Touch onPress={() => { onSave(''); onClose(); }} hitSlop={8} style={{ minHeight: 44, justifyContent: 'center' }}><UIText color={theme.ink2} weight="med" size={14}>Remover</UIText></Touch>
          ) : <View />}
          <Touch onPress={() => { onSave(text); onClose(); }} hitSlop={8} style={{ minHeight: 44, justifyContent: 'center' }}><UIText color={theme.accent} weight="semi" size={15}>Salvar</UIText></Touch>
        </View>
      </View>
    </Sheet>
  );
}
