# NDFASimulator · principal

## Publicação

P0. O site DEVE servir a principal em docs/index.html por padrão e o legado por escolha em docs/legado.html, com retorno direto, domínio preservado, navegação acessível, identificação de manutenção ativa com IA e declaração da criação integral do legado sem IA ou agentes. Cada página carrega somente sua edição. As árvores principal/ e legado/ sob docs são independentes e começam com os mesmos arquivos de f624c65, exceto o CNAME comum. A navegação externa ao simulador explicita a autoria sem modificar a implementação congelada. [6e006e5]

## Finalidade e arquitetura

Estudantes constroem autômatos finitos e explicam por que uma palavra pertence ou não à linguagem. Docentes demonstram ramificações e ε sem depender de servidor. Os itens seguintes são o destino da reimplementação, ainda não disponível na base de transição P0.

P1. Toda lógica do domínio DEVE residir em src/principal/core, TypeScript estrito puro sem imports externos, DOM, I/O ou estado global. A entrada é uma descrição de estados, inicial, finais, colunas, destinos e palavra. A saída é diagnóstico localizado ou classificação, veredito, motivo, posição e sequência de conjuntos ativos. Repetir a chamada com as mesmas entradas produz saída idêntica sem mutação. [02091c8]

P2. O núcleo DEVE implementar manualmente leitura de símbolos, validação, conversão decimal, busca, deduplicação, classificação, fecho, transição e decisão. São permitidos laços, condições, funções próprias, aritmética, comparações, booleanos, índices, length, charCodeAt, arrays e registros simples como memória. Ficam vedados regex inclusive literais, motores equivalentes, parsers, JSON, eval, parseInt, coerção numérica de texto, coleções prontas de busca ou unicidade e métodos de strings ou vetores que substituam qualquer etapa. Testes isolados e inspeção das dependências e chamadas do código emitido verificam a fronteira. [02091c8]

P3. A apresentação em src/principal/ui DEVE usar TypeScript, TSX, HTML e SCSS compilados para JS e CSS vanilla estáticos em docs/principal. Componentes prontos, ícones e APIs de plataforma ficam restritos à apresentação, eventos e acessibilidade. A UI entrega os dados ao núcleo sem calcular resultados ou validar regras. Dependências de compilação ficam fora da entrega. A principal não importa arquivos do legado. Funciona em subcaminho do Pages, sem backend, telemetria, envio de entradas ou CDN obrigatória. [3dc1ef8]

## Modelo e algoritmo

P4. O editor DEVE aceitar um ou mais estados q0…qn com inicial único selecionável, zero ou mais finais e colunas editáveis. Alfabeto vazio admite apenas ε ou nenhuma transição. Um literal é um ponto de código Unicode, sem normalização ou descarte de espaço. Rejeitar substituto UTF-16 isolado, coluna repetida e ε literal na palavra. Reservar ε para transição espontânea, Δ para 0–9, α para A–Z ou a–z e ω para a união. Usar a primeira coluna aplicável na ordem literal, classe específica, ω, mesmo se a célula estiver vazia. [02091c8]

P5. Cada célula DEVE aceitar vazio como conjunto vazio ou índices decimais ASCII separados por vírgulas, com espaços externos opcionais por índice. Acumular dígitos verificando o limite antes de multiplicar. Rejeitar negativos, fragmentos vazios, lixo e referências inexistentes com linha, coluna e correção. Tratar 10 como um único índice e reduzir duplicatas. Classificar como AFND se houver arco ε ou múltiplos destinos distintos, senão AFD, indicando parcial se faltar destino para alguma coluna consumível. [02091c8]

P6. A execução DEVE iniciar no fecho ε do inicial, inclusive para palavra vazia. Para cada símbolo reunir todos os destinos dos ativos e fechar novamente. Usar fila indexada e marca visitada por estado em cada fecho, sem recursão e sem enumerar caminhos. Registrar índice em pontos de código, símbolo, destinos diretos, acréscimos ε e ativos em ordem de índice. Fora do alfabeto ou conjunto vazio encerra em rejeição no primeiro passo impossível. Aceitar apenas após consumo completo com interseção não vazia entre ativos e finais. Falha na definição não é rejeição da palavra. [02091c8]

## Experiência e aceite

P7. A interface DEVE oferecer criação manual, adição de estado, edição de destinos, inicial e finais, atalhos das quatro colunas especiais, modelos de e-mail didático, moeda brasileira, começa em 1 e termina em 0 e paridade de zeros e uns. Preservar células compatíveis ao ampliar o alfabeto, confirmar descarte de edição ao substituir o modelo e invalidar somente o resultado obsoleto. Disponibilizar instruções em português, exemplos, autoria, licenças, distinção das edições e retorno. [3dc1ef8]

