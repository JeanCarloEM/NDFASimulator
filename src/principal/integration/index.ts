/*! NDFASimulator · JeanCarloEM.com · SPDX-License-Identifier: MPL-2.0 · https://www.mozilla.org/MPL/2.0/ · https://github.com/JeanCarloEM/NDFASimulator · RCF principal P1–P27 */
import type { Provider, RequestData, Result } from "../contracts/index.ts";
import { alphabet } from "../core/index.ts";
import { mount } from "../ui/index.tsx";

/** Cada trabalho tem canal exclusivo. Terminar a thread interrompe inclusive um fecho longo. */
export function browserProvider(): Provider {
  let serial = 0;
  return {
    version: 1,
    alphabet,
    run(input: RequestData, signal: AbortSignal) {
      const id = ++serial;
      return new Promise<Result>((resolve, reject) => {
        signal.throwIfAborted();
        const worker = new Worker("principal/motor.js");
        /** Uma única saída libera a thread e o ouvinte. */
        function finish(result?: Result) {
          signal.removeEventListener("abort", cancel);
          worker.terminate();
          if (result && !signal.aborted) resolve(result);
          else reject(signal.reason ?? new Error("worker"));
        }
        const cancel = () => finish();
        signal.addEventListener("abort", cancel, { once: true });
        worker.onerror = cancel;
        worker.onmessageerror = cancel;
        worker.onmessage = ({ data }) =>
          finish(
            data.id === id && data.version === 1 ? data.result : undefined,
          );
        worker.postMessage({ id, version: 1, input });
      });
    },
  };
}
mount(browserProvider());
