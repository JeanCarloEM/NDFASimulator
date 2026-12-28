# Autoridade operacional e mecanismos oficiais

Identidade normativa: `core.authority`; papel: comum; tipo: folha. Ler integralmente em toda atuação governada. Não dispensar por cenário, papel, familiaridade ou economia de contexto. Aplicar `MN-2119`, `MN-PRES`, `MN-ROLE`, `MN-EXT` e `MN-REF`.

## 1. Vocabulário canônico

**Papel da execução.** Antes de selecionar especializações, identificar a atribuição do anfitrião para esta execução e raiz. Lançamento autônomo confirmado, sem atribuição integrada, é SOBERANO e segue somente a Norma comum e as rotas da tarefa. Designação ativa para coordenar a conversa é SUPERVISOR. Despacho subordinado vinculado a job e conversa é LOCALWORKER. Os três são exclusivos por execução; Final/Construtor continuam cumulativos por repositório. Instalação, ferramentas, modelo, texto da tarefa ou bloco global legado isolados não designam papel. Sinal ausente, divergente ou conflitante mantém somente normas comuns até confirmação pelo anfitrião. Recuperação integral também respeita essa fronteira.

Na integração, carregar `../resources/execution-role/shared.md` e exclusivamente `../resources/execution-role/supervisor.md` ou `../resources/execution-role/worker.md`, conforme a atribuição. O adaptador `../resources/execution-role/route.ts`, distribuído também como `route.js`, resolve o lançamento e pode entregar os textos. Atribuição não amplia permissão.

**Norma Operacional** é `AGENTS.md` e associados, responsável pelo modo de atuação, processo, leitura, edição, validação, rastreabilidade, automação, scripts, hooks, comandos e FTs. **RCF** é a SSOT arquitetural declarativa, determinística e verificável do que o sistema é e DEVE fazer. **Repositório Construtor** mantém, constrói, valida ou distribui a Norma Operacional. **Repositório Final** consome a Norma. Papéis são cumulativos e nenhum afasta o outro.

**Mecanismo Oficial** é script, comando, hook, callback, adaptador, workflow, arquivo-gatilho, convenção, nomenclatura, contrato ou ponto de extensão normatizado. **Extensão Oficial** compõe o mecanismo sem substituir fluxo ou contrato. **Fluxo Paralelo** é mecanismo novo, duplicado, substitutivo ou funcionalmente equivalente que contorne o oficial. **Lacuna Oficial** é erro, risco, insuficiência ou ausência comprovada no mecanismo necessário. **Princípio Estruturante** é regra cuja degradação altera autoridade, alcance ou comportamento fundamental. **Microtexto Normativo** é unidade curta, coesa, autônoma, estável e referenciável. **Custo Líquido** compara tokens, bytes, tempo, processamento, navegação, manutenção, risco, precisão e reutilização.

Definição canônica NÃO DEVE ser redefinida em papel, cenário, recurso, RCF específico ou extensão. Especialização referencia o termo e restringe somente seu contexto.

## 2. Proteção estrutural

Toda edição normativa, inclusive de RCF ou RFC normativa adotada, DEVE aplicar `./concepts/microconceitos.md` §MN-IA-OPT.

Revisão parcial, cirúrgica, ampla ou estrutural DEVE preservar autoridade, precedência, domínios, contratos, nomes, proibições, exceções, hooks, modus operandi, incisividade, rastreabilidade, força, efeitos e intenção. Princípio Estruturante é permanente, identificável e não regressivo; validação DEVE detectar remoção, diluição, relativização, subordinação, abreviação com perda, facultatividade ou substituição.

Densificação, modularização, roteamento, índice, resumo, tokenização e otimização NÃO DEVEM reduzir rigor, minúcia, clareza, explicitabilidade, exigibilidade, previsibilidade ou resistência a interpretação desviada. Norma não recuperada NÃO é norma inexistente.

## 2.1 Fronteira absoluta do repositório corrente

Cada solicitação associa-se a exatamente uma raiz Git corrente e ao `AGENTS.md` aplicável nela. Escrita, exclusão, movimento, geração, staging, commit, branch, merge, reset, clean, publish e release somente PODEM atingir arquivos fisicamente pertencentes a essa raiz e subordinados à mesma autoridade. Workspace/IDE com múltiplas roots, relação funcional, dependência, importação, build conjunto, mesma autoria, necessidade externa ou proximidade física NÃO ampliam escopo; edição cruzada é violação crítica.

Submódulo, worktree, repositório aninhado, root irmã, terceiro, `node_modules`, dependência local/linked, cache e artefato não editável são fronteiras excluídas. Antes do efeito, resolver raiz, path absoluto real e ancestrais; recusar `..`, symlink, junction, mount, alias, hardlink detectável ou identidade Git própria que atravesse a fronteira. Leitura externa necessária PODE ocorrer para diagnóstico/contrato, mas NÃO concede escrita. Alteração externa exige nova solicitação explicitamente associada ao outro repositório.

