/*! NDFASimulator · JeanCarloEM.com · SPDX-License-Identifier: MPL-2.0 · https://www.mozilla.org/MPL/2.0/ · https://github.com/JeanCarloEM/NDFASimulator · RCF principal P1–P27 */
/**
 * Roteiro de leitura para acompanhar o laboratório
 *
 * Comece em simulate e imagine a palavra "10" no primeiro exemplo. A seta
 * inicial põe a máquina em q0. Ler 1 alcança q1. Ler 0 a partir de q1 permite
 * ficar em q1 e também alcançar q2. Como q2 é final, a palavra é aceita.
 * Experimente trocar o último símbolo por 1 e anote quais setas ainda servem.
 *
 * Pense em cada passo como uma fotografia de todos os futuros possíveis.
 * Se dois caminhos chegam ao mesmo estado após ler o mesmo prefixo, ambos
 * têm exatamente as mesmas possibilidades para o restante da palavra. Essa
 * é a razão matemática para juntar os caminhos em um conjunto de estados.
 * O histórico preserva as setas usadas para que o aluno veja a convergência.
 */

/** Uma linha por estado, uma célula textual por coluna. O índice é a identidade de q. */
export type RequestData = {
  readonly alphabet: string;
  readonly rows: readonly (readonly string[])[];
  readonly initial: number;
  readonly finals: readonly number[];
  readonly word: string;
};
/** O índice da coluna identifica a condição, mesmo quando dois arcos ligam o mesmo par. */
export type Arc = { from: number; column: number; to: number };
/** Fotografia após i símbolos. Em i=0 ainda não houve consumo. */
export type Step = {
  index: number;
  symbol: string;
  direct: number[];
  epsilon: number[];
  active: number[];
  used: Arc[];
};
/** Diagnósticos são dados localizáveis. Índices começam em zero, exceto a posição humana na palavra. */
export type Invalid = {
  ok: false;
  code:
    | "unicode"
    | "duplicate"
    | "epsilon"
    | "initial"
    | "final"
    | "shape"
    | "destination";
  row: number;
  column: number;
  position: number;
};
/** Um veredito só existe para uma definição válida. O motivo explica a parada. */
export type Result =
  | Invalid
  | {
      ok: true;
      kind: "AFD" | "AFD parcial" | "AFND";
      columns: string[];
      arcs: Arc[];
      steps: Step[];
      accepted: boolean;
      reason: "accepted" | "nonfinal" | "outside" | "empty";
      position: number;
    };

/** Centraliza a convenção de -1 para coordenadas que não fazem sentido no erro. */
function invalid(
  code: Invalid["code"],
  row = -1,
  column = -1,
  position = -1,
): Invalid {
  return { ok: false, code, row, column, position };
}

/** Lê pontos de código sem confundir uma unidade UTF-16 com um símbolo inteiro.
 * Por exemplo, 🐙 ocupa duas posições na memória e apenas uma na palavra.
 * Não removemos espaços nem juntamos acentos. Comparar literais exige fidelidade.
 */
function symbols(text: string, alphabet: boolean): string[] | Invalid {
  // i percorre a memória, enquanto out.length conta os símbolos já completos.
  // Se o texto for "🐙a", a letra a começa na unidade 2 e ocupa a coluna 1.
  const out: string[] = [];
  for (let i = 0; i < text.length; i++) {
    let s = text[i];
    const first = text.charCodeAt(i);
    if (first >= 0xd800 && first <= 0xdfff) {
      // Um substituto baixo só é permitido logo após um alto. A comparação dupla
      // também rejeita um par truncado, pois NaN não satisfaz esses limites.
      const second = text.charCodeAt(i + 1);
      if (first > 0xdbff || !(second >= 0xdc00 && second <= 0xdfff))
        return invalid(
          "unicode",
          -1,
          alphabet ? out.length : -1,
          alphabet ? -1 : out.length + 1,
        );
      s += text[++i];
    }
    // ε é uma instrução da máquina. Para testar a palavra vazia passe "".
    if (!alphabet && s === "ε")
      return invalid("epsilon", -1, -1, out.length + 1);
    // Uma palavra pode repetir letras. No alfabeto, uma repetição tornaria
    // ambígua a escolha da coluna. Procurar só no prefixo já lido basta.
    if (alphabet && index(out, s) >= 0)
      return invalid("duplicate", -1, out.length);
    out[out.length] = s;
  }
  return out;
}

