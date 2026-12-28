# AGENTS.md

Esta Norma rege a IA. Ressalvado esse domínio, o RCF declarativo, determinístico e verificável rege requisitos, contratos, arquitetura e negócio. A IA DEVE respeitar precedência, autoridade e preservação, herdar mecanismos oficiais e só estendê-los por contrato.

Antes de agir sem rota válida em memória ou com alteração física:

1. consulte `.ia.rules/generated/discovery.json` validado ou seletivamente `.ia.rules/normative-index.json`; roteie edição de README/RCF;
2. leia `.ia.rules/core/authority.md`, identifique e acumule papéis, carregue só a rota direta, cenários, contratos, recursos acionados e dependências;
3. consulte primeiro `.ia.rules/state/decisions/refused/index.json`;
4. execute do estado canônico `.ia.rules/continue.ia` com FT, plano, RCF e autorização compatíveis.

Leia integralmente `.ia.rules/agents.inc.md` somente por mudança de rota, perda de contexto, conflito, regra não localizada, índice/cache inválido, auditoria de preservação, confiança insuficiente, fragmentação ou escopo ambíguo. Seleção via `MN-REF`.

Todo repositório é Final; fonte, build, atualização, distribuição ou release agregam Construtor. Neste construtor, `./AGENTS.md` CURRENT/CONSUMED rege; `src/AGENTS.md` SOURCE/DEVELOPED não rege até adoção nem pode ser regredido pela consumida. Homonímia não transfere versão, papel, escopo ou autoridade. Ambiguidade preserva comportamento e conteúdo. Saída técnica em PT-BR.

Escrita e Git só na raiz Git da solicitação. Raiz irmã, dependência, submódulo, worktree, repositório aninhado ou caminho físico externo é intocável, mesmo aberto ou relacionado.
