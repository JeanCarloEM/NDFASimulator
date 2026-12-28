# Laboratório e identidade · v1

Proposta de 28/12/2026 elaborada com IA para revisão de Jean Carlo EM. [Contrato principal](../../../_RCF/principal/RCF.md). Abra [index.html](index.html) e [marca.html](marca.html) no navegador a partir do checkout. Os links de código do GitHub exibem os fontes. As duas decisões de aprovação são independentes. Nenhuma foi registrada.

![Laboratório em janela larga](laboratorio.png)

[Ver celular em tema escuro](celular.png) · [Manual visual](marca.html)

![Bifurcação e assinatura](marca.png)

## Percurso de revisão

| Contrato | Ação e contexto | Resultado projetado e limite da maquete |
|---|---|---|
| P0 | Abrir legado no rodapé e voltar | Páginas reais de publicação. A volta abre a principal pública. |
| P1–P3, P11 | Examinar exemplos e separar definição de percurso | Dados ilustrativos locais. O TSX controla a apresentação. A prova da independência do núcleo depende da implementação. |
| P4–P5 | Criar do zero, definir 01, aplicar, adicionar estado, escolher início, finais e editar células | A tabela aceita rascunhos. Repetir coluna demonstra correção. Digitar 99 ou 1,,2 em um destino e simular demonstra erro com foco. Restaurar o exemplo reverte a edição após confirmação. |
| P6 | Selecionar Fecho ε, simular a palavra vazia e depois a | O ciclo inclui q1 no passo zero. A palavra a falha na posição 1. |
| P7 | Alternar os modelos binários e abrir moeda e e-mail | A tabela reinicia com 3, 4, 10 ou 15 estados. No modelo grande, deslize o diagrama ou examine a tabela. |
| P8 | Alternar 10, 11 e 1x. Usar início, anterior, próximo, fim, posição e histórico. Cancelar durante a preparação e repetir | Aceitação, rejeição, posição inválida, bordas desativadas, estado preservado. Percursos fixos, sem avaliação arbitrária. |
| P9 | Tema, guia, Escape, toque e teclado | Painéis em duas colunas acima de 830 px. Em janela estreita a leitura vem antes da edição. Validação assistiva e em hardware ainda pendente. |
| P10 | Conferir símbolo, assinatura, reduções e manual | Formatos finais aguardam esclarecimento de “avg” e “obg”. A proposta não atesta exclusividade jurídica. |

A execução livre, diagnósticos gerais, desempenho, layout automático de grafos arbitrários e validação assistiva pertencem à implementação e homologação. Alterar o rascunho desativa os percursos prontos para impedir conclusões falsas. O desenho de grafos densos ainda pode sobrepor arestas. Os quatro modelos em modelos.json vêm dos dados de main.js na base f624c65. A paridade exige quantidades pares de cada bit.

## Decisões de projeto

HTML local permite revisar navegação, foco e refluxo real sem conta ou publicação em serviço de design. A Web responsiva atende Android, iOS, Windows e Linux pelo navegador. Não se identificou operação exclusiva de aplicativo nativo que justifique outro pacote. A hospedagem estática e o núcleo puro dispensam servidor de renderização e framework para a maquete. A entrega futura pode usar Vite para compilar TSX e Sass, com renderização DOM simples. Preact e Next.js acrescentariam runtime ou infraestrutura sem necessidade demonstrada.

A interface usa Manrope 500/700, grade de 20 px, painéis de raio 18 px e botões de 42 px. Cores em base.css. O botão de simulação usa Web Awesome 3.16.0 (MIT) e o ícone Play de Font Awesome Free 7.3.1 (CC BY 4.0, Fonticons). Inputs, botões auxiliares, tabela e diálogo usam controles nativos para conservar semântica e reduzir dependências. O padrão de toque segue Material. Um segundo kit completo duplicaria temas e foco. Manrope está em font/ com licença OFL. Licenças dos demais componentes acompanham o protótipo.

Para reproduzir lab.js com Node 24 nesta pasta, instale localmente com `npm install --ignore-scripts --no-save --package-lock=false --prefix . esbuild@0.28.2 @awesome.me/webawesome@3.16.0 @fortawesome/free-solid-svg-icons@7.3.1` e execute `npx --no-install esbuild lab.tsx --bundle --minify --legal-comments=inline --outfile=lab.js`. O pacote de revisão permanece fora de docs. O CSS da maquete é referência visual. A implementação futura terá fontes SCSS.

## Registro de revisão

Chrome em Windows, automação em janela sem interface. Executados os quatro exemplos, ε, criação, passos, rejeição, abertura e fechamento do guia, cancelamento e erro de destino. Conferido refluxo em 320, 390, 768 e 1280 px nos dois temas. Não houve teste com participantes. Aprovações, revisão de produção e homologação permanecem em aberto.
