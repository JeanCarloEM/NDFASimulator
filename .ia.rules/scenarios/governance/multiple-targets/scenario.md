# Produto com múltiplos targets

Carregue somente quando a tarefa envolver múltiplas linguagens, sistemas ou targets. Identifique as combinações suportadas de linguagem, sistema operacional, arquitetura, target e saída (por exemplo, executável, biblioteca ou pacote). Defina as etapas aplicáveis de build, teste e publicação por combinação. Compartilhe o núcleo, agrupe por linguagem quando necessário e isole apenas diferenças reais. Reserve fontes e diretórios do produto. Gere artefatos fora da fonte e identifique-os sem ambiguidade.

Para linguagens compiladas, priorize configuração nativa de targets, toolchains, compilação condicional e recursos compartilhados. Otimização específica depende de suporte e evidência. Para linguagens interpretadas ou híbridas, como Python e Node.js, use detecção e configuração de ambiente, seleção de módulos/adaptadores, entrypoints, empacotamento e distribuição por target conforme o ecossistema. Seleção em runtime não é compilação condicional. Atribua ganhos de desempenho somente a medições.

Demonstre mais de uma linguagem, sistema, arquitetura e tipo de saída em exemplos ou testes da matriz. Confira compartilhamento efetivo de fontes, seleção da variante correta, nomes e segregação dos artefatos, compatibilidade de configuração e reservas do consumidor. Registre quais combinações foram realmente executadas.
