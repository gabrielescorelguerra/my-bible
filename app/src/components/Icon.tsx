import React from 'react';
import Svg, { Path, Circle, Rect } from 'react-native-svg';
import { useStore } from '../store';
import { CHEIO, GEG, LEVE, TOM } from './iconSets';

export type IconName =
  | 'book' | 'note' | 'set' | 'search' | 'tabs' | 'chevDown' | 'back' | 'close' | 'plus' | 'chevL' | 'chevR'
  | 'check' | 'copy' | 'share' | 'comment' | 'mark' | 'more' | 'trash' | 'rows' | 'open' | 'bookmark' | 'mic' | 'grip' | 'eye' | 'eyeOff' | 'palette' | 'type' | 'verse' | 'layout' | 'shelf' | 'phone' | 'style' | 'erase';

/** Conjuntos de ícones. 'auto' segue o estilo: Traço no Clássico, GEG nos estilos GEG. */
export type IconSet = 'traco' | 'geg' | 'leve' | 'duotom' | 'cheio';
export type IconChoice = 'auto' | IconSet;
export const ICON_SETS: { id: IconSet; name: string; hint: string }[] = [
  { id: 'traco', name: 'Traço', hint: 'O desenho original do app' },
  { id: 'geg', name: 'GEG', hint: 'Os do GEG Design' },
  { id: 'leve', name: 'Leve', hint: 'Fino, some na leitura' },
  { id: 'duotom', name: 'Dois tons', hint: 'Traço com cor por dentro' },
  { id: 'cheio', name: 'Cheio', hint: 'Preenchido, mais fácil de achar' },
];
export const iconSetOf = (choice: IconChoice, style: string): IconSet => (choice !== 'auto' ? choice : style === 'classico' ? 'traco' : 'geg');

interface Props { name: IconName; size?: number; color: string; active?: boolean; strokeWidth?: number; set?: IconSet /* mostra um conjunto específico (prévia em Ajustes) */ }

/** Ícone do conjunto escolhido em Ajustes. */
export function Icon({ set, ...p }: Props) {
  const { state } = useStore();
  const k = set ?? iconSetOf(state.settings.iconSet, state.settings.style);
  const { name, size = 24, color, active } = p;
  if (k === 'traco') return <Traco {...p} />;
  if (k === 'geg') {
    return (
      <Svg width={size} height={size} viewBox="0 0 24 24">
        <Path d={GEG[name]} stroke={color} strokeWidth={name === 'more' ? 3 : Math.max(2, p.strokeWidth ?? 2)} strokeLinecap="round" strokeLinejoin="round" fill={active ? color : 'none'} fillOpacity={0.16} />
      </Svg>
    );
  }
  const [d, tom] = k === 'cheio' ? [CHEIO[name]] : k === 'duotom' ? (active ? [CHEIO[name]] : TOM[name]) : active ? TOM[name] : [LEVE[name]];
  return (
    <Svg width={size} height={size} viewBox="0 0 256 256">
      {tom ? <Path d={tom} fill={color} fillOpacity={0.24} /> : null}
      <Path d={d} fill={color} />
    </Svg>
  );
}

