# Ciclo integral de UI WebApp

Aplique à concepção, manutenção e evolução de interfaces de aplicações Web junto a `../../../visual/interface.md` e `./components.md`. Página meramente informativa não aciona este ciclo. O protótipo integral abaixo supera a amostragem de interações representativas. Um pedido de análise não autoriza implementar.

## 1. Levantar e especificar

O responsável DEVE inspecionar produto real, RCF, públicos, tarefas, capacidades, regras, integrações, restrições, erros e ambientes. Confronte inventário e jornadas em ambos os sentidos. Mantenha por requisito funcional e não funcional uma linha rastreável com ID, operação, pré-condição, fluxo e estado, exceção, alvo, aceite mensurável, protótipo e documentação versionados, decisão humana, componente e revisão de produção, prova e homologação. Resolva órfãos, omissões e conflitos antes de avançar.

## 2. Prototipar e revisar

O projetista DEVE demonstrar em protótipo navegável e plenamente interativo **todas** as funções, recursos, operações, alternativas, transições, exceções e possibilidades de interação. Simule dados e serviços de forma identificada. Use Figma ou equivalente adequado com reuso comprovado. Documente variantes, dimensões, padrões de evolução e novos componentes.

Cruze desktop, tablet e celular, dimensões e orientações distintas, temas claro e escuro, navegação, menus, formulários, assistentes, foco, ativo, espera, sucesso, erro, vazio, indisponibilidade e recuperação. Cubra estados próprios e preserve todas as funções. Busque identidade profissional, contemporânea e coerente, hierarquia limpa, ícones pertinentes, mensagens mínimas explícitas para leigos e efeitos, iluminação e transições discretos, breves e acessíveis. Valide compreensão com o público, usabilidade, fidelidade, desempenho previsto, acessibilidade, conectividade e integração. Registre limitações e corrija lacunas antes de submeter.

## 3. Aprovar antes de implementar

É PROIBIDO iniciar, antecipar, substituir ou modificar UI de produção sem aprovação humana formal, expressa, inequívoca e registrada da versão exata do protótipo e da documentação. Até lá, limite o trabalho visual a levantamento, especificação, protótipo e validação. Registre responsável, data, versões, escopo e decisão. Silêncio, revisão técnica ou término não aprovam. Ressalva ou recusa exige corrigir e submeter novamente. Mudança ou desvio necessário exige justificativa, rastreio, revalidação e nova aprovação correspondente antes de implementação.

## 4. Decisões que vinculam demonstração e entrega

- A implementação DEVE reproduzir fielmente aparência, comportamento, funções, responsividade e acessibilidade aprovados. Exija TypeScript, TSX, SCSS e HTML na UI WebApp. Demonstre compatibilidade, eficiência e desempenho. Incompatibilidade bloqueia para decisão expressa, sem substituição unilateral. Compare Vite, Preact, Next.js ou alternativas conforme a função de cada tecnologia e a arquitetura. Evite dependência gratuita.
- Maximize reuso desacoplado de componentes, ícones, estilos, animações, funções e trechos sem fragmentação contraproducente. Prefira CSS puro para modelos, temas, efeitos, transições e estados suportados, com JS/TS só como gatilho quando bastar. Use lógica dinâmica quando necessária ou superior por correção, velocidade, recursos, volume de código e risco de travamento. Preserve semântica e acessibilidade.
- Antes da aprovação, compare Web, Android, iOS, Linux e Windows pertinentes. Se a UI for crítica ou houver vantagem relevante de segurança, fluidez, latência, estabilidade, consumo ou integração, avalie e priorize solução multiplataforma adequada, comparando Web empacotada (Cordova ou superior), híbrida e nativa. Prefira componentes do SO quando nativo. Compartilhe contratos e recursos até o limite justificado de equivalência. Não crie alvo sem benefício. Nomeie binários de release `<nomeproduto>-<arquitetura>-<os>-<versao>.<ext>`.
- Toda inicialização exige duas fases sequenciais. Primeiro mantenha a UI oculta e indicador global até os recursos essenciais estarem realmente prontos. Imediatamente depois mostre a estrutura com skeleton nos espaços pendentes e complete progressivamente sem bloquear o utilizável. Mostre espera discreta e explícita inclusive em segundo plano. Nunca simule percentual, prontidão ou sucesso. Explicite falhas e esgote alternativas seguras e finitas antes de falhar preservando dados e funções válidas. Use [boothtml](https://github.com/Appmite/boothtml) se integrado, conforme contrato. Caso contrário consulte sua norma como referência, registrando indisponibilidade sem inventar API ou impor dependência.
- Quando houver tráfego, minimize pacote, transferências, requisições, execução e recargas com cache adequado e entrega progressiva. Teste inclusive 2G e 3G, documente perfis, cache, bytes, tempos e operações concluídas, sem perda funcional ou alegação sem medida.

## 5. Homologar

O responsável pelos testes DEVE percorrer a matriz completa no produto real, em todos os alvos e condições previstos, incluindo interoperabilidade, conexão degradada e requisitos não funcionais. Compare com a versão aprovada e com as capacidades anteriores. Corrija e reteste cada desvio antes de registrar homologação, versão, responsável e provas. É PROIBIDO publicar sem homologação concluída. A homologação não substitui autorização de publicação.