P8. O laboratório DEVE permitir executar uma palavra inclusive vazia, reiniciar e navegar em ambos os sentidos pelo histórico sem recalcular. Sincronizar símbolo, grafo direcionado com laços, inicial, finais e ativos, tabela textual e explicação do motivo, diferenciando ε. Desabilitar extremos, impedir envio duplo, manter dados após erro e permitir correção e nova tentativa no campo afetado. [3dc1ef8]

P9. A UI DEVE atender WCAG 2.2 AA, temas claro e escuro, teclado e toque, foco visível e anúncio de resultados. De 320 px até desktop, sem rolagem horizontal da página, permitir rolagem localizada de tabelas e grafos, com texto equivalente. Validar zoom de 200%, Chrome Android e navegadores desktop atuais. A execução longa deve indicar andamento e permitir cancelamento sem perder a edição. [3dc1ef8]

P10. Após aprovação da identidade, a principal DEVE usar símbolo quadrado e assinatura tipográfica do manual aprovado, em cor, preto, branco e cinza. Entregar vetores, modelos 3D e imagens raster após confirmação dos formatos. Gerar favicon 16/32, ícones 180/192/512, símbolo e assinatura com larguras 512/1024/2048 proporcionais, título, descrição, URL canônica, Open Graph, cartões sociais e dados estruturados WebApplication com logo e image. Verificar URLs absolutas, MIME, dimensões e texto alternativo. Não modificar o legado. [32f76b7]

## Casos mínimos de homologação

| Caso | Resultado exigido |
|---|---|
| q0 inicial e final, sem arcos, palavra vazia | aceita no passo zero |
| ε de q0 a q1 final e de volta | aceita vazio, visita cada estado uma vez |
| q0 por a para 0,1 e q1 final | a aceita com ambos ativos |
| 1 literal vazio e Δ para final | 1 rejeitada, 2 aceita |
| Destinos 1,1 e 10 com onze estados | únicos, AFD se não houver outra ramificação |
| 1,,2 ou índice fora do domínio | bloqueio com foco, nenhum veredito |
| Coluna 🐙, um arco até final | um consumo |
| Binário 10, 11, 1x | aceita, rejeita, rejeita na posição 2 |
| Paridade 0011 e 01 | aceita e rejeita |
| Alternar binário → paridade → binário | substituir tabela inteira (3 → 4 → 3 estados), preservar resultados de carregamento isolado |
| Moeda 12,34 e 12,3 | aceita e rejeita |
| E-mail a1@b2.info, a1@b2.co e a1@ | aceita as duas primeiras e rejeita a última, sem prometer validação de endereços reais |

Medir simulação de cadeia ε cíclica com 10 mil estados e modelo binário com 10 mil símbolos. Registrar tempo, memória e dispositivo. O custo por fecho é limitado pelos estados e arcos visitados, sem duplicação por ramo. Separar custo do histórico e desenho. Comparar quatro modelos com a base de transição e justificar divergências pelos itens P4–P6.

## Limite da automação textual · adendo 01

P11. Regex PODE identificar texto de forma pontual e comprovadamente alheia à máquina, como localizar títulos no catálogo. A restrição P2 abrange qualquer parte do autômato, inclusive quando deslocada para a UI. Nenhuma expressão ou ferramenta equivalente decide classes de transição, interpreta destinos, prepara a palavra para consumo, calcula alcançabilidade ou participa de qualquer etapa da simulação. Cada uso textual requer teste demonstrando que sua remoção mantém definição, diagnóstico de domínio, passos e resultado idênticos. Em dúvida, aplicar o procedimento manual. [3dc1ef8]

## Licenciamento da edição principal

