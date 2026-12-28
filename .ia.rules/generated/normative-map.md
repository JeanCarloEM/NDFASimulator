# Mapa normativo gerado

Origem: `a3bf8397251811ca0d62aec28aa0ff5ef59f1b79e2fc9aeede2bb6481885a0c7`; revisão: `bd6dd3c`; tokenizer: `tiktoken 0.13.0` / `o200k_base` / `gpt-4o`.

Custos são tokens acumulados do conteúdo efetivamente carregado. Aresta passiva lê o nó integral; imediata lê até seu marcador inclusivo; folha e híbrido terminal incluem conteúdo integral; rotas distintas permanecem separadas e um nó compartilhado não é contado duas vezes na mesma rota.

```mermaid
flowchart TD
  core_agents["core.agents\nhybrid\n400 tokens"]
  core_agents_full["core.agents-full\nleaf\n8495 tokens"]
  core_authority["core.authority\nleaf\n2167 tokens"]
  core_microconcepts["core.microconcepts\nleaf\n3463 tokens"]
  core_contracts["core.contracts\nleaf\n2069 tokens"]
  core_routing["core.routing\nleaf\n1936 tokens"]
  core_update["core.update\nleaf\n2178 tokens"]
  role_final["role.final\nleaf\n748 tokens"]
  role_constructor["role.constructor\nderivation\n930 tokens"]
  scenario_constructor_operation["scenario.constructor-operation\nleaf\n975 tokens"]
  resource_scripts["resource.scripts\nhybrid\n1467 tokens"]
  resource_skills["resource.skills\nleaf\n561 tokens"]
  resource_subagents["resource.subagents\nleaf\n516 tokens"]
  resource_long_running["resource.long-running\nleaf\n511 tokens"]
  resource_external_tools["resource.external-tools\nleaf\n425 tokens"]
  resource_editorial_authoring["resource.editorial-authoring\nleaf\n1312 tokens"]
  resource_editorial_review["resource.editorial-review\nleaf\n852 tokens"]
  resource_spoken_normalization["resource.spoken-normalization\nleaf\n808 tokens"]
  resource_context_cost_audit["resource.context-cost-audit\nleaf\n828 tokens"]
  resource_workflows["resource.workflows\nleaf\n873 tokens"]
  resource_traceability["resource.traceability\nleaf\n965 tokens"]
  scenario_request_lifecycle["scenario.request-lifecycle\nhybrid\n963 tokens"]
  scenario_state_and_todo["scenario.state-and-todo\nleaf\n1298 tokens"]
  scenario_refused_decisions["scenario.refused-decisions\nleaf\n1201 tokens"]
  scenario_official_gap["scenario.official-gap\nleaf\n555 tokens"]
  scenario_upstream_sharing["scenario.upstream-sharing\nhybrid\n1198 tokens"]
  scenario_issue_lifecycle["scenario.issue-lifecycle\nleaf\n459 tokens"]
  scenario_release["scenario.release\nhybrid\n2370 tokens"]
  capability_package_registry["capability.package-registry\nleaf\n457 tokens"]
  scenario_application_update["scenario.application-update\nleaf\n398 tokens"]
  scenario_content_publication["scenario.content-publication\nleaf\n510 tokens"]
  scenario_web_page_like["scenario.web-page-like\nhybrid\n504 tokens"]
  capability_web_browser["capability.web-browser\nleaf\n1402 tokens"]
  capability_web_static["capability.web-static\nleaf\n282 tokens"]
  capability_web_editorial["capability.web-editorial\nleaf\n1067 tokens"]
  scenario_visual_precision["scenario.visual-precision\nleaf\n453 tokens"]
  meta_cli["meta.cli\nleaf\n139 tokens"]
  meta_build["meta.build\nleaf\n237 tokens"]
  meta_ia["meta.ia\nleaf\n107 tokens"]
  meta_maintenance["meta.maintenance\nleaf\n100 tokens"]
  meta_publish["meta.publish\nleaf\n135 tokens"]
  meta_release["meta.release\nleaf\n161 tokens"]
  meta_update["meta.update\nleaf\n201 tokens"]
  meta_upstream["meta.upstream\nleaf\n129 tokens"]
  meta_validation["meta.validation\nleaf\n99 tokens"]
  bootstrap_init_repo["bootstrap.init-repo\nleaf\n2609 tokens"]
  scenario_normative_editing["scenario.normative-editing\nleaf\n470 tokens"]
  scenario_readme["scenario.readme\nleaf\n815 tokens"]
  scenario_rcf_lifecycle["scenario.rcf-lifecycle\nleaf\n510 tokens"]
  scenario_repository_layout["scenario.repository-layout\nleaf\n331 tokens"]
  scenario_institutional_site["scenario.institutional-site\nleaf\n166 tokens"]
  scenario_documentation_portal["scenario.documentation-portal\nleaf\n409 tokens"]
  scenario_multiple_targets["scenario.multiple-targets\nleaf\n281 tokens"]
  scenario_interface_design["scenario.interface-design\nleaf\n972 tokens"]
  scenario_distributed["scenario.distributed\nleaf\n1084 tokens"]
  capability_webapp["capability.webapp\nleaf\n1197 tokens"]
  capability_web_components["capability.web-components\nleaf\n438 tokens"]
  resource_optimization["resource.optimization\nleaf\n862 tokens"]
  resource_game_design["resource.game.design\nleaf\n234 tokens"]
  resource_game_production["resource.game.production\nleaf\n242 tokens"]
  resource_game_prototype["resource.game.prototype\nleaf\n215 tokens"]
  resource_game_balance["resource.game.balance\nleaf\n220 tokens"]
  resource_game_levels["resource.game.levels\nleaf\n193 tokens"]
  resource_game_feel["resource.game.feel\nleaf\n207 tokens"]
  resource_game_access["resource.game.access\nleaf\n217 tokens"]
  resource_game_playtest["resource.game.playtest\nleaf\n201 tokens"]
  resource_game_art["resource.game.art\nleaf\n222 tokens"]
  resource_game_assets["resource.game.assets\nleaf\n231 tokens"]
  resource_game_animation["resource.game.animation\nleaf\n226 tokens"]
  resource_game_audio["resource.game.audio\nleaf\n207 tokens"]
  resource_game_story["resource.game.story\nleaf\n223 tokens"]
  resource_game_engine["resource.game.engine\nleaf\n196 tokens"]
  resource_game_architecture["resource.game.architecture\nleaf\n217 tokens"]
  resource_game_simulation["resource.game.simulation\nleaf\n208 tokens"]
  resource_game_performance["resource.game.performance\nleaf\n207 tokens"]
  resource_game_netcode["resource.game.netcode\nleaf\n216 tokens"]
  resource_game_npc["resource.game.npc\nleaf\n204 tokens"]
  resource_game_procedural["resource.game.procedural\nleaf\n203 tokens"]
  resource_game_creation["resource.game.creation\nleaf\n226 tokens"]
  resource_game_synthetic["resource.game.synthetic\nleaf\n216 tokens"]
  resource_game_dialogue["resource.game.dialogue\nleaf\n213 tokens"]
  resource_game_qa["resource.game.qa\nleaf\n202 tokens"]
  resource_game_saves["resource.game.saves\nleaf\n202 tokens"]
  resource_game_delivery["resource.game.delivery\nleaf\n200 tokens"]
  resource_game_live["resource.game.live\nleaf\n230 tokens"]
  core_agents -->|"passive: always"| core_authority
  core_agents -->|"passive: partial-context or discovery"| core_routing
  core_agents -->|"passive: MN-* reference or ambiguity"| core_microconcepts
  core_agents -->|"passive: scenario, resource, hook, integration or manifest"| core_contracts
  core_agents -->|"passive: always in a consuming repository"| role_final
  core_agents -->|"passive: constructor operation"| role_constructor
  role_constructor -->|"passive: source, classification, build, dist, package, archive, update, distribution, release or publish"| scenario_constructor_operation
  core_agents -->|"passive: request intake or resume"| scenario_request_lifecycle
  scenario_request_lifecycle -->|"passive: every new request after source capture and before substantive analysis"| scenario_refused_decisions
  core_agents -->|"passive: apparent official gap"| scenario_official_gap
  core_agents -->|"passive: upstream proposal or inbox"| scenario_upstream_sharing
  scenario_upstream_sharing -->|"passive: constructor receives human-approved issue"| scenario_issue_lifecycle
  core_agents -->|"passive: governance install, update, repair or migration"| core_update
  core_agents -->|"passive: script, command, runtime, hook, callback, fallback or adapter"| resource_scripts
  resource_scripts -->|"passive: reusable CLI"| meta_cli
  core_agents -->|"passive: distributable workflow"| resource_workflows
  core_agents -->|"passive: technical unit or material traceability"| resource_traceability
  core_agents -->|"passive: release"| scenario_release
  scenario_release -->|"passive: RCF opts into package registry"| capability_package_registry
  core_agents -->|"passive: RCF opts into application update"| scenario_application_update
  core_agents -->|"passive: business content publication"| scenario_content_publication
  core_agents -->|"passive: web page like product"| scenario_web_page_like
  scenario_web_page_like -->|"passive: browser capability"| capability_web_browser
  scenario_web_page_like -->|"passive: static hosting capability"| capability_web_static
  scenario_web_page_like -->|"passive: editorial capability"| capability_web_editorial
  core_agents -->|"passive: build, dist, package or archive"| meta_build
  core_agents -->|"passive: agent command or AI output"| meta_ia
  core_agents -->|"passive: maintenance"| meta_maintenance
  core_agents -->|"passive: publish or deploy"| meta_publish
  core_agents -->|"passive: release execution"| meta_release
  core_agents -->|"passive: update:agents execution"| meta_update
  core_agents -->|"passive: upstream operation"| meta_upstream
  core_agents -->|"passive: validation"| meta_validation
  core_agents -->|"passive: repository normative bootstrap"| bootstrap_init_repo
  core_agents -->|"passive: route change, context loss, normative conflict, rule not found, invalid index/cache, preservation audit, low confidence, fragmentation or ambiguous scope"| core_agents_full
  core_agents -->|"passive: skill evaluation, discovery, lifecycle or validation"| resource_skills
  core_agents -->|"passive: subagent evaluation, delegation, lifecycle or validation"| resource_subagents
  core_agents -->|"passive: long-running operation, timeout, wait, cancellation, resume or orphan"| resource_long_running
  core_agents -->|"passive: third-party, MCP, plugin, external tool or external service"| resource_external_tools
  core_agents -->|"passive: state, memory, fix, TODO, migration or resume"| scenario_state_and_todo
  core_agents -->|"passive: visual image, PDF, screenshot, render or responsive UI work"| scenario_visual_precision
  core_agents -->|"passive: editorial authoring, authorial revision or accessible text transformation"| resource_editorial_authoring
  core_agents -->|"passive: changed-document editorial review, diff selection, editorial package or read-only review findings"| resource_editorial_review
  core_agents -->|"passive: spoken representation, TTS normalization, pronunciation, editorial delimiter or biblical reference"| resource_spoken_normalization
  core_agents -->|"passive: context token, route, memory, status, recovery or resume cost audit"| resource_context_cost_audit
  core_agents -->|"passive: creation or revision of AGENTS, associated rules, RCF or adopted normative RFC"| scenario_normative_editing
  core_agents -->|"passive: README creation, revision or maintenance"| scenario_readme
  core_agents -->|"passive: planning, editing, reorganizing or verifying the RCF and its modules"| scenario_rcf_lifecycle
  core_agents -->|"passive: deciding repository destinations, reservations or component layout"| scenario_repository_layout
  core_agents -->|"passive: creating or changing an institutional site"| scenario_institutional_site
  core_agents -->|"passive: generating, publishing or validating a documentation portal and its history"| scenario_documentation_portal
  core_agents -->|"passive: working on multiple targets, languages or operating systems"| scenario_multiple_targets
  core_agents -->|"passive: planning, prototyping, implementing or evaluating user interfaces"| scenario_interface_design
  core_agents -->|"passive: multi-device sessions or secondary display"| scenario_distributed
  core_agents -->|"passive: WebApp user interface lifecycle"| capability_webapp
  core_agents -->|"passive: Web UI prototyping or implementation"| capability_web_components
  core_agents -->|"passive: plan, change or validate code, generation or distribution"| resource_optimization
  core_agents -->|"passive: atividade atual, exceto pontuação meramente informativa"| resource_game_design
  core_agents -->|"passive: atividade atual, exceto ajuste isolado de uma peça"| resource_game_production
  core_agents -->|"passive: atividade atual, exceto prova apenas documental"| resource_game_prototype
  core_agents -->|"passive: atividade atual, exceto preço comercial sem sistema de progressão"| resource_game_balance
  core_agents -->|"passive: atividade atual, exceto mapa estático sem percurso"| resource_game_levels
  core_agents -->|"passive: atividade atual, exceto animação passiva sem comando"| resource_game_feel
  core_agents -->|"passive: atividade atual, exceto alteração sem interface ou sinal ao usuário"| resource_game_access
  core_agents -->|"passive: atividade atual, exceto teste unitário sem participantes"| resource_game_playtest
  core_agents -->|"passive: atividade atual, exceto mudança de texto sem direção visual"| resource_game_art
  core_agents -->|"passive: atividade atual, exceto escolha de paleta sem produção de ativos"| resource_game_assets
  core_agents -->|"passive: atividade atual, exceto reprodução de vídeo pronto"| resource_game_animation
  core_agents -->|"passive: atividade atual, exceto transcrever material sonoro sem interação"| resource_game_audio
  core_agents -->|"passive: atividade atual, exceto revisão ortográfica sem mudança narrativa"| resource_game_story
  core_agents -->|"passive: atividade atual, exceto correção local sem troca de tecnologia"| resource_game_engine
  core_agents -->|"passive: atividade atual, exceto refatoração genérica sem estado interativo"| resource_game_architecture
  core_agents -->|"passive: atividade atual, exceto animação pré-renderizada"| resource_game_simulation
  core_agents -->|"passive: atividade atual, exceto otimização sem prazo de quadro"| resource_game_performance
  core_agents -->|"passive: atividade atual, exceto sincronização comum de documentos"| resource_game_netcode
  core_agents -->|"passive: atividade atual, exceto orquestrar agentes de desenvolvimento"| resource_game_npc
  core_agents -->|"passive: atividade atual, exceto variar texto sem restrições estruturais"| resource_game_procedural
  core_agents -->|"passive: atividade atual, exceto programação sem assistência generativa específica"| resource_game_creation
  core_agents -->|"passive: atividade atual, exceto arte autoral sem geração assistida"| resource_game_synthetic
  core_agents -->|"passive: atividade atual, exceto diálogo estático sem geração"| resource_game_dialogue
  core_agents -->|"passive: atividade atual, exceto teste sem estado de sessão"| resource_game_qa
  core_agents -->|"passive: atividade atual, exceto preferência isolada sem progresso de sessão"| resource_game_saves
  core_agents -->|"passive: atividade atual, exceto publicar artigo ou pacote sem interação"| resource_game_delivery
  core_agents -->|"passive: atividade atual, exceto métrica de página sem intervenção interativa"| resource_game_live
```

