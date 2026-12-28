# Laboratório de autômatos · protótipo 02

[Abra a maquete local](index.html) no navegador, com a pasta v1 ao lado. [Contrato da edição principal](../../../_RCF/principal/RCF.md) · [Versão anterior](../v1/README.md) · [Manual da marca](../v1/marca.html).

Proposta de 28/12/2026 para avaliação por Jean Carlo EM. A interface usa roteiros gravados. As palavras sugeridas demonstram o percurso sem executar uma máquina arbitrária. A edição livre é um rascunho de interação. Os exemplos e a vista da máquina não mudam o site público.

![Leitura simultânea de dois caminhos](laboratorio.png)

## Experimente em sala

1. No exemplo inicial, pare no segundo passo de 1010. q2 é final, mas a palavra ainda não terminou. Avance um passo e observe qual caminho sobrevive. Compare 10 e 11.
2. Em **Exemplos**, escolha **Termina em 01**. Compare 1101 e 1010. O prefixo aceito pode deixar de ser aceito quando se acrescenta outro símbolo.
3. Escolha **Ciclo sem consumir símbolos**. O fecho ε já alcança q1 no passo zero. Compare a palavra vazia e a letra a.
4. No **Contador de 1.000 estados**, procure 999 e selecione **Ativos** para voltar. O botão entre − e + mostra a máquina inteira. Ative **Vizinhança** para acompanhar apenas as ligações diretas. Vá ao fim e compare 999 e 998 repetições.
5. Use a barra de posição, os controles de passo, o histórico ou a reprodução em três velocidades. No cabeçalho, toque na lua para escurecer ou no sol para clarear. Para voltar ao modo automático, marque **Seguir tema do sistema** no rodapé. A escolha manual é local quando o navegador permite salvá-la.

[Visão geral do contador](geral.png) · [Recorte no celular em tema escuro](celular.png)

## Critérios e limites

| Área | Decisão e verificação |
|---|---|
| P7 · exemplos | Preservados os quatro históricos e o ciclo ε. Sufixo introduz memória finita. Divisibilidade por três liga estados a restos. O contador demonstra escala e diferença de um símbolo. São nove exemplos e um editor vazio. Conversão de expressão regular e pilha ficam fora desta experiência. |
| P8 e P14 · explicação | Cada passo associa símbolo, conjuntos de estados, destaque de arestas e motivo. O resultado só aparece no encerramento. Histórico em páginas de dez e barra com até onze posições visíveis. As frases ilustram os casos gravados. |
| P9 e P15 · telas e temas | Painéis laterais acima de 1090 px. Em telas menores, o resumo acompanha o diagrama. Tabela paginada em vinte estados com rolagem local. Claro, escuro e automático, com cores aplicadas também ao canvas. Em Chrome, 10 cenários × 4 larguras (320, 390, 768 e 1280 px) × 2 temas sem transbordamento da página. Teste automático de alternância do sistema nos dois sentidos. |
| P13 · escala | Grade em faixas para o contador, atenuação de detalhes distantes, busca, recorte, deslocamento com setas e vista ampliada. Verificados q999, retorno, extremos, edição e histórico paginados. O contador é esparso. Mil estados com transições densas ainda exigem medição própria. |
| P1–P3 e P11 · separação | O motor futuro fornecerá os quadros. A maquete apenas escolhe roteiros e realça ligações. A busca por número consulta a vista. A biblioteca não executa o autômato. |
| P10 e P12 · escopo | Marca v1 ainda em revisão. Código novo MPL-2.0. Dados históricos e ativos de terceiros conservam seus termos. |

## Como identificar uma ligação · P22 e P23

Toque ou clique no rótulo de uma seta para pausar e consultar origem, destino e condição. Pelo teclado, digite o número do estado na busca, pressione Enter e navegue pelas ligações com Tab. O exemplo [Laços e setas paralelas](lacos.png) mostra cinco transições. Em **Agrupar setas**, os laços de q0 passam a exibir 0 ou 1 no mesmo arco e as duas setas para q1 passam a exibir a ou b. ε permanece separado. **Separar setas** recupera as cinco setas sem avançar o passo. Uma vírgula entre aspas é o próprio símbolo de leitura. ε aparece em arco tracejado separado. A seta de início indica onde começar. Na visão geral do contador, a legenda informa que todas as transições leem “a”.

## Escolha técnica

A v1 desenhava cada curva em SVG e crescia horizontalmente. A v2 usa [Cytoscape.js 3.35.1](https://github.com/cytoscape/cytoscape.js/releases/tag/v3.35.1) sob [MIT](Cytoscape-LICENSE.txt). A [API de visualização](https://js.cytoscape.org/) reúne seleção, toque, zoom, vizinhança e estilos direcionais. As posições dos exemplos são predefinidas para evitar que o desenho salte a cada passo. [Sigma.js](https://www.sigmajs.org/) é outra opção para grafos grandes com WebGL e Graphology. Não há comparação cronometrada entre bibliotecas. A preferência por Cytoscape decorre dos controles disponíveis e dos testes deste protótipo.

O pacote JS completo passou de 176.716 para 646.711 bytes (44.823 para 195.454 com gzip local). Esse custo inclui a biblioteca e as novas interações. Antes de publicar, reavaliar carregamento e desempenho em Android de entrada. A tabela e o histórico oferecem leitura alternativa ao canvas. Ainda faltam leitor de tela, aparelhos físicos, validação com estudantes, grafos densos arbitrários e homologação.

## Reprodução

Para visualizar, basta o checkout. Para reconstruir, entre em `design/principal/v2` com Node 24, npm e Chrome instalado. Execute `npm ci --ignore-scripts`, `npm run build` e `npm test`. A variável `PREVIEW=1` atualiza as quatro capturas durante o teste. O teste usa Playwright Core e Chrome local. Fontes em lab.tsx e lab.scss. Web Awesome, Font Awesome e Manrope usam as [licenças distribuídas na v1](../v1/README.md). Sem CDN ou instalação para o aluno.
