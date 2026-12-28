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
export type Arc = {
  readonly from: number;
  readonly column: number;
  readonly to: number;
};
/** Fotografia após i símbolos. Em i=0 ainda não houve consumo. */
export type Step = {
  readonly index: number;
  readonly symbol: string;
  readonly direct: readonly number[];
  readonly epsilon: readonly number[];
  readonly active: readonly number[];
  readonly used: readonly Arc[];
};
/** Diagnósticos são dados localizáveis. Índices começam em zero, exceto a posição humana na palavra. */
export type Invalid = {
  readonly ok: false;
  code:
    | "unicode"
    | "duplicate"
    | "epsilon"
    | "initial"
    | "final"
    | "shape"
    | "destination";
  readonly row: number;
  readonly column: number;
  readonly position: number;
};
/** Um veredito só existe para uma definição válida. O motivo explica a parada. */
export type Result =
  | Invalid
  | {
      readonly ok: true;
      readonly kind: "AFD" | "AFD parcial" | "AFND";
      readonly columns: readonly string[];
      readonly arcs: readonly Arc[];
      readonly steps: readonly Step[];
      readonly accepted: boolean;
      readonly reason: "accepted" | "nonfinal" | "outside" | "empty";
      readonly position: number;
    };

/** A versão cobre somente os dados da fronteira. Não há importação do motor. */
export interface Provider {
  readonly version: 1;
  run(input: RequestData, signal: AbortSignal): Promise<Result>;
  alphabet(text: string): string[] | Invalid;
}