/** Busca linear explícita. Zero é a primeira coluna válida, e -1 indica ausência. */
function index(list: readonly string[], s: string): number {
  for (let i = 0; i < list.length; i++) if (list[i] === s) return i;
  return -1;
}

/** Prepara as colunas do editor com a mesma gramática usada no reconhecimento. */
export function alphabet(text: string) {
  return symbols(text, true);
}

/** Decide a coluna antes de consultar destinos. Uma coluna literal sem saída
 * bloqueia a leitura, mesmo que o curinga também reconheça o caractere.
 * As três letras gregas são operadores e não literais da palavra.
 */
function choose(columns: string[], s: string): number {
  if (s === "Δ" || s === "α" || s === "ω") return -1;
  const exact = index(columns, s);
  if (exact >= 0) return exact;
  // Os códigos de 0 a 9 são consecutivos, assim como A a Z e a a z.
  // O contrato mantém as classes históricas ASCII. "á" e "🐙" precisam de
  // colunas literais. O primeiro código de um par UTF-16 está fora das faixas.
  const n = s.charCodeAt(0);
  const digit = n >= 48 && n <= 57;
  const letter = (n >= 65 && n <= 90) || (n >= 97 && n <= 122);
  if (!digit && !letter) return -1;
  // Exemplo com as colunas "7Δω". O 7 usa sua própria coluna, o 8 usa Δ
  // e a letra b usa ω. Inverter a ordem da tabela não muda essa prioridade.
  const specific = index(columns, digit ? "Δ" : "α");
  return specific >= 0 ? specific : index(columns, "ω");
}

/** Lê a lista de índices de uma célula. null sinaliza erro, [] é uma transição ausente.
 * O marcador recebe o número da célula para reaproveitar memória sem limpar uma
 * tabela de N estados a cada campo. "1,1,10" produz só os destinos 1 e 10.
 */
function destinations(
  text: string,
  size: number,
  seen: number[],
  stamp: number,
): number[] | null {
  const result: number[] = [];
  if (text === "") return result;
  let i = 0;
  while (true) {
    while (text[i] === " ") i++;
    // No início de cada rodada esperamos um índice inteiro. Guardar o começo
    // permite diferenciar zero, que é um destino válido, de um campo vazio.
    const begin = i;
    let value = 0;
    while (i < text.length) {
      // Subtrair o código de "0" converte o caractere no seu valor.
      // Ao ler "123", o acumulador passa por 1, depois 12 e por fim 123.
      const digit = text.charCodeAt(i) - 48;
      if (digit < 0 || digit > 9) break;
      // Queremos 10 * valor + dígito <= último índice. Inverter a desigualdade
      // permite parar ANTES de multiplicar, mesmo com milhares de dígitos.
      if (value > (size - 1 - digit) / 10) return null;
      value = value * 10 + digit;
      i++;
    }
    if (i === begin) return null; // falta um número, como em "1,,2" ou após a última vírgula
    // A repetição só é redundante nesta célula. Se outra condição levar a
    // esse mesmo destino, o carimbo muda e o outro arco também será criado.
    if (seen[value] !== stamp) {
      seen[value] = stamp;
      result[result.length] = value;
    }
    while (text[i] === " ") i++;
    if (i === text.length) return result;
    // Após um número completo só aceitamos espaços, o fim ou uma vírgula.
    // Consumir a vírgula obriga a próxima rodada a ler pelo menos um dígito.
    if (text[i++] !== ",") return null;
  }
}

/** Verifica se q existe. Os limites excluem infinitos e NaN, o resto exclui frações. */
function valid(q: number, n: number) {
  return q >= 0 && q < n && q % 1 === 0;
}

/** Ordenação manual por intercalação. O percurso de uma fila pode descobrir q9
 * antes de q2. Ordenar só os encontrados evita varrer toda a máquina a cada
 * letra quando há poucos ativos. Custo O(k log k) em tempo e O(k) em espaço.
 */
