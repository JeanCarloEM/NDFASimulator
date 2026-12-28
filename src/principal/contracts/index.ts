/*! NDFASimulator · JeanCarloEM.com · SPDX-License-Identifier: MPL-2.0 · https://www.mozilla.org/MPL/2.0/ · https://github.com/JeanCarloEM/NDFASimulator · RCF principal P1–P27 */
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

/** A versão cobre somente os dados da fronteira. Não há importação do motor. */
export interface Provider {
  readonly version: 1;
  run(input: RequestData, signal: AbortSignal): Promise<Result>;
  alphabet(text: string): string[] | Invalid;
}
