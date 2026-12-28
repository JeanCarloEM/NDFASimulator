# NDFASimulator 0.221 · contrato histórico

Base Git f624c65, árvore docs. A referência de implementação é a publicação de 2017 em d7c8b92. O objetivo didático é decidir pertinência de uma palavra à linguagem de um autômato finito por percurso explícito de estados. A versão conserva inclusive os desvios da intenção acadêmica.

## Construção

L1. A página DEVE apresentar a introdução em português, links didáticos, autoria e licenças, carregar Zepto 1.2.0 e Font Awesome 4.7 via CDN, CSS local e as versões minificadas de lfa, draw, regex e main nessa ordem. [9d3586d]

L2. O editor DEVE receber o alfabeto como sequência, eliminar repetições mantendo a última ocorrência, inserir ε, Δ, α ou ω pelo quadro auxiliar, oferecer e-mail, moeda, bits de 1 até 0 e paridade de zeros e uns e montar, para mais de uma unidade UTF-16, a tabela com estados numerados desde q0, destinos por coluna e finais alternáveis. [9d3586d]

L3. A interface DEVE partir de q0, validar campos antes de calcular e exigir entrada não vazia. Células sem destino e listas de índices são admitidas, com validação dígito a dígito. A normalização existente filtra caracteres, usa regex, parseInt e JSON e pode modificar a matriz recebida. Não há contrato de recuperação de dados inválidos. [9d3586d]

## Reconhecimento e leitura

L4. O simulador DEVE buscar o símbolo literal primeiro, depois Δ para 0–9 ou α para A–Z e a–z, por fim ω para ambos. A classificação usa regex auxiliares. O laço percorre unidades UTF-16, expande ε antes do consumo e ao final e reúne os destinos alcançados. [9d3586d]

L5. O resultado DEVE rejeitar símbolo desconhecido e aceitar somente com algum final ativo após a leitura completa. A indicação AFD/AFND usa a sinalização interna, sujeita a classificar até destinos nulos como objetos. A operação de reconhecimento não é delegada a uma expressão regular. [9d3586d]

L6. A interface DEVE desenhar o grafo em canvas, exibir resultado e histórico e permitir examinar passos anterior e seguinte com realce. O módulo regex prepara o desenho, sem conversão acabada em expressão regular. O console recebe diagnóstico. A página depende do navegador e da disponibilidade das CDNs. [9d3586d]

## Conferência

Carregar o exemplo binário, testar 10 e 11 e comparar veredito, destaque e passos com a base. Tentar entrada vazia e verificar o bloqueio. Preservar JS, minificados, Sass, CSS, mapa, imagens e HTML byte a byte. A imagem Jean Carlo EM identifica o autor. A configuração de domínio é externa ao simulador.
