# Projeto e prototipação de interfaces

Aplique ao planejar, desenhar, implementar ou avaliar UX/UI. A mera menção a Figma, uma imagem sem trabalho de interface ou uma tarefa de infraestrutura dispensa esta rota. Para conferir uma renderização, aplique também `./precision.md` §§1–3.

## 1. Decisão e organização

Antes de construir, identifique público, tarefa, resultado, restrições do RCF, dados, fluxos, dispositivos, componentes e tecnologias existentes. Registre o que o produto já resolve e o que falta. O responsável DEVE comparar continuidade, capacidade demonstrada, acessibilidade, colaboração, exportação, custo e manutenção de Figma ou ferramenta equivalente, inclusive um protótipo em código. Preserve as escolhas compatíveis. Só introduza outra dependência com vantagem comprovada e autorização aplicável.

Inspecione primeiro o protótipo existente. DEVE evoluí-lo ou, na ausência, criar uma área própria do produto, fora de nomes reservados, código gerenciado e publicação automática. Organize por tarefa e fluxo, com índice, versão, responsável, componentes e variantes reutilizáveis, telas por estado e conexões nomeadas por ação. Exemplo de estrutura em editor ou diretório — `Pedidos / Revisão / Confirmar / Erro recuperável`. Use dados fictícios. Separe decisões comuns das específicas e vincule cada fluxo ao requisito, tecnologia e critério de aceite. Limite de ferramenta exige alternativa demonstrável ou pendência explícita.

## 2. Desenho antes do código

Mapeie a entrada, ordem de leitura e foco, navegação, ação principal, retorno e saída. Modele estados inicial, carregando, vazio, preenchido, desabilitado, erro, nova tentativa e sucesso conforme a tarefa. Preserve a entrada após falha e impeça envio duplo. Antes de consolidar a interface, o protótipo DEVE permitir percorrer o fluxo e sua recuperação com interações representativas.

Defina cores por função nos temas claro e escuro, escala tipográfica legível, espaçamento, grade flexível e iconografia consistente. Alinhe ícones, texto, controles, valores e células nos dois eixos. Use contornos e sombras apenas para indicar separação ou profundidade. Estado NÃO DEVE depender só de cor. Menus, agrupamentos e barras retráteis DEVEM conservar rótulos, localização previsível e acesso a todas as funções. Reorganize controles conforme o espaço, sem esconder a tarefa principal.

Escreva rótulos diretos e mensagens com causa e ação possível. Instrução essencial fica visível. Planeje dicas e exemplos opcionais ocultos até solicitação, com gatilho nomeado, foco, ponteiro e alternativa por toque. Permita dispensar com Escape sem perder o foco. Conteúdo interativo exige painel ou diálogo apropriado. Tooltip descritivo mantém o foco no gatilho e permanece acessível enquanto consultado.

## 3. Aceite por tarefa

Teste celular, tablet e desktop em ambos os temas. Cruze teclado, toque, ponteiro, leitor de tela, zoom e conteúdo longo. Verifique ordem e visibilidade do foco, nomes acessíveis, alvos sem acionamentos acidentais, contraste, quebra de linha, alcance da ajuda e paridade das ações. Para Web, use WCAG 2.2 AA, inclusive contraste de texto normal de 4,5 para 1, alvos de 24 por 24 pixels CSS ou exceção válida documentada e refluxo a 320 pixels CSS quando aplicável.

Registre por fluxo o estado de partida, ação, resultado esperado e observado, viewport, tema, desvio, ajuste e novo teste. Compare protótipo e implementação. Uma simulação NÃO DEVE ser apresentada como evidência de produção ou teste com usuários. Entregue decisões, variantes, limites, evidências e pendências junto ao protótipo.

Consulte também [WCAG 2.2](https://www.w3.org/TR/WCAG22/), [WAI-ARIA APG sobre dicas](https://www.w3.org/WAI/ARIA/apg/patterns/tooltip/) e [GOV.UK sobre protótipos](https://www.gov.uk/service-manual/design/making-prototypes).

## 4. Especialização Web

Para prototipar ou implementar interface Web aplique também `../web/page-like/capabilities/components.md`. Em todo o ciclo de UI WebApp aplique `../web/page-like/capabilities/webapp.md`, inclusive aprovação anterior à UI definitiva e homologação anterior à publicação. Não extrapole esses requisitos específicos para outras interfaces.
