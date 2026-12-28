# Eficiência da fonte à entrega

Aplique `MN-VAL` no planejamento, alteração e validação de código, geração ou distribuição em qualquer linguagem, plataforma e destino. Exija eficiência mensurável na fonte e no produto efetivo, inclusive quando o próprio código é entregue. Proporcione a prova ao risco. Reuse evidência válida e justifique dimensões inaplicáveis.

## Comparação reproduzível

1. Para cada linguagem, compilador, transpilador, empacotador, gerador e meio de entrega, DEVE investigar práticas atuais, opções e limitações nas versões usadas. Registre referências, alternativas, hipótese e critério de decisão. Os exemplos abaixo não esgotam nem prescrevem soluções.
2. Antes da mudança, fixe cenários representativos, contratos, métricas, limites, unidades e tolerância experimental. Compare candidato, predecessor e base aprovada estável com as mesmas entradas, configuração de produção, ambiente, destino e cache controlado. Registre revisões, ferramentas, opções, comandos e hashes. Repita medições variáveis e informe dispersão. Isole a variável em teste.
3. Na fonte, identifique responsabilidades repetidas, acoplamento e custo de correção. Meça ocorrências, pontos independentes de mudança e dependências. Centralize a regra comum em unidades pequenas e coesas, preservando legibilidade, rastreabilidade e manutenção. Rastreie cada expansão até o artefato real por mapas, grafos, relatórios ou inspeção equivalente. Quantifique cópias e bytes redundantes por etapa, unidade, pacote e conjunto consumido, inclusive entre saídas.
4. Separe bytes gerados e armazenados, corpo codificado e transferência observada com requisições, cabeçalhos e cache discriminados. Simulação local DEVE ser identificada como estimativa. Compare minificação e compressão negociada (gzip, Brotli ou equivalente). Compressão não elimina trabalho de descompressão, análise ou execução. Meça custo de geração, carga inicial e sob demanda, latência, processamento e memória pertinentes.

## Investigar conforme a cadeia

- CSS/SCSS · Compare expansão de mixins com `@extend`, placeholders e propriedades personalizadas. Verifique aumento de seletores, herança e escopo. Ao retirar duplicatas ou regras sem uso, consolidar ou minificar com PostCSS/cssnano ou equivalente, teste estilos computados, estados dinâmicos, cascata, especificidade e ordem.
- JS/TS · Inspecione versões e dependências repetidas entre módulos, bundles e chunks. Verifique limites de tree-shaking e eliminação de código morto perante efeitos colaterais e importações dinâmicas. Compare scope hoisting, compartilhamento e code splitting pelo percurso real, incluindo requisições adicionais e invalidação de cache.
- Compilação e geração · Inspecione macros, templates e geradores, duplicação entre unidades, símbolos e seções retidas no binário. Compare otimização interprocedural, LTO e descarte de seções. Teste contagem e ordem de avaliações, entradas indiretas e compatibilidade binária.

## Decisão

A entrega DEVE preservar comportamento, ordem, precedência, contratos, requisitos, compatibilidade e integridade. Prove equivalência com testes funcionais e de fronteira sobre a saída final. Registre deltas por etapa e no conjunto, causas, riscos e decisão. É PROIBIDO aceitar regressão cumulativa, mascarar perda renovando a base a cada versão ou declarar ganho por métrica isolada, reuso, ferramenta habilitada ou deslocamento de custo. Por exemplo, duas altas de 3% excedem um orçamento hipotético de 5% sobre a base. A tolerância experimental não concede orçamento de regressão.

Sem ganho líquido demonstrado, mantenha a alternativa conforme e documente a revisão futura. Separe acréscimo funcional necessário de desperdício verificando o mesmo escopo. Evidência insuficiente, limite violado ou perda detectada DEVE bloquear o aceite afetado até correção e nova prova. Preserve a série histórica e justifique qualquer nova base aprovada.