function ordered(items: number[]): number[] {
  // Inicialmente cada elemento isolado já está em ordem. A cada passagem,
  // unimos pares de blocos ordenados de tamanho 1, 2, 4... até sobrar um.
  // Por exemplo, [9,2,5] vira [2,9,5] e depois [2,5,9].
  let source = items;
  for (let width = 1; width < items.length; width *= 2) {
    const next: number[] = [];
    for (let left = 0; left < items.length; left += 2 * width) {
      // Cada cursor aponta para o próximo candidato de sua metade.
      // A metade direita pode ser menor ou nem existir no último par.
      let a = left,
        b = left + width;
      const middle = b,
        limit = b + width;
      while (
        (a < middle && a < items.length) ||
        (b < limit && b < items.length)
      ) {
        if (
          // Se o lado direito acabou, só resta copiar da esquerda. Quando
          // ambos têm candidatos, retirar o menor mantém o prefixo em ordem.
          b >= limit ||
          b >= items.length ||
          (a < middle && source[a] < source[b])
        )
          next[next.length] = source[a++];
        else next[next.length] = source[b++];
      }
    }
    source = next;
  }
  return source;
}

/** Simula uma máquina sem modificar a entrada e sem consultar a interface.
 * Invariante do passo i: ativos contém exatamente os estados atingíveis
 * depois de ler i símbolos, incluindo qualquer quantidade de movimentos ε.
 * Os passos guardam as arestas percorridas, não o conjunto exponencial de caminhos.
 */
