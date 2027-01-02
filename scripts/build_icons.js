// Gera app/src/components/iconSets.ts com só os ícones usados pelo app.
// Uso: node scripts/build_icons.js <pasta do lucide-static> <pasta do @phosphor-icons/core>   (pacotes baixados do npm)
// Fontes: GEG Design (ICONES de @geg-labs/core), Lucide (ISC) no que falta nele, como manda o guia; Phosphor (MIT).
const fs = require('fs'), path = require('path');
const [, , LU, PH] = process.argv;
const { ICONES } = require(path.join(__dirname, '../app/node_modules/@geg-labs/core'));
// nome no app: [GEG ou lucide:nome, phosphor]
const MAP = {
  book: ['lucide:book-open', 'book-open'], note: ['lucide:notebook-pen', 'notepad'], set: ['gear', 'gear-six'], search: ['search', 'magnifying-glass'],
  tabs: ['lucide:layers', 'browsers'], chevDown: ['chevd', '!caret-down'], back: ['lucide:arrow-left', '!arrow-left'], close: ['x', '!x'], plus: ['plus', '!plus'],
  chevL: ['lucide:chevron-left', '!caret-left'], chevR: ['chev', '!caret-right'], check: ['check', '!check'], copy: ['copy', 'copy'], share: ['lucide:share-2', 'share-network'],
  comment: ['lucide:message-square-text', 'chat-text'], mark: ['lucide:highlighter', 'highlighter'], more: ['lucide:ellipsis', '!dots-three'], trash: ['trash', 'trash'],
  rows: ['lucide:rows-2', 'rows'], open: ['ext', 'arrow-square-out'], bookmark: ['lucide:bookmark', 'bookmark-simple'], mic: ['lucide:mic', 'microphone'], grip: ['lucide:grip-vertical', '!dots-six-vertical'],
  eye: ['lucide:eye', 'eye'], eyeOff: ['lucide:eye-off', 'eye-slash'], palette: ['lucide:palette', 'palette'], type: ['lucide:type', 'text-aa'], verse: ['lucide:list-ordered', 'list-numbers'],
  layout: ['lucide:panels-top-left', 'layout'], shelf: ['lucide:library', 'books'], phone: ['lucide:smartphone', 'device-mobile'], style: ['lucide:shapes', 'shapes'], erase: ['lucide:eraser', 'eraser'],
};
const at = (s) => Object.fromEntries([...s.matchAll(/([\w-]+)="([^"]*)"/g)].map((m) => [m[1], m[2]]));
const n = (x) => String(+(+x).toFixed(3));
function toPath(tag, a) {
  if (tag === 'path') return a.d;
  if (tag === 'line') return `M${a.x1} ${a.y1}L${a.x2} ${a.y2}`;
  if (tag === 'circle') { const { cx, cy, r } = a; return `M${n(cx - r)} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0z`; }
  if (tag === 'polyline' || tag === 'polygon') return 'M' + a.points.trim().replace(/\s+/g, ' ') + (tag === 'polygon' ? 'z' : '');
  if (tag === 'rect') { const r = +(a.rx ?? a.ry ?? 0), x = +(a.x ?? 0), y = +(a.y ?? 0), w = +a.width, h = +a.height;
    return r ? `M${n(x + r)} ${y}h${n(w - 2 * r)}a${r} ${r} 0 0 1 ${r} ${r}v${n(h - 2 * r)}a${r} ${r} 0 0 1 ${-r} ${r}h${n(2 * r - w)}a${r} ${r} 0 0 1 ${-r} ${-r}v${n(2 * r - h)}a${r} ${r} 0 0 1 ${r} ${-r}z` : `M${x} ${y}h${w}v${h}h${-w}z`; }
  throw new Error('elemento não previsto: ' + tag);
}
const shapes = (f) => [...fs.readFileSync(f, 'utf8').replace(/<!--[\s\S]*?-->/g, '').matchAll(/<(path|line|circle|rect|polyline|polygon)\s([^>]*?)\/?>/g)].map((m) => [m[1], at(m[2])]);
const ph = (name, w) => shapes(path.join(PH, 'assets', w, w === 'regular' ? `${name}.svg` : `${name}-${w}.svg`));
const one = (l) => l.map(([t, a]) => toPath(t, a)).join('');
const geg = {}, leve = {}, tom = {}, cheio = {};
for (const [k, [g, p]] of Object.entries(MAP)) {
  geg[k] = g.startsWith('lucide:') ? one(shapes(path.join(LU, 'icons', g.slice(7) + '.svg'))) : ICONES[g];
  if (!geg[k]) throw new Error('sem ícone: ' + g);
  const plain = p[0] === '!', name = p.replace('!', ''); // setas e sinais não têm versão cheia que preste
  leve[k] = one(ph(name, 'light'));
  const d = ph(name, 'duotone');
  tom[k] = plain ? [one(ph(name, 'regular'))] : [one(d.filter(([, a]) => !a.opacity)), one(d.filter(([, a]) => a.opacity))];
  cheio[k] = one(ph(name, plain ? 'bold' : 'fill'));
}
const dump = (o) => '{\n' + Object.entries(o).map(([k, v]) => `  ${k}: ${JSON.stringify(v)},`).join('\n') + '\n}';
fs.writeFileSync(path.join(__dirname, '../app/src/components/iconSets.ts'),
`// Gerado por scripts/build_icons.js; não editar à mão.
// GEG Design + Lucide (ISC, © Lucide Icons and Contributors) e Phosphor (MIT, © Phosphor Icons).
import type { IconName } from './Icon';
/** Traço 2 em grade de 24. */
export const GEG: Record<IconName, string> = ${dump(geg)};
/** Preenchidos, em grade de 256. */
export const LEVE: Record<IconName, string> = ${dump(leve)};
/** Traço e, quando há, o tom por dentro. */
export const TOM: Record<IconName, string[]> = ${dump(tom)};
export const CHEIO: Record<IconName, string> = ${dump(cheio)};
`);
console.log(Object.keys(MAP).length, 'ícones');