## Resumo

O desvio padrão é populacional e considera uma observação por rota válida.

| Terminal | Rotas | Mínimo | Média | Mediana | Desvio padrão | Máximo |
|---|---:|---:|---:|---:|---:|---:|
| Folha | 78 | 499 | 1213.26 | 803.5 | 1145.31 | 8895 |
| Híbrido | 6 | 400 | 1483.67 | 1480.5 | 746.05 | 2770 |

## Caminhos

| ID | Rota | Terminal | Tokens |
|---|---|---|---:|
| path-001 | core.agents | hybrid | 400 |
| path-002 | core.agents → core.authority | leaf | 2567 |
| path-003 | core.agents → core.routing | leaf | 2336 |
| path-004 | core.agents → core.microconcepts | leaf | 3863 |
| path-005 | core.agents → core.contracts | leaf | 2469 |
| path-006 | core.agents → role.final | leaf | 1148 |
| path-007 | core.agents → role.constructor → scenario.constructor-operation | leaf | 2305 |
| path-008 | core.agents → scenario.request-lifecycle | hybrid | 1363 |
| path-009 | core.agents → scenario.request-lifecycle → scenario.refused-decisions | leaf | 2564 |
| path-010 | core.agents → scenario.official-gap | leaf | 955 |
| path-011 | core.agents → scenario.upstream-sharing | hybrid | 1598 |
| path-012 | core.agents → scenario.upstream-sharing → scenario.issue-lifecycle | leaf | 2057 |
| path-013 | core.agents → core.update | leaf | 2578 |
| path-014 | core.agents → resource.scripts | hybrid | 1867 |
| path-015 | core.agents → resource.scripts → meta.cli | leaf | 2006 |
| path-016 | core.agents → resource.workflows | leaf | 1273 |
| path-017 | core.agents → resource.traceability | leaf | 1365 |
| path-018 | core.agents → scenario.release | hybrid | 2770 |
| path-019 | core.agents → scenario.release → capability.package-registry | leaf | 3227 |
| path-020 | core.agents → scenario.application-update | leaf | 798 |
| path-021 | core.agents → scenario.content-publication | leaf | 910 |
| path-022 | core.agents → scenario.web-page-like | hybrid | 904 |
| path-023 | core.agents → scenario.web-page-like → capability.web-browser | leaf | 2306 |
| path-024 | core.agents → scenario.web-page-like → capability.web-static | leaf | 1186 |
| path-025 | core.agents → scenario.web-page-like → capability.web-editorial | leaf | 1971 |
| path-026 | core.agents → meta.build | leaf | 637 |
| path-027 | core.agents → meta.ia | leaf | 507 |
| path-028 | core.agents → meta.maintenance | leaf | 500 |
| path-029 | core.agents → meta.publish | leaf | 535 |
| path-030 | core.agents → meta.release | leaf | 561 |
| path-031 | core.agents → meta.update | leaf | 601 |
| path-032 | core.agents → meta.upstream | leaf | 529 |
| path-033 | core.agents → meta.validation | leaf | 499 |
| path-034 | core.agents → bootstrap.init-repo | leaf | 3009 |
| path-035 | core.agents → resource.skills | leaf | 961 |
| path-036 | core.agents → resource.subagents | leaf | 916 |
| path-037 | core.agents → resource.long-running | leaf | 911 |
| path-038 | core.agents → resource.external-tools | leaf | 825 |
| path-039 | core.agents → scenario.state-and-todo | leaf | 1698 |
| path-040 | core.agents → scenario.visual-precision | leaf | 853 |
| path-041 | core.agents → core.agents-full | leaf | 8895 |
| path-042 | core.agents → resource.editorial-authoring | leaf | 1712 |
| path-043 | core.agents → resource.spoken-normalization | leaf | 1208 |
| path-044 | core.agents → resource.context-cost-audit | leaf | 1228 |
| path-045 | core.agents → resource.editorial-review | leaf | 1252 |
| path-046 | core.agents → scenario.normative-editing | leaf | 870 |
| path-047 | core.agents → scenario.readme | leaf | 1215 |
| path-048 | core.agents → scenario.rcf-lifecycle | leaf | 910 |
| path-049 | core.agents → scenario.repository-layout | leaf | 731 |
| path-050 | core.agents → scenario.institutional-site | leaf | 566 |
| path-051 | core.agents → scenario.documentation-portal | leaf | 809 |
| path-052 | core.agents → scenario.multiple-targets | leaf | 681 |
| path-053 | core.agents → scenario.interface-design | leaf | 1372 |
| path-054 | core.agents → scenario.distributed | leaf | 1484 |
| path-055 | core.agents → capability.webapp | leaf | 1597 |
| path-056 | core.agents → capability.web-components | leaf | 838 |
| path-057 | core.agents → resource.optimization | leaf | 1262 |
| path-058 | core.agents → resource.game.design | leaf | 634 |
| path-059 | core.agents → resource.game.production | leaf | 642 |
| path-060 | core.agents → resource.game.prototype | leaf | 615 |
| path-061 | core.agents → resource.game.balance | leaf | 620 |
| path-062 | core.agents → resource.game.levels | leaf | 593 |
| path-063 | core.agents → resource.game.feel | leaf | 607 |
| path-064 | core.agents → resource.game.access | leaf | 617 |
| path-065 | core.agents → resource.game.playtest | leaf | 601 |
| path-066 | core.agents → resource.game.art | leaf | 622 |
| path-067 | core.agents → resource.game.assets | leaf | 631 |
| path-068 | core.agents → resource.game.animation | leaf | 626 |
| path-069 | core.agents → resource.game.audio | leaf | 607 |
| path-070 | core.agents → resource.game.story | leaf | 623 |
| path-071 | core.agents → resource.game.engine | leaf | 596 |
| path-072 | core.agents → resource.game.architecture | leaf | 617 |
| path-073 | core.agents → resource.game.simulation | leaf | 608 |
| path-074 | core.agents → resource.game.performance | leaf | 607 |
| path-075 | core.agents → resource.game.netcode | leaf | 616 |
| path-076 | core.agents → resource.game.npc | leaf | 604 |
| path-077 | core.agents → resource.game.procedural | leaf | 603 |
| path-078 | core.agents → resource.game.creation | leaf | 626 |
| path-079 | core.agents → resource.game.synthetic | leaf | 616 |
| path-080 | core.agents → resource.game.dialogue | leaf | 613 |
| path-081 | core.agents → resource.game.qa | leaf | 602 |
| path-082 | core.agents → resource.game.saves | leaf | 602 |
| path-083 | core.agents → resource.game.delivery | leaf | 600 |
| path-084 | core.agents → resource.game.live | leaf | 630 |