P12. Todo código próprio novo do NDFASimulator, incluindo núcleo, interface, protótipos e respectivas distribuições, DEVE ser licenciado sob a [Mozilla Public License 2.0](https://www.mozilla.org/MPL/2.0/) (SPDX `MPL-2.0`). Cada fonte própria traz o identificador e a referência à licença ou, quando o formato impedir comentários, um aviso no diretório correspondente. A distribuição preserva os avisos, identifica o código coberto e informa onde obter os fontes da versão distribuída. O aceite exige conferir esses avisos e o acesso aos fontes. [02091c8]

A regra vigora desde o [adendo 03](../../.ia.rules/state/requests/FT-001/adendo-03.md) e preserva as licenças anteriores do material histórico, mesmo quando copiado para a principal. A implementação de 2017 mantém MIT para lfa.js e lfa.min.js e CC BY-SA 4.0+ e LGPL 3.0+ para os demais conteúdos, ressalvadas indicações específicas e terceiros. A localização do arquivo não altera a licença de origem. Dependências, fontes tipográficas, ícones e outros materiais de terceiros conservam seus próprios termos.

## Ensino e escala · adendo 04

P13. O diagrama DEVE permitir ajustar a vista, ampliar, reduzir, deslocar, localizar um estado por índice, inspecionar seus arcos e alternar entre máquina completa e vizinhança sem alterar a execução. Identificar recortes e estados ocultos, permitir retorno ao passo ativo e manter o histórico completo acessível. Para mil estados, verificar busca de q999, retorno ao início, leitura local sem rótulos sobrepostos e acesso por toque e teclado. A biblioteca visual recebe dados de apresentação e não decide transições, fecho, classes ou aceitação. [3dc1ef8]

P14. Cada passo DEVE explicar em português o símbolo consumido, os estados antes e depois, os acréscimos via ε e o motivo da decisão somente ao término ou impossibilidade de continuar. Incluir reprodução pausável, velocidade ajustável e acesso direto ao passo. Apresentar exemplos progressivos de sufixo, paridade, escolha simultânea, ciclo ε e contagem, com palavras contrastantes e objetivo didático. Preservar P7 e distinguir palavra vazia de conjunto vazio. [3dc1ef8]

P15. A interface DEVE iniciar com o tema do sistema e oferecer escolha entre automático, claro e escuro, preservando edição, posição e enquadramento na troca. Aplicar o tema a controles, diálogos, mensagens, grafo e histórico. Reorganizar a navegação entre 320 px e tela ampla, manter o passo corrente próximo do grafo, limitar o trabalho de renderização de listas longas e não depender somente de cor, arraste ou gestos. [3dc1ef8]

## Independência entre núcleo e interface · adendo 05

P16. Cada lado DEVE compilar, executar e ser testável sem instalar, compilar ou carregar a implementação do outro. Nem o núcleo nem a UI podem importar, instanciar ou localizar o outro, direta ou transitivamente, inclusive por tipos internos, reexportações, módulos dinâmicos ou dependências de build. É vedada a comunicação por variáveis globais, eventos de janela, armazenamento, objetos mutáveis compartilhados ou detalhes de renderização. O núcleo conserva P1 e P2, sem ambiente gráfico, bibliotecas ou dependências externas. [02091c8]

P17. A integração DEVE usar um contrato público versionado, neutro e sem código executável, declarado em src/principal/contracts. A UI depende apenas dos tipos desse contrato para solicitar operações de domínio. O núcleo expõe sua própria API pública pura. A camada de integração verifica a compatibilidade estrutural em TypeScript estrito, sem obrigar o núcleo a importar o contrato. Mudanças incompatíveis exigem nova versão principal do contrato e adaptador compatível ou recusa explícita antes da execução. Campos opcionais novos preservam a semântica anterior. [02091c8]

P18. Somente a composição em src/principal/integration DEVE conhecer ambas as implementações e injetar na UI um adaptador que use exclusivamente a API pública do núcleo. O adaptador transporta os dados e coordena requisições, progresso e cancelamento, sem interpretar símbolos, normalizar destinos ou tomar decisões de domínio. O núcleo funciona também por chamada direta. A UI aceita um provedor de teste com o mesmo contrato. Trocar de interface, renderizador ou provedor compatível dispensa editar a outra implementação. A composição continua local e estática conforme P3. [3dc1ef8]

P19. O contrato DEVE transportar dados de valor somente leitura, sem referências a componentes, canvas, DOM, bibliotecas, textos traduzidos ou objetos internos do motor. A entrada preserva integralmente a definição e a palavra de P1 e P4–P5. A saída distingue diagnóstico de definição inválida de execução concluída. O núcleo fornece códigos estáveis, parâmetros e localização do erro ou classificação, veredito, motivo, posição, estados, arcos e passos ordenados de P6, incluindo os arcos percorridos e acréscimos ε. A UI traduz os códigos, desenha e reproduz os passos sem reconstruir a lógica. Alterar zoom, tema ou passo visível não executa novamente a máquina. [02091c8]

P20. A integração DEVE identificar cada solicitação, distinguir cancelamento e falha técnica de rejeição da palavra e descartar eventos tardios de execuções canceladas ou substituídas. Sem provedor compatível, a UI preserva a edição, indica indisponibilidade e impede a simulação. Nenhum resultado fictício substitui silenciosamente o motor em produção. [3dc1ef8]

### Aceite da arquitetura

P21. A entrega DEVE verificar o grafo de dependências dos fontes e artefatos e reprovar qualquer ligação proibida por P16, inclusive por intermediário. A suíte exercita o núcleo isolado sem navegador, a UI sem o motor usando respostas controladas e a composição real com os mesmos casos de homologação deste RCF. Para cada caso, comparar entrada intacta, diagnóstico ou resultado, motivos, posições, arcos e passos da chamada direta com os recebidos pela UI. Incluir troca de provedor, versão incompatível, resposta fora de ordem, cancelamento e navegação no histórico sem nova chamada. A aprovação isolada de cada parte não comprova integração. [3dc1ef8]

## Identificação das transições · adendo 06

P22. Cada aresta de transição DEVE identificar origem, direção, destino e condição de leitura, inclusive em laços e sentidos opostos. Exibir no arco o literal, a classe (Δ, α ou ω) ou ε. Distinguir pontuação e espaço de separadores. Agrupar alternativas de consumo apenas para o mesmo par ordenado, com disjunção explícita e todas as condições preservadas. Exibir ε em arco próprio tracejado, sem consumir símbolo. A seta de início não é uma transição. O realce usa os arcos informados pelo núcleo conforme P19 e não depende só da cor. [3dc1ef8]

P23. A visualização DEVE permitir consultar a descrição completa por toque, ponteiro e teclado, nos dois temas, sem avançar a leitura. Ao reduzir a escala, evitar sobreposição, conservar a identificação das condições por legenda quando comum a todas as arestas e permitir recuperar o rótulo de cada conexão por inspeção e ampliação. Conferir laço com 0 ou 1, pontuação, classes, ciclo ε, transições paralelas com e sem consumo e consulta de q998 → q999 no contador. [3dc1ef8]

## Cobertura e agrupamento visual · adendo 07

P24. O grafo completo DEVE representar cada transição distinta (origem, condição, destino). A vista individual padrão desenha uma seta por transição e um laço dirigido e rotulado para cada retorno ao mesmo estado. Separar curvas e rótulos paralelos. A compactação opcional e reversível só reúne condições de consumo com origem e destino idênticos, nessa ordem, quando reduzir o número de arcos sem prejudicar a leitura. Manter ε separado conforme P22. Não fundir sentidos inversos, ramificações para destinos diferentes ou estados. A seleção de uma vista não altera o modelo, os passos ou o resultado. [3dc1ef8]

P25. O aceite DEVE confrontar as transições da definição com as representadas nas duas vistas, expandindo cada grupo para comparação. Excluir apenas o marcador de início. Reprovar omissão, duplicação, troca de sentido ou perda de condição. Verificar dois laços no mesmo estado, dois arcos de consumo e um ε para o mesmo destino, sentidos opostos e a volta à vista individual no mesmo passo. Recortes sinalizados de P13 mantêm acesso à vista completa. [3dc1ef8]

## Alternância de tema · adendo 08

P26. O cabeçalho DEVE alternar claro e escuro em uma única ação por toque, clique, Enter ou espaço. O botão exibe a lua para ativar o tema escuro e o sol para ativar o claro. Manter nome acessível que indique a ação, foco visível, alvo mínimo de 44 × 44 px e contraste nos dois temas. Oferecer controle separado para voltar a seguir o sistema. A alternância preserva o passo, a edição e a vista atual conforme P15. [3dc1ef8]

## Núcleo como material de estudo

P27. O núcleo DEVE servir como implementação didática legível em português. Cada declaração e cada etapa não trivial explicam o que fazem, por que o algoritmo foi escolhido e como contribui para a decisão. Documentar entradas, saídas, invariantes, limites, custos, alternativas evitadas, erros e exemplos concretos junto ao código. Explicar especialmente leitura Unicode, precedência de classes, índices decimais, conjuntos, fila e término do fecho ε, consumo, registro de passos e aceitação. Revisar os comentários com os testes em toda mudança. A densidade pedagógica é específica do núcleo. Nas demais camadas, documentar contratos e decisões sem repetir a sintaxe. [02091c8]

## Apresentação pública

P28. A página principal DEVE apresentar o propósito educacional, recursos e autoria antes da demonstração utilizável na mesma página. Exibir link identificável com ícone para o repositório GitHub, identificar a MPL-2.0 do código próprio novo e distinguir o acervo de 2017. Oferecer acesso direto ao guia, código comentado, suporte, marca, créditos e avisos locais das dependências distribuídas, inclusive transitivas e tipográficas. A construção deve detectar dependências empacotadas sem aviso. Verificar leitura, navegação por teclado, uso em telas estreitas e preservação do passo ao consultar créditos nos dois temas. [PENDENTE-CODIGO]