/** Conjunto original: traço 1,8, pontas arredondadas, ativo com tom por dentro. */
function Traco({ name, size = 24, color, active, strokeWidth = 1.8 }: Props) {
  const f = active ? { fill: color, fillOpacity: 0.2 } : {};
  const p = { stroke: color, strokeWidth, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' as const };
  let body: React.ReactNode;
  switch (name) {
    case 'book':
      body = (<>
        <Path {...p} {...f} d="M12 7C10.2 5.6 7.8 5 4.5 5.2v12.6c3.3-.2 5.7.4 7.5 1.8 1.8-1.4 4.2-2 7.5-1.8V5.2C16.2 5 13.8 5.6 12 7z" />
        <Path {...p} d="M12 7v12.6" />
      </>); break;
    case 'note':
      body = (<>
        <Rect {...p} {...f} x={5} y={3.5} width={14} height={17} rx={3.5} />
        <Path {...p} d="M9 9.5h6M9 13.5h4" />
      </>); break;
    case 'set':
      body = (<>
        <Path {...p} d="M4.5 7.5h8.5M17 7.5h2.5M4.5 16.5h2.5M11 16.5h8.5" />
        <Circle {...p} {...f} cx={15} cy={7.5} r={2.3} />
        <Circle {...p} {...f} cx={9} cy={16.5} r={2.3} />
      </>); break;
    case 'search':
      body = (<><Circle {...p} cx={10.8} cy={10.8} r={6.3} /><Path {...p} d="M15.6 15.6l4.2 4.2" /></>); break;
    case 'tabs':
      body = (<><Rect {...p} {...f} x={8} y={3.8} width={12} height={12} rx={3.2} /><Path {...p} d="M4.5 8.5v8.2A3.3 3.3 0 007.8 20H16" /></>); break;
    case 'chevDown': body = <Path {...p} d="M7 10l5 5 5-5" />; break;
    case 'back': body = <Path {...p} d="M15 5l-7 7 7 7" />; break;
    case 'chevL': body = <Path {...p} d="M14 6l-6 6 6 6" />; break;
    case 'chevR': body = <Path {...p} d="M10 6l6 6-6 6" />; break;
    case 'close': body = <Path {...p} d="M6.5 6.5l11 11M17.5 6.5l-11 11" />; break;
    case 'plus': body = <Path {...p} d="M12 5v14M5 12h14" />; break;
    case 'check': body = <Path {...p} d="M5 12.5l4.5 4.5L19 7.5" />; break;
    case 'copy':
      body = (<><Rect {...p} x={8.5} y={8.5} width={11} height={11} rx={3} /><Path {...p} d="M15.5 8.5V7a2.5 2.5 0 00-2.5-2.5H7A2.5 2.5 0 004.5 7v6A2.5 2.5 0 007 15.5h1.5" /></>); break;
    case 'share': body = <Path {...p} d="M12 15V4.5M8 8.2l4-3.7 4 3.7M5 13v4a2.5 2.5 0 002.5 2.5h9A2.5 2.5 0 0019 17v-4" />; break;
    case 'comment': body = <Path {...p} d="M5 5.5h14a1.5 1.5 0 011.5 1.5v8a1.5 1.5 0 01-1.5 1.5h-7.5L7.5 20v-3.5H5A1.5 1.5 0 013.5 15V7A1.5 1.5 0 015 5.5z" />; break;
    case 'mark': body = <Path {...p} d="M4 20h6.5M14.5 4.5l5 5L11 18l-5-1-1-5z" />; break;
    case 'more': body = (<><Circle cx={5.5} cy={12} r={1.4} fill={color} /><Circle cx={12} cy={12} r={1.4} fill={color} /><Circle cx={18.5} cy={12} r={1.4} fill={color} /></>); break;
    case 'trash': body = <Path {...p} d="M5 7h14M10 7V4.5h4V7M7 7l.8 11.5a1.5 1.5 0 001.5 1.4h5.4a1.5 1.5 0 001.5-1.4L17 7M10.5 11v5M13.5 11v5" />; break;
    case 'rows': body = (<><Rect {...p} x={4} y={4} width={16} height={7} rx={2} /><Rect {...p} x={4} y={13} width={16} height={7} rx={2} /></>); break;
    case 'open': body = <Path {...p} d="M13.5 5H19v5.5M19 5l-8 8M10 6.5H7.5A2.5 2.5 0 005 9v8a2.5 2.5 0 002.5 2.5h8A2.5 2.5 0 0018 17v-2.5" />; break;
    case 'bookmark': body = <Path {...p} {...f} d="M7 4.5h10a1 1 0 011 1V20l-6-4.2L6 20V5.5a1 1 0 011-1z" />; break;
    case 'mic': body = (<><Rect {...p} {...f} x={9} y={3.5} width={6} height={10.5} rx={3} /><Path {...p} d="M6 11.5a6 6 0 0012 0M12 17.5V21" /></>); break;
    case 'grip': body = (<><Circle cx={9} cy={7} r={1.4} fill={color} /><Circle cx={15} cy={7} r={1.4} fill={color} /><Circle cx={9} cy={12} r={1.4} fill={color} /><Circle cx={15} cy={12} r={1.4} fill={color} /><Circle cx={9} cy={17} r={1.4} fill={color} /><Circle cx={15} cy={17} r={1.4} fill={color} /></>); break;
    case 'style': body = (<><Rect {...p} x={4} y={4} width={7} height={7} rx={2} /><Rect {...p} x={13} y={4} width={7} height={7} rx={3.5} /><Rect {...p} x={4} y={13} width={7} height={7} rx={3.5} /><Rect {...p} x={13} y={13} width={7} height={7} rx={2} /></>); break;
    case 'palette': body = <Path {...p} d="M12 3.8s-6 6.3-6 10.4a6 6 0 0012 0c0-4.1-6-10.4-6-10.4zM9.3 14.5a2.8 2.8 0 002.7 2.7" />; break;
    case 'type': body = <Path {...p} d="M5 7V5h14v2M12 5v14M9.5 19h5" />; break;
    case 'verse': body = <Path {...p} d="M4.5 6.5L6 5.5V10M10 6h9.5M10 10h9.5M4.5 15h15M4.5 19h9" />; break;
    case 'layout': body = <><Rect {...p} x={5} y={3.5} width={14} height={17} rx={3} /><Path {...p} d="M5 8h14M5 16.5h14" /></>; break;
    case 'shelf': body = <Path {...p} d="M5 5v14M9 5v14M13 5.5l4.5 13M3.5 19.5h17" />; break;
    case 'phone': body = (<><Rect {...p} x={7} y={3} width={10} height={18} rx={2.5} /><Path {...p} d="M11 18h2" /></>); break;
    case 'erase': body = <Path {...p} d="M13.6 5.2l5.2 5.2a1.6 1.6 0 010 2.3L12.3 19.2H8.6l-3.9-3.9a1.6 1.6 0 010-2.3l6.6-7.8a1.6 1.6 0 012.3 0zM8.3 9.3l6.6 6.6M8.6 19.2h10.9" />; break;
    case 'eye': body = (<><Path {...p} d="M3 12s3.2-6 9-6 9 6 9 6-3.2 6-9 6-9-6-9-6z" /><Circle {...p} cx={12} cy={12} r={2.6} /></>); break;
    case 'eyeOff': body = <Path {...p} d="M4 4l16 16M9.8 6.3A9.6 9.6 0 0112 6c5.8 0 9 6 9 6a15 15 0 01-3.1 3.7M6.2 8.2C4.2 9.8 3 12 3 12s3.2 6 9 6c1.4 0 2.6-.3 3.7-.8M10.2 10.2a2.6 2.6 0 003.6 3.6" />; break;
  }
  return <Svg width={size} height={size} viewBox="0 0 24 24">{body}</Svg>;
}
