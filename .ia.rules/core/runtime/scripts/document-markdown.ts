// Autor: JeanCarloEM.com
// Site do Autor: https://jeancarloem.com
// Repositorio: https://github.com/jcempro/agents.md
// Licenca: Mozilla Public License 2.0
// Site da Licenca: https://www.mozilla.org/MPL/2.0/
// Resumo da Licenca: uso, copia, modificacao e distribuicao permitidos conforme os termos da MPL-2.0.
// Disclaimer: fornecido AS IS, sem garantias de qualquer tipo.

const MarkdownIt = require("markdown-it");
const markdown = new MarkdownIt({ html: false });

/** Aceita somente nomes portáveis relativos à raiz documental. */
function relativeName(name) {
  if (typeof name !== "string" || !name || /[\\:\x00-\x1f]/u.test(name) ||
      name.split("/").some(part => !part || [".", "..", ".git"].includes(part))) {
    throw new Error("CAMINHO_DOCUMENTAL_INVALIDO:" + name);
  }
  return name;
}

/** Resolve referências Markdown locais a partir da página, inclusive fragmentos e títulos codificados. */
function localLink(file, href) {
  if (/^(?:[a-z][\w+.-]*:|\/\/)/iu.test(href)) return null;
  const url = new URL(href, "https://document.invalid/" + file.split("/").map(encodeURIComponent).join("/"));
  return { name: decodeURIComponent(url.pathname.slice(1)).replace(/\/$/u, ""), fragment: decodeURIComponent(url.hash.slice(1)) };
}

/** Analisa Markdown real; ignora referências em código e gera os mesmos IDs usados no HTML. */
function documentPage(source, rewrite = null) {
  const env = {};
  const tokens = markdown.parse(source, env);
  const anchors = new Set();
  const links = [];
  for (const [index, token] of tokens.entries()) {
    if (token.type === "heading_open") {
      const title = tokens[index + 1].children.map(child => child.content).join("");
      const base = title.toLowerCase().replace(/[^\p{L}\p{N}\p{M}\s_-]/gu, "").replace(/\s/gu, "-");
      let id = base;
      for (let suffix = 1; anchors.has(id); suffix++) id = base + "-" + suffix;
      anchors.add(id);
      token.attrSet("id", id);
    }
    let disabledLink = false;
    for (const child of token.children || []) {
      if (child.type === "link_close" && disabledLink) {
        child.tag = "span";
        disabledLink = false;
      }
      const attr = child.type === "link_open" ? "href" : child.type === "image" ? "src" : "";
      if (!attr) continue;
      const href = child.attrGet(attr);
      links.push({ href, image: attr === "src", alt: child.content });
      if (rewrite) {
        const destination = rewrite(href, attr);
        if (destination !== null) child.attrSet(attr, destination);
        else if (attr === "href") {
          child.tag = "span";
          child.attrs = [];
          disabledLink = true;
        } else {
          child.type = "text";
          child.content = child.content || "";
        }
      }
    }
  }
  return { anchors, links, html: markdown.renderer.render(tokens, markdown.options, env) };
}

/** Compartilha descoberta e integridade do RCF entre árvore de trabalho e revisão publicada. */
function inspectRcf(view, options = {}) {
  const entry = relativeName(options.entry || "RCF.md");
  const directory = relativeName(options.directory || "_RCF");
  if ((entry !== "RCF.md" || directory !== "_RCF") && !options.reason?.trim()) throw new Error("RCF_EXCECAO_SEM_JUSTIFICATIVA");
  if (!view.exists(entry)) throw new Error("RCF_ENTRADA_AUSENTE:" + entry);
  const modules = view.list(directory).filter(name => /\.md$/iu.test(name)).sort();
  if (directory === "_RCF" && view.exists(".RCF") && !view.exists(directory)) throw new Error("RCF_EXCECAO_SEM_JUSTIFICATIVA:.RCF");
  if (!modules.length && !view.exists(directory) && !options.directory) return { entry, files: [entry], modular: false };
  if (!modules.length) throw new Error("RCF_DIRETORIO_VAZIO:" + directory);
  const files = [entry, ...modules];
  const pages = new Map();
  const indexed = new Set();
  for (const file of files) pages.set(file, documentPage(view.read(file).toString("utf8")));
  for (const [file, page] of pages) {
    for (const link of page.links) {
      const target = localLink(file, link.href);
      if (!target) continue;
      if (!view.exists(target.name)) throw new Error("RCF_LINK_QUEBRADO:" + file + " -> " + link.href);
      if (file === entry) indexed.add(target.name);
      if (target.fragment && /\.md$/iu.test(target.name)) {
        const destination = pages.get(target.name) || documentPage(view.read(target.name).toString("utf8"));
        if (!destination.anchors.has(target.fragment)) throw new Error("RCF_ANCORA_AUSENTE:" + link.href);
      }
    }
  }
  for (const module of modules) if (!indexed.has(module)) throw new Error("RCF_MODULO_ORFAO:" + module);
  return { entry, files, modular: true };
}

module.exports = { documentPage, inspectRcf, localLink, relativeName };
