export interface Book { name: string; abbr: string; chapters: number }
export const BOOKS: Book[] = [
  { name: "Gênesis", abbr: "Gn", chapters: 50 },
  { name: "Êxodo", abbr: "Êx", chapters: 40 },
  { name: "Levítico", abbr: "Lv", chapters: 27 },
  { name: "Números", abbr: "Nm", chapters: 36 },
  { name: "Deuteronômio", abbr: "Dt", chapters: 34 },
  { name: "Josué", abbr: "Js", chapters: 24 },
  { name: "Juízes", abbr: "Jz", chapters: 21 },
  { name: "Rute", abbr: "Rt", chapters: 4 },
  { name: "1 Samuel", abbr: "1Sm", chapters: 31 },
  { name: "2 Samuel", abbr: "2Sm", chapters: 24 },
  { name: "1 Reis", abbr: "1Rs", chapters: 22 },
  { name: "2 Reis", abbr: "2Rs", chapters: 25 },
  { name: "1 Crônicas", abbr: "1Cr", chapters: 29 },
  { name: "2 Crônicas", abbr: "2Cr", chapters: 36 },
  { name: "Esdras", abbr: "Ed", chapters: 10 },
  { name: "Neemias", abbr: "Ne", chapters: 13 },
  { name: "Ester", abbr: "Et", chapters: 10 },
  { name: "Jó", abbr: "Jó", chapters: 42 },
  { name: "Salmos", abbr: "Sl", chapters: 150 },
  { name: "Provérbios", abbr: "Pv", chapters: 31 },
  { name: "Eclesiastes", abbr: "Ec", chapters: 12 },
  { name: "Cantares", abbr: "Ct", chapters: 8 },
  { name: "Isaías", abbr: "Is", chapters: 66 },
  { name: "Jeremias", abbr: "Jr", chapters: 52 },
  { name: "Lamentações", abbr: "Lm", chapters: 5 },
  { name: "Ezequiel", abbr: "Ez", chapters: 48 },
  { name: "Daniel", abbr: "Dn", chapters: 12 },
  { name: "Oseias", abbr: "Os", chapters: 14 },
  { name: "Joel", abbr: "Jl", chapters: 3 },
  { name: "Amós", abbr: "Am", chapters: 9 },
  { name: "Obadias", abbr: "Ob", chapters: 1 },
  { name: "Jonas", abbr: "Jn", chapters: 4 },
  { name: "Miqueias", abbr: "Mq", chapters: 7 },
  { name: "Naum", abbr: "Na", chapters: 3 },
  { name: "Habacuque", abbr: "Hc", chapters: 3 },
  { name: "Sofonias", abbr: "Sf", chapters: 3 },
  { name: "Ageu", abbr: "Ag", chapters: 2 },
  { name: "Zacarias", abbr: "Zc", chapters: 14 },
  { name: "Malaquias", abbr: "Ml", chapters: 4 },
  { name: "Mateus", abbr: "Mt", chapters: 28 },
  { name: "Marcos", abbr: "Mc", chapters: 16 },
  { name: "Lucas", abbr: "Lc", chapters: 24 },
  { name: "João", abbr: "Jo", chapters: 21 },
  { name: "Atos", abbr: "At", chapters: 28 },
  { name: "Romanos", abbr: "Rm", chapters: 16 },
  { name: "1 Coríntios", abbr: "1Co", chapters: 16 },
  { name: "2 Coríntios", abbr: "2Co", chapters: 13 },
  { name: "Gálatas", abbr: "Gl", chapters: 6 },
  { name: "Efésios", abbr: "Ef", chapters: 6 },
  { name: "Filipenses", abbr: "Fp", chapters: 4 },
  { name: "Colossenses", abbr: "Cl", chapters: 4 },
  { name: "1 Tessalonicenses", abbr: "1Ts", chapters: 5 },
  { name: "2 Tessalonicenses", abbr: "2Ts", chapters: 3 },
  { name: "1 Timóteo", abbr: "1Tm", chapters: 6 },
  { name: "2 Timóteo", abbr: "2Tm", chapters: 4 },
  { name: "Tito", abbr: "Tt", chapters: 3 },
  { name: "Filemom", abbr: "Fm", chapters: 1 },
  { name: "Hebreus", abbr: "Hb", chapters: 13 },
  { name: "Tiago", abbr: "Tg", chapters: 5 },
  { name: "1 Pedro", abbr: "1Pe", chapters: 5 },
  { name: "2 Pedro", abbr: "2Pe", chapters: 3 },
  { name: "1 João", abbr: "1Jo", chapters: 5 },
  { name: "2 João", abbr: "2Jo", chapters: 1 },
  { name: "3 João", abbr: "3Jo", chapters: 1 },
  { name: "Judas", abbr: "Jd", chapters: 1 },
  { name: "Apocalipse", abbr: "Ap", chapters: 22 },
];
export const OT_COUNT = 39;

export interface BookGroup { name: string; from: number; to: number } // [from, to) em BOOKS
export const GROUPS_TESTAMENT: BookGroup[] = [
  { name: 'Antigo Testamento', from: 0, to: 39 },
  { name: 'Novo Testamento', from: 39, to: 66 },
];
export const GROUPS_DIVISION: BookGroup[] = [
  { name: 'Pentateuco', from: 0, to: 5 },
  { name: 'Livros históricos', from: 5, to: 17 },
  { name: 'Poesia e sabedoria', from: 17, to: 22 },
  { name: 'Profetas maiores', from: 22, to: 27 },
  { name: 'Profetas menores', from: 27, to: 39 },
  { name: 'Evangelhos e Atos', from: 39, to: 44 },
  { name: 'Cartas de Paulo', from: 44, to: 57 },
  { name: 'Cartas gerais', from: 57, to: 65 },
  { name: 'Apocalipse', from: 65, to: 66 },
];

/** Cor de cada divisão (claro, escuro) — usada nos seletores quando "Cores nas divisões" está ligado. */
export const DIVISION_COLORS: [string, string][] = [
  ['#B4532A', '#E08A5E'], // Pentateuco
  ['#8A6D1F', '#D4B04C'], // Históricos
  ['#6B5BA8', '#A99BE0'], // Poesia
  ['#2F6F8F', '#6BB4D6'], // Profetas maiores
  ['#2E7D5B', '#6CC59B'], // Profetas menores
  ['#C0392B', '#F0877B'], // Evangelhos e Atos
  ['#3A5FB0', '#7F9FE6'], // Cartas de Paulo
  ['#7A4E8C', '#C08FD6'], // Cartas gerais
  ['#A33A5C', '#E58AA8'], // Apocalipse
];
export const divisionOf = (book: number) => GROUPS_DIVISION.findIndex((g) => book >= g.from && book < g.to);
