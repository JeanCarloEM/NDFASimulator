/*! NDFASimulator · JeanCarloEM.com · SPDX-License-Identifier: MPL-2.0 · https://www.mozilla.org/MPL/2.0/ · https://github.com/JeanCarloEM/NDFASimulator · RCF principal P1–P27 */
import { simulate } from "../core/index.ts";
import type { RequestData, Result } from "../contracts/index.ts";
/** A verificação estrutural ocorre na fronteira, sem import de contrato pelo núcleo. */
self.onmessage = ({
  data,
}: {
  data: { id: number; version: number; input: RequestData };
}) => {
  const { id, version, input } = data;
  if (version !== 1) throw Error("version");
  const result: Result = simulate(input);
  self.postMessage({ id, version, result });
};
