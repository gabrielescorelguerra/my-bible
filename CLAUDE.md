# Minha Bíblia

App Android pessoal (Expo SDK 58 / React Native, TypeScript). O app fica em `app/`; `scripts/` converte os textos e prepara a prévia web.

## Design
GEG Labs Design System (https://github.com/geg-labs/geg-design), nível **Base**, versão 1.x (`@geg-labs/core` e `@geg-labs/native` 1.0.0, instalados dos `.tgz` das Releases).
Perfis: `app/src/geg/estilos.ts` (um perfil por estilo). Componentes do produto: `app/src/components/`.
Direção: app de leitura e estudo; composição principal **Leitura** (uma coluna de texto, sem cartões, divisórias finas); o texto bíblico é a coisa principal da tela.
O que evita: painéis e cartões, cobrinha espalhada (só atrás de títulos e na onda de progresso de leitura), movimento que atrapalhe a leitura.
Diferenças em relação ao guia: o estilo **Clássico** (padrão) é anterior ao design system e continua disponível; navegação, abas e seletor são do produto (não usam `Estrutura` nem `NavegacaoInferior`); as cores dos grifos são do usuário, não papéis do sistema.

Estilos: Clássico, Ritmo (marca `#D98242`, como o geg-tracker), Sóbrio (neutro, reto, movimento preciso), Expressivo (verde, cantos redondos, molas).
- Nos estilos GEG, Claro e Escuro vêm de `criarTema(perfil, modo)`. Os outros temas (`THEMES` em `src/theme.ts`) valem em qualquer estilo: as cores são do tema; forma, fonte e movimento, do estilo.
- Cores das divisões dos livros: `theme.cats`, resolvidas em `resolveCats` (paleta + cores próprias do usuário, ajustadas ao fundo por `legible`). Todo tema novo precisa das 9.
- Movimento: `app/src/lib/anim.ts` (`dur`, `shift`, `enter`) segue o perfil de movimento e respeita movimento reduzido do sistema.
- Cor só por papel nos estilos GEG; a cor de destaque escolhida em Ajustes vira `marca.primaria` e gera todos os papéis.

## Comportamentos a manter
- "Organizar tela" (`src/screens/Layout.tsx` + `components/EditRow.tsx`): a própria tela de leitura em modo de edição. Toque tira (vermelho, riscada, encolhe), arrastar muda de lugar, "+" coloca de volta.
- O que se apaga na hora tem "Desfazer" (`undo` em `store.tsx`), sem caixa de confirmação. Mudou o mesmo dado de novo, o aviso some.
- Pontilhado do versículo (`components/Dotted.tsx`) é desenhado por cima; nunca alterar o texto bíblico.
- Ajustes é uma lista curta de assuntos com o valor atual; cada um abre a própria página (`PageId` em `screens/Settings.tsx`). Opção nova entra numa página, não na lista.
- Seletor de passagem: livro, capítulo, versículo (`versePick`); grupos e separações em `components/BookGroups.tsx`, usado também na prévia.
- Tudo o que se toca usa `components/Touch.tsx` (nunca `Pressable` direto): realce e leve afundar na hora do toque. Peça tocável tem fundo (`tileBg`), sem borda grossa; texto solto não é botão.
- O seletor (`components/PassageSheet.tsx`) tem a trilha Livro/Capítulo/Versículo sempre no topo, tocável.
- Grifar: a cor é pintada atrás do texto (`components/HlPaint.tsx`) e só no fim vira o fundo do próprio texto. Animações do grifo e do painel são opções em Ajustes › Grifos, com demonstração (`HlDemo`). O painel de seleção (`lib/panel.tsx`, `Portal`) passa por cima das abas; selecionar nunca muda o tamanho da leitura.
- Ícones: sempre `components/Icon.tsx` pelo nome. São cinco conjuntos (`iconSet`): Traço (original do app), GEG (GEG Design + Lucide no que falta), Leve, Dois tons e Cheio (Phosphor). `auto` = Traço no Clássico, GEG nos estilos GEG. Ícone novo entra no `MAP` de `scripts/build_icons.js` (que gera `iconSets.ts`) e no `Traco`.
- Barra de grifar (`components/SelectionBar.tsx`, `barStyle`): Painel, Compacta, Ilha e Junto ao texto. Os três primeiros ficam no `Portal`; o balão fica dentro da rolagem, ao lado do último versículo tocado, sempre à vista. As ações vêm de `defs` em `Reader.tsx`, iguais em todos.
- Sinal de escuta (`components/ListenSign.tsx`, `listenUi`): Pulso, Onda, Linha e No topo. O volume é um só (`lib/listen.ts`, sempre com driver nativo). Tocar no sinal para de ouvir, com Desfazer.
- Cada aba guarda o versículo do topo (`tab.at`).

## Convenções
- Texto de interface em português, curto e direto.
- `npx tsc --noEmit` antes de entregar. Build do APK: ver `.github/workflows/release.yml`.
- Não criar PR sem pedido. O APK nunca vai para loja sem o usuário pedir.