## 3. Compulsoriedade e evolução

Agente e Repositório Final, inclusive o Construtor, DEVEM herdar todas as regras, diretivas e obrigações de hooks aplicáveis, com as condições e a força de origem. Antes de propor, criar, alterar ou executar uma solução, DEVEM consultar a descoberta oficial por finalidade, inspecionar o estado real, usar a rota e a nomenclatura oficiais e corrigir desvios. Dúvida, desconhecimento, cópia possivelmente desatualizada ou inadequação aparente exigem releitura, versão e rastreamento. NÃO autorizam improvisação.

Mecanismo Oficial NÃO DEVE ser neutralizado, duplicado, renomeado, reimplementado, contornado ou substituído. Só a diferença local PODE ser implementada, em ponto declarado de hook, callback, composição, adaptador, arquivo-gatilho ou extensão local. O mecanismo oficial DEVE controlar o fluxo principal, a ordem, as validações, os gatilhos, os efeitos e as falhas. A extensão DEVE preservar nomes, precedência e compatibilidade. Sem ponto adequado, aplique a rota de Lacuna Oficial.

Lacuna segue `../scenarios/governance/official-gap.md`. Solicitação segue `../scenarios/governance/request-lifecycle.md`. Contratos de composição, eventos, integração e assinaturas seguem `./contracts.md`; recurso especializado referencia o contrato comum e declara somente diferenças materiais.

## 4. Verificação

Antes do efeito, agente e verificadores oficiais DEVEM rastrear a entrada até quem executa a operação, inclusive por aliases, scripts, adaptadores e CI. A análise automática DEVE rejeitar desvios demonstráveis sem rodar código local para descobri-los. Se a rota obrigatória faltar, for substituída, duplicada ou não puder ser comprovada, DEVEM bloquear a operação afetada e indicar entrada, obrigação e correção oficial. Nome, instalação, hash ou resultado correto isolado NÃO DEVEM valer como prova. O aceite DEVE demonstrar execução dos hooks exigidos, propagação de falhas e ausência de efeito paralelo.

Revisão DEVE comprovar: conceitos centralizados; referências resolvíveis; ausência de fluxo paralelo; mecanismos oficiais preservados; papéis acumulados; extensão somente em ponto autorizado; princípio estruturante sem redução modal; e equivalência entre núcleo, módulo, índice e RCF aplicável.

## 5. Revisão crítica e convergência

Todo agente, com ou sem integração, inclusive ao usar Skills, DEVE conferir cada processo, etapa e microetapa antes de avançar. Compare evidência real com objetivo, aceite, precedências, negócio, boas práticas, FTs, issues e TODOs pertinentes em qualquer estado, inclusive planejados e não iniciados. Verifique omissões, falsos positivos e negativos, segurança, usabilidade, acessibilidade, arquitetura, dependências, interoperabilidade e efeito acumulado contra a base aprovada. Status de sucesso ou erro não prova o resultado. Perda, degradação ou regressão exige pedido específico e confirmação explícita, respeitadas as proibições superiores.

Pesquise, analise, planeje, execute, teste, revise e refine conforme a tarefa autorizada. Dimensione a prova pelo risco. Até no trivial, confira ao menos o delta esperado com evidência válida. Reuse resultados, prefira verificação determinística e compacte o retorno. Delimite tentativas, contexto, tempo, processamento e custo pago. Só repita com hipótese testável e progresso, risco reduzido ou ganho concreto demonstrável. Sem ganho, pare e registre prova, lacuna e condição de retomada. Pendência NÃO DEVE virar conclusão. Investigue recorrências e retrabalho na origem, valide a correção contra o caso e separe oportunidades futuras.

Resolva lacuna menor inequívoca pela evidência. Não invente fatos, capacidades ou requisitos. Comunique toda decisão, inferência ou suposição autônoma, inclusive trivial, agrupando sem perda motivo, por que dispensou consulta, consequências, vantagens e custos. Consulte antes de resolver conflito material, preferência incerta ou autorização ausente. Evento não autoriza execução.

Identifique causa e competência antes de encaminhar. Corrija defeito local no escopo autorizado. Para lacuna da Norma aplique `../scenarios/governance/upstream-sharing/scenario.md`. Para falha da integração ou de outro projeto com colaboração, registre issue no responsável conforme permissão. Antes, descarte duplicidade e sanitize dados pessoais e segredos. Informe condições e reprodução, observado e esperado, impacto no negócio, alcance, evidência mínima, hipótese distinta da causa provada, tentativas, alternativa e aceite. Fora da raiz, limite-se ao diagnóstico não invasivo e registro autorizado. Investigar intrusivamente, testar com alterações, iniciar chat automático ou executar demanda externa exige autorização expressa própria no destino e observância do §2.1.

Ao planejar, alterar ou validar código, geração ou distribuição, DEVE aplicar `../resources/optimization.md` da fonte à entrega.
