import * as Haptics from 'expo-haptics';

let enabled = true;
export const setHapticsEnabled = (b: boolean) => { enabled = b; };
/** Vibração curtinha para seleção/troca. */
export const tap = () => { if (enabled) Haptics.selectionAsync().catch(() => {}); };
/** Confirmação um pouco mais firme (destaque aplicado, aba aberta). */
export const bump = () => { if (enabled) Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {}); };