export function simulate(input: RequestData): Result {
  const { rows, initial, finals } = input;
  // q é o índice da linha. A máquina precisa de uma linha inicial válida
  // mesmo que não tenha finais ou que a palavra não contenha símbolos.
  const size = rows.length;
  if (!valid(initial, size)) return invalid("initial");
  // A posição q guarda a resposta à pergunta "q é final?". Isso evita
  // percorrer a lista inteira de finais para cada ramo que sobreviver.
  const final: boolean[] = [];
  for (let j = 0; j < finals.length; j++) {
    if (!valid(finals[j], size)) return invalid("final", finals[j]);
    final[finals[j]] = true;
  }
  const columns = alphabet(input.alphabet);
  if ("ok" in columns) return columns;
  // Uma única coluna especial representa os saltos gratuitos. Se ela
  // estiver ausente, a etapa de fecho deixa o conjunto de partida intacto.
  const epsilon = index(columns, "ε");
  // A lista plana permite desenhar até transições nunca visitadas. A matriz
  // indexada por estado e coluna permite executar só as transições úteis.
  // Ambas apontam aos mesmos arcos para evitar cópias da definição.
  const arcs: Arc[] = [],
    matrix: Arc[][][] = [],
    seen: number[] = [];
  let branching = false,
    partial = false,
    stamp = 0;
  // Preparação única. Cada célula guarda objetos compartilhados somente dentro
  // deste resultado. Assim o desenho pode apontar a condição exata de cada salto.
  for (let q = 0; q < size; q++) {
    if (rows[q].length !== columns.length) return invalid("shape", q);
    matrix[q] = [];
    for (let c = 0; c < columns.length; c++) {
      const ids = destinations(rows[q][c], size, seen, ++stamp);
      if (ids === null) return invalid("destination", q, c);
      // Um salto gratuito já permite escolher entre permanecer e saltar.
      // Sem ε, duas saídas distintas para a mesma leitura também fazem um
      // AFND. Uma saída ausente torna a tabela determinística parcial se
      // não houver nenhuma dessas escolhas em toda a máquina.
      if (ids.length > 1 || (c === epsilon && ids.length > 0)) branching = true;
      if (!ids.length && c !== epsilon) partial = true;
      const cell: Arc[] = [];
      for (let j = 0; j < ids.length; j++) {
        const arc = { from: q, column: c, to: ids[j] };
        cell[j] = arc;
        arcs[arcs.length] = arc;
      }
      matrix[q][c] = cell;
    }
  }
  const word = symbols(input.word, false);
  if ("ok" in word) return word;
  // O histórico cresce com os estados e arcos visitados a cada passo.
  // Para uma máquina densa e uma palavra longa este é o custo dominante.
  // A interface pode voltar no tempo sem executar a máquina de novo.
  const steps: Step[] = [],
    visited: number[] = [];
  // Se todos os símbolos forem lidos e nenhum final estiver ativo, o
  // motivo permanece "nonfinal". As demais causas serão provadas a seguir.
  let reason: Extract<Result, { ok: true }>["reason"] = "nonfinal";
  for (let i = 0; i <= word.length; i++) {
    // O passo zero existe mesmo para a palavra vazia. Só a partir de i=1
    // consultamos a palavra, cujo primeiro símbolo ocupa a posição zero.
    const symbol = i === 0 ? "" : word[i - 1];
    // direct guarda o ponto de partida do fecho. added guarda apenas as
    // novidades obtidas por ε. A fila reúne ambos para descobrir mais
    // saltos gratuitos. used registra inclusive as voltas de um ciclo.
    const direct: number[] = [],
      added: number[] = [],
      queue: number[] = [],
      used: Arc[] = [];
    // Marcar na entrada da fila impede que um ciclo q0 → q1 → q0 a faça
    // crescer para sempre. O índice do passo serve de geração para as marcas.
    function discover(q: number, bucket: number[]) {
      if (visited[q] === i) return;
      visited[q] = i;
      bucket[bucket.length] = q;
      queue[queue.length] = q;
    }
    /** Vários caminhos podem convergir. Registramos todos os arcos, mas
     * processamos o estado de chegada uma única vez nesta geração. */
    function follow(edges: Arc[], bucket: number[]) {
      for (let k = 0; k < edges.length; k++) {
        used[used.length] = edges[k];
        discover(edges[k].to, bucket);
      }
    }
    if (i === 0) discover(initial, direct);
    else {
      const c = choose(columns, symbol);
      // Fora do alfabeto é diferente de encontrar uma coluna sem saída.
      // Nos dois casos a fila ficará vazia, mas o aluno precisa distinguir
      // um símbolo desconhecido de um caminho que terminou cedo.
      if (c < 0) reason = "outside";
      else {
        // Todos os ramos leem o mesmo símbolo. Separar a geração anterior
        // impede reutilizar o mesmo símbolo duas vezes num único passo.
        const previous = steps[i - 1].active;
        for (let j = 0; j < previous.length; j++)
          follow(matrix[previous[j]][c], direct);
      }
    }
    // Fecho ε em largura. O limite cresce quando descobrimos novos estados.
    // Cada estado alcançável entra uma vez e cada saída ε dele é examinada uma
    // vez. A fila substitui a recursão, inclusive em cadeias de dez mil estados.
    if (epsilon >= 0)
      for (let head = 0; head < queue.length; head++)
        follow(matrix[queue[head]][epsilon], added);
    // Só ordenamos depois do fecho. Alterar a ordem durante a busca
    // deslocaria o cursor da fila e poderia fazer um estado ser ignorado.
    steps[i] = {
      index: i,
      symbol,
      direct: ordered(direct),
      epsilon: ordered(added),
      active: ordered(queue),
      used,
    };
    if (!queue.length) {
      if (reason !== "outside") reason = "empty";
      break; // do conjunto vazio não há como recuperar um ramo
    }
  }
  // Descontar a fotografia inicial dá a posição da última tentativa de
  // leitura. Um erro no primeiro símbolo deixa duas fotografias, 0 e 1.
  const position = steps.length - 1;
  // Um final intermediário não basta. Para a palavra vazia este teste ocorre
  // logo após o fecho inicial. Basta UM ramo final, mesmo se os demais falharem.
  if (position === word.length) {
    const last = steps[position].active;
    for (let k = 0; k < last.length; k++)
      if (final[last[k]]) {
        reason = "accepted";
        break;
      }
  }
  return {
    ok: true,
    kind: branching ? "AFND" : partial ? "AFD parcial" : "AFD",
    columns,
    arcs,
    steps,
    reason,
    accepted: reason === "accepted",
    position,
  };
}
