// Autor: JeanCarloEM.com
// Site do Autor: https://jeancarloem.com
// Repositorio: https://github.com/jcempro/agents.md
// Licenca: Mozilla Public License 2.0
// Site da Licenca: https://www.mozilla.org/MPL/2.0/
// Resumo da Licenca: uso, copia, modificacao e distribuicao permitidos conforme os termos da MPL-2.0.
// Disclaimer: fornecido AS IS, sem garantias de qualquer tipo.
// Gerado de: src/.ia.rules/scenarios/release/scripts/release-hooks.ts; TypeScript 7.0.2 + esbuild 0.28.1; Node 24+.

const E=require("fs"),i=require("path"),{runHookChain:O}=require("../../../core/runtime/scripts/extension-contract"),c=i.resolve(__dirname,"..","..","..",".."),a=i.join(c,".ia.rules","hooks","release.js"),l=i.join(c,".ia.rules","hooks","core.js"),p=new Set(["prepare","verify","published","projectVersion","prepareVersion","assemble"]);class t extends Error{}function f(e,s={}){if(!p.has(e))throw new t(`EVENTO_HOOK_INVALIDO:${e||"(vazio)"}`);const o=u("release",a,e),r=["projectVersion","prepareVersion","assemble"].includes(e);if(r&&!o)throw new Error("RELEASE_HOOK_AUSENTE:"+e);const n=r?[o]:[u("core",l,e),o].filter(Boolean);if(!n.length)return{event:e,executed:!1};const h=O(e,s,n);return{event:e,executed:!0,result:h.observations}}function u(e,s,o){if(!E.existsSync(s))return null;const r=require(s),n=typeof r=="function"?r:r&&r[o];return typeof n=="function"?{id:e,handler:n}:null}if(require.main===module){const[e,s="",o=""]=process.argv.slice(2);try{if(e==="--help"){process.stdout.write(`Uso: release-hooks <prepare|verify|published> [versao] [asset]
`);return}if(["assemble","projectVersion","prepareVersion"].includes(e))throw new t("EVENTO_INTERNO");const r=e==="publisher"?require("../../../core/runtime/scripts/release-trigger-policy").publishProduct(c,s):f(e,{asset:o,version:s});process.stdout.write(`${JSON.stringify(r)}
`)}catch(r){process.stderr.write(`${r.message}
`),process.exitCode=r instanceof t?2:1}}module.exports={CORE_HOOK_PATH:l,EVENTS:p,HOOK_PATH:a,runReleaseHook:f};
