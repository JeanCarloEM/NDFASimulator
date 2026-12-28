// Autor: JeanCarloEM.com
// Site do Autor: https://jeancarloem.com
// Repositorio: https://github.com/jcempro/agents.md
// Licenca: Mozilla Public License 2.0
// Site da Licenca: https://www.mozilla.org/MPL/2.0/
// Resumo da Licenca: uso, copia, modificacao e distribuicao permitidos conforme os termos da MPL-2.0.
// Disclaimer: fornecido AS IS, sem garantias de qualquer tipo.

const fs = require("fs");
const path = require("path");
const { runHookChain } = require("../../../core/runtime/scripts/extension-contract");

const ROOT_DIR = path.resolve(__dirname, "..", "..", "..", "..");
const HOOK_PATH = path.join(ROOT_DIR, ".ia.rules", "hooks", "release.js");
const CORE_HOOK_PATH = path.join(ROOT_DIR, ".ia.rules", "hooks", "core.js");
const EVENTS = new Set(["prepare", "verify", "published", "projectVersion", "prepareVersion", "assemble"]);

/** Representa entrada inválida do hook de release sem converter falha de uso em erro interno. */
class UsageError extends Error {}

/** Executa runReleaseHook no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function runReleaseHook(event, payload = {}) {
  if (!EVENTS.has(event)) {
    throw new UsageError(`EVENTO_HOOK_INVALIDO:${event || "(vazio)"}`);
  }
  const local = optionalHook("release", HOOK_PATH, event);
  const extension = ["projectVersion", "prepareVersion", "assemble"].includes(event);
  if (extension && !local) throw new Error("RELEASE_HOOK_AUSENTE:" + event);
  const layers = extension ? [local] : [optionalHook("core", CORE_HOOK_PATH, event), local].filter(Boolean);
  if (!layers.length) return { event, executed: false };
  const result = runHookChain(event, payload, layers);
  return { event, executed: true, result: result.observations };
}

/** Executa optionalHook no fluxo deste módulo; centraliza contrato reutilizável e preserva validações do chamador. */
function optionalHook(id, hookPath, event) {
  if (!fs.existsSync(hookPath)) return null;
  const hook = require(hookPath);
  const handler = typeof hook === "function" ? hook : hook && hook[event];
  return typeof handler === "function" ? { id, handler } : null;
}

if (require.main === module) {
  const [event, version = "", asset = ""] = process.argv.slice(2);
  try {
    if (event === "--help") {
      process.stdout.write("Uso: release-hooks <prepare|verify|published> [versao] [asset]\n");
      return;
    }
    if (["assemble", "projectVersion", "prepareVersion"].includes(event)) throw new UsageError("EVENTO_INTERNO");
    const result = event === "publisher"
      ? require("../../../core/runtime/scripts/release-trigger-policy").publishProduct(ROOT_DIR, version)
      : runReleaseHook(event, { asset, version });
    process.stdout.write(`${JSON.stringify(result)}\n`);
  } catch (error) {
    process.stderr.write(`${error.message}\n`);
    process.exitCode = error instanceof UsageError ? 2 : 1;
  }
}

module.exports = { CORE_HOOK_PATH, EVENTS, HOOK_PATH, runReleaseHook };
