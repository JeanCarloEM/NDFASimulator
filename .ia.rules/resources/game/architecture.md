# Arquitetura e implementação de regras

GD15 · Acione para codificar sistemas de gameplay ou separar modelo e apresentação em simulação interativa. Exclua refatoração genérica sem estado interativo.

Converta regras do RCF em comandos, dados versionados, invariantes e eventos identificáveis. Declare dono, ordem, vida útil e descarte. Separe lógica, plataforma, apresentação e persistência. Escolha composição para responsabilidades, estados para modos exclusivos e processamento em lote somente por evidência. Implemente primeiro um percurso executável com caso de falha, adaptadores mínimos e teste independente de renderização.

**Aceite.** A IA DEVE entregar contratos de estado e incremento executável. Reexecute entradas registradas. Confira transições inválidas, duplicação, cancelamento, reinício e inscrição repetida. Compare evento e estado observável no build, inclusive se a apresentação atrasar.

Para aprofundar uma decisão, consulte somente o estudo GD15 em `docs/game-design/architecture.md` no ZIP de documentação da versão.
