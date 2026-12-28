/*! NDFASimulator · JeanCarloEM.com · SPDX-License-Identifier: MPL-2.0 · https://www.mozilla.org/MPL/2.0/ · https://github.com/JeanCarloEM/NDFASimulator · RCF principal P1–P27 */
import { faGithub } from "@fortawesome/free-brands-svg-icons";
import cytoscape from "cytoscape";
import "@awesome.me/webawesome/dist/components/button/button.js";
import {
  faBookOpen,
  faTable,
  faLayerGroup,
  faMagnifyingGlass,
  faDiagramProject,
  faExpand,
  faMinus,
  faPlus,
  faCompress,
  faCrosshairs,
  faBackwardStep,
  faForwardStep,
  faChevronRight,
  faChevronLeft,
  faPlay,
  faPause,
  faClockRotateLeft,
  faMoon,
  faSun,
} from "@fortawesome/free-solid-svg-icons";
import { all, samples } from "./models.ts";
import type {
  Provider,
  Result,
  Invalid,
  Step,
  Arc,
} from "../contracts/index.ts";
/** Monta a interface aprovada com um provedor substituível. Não há dependência do motor. */
export function mount(provider?: Provider) {
  const ready = provider?.version === 1;
  const unavailable =
    "Motor indisponível ou incompatível. A edição continua disponível.";

  /** Seleciona controles do documento local. */
  const el = (id: string): any => document.getElementById(id);
  const icons: Record<string, typeof faSun> = {
    github: faGithub,
    moon: faMoon,
    sun: faSun,
    book: faBookOpen,
    table: faTable,
    grid: faLayerGroup,
    search: faMagnifyingGlass,
    near: faDiagramProject,
    expand: faExpand,
    minus: faMinus,
    plus: faPlus,
    fit: faCompress,
    center: faCrosshairs,
    first: faBackwardStep,
    last: faForwardStep,
    prev: faChevronLeft,
    next: faChevronRight,
    play: faPlay,
    pause: faPause,
    history: faClockRotateLeft,
  };
  /** Insere apenas os ícones importados, mantendo o nome acessível do botão. */
  function icon(b: any, key: string) {
    const [w, h, , , path] = icons[key].icon;
    b.querySelector("svg")?.remove();
    b.insertAdjacentHTML(
      "afterbegin",
      '<svg aria-hidden="true" viewBox="0 0 ' +
        w +
        " " +
        h +
        '"><path d="' +
        path +
        '"/></svg>',
    );
  }
  document
    .querySelectorAll("[data-icon]")
    .forEach((b: any) => icon(b, b.dataset.icon));
  /** Cria um botão identificado sem interpretar os dados do campo como HTML. */
  function choice(parent: string, text: string, action: () => void) {
    const b = document.createElement("button");
    b.textContent = text;
    b.onclick = action;
    el(parent).append(b);
    return b;
  }
  const titles = [
    "Começa em 1 e termina em 0",
    "Pares de zeros e uns",
    "Moeda brasileira",
    "E-mail didático",
    "Ciclo sem consumir símbolos",
    "Termina em 01",
    "Binário divisível por 3",
    "Contador de 1.000 estados",
    "Criar do zero",
  ];
  const goals = [
    "Veja como dois caminhos podem continuar ao mesmo tempo.",
    "Conte cada símbolo separadamente. As duas quantidades precisam ser pares.",
    "Observe os grupos de três dígitos e as duas casas decimais.",
    "Explore caminhos alternativos. O modelo não valida endereços reais.",
    "Em ε, a máquina muda de estado sem avançar na palavra.",
    "Compare as duas últimas posições. Um novo 0 pode reiniciar o sufixo.",
    "Cada estado indica o resto da divisão por 3. Aqui, a palavra vazia representa zero.",
    "Cada “a” avança um estado. Só 999 repetições levam ao final q999.",
    "Defina o alfabeto e os destinos na tabela.",
  ];
  titles.push("Laços e setas paralelas");
  goals.push(
    "Em q0, 0 e 1 voltam ao início. Para chegar a q1, leia a ou b, ou siga ε sem ler nada.",
  );
  let grouped = false;
  let result: Extract<Result, { ok: true }> | undefined,
    steps: readonly Step[] = [];
  let outgoing: Arc[][] = [];
  let modified = false;
  /** O símbolo gravado pelo motor já corresponde a um ponto de código. */
  const symbolAt = (i: number) =>
    steps[i]?.symbol === " " ? "espaço" : (steps[i]?.symbol ?? "");
  /** Renderiza entrada arbitrária como texto, inclusive sinais de menor e maior. */
  function escaped(text: string) {
    const node = document.createElement("span");
    node.textContent = text;
    return node.innerHTML;
  }
  const word = el("word"),
    run = el("run"),
    canvas = el("cy"),
    system = matchMedia("(prefers-color-scheme: dark)");
  let model = 0,
    rows: string[][] = [],
    cols: string[] = [],
    finals: number[] = [],
    initial = 0,
    dirty = false,
    trace: string[] = [],
    pos = 0,
    accepted = false;
  let selected = 0,
    local = false,
    cy: any,
    clock = 0,
    pending: AbortController | undefined,
    page = 0,
    logStart = 0;
  /** Rótulos e traços usam os mesmos tokens dos controles. */
  function styles(): any[] {
    const css = getComputedStyle(document.body);
    const c = (s: string) => css.getPropertyValue("--" + s).trim();
    return [
      {
        selector: "node",
        style: {
          "background-color": c("paper"),
          "border-width": 2.5,
          "border-color": c("ink"),
          color: c("ink"),
          width: 62,
          height: 62,
          label: "data(id)",
          "font-size": 17,
          "font-weight": "bold",
          "text-valign": "center",
          "font-family": "Arial",
          "min-zoomed-font-size": 10,
        },
      },
      {
        selector: "node.final",
        style: { "border-style": "double", "border-width": 8 },
      },
      {
        selector: "node.active",
        style: {
          "background-color": c("accent"),
          color: c("paper"),
          "border-color": c("accent"),
          "underlay-color": c("accent"),
          "underlay-padding": 9,
          "underlay-opacity": 0.14,
          "underlay-shape": "ellipse",
        },
      },
      {
        selector: "node.active.final",
        style: {
          "border-color": c("paper"),
          "outline-width": 2,
          "outline-color": c("accent"),
        },
      },
      {
        selector: "node.picked",
        style: {
          "outline-color": c("focus"),
          "outline-width": 4,
          "outline-offset": 6,
        },
      },
      {
        selector: "node.start",
        style: {
          width: 1,
          height: 1,
          label: "",
          "border-width": 0,
          opacity: 0,
        },
      },
      {
        selector: "edge",
        style: {
          width: 2.2,
          "curve-style": "bezier",
          "control-point-step-size": 70,
          "line-color": c("link"),
          "target-arrow-color": c("link"),
          "target-arrow-shape": "triangle",
          "arrow-scale": 1.15,
          label: "data(text)",
          "text-events": "yes",
          "font-family": "Arial",
          "font-size": 16,
          "font-weight": "bold",
          "text-background-color": c("paper"),
          "text-background-opacity": 1,
          "text-background-padding": 4,
          "text-background-shape": "roundrectangle",
          color: c("ink"),
          "min-zoomed-font-size": 0,
          "loop-direction": "-15deg",
          "loop-sweep": "82deg",
        },
      },
      {
        selector: "edge.eps",
        style: { "line-style": "dashed", "line-dash-pattern": [7, 5] },
      },
      {
        selector: "edge.loopTop",
        style: { "loop-direction": "0deg", "loop-sweep": "76deg" },
      },
      {
        selector: "edge.loopBottom",
        style: { "loop-direction": "180deg", "loop-sweep": "76deg" },
      },
      {
        selector: "edge.picked",
        style: {
          "underlay-opacity": 0.18,
          "underlay-color": c("focus"),
          "underlay-padding": 6,
        },
      },

      {
        selector: "edge.used",
        style: {
          "line-color": c("accent"),
          "target-arrow-color": c("accent"),
          width: 4,
          color: c("accent"),
          "text-background-color": c("soft"),
        },
      },
      {
        selector: "edge.detour",
        style: {
          "curve-style": "unbundled-bezier",
          "control-point-distances": [-164],
          "control-point-weights": [0.5],
        },
      },
      {
        selector: "node.overview",
        style: { "background-color": c("link"), "border-width": 0 },
      },
      {
        selector: "edge.overview",
        style: {
          width: 12,
          "min-zoomed-font-size": 10,
          "target-arrow-shape": "none",
        },
      },
      {
        selector: "node.overview.active,node.overview.picked",
        style: {
          "background-color": c("accent"),
          "underlay-color": c("accent"),
          "underlay-padding": 115,
          "underlay-opacity": 0.42,
        },
      },
      { selector: ".muted", style: { display: "none" } },
    ];
  }
  /** Aplica a preferência sem recriar o grafo. O ícone indica o destino da ação. */
  function theme() {
    const dark = mode === "dark" || (mode === "auto" && system.matches);
    document.body.classList.toggle("night", dark);
    const control = el("theme");
    icon(control, dark ? "sun" : "moon");
    control.title = dark ? "Ativar tema claro" : "Ativar tema escuro";
    control.setAttribute("aria-label", control.title);
    el("autoTheme").checked = mode === "auto";
    if (cy) cy.style(styles());
    try {
      localStorage.setItem("ndfa-demo-theme", mode);
    } catch {}
  }
  let mode = "auto";
  try {
    const saved = localStorage.getItem("ndfa-demo-theme");
    if (saved === "light" || saved === "dark") mode = saved;
  } catch {}
  el("theme").onclick = () => {
    mode = document.body.classList.contains("night") ? "light" : "dark";
    theme();
  };
  el("autoTheme").onchange = () => {
    mode = el("autoTheme").checked
      ? "auto"
      : document.body.classList.contains("night")
        ? "dark"
        : "light";
    theme();
  };
  system.addEventListener("change", () => {
    if (mode === "auto") theme();
  });
  theme();
  /** Distribui exemplos em pequenas grades e o contador em faixas alternadas. */
  function coords(i: number) {
    const n = rows.length;
    if (model === 1 && !modified)
      return [
        { x: 0, y: 0 },
        { x: 280, y: 0 },
        { x: 0, y: 170 },
        { x: 280, y: 170 },
      ][i];
    if (model === 3 && !modified)
      return {
        x: [0, 1, 2, 2, 2, 3, 4, 5, 6, 6, 7, 8, 9, 10, 11][i] * 175,
        y: [0, 0, -1, 0, 1, 0, 0, 0, -1, 1, 0, 0, 0, 1, 0][i] * 150,
      };
    if (model === 2 && !modified)
      return { x: [0, 1, 2, 3, 4, 5, 6, 3, 2, 1][i] * 174, y: i > 6 ? 170 : 0 };
    const span = n > 25 ? 50 : 6,
      band = Math.floor(i / span);
    return {
      x: (band % 2 ? span - 1 - (i % span) : i % span) * 175,
      y: band * (n > 25 ? 225 : 160),
    };
  }
  /** Rótulos curtos no grafo e equivalentes verbais na consulta. */
  function condition(key: string, verbose = false) {
    const classes: Record<string, string> = {
      Δ: "dígito de 0 a 9",
      α: "letra de A a Z ou a a z",
      ω: "letra de A a Z, de a a z ou dígito de 0 a 9",
      ε: "sem consumir símbolo",
    };
    if (classes[key]) return verbose ? key + " (" + classes[key] + ")" : key;
    if (key === " ") return "espaço";
    return verbose || [".", ",", "-", "_", "@"].includes(key)
      ? "“" + key + "”"
      : key;
  }
  /** Identifica o par ordenado, o laço e todas as alternativas sem avaliar a entrada. */
  function describe(edge: any) {
    const from = edge.source().id(),
      to = edge.target().id();
    if (edge.id() === "start")
      return "Início em " + to + " · a seta inicial não consome símbolo.";
    const label = edge
      .data("keys")
      .map((s: string) => condition(s, true))
      .join(" ou ");
    return (
      from +
      " → " +
      to +
      (from === to ? " (laço)" : "") +
      " · " +
      (edge.hasClass("eps") ? "" : "ler ") +
      label
    );
  }
  /** Organiza os arcos declarados pelo exemplo. Nunca interpreta texto livre como uma máquina. */
  function graph() {
    cy?.destroy();
    const elements: any[] = [];
    let transitions = 0,
      arrows = 0,
      canGroup = false;
    rows.forEach((r, i) => {
      elements.push({
        data: { id: "q" + i },
        position: coords(i),
        classes: finals.includes(i) ? "final" : "",
      });
      const arcs = new Map<string, string[]>();
      for (const arc of outgoing[i] ?? []) {
        const key = String(arc.to);
        arcs.set(key, [...(arcs.get(key) ?? []), cols[arc.column]]);
      }
      arcs.forEach((symbols, q) => {
        // Só compactar alternativas de consumo deste par ordenado. ε tem arco próprio.
        const consuming = symbols.filter((key) => key !== "ε");
        canGroup ||= consuming.length > 1;
        const groups =
          grouped && consuming.length
            ? [consuming]
            : consuming.map((key) => [key]);
        if (symbols.includes("ε")) groups.push(["ε"]);
        transitions += symbols.length;
        arrows += groups.length;
        groups.forEach((keys, k) => {
          const eps = keys[0] === "ε";
          const detour =
            (!modified && [5, 6].includes(model) && i === 2 && q === "0") ||
            (model === 2 && i === 1 && q === "3") ||
            (modified && Math.abs(i - Number(q)) > 1);
          const text = keys.map((key) => condition(key)).join(" ou ");
          const loop =
            i === Number(q) && groups.length === 2
              ? k
                ? "loopBottom"
                : "loopTop"
              : "";
          elements.push({
            data: {
              id: "e" + i + "_" + q + "_" + k,
              source: "q" + i,
              target: "q" + q,
              text,
              keys,
            },
            classes: [eps ? "eps" : "", detour ? "detour" : "", loop]
              .join(" ")
              .trim(),
          });
        });
      });
    });
    const start = coords(initial);
    elements.push(
      {
        data: { id: "origin" },
        classes: "start",
        position: { x: start.x - 102, y: start.y },
      },
      {
        data: {
          id: "start",
          source: "origin",
          target: "q" + initial,
          text: "Início",
          keys: [],
        },
      },
    );
    cy = cytoscape({
      container: canvas,
      elements,
      style: styles(),
      layout: { name: "preset", fit: false },
      minZoom: 0.015,
      maxZoom: 2.6,
      autoungrabify: true,
      autounselectify: true,
      pixelRatio: Math.min(2, devicePixelRatio),
    });
    let compact = false;
    // Em escala reduzida, reforça os contornos e o estado em estudo.
    cy.on("zoom", () => {
      const distant = cy.zoom() < 0.25;
      if (distant !== compact) {
        compact = distant;
        cy.elements().not(".start").toggleClass("overview", compact);
      }
    });
    cy.on("tap", "node", (ev: any) => {
      if (ev.target.id() !== "origin") inspect(Number(ev.target.id().slice(1)));
    });
    cy.on("tap", "edge", (ev: any) => inspectEdge(ev.target));
    el("common").hidden = model !== 7 || modified;
    el("group").hidden = !canGroup;
    el("group").textContent = grouped ? "Separar setas" : "Agrupar setas";
    el("totals").textContent = canGroup
      ? transitions + " transições · " + arrows + " setas"
      : "";
    el("totals").hidden = !canGroup;
    el("size").textContent =
      rows.length.toLocaleString("pt-BR") +
      (rows.length === 1 ? " estado" : " estados");
    el("kind").textContent = result?.kind ?? "Rascunho";
  }
  /** Apenas a projeção gráfica muda. Preserva a seleção e o quadro corrente. */
  el("group").onclick = () => {
    pause();
    const picked = cy.$("node.picked").length ? selected : null;
    grouped = !grouped;
    graph();
    scope();
    fit();
    if (trace.length) highlight();
    else notice("");
    if (picked !== null) inspect(picked);
  };
  /** Limita a escala para preservar leitura e espaço das ferramentas sobre o mapa. */
  function fit() {
    const nodes = cy.elements(":visible");
    if (!nodes.length) return;
    cy.fit(nodes, cy.width() < 460 ? 10 : 36);
    if (cy.zoom() > 1.24) {
      cy.zoom(1.24);
      cy.center(nodes);
    }
    cy.panBy({ x: 0, y: cy.width() < 460 ? -9 : -14 });
  }
  /** Enquadra um estado sem perder a possibilidade de zoom manual. */
  function focusNode(i: number) {
    const n = cy.$id("q" + i);
    if (!n.length) return;
    if (cy.zoom() < 0.66) cy.zoom(cy.width() < 460 ? 0.78 : 1);
    cy.center(n);
    cy.panBy({ x: 0, y: -12 });
  }
  /** Destaca uma vizinhança visual, independente dos estados ativos. */
  function scope() {
    cy.batch(() => {
      if (local) {
        const around = cy.$id("q" + selected).closedNeighborhood();
        cy.elements().not(".muted").difference(around).addClass("muted");
        around.removeClass("muted");
      } else cy.$(".muted").removeClass("muted");
    });
    el("local").setAttribute("aria-pressed", String(local));
    const hidden = cy.nodes(".muted").not(".start").length;
    el("scope").textContent = local ? "Recorte · " + hidden + " ocultos" : "";
    if (local) fit();
  }
  /** A inspeção pausa o roteiro e preserva a posição, inclusive no mapa distante. */
  function inspectEdge(edge: any) {
    pause();
    cy.$(".picked").removeClass("picked");
    edge.addClass("picked");
    if (cy.zoom() < 0.65) focusNode(Number(edge.target().id().slice(1)));
    notice(describe(edge));
  }
  /** Exibe as ligações da seleção também como texto acessível. */
  function inspect(i: number) {
    pause();
    if (!Number.isInteger(i) || i < 0 || i >= rows.length) {
      notice("Use um número entre 0 e " + (rows.length - 1) + ".");
      return;
    }
    selected = i;
    el("query").value = i;
    cy.$(".picked").removeClass("picked");
    const n = cy.$id("q" + i);
    n.addClass("picked");
    if (local) scope();
    else focusNode(i);
    const links = n.connectedEdges().filter((e: any) => e.id() !== "start");
    notice(
      "q" +
        i +
        (i === initial ? " · inicial" : "") +
        (finals.includes(i) ? " · final" : "") +
        (links.length ? "" : " · Sem ligações exibidas."),
    );
    links.forEach((edge: any) =>
      choice("inspect", describe(edge), () => {
        inspectEdge(edge);
        el("inspect").focus();
      }),
    );
  }
  /** Mensagem de seleção ou busca inválida. */
  function notice(s: string) {
    el("inspect").hidden = !s;
    el("inspect").textContent = s;
  }
  /** Aplica zoom com centro no meio do painel. */
  function zoom(f: number) {
    cy.zoom({
      level: cy.zoom() * f,
      renderedPosition: { x: cy.width() / 2, y: cy.height() / 2 },
    });
  }
  el("find").onsubmit = (e: Event) => {
    e.preventDefault();
    inspect(
      el("query").value.trim() &&
        Array.from<string>(el("query").value.trim()).every(
          (s: string) => s >= "0" && s <= "9",
        )
        ? Number(el("query").value)
        : NaN,
    );
  };
  el("minus").onclick = () => zoom(0.75);
  el("plus").onclick = () => zoom(1.35);
  el("fit").onclick = () => {
    local = false;
    scope();
    fit();
  };
  el("local").onclick = () => {
    local = !local;
    scope();
    if (!local) focusNode(selected);
  };
  el("center").onclick = () => {
    if (trace.length) highlight(true);
    else focusNode(initial);
  };
  canvas.onkeydown = (e: KeyboardEvent) => {
    const moves: Record<string, number[]> = {
      ArrowLeft: [55, 0],
      ArrowRight: [-55, 0],
      ArrowUp: [0, 55],
      ArrowDown: [0, -55],
    };
    const move = moves[e.key];
    if (move) {
      e.preventDefault();
      cy.panBy({ x: move[0], y: move[1] });
    }
    if (e.key === "+" || e.key === "=") zoom(1.35);
    if (e.key === "-") zoom(0.75);
  };
  /** Mantém controles externos fora da ordem de tabulação durante a expansão. */
  function expand() {
    const wide = document.body.classList.toggle("wide");
    document
      .querySelectorAll("header,.intro,aside,footer")
      .forEach((n: any) => (n.inert = wide));
    el("expand").setAttribute("aria-pressed", String(wide));
    el("expand").focus();
  }
  el("expand").onclick = expand;
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && document.body.classList.contains("wide"))
      expand();
  });

  /** Usa a sequência do roteiro para realçar os arcos do passo atual. */
  function highlight(force = false) {
    cy.$(".picked").removeClass("picked");
    notice("");
    const states = trace[pos]?.split(",").filter(Boolean) || [];
    const previous = trace[pos - 1]?.split(",") || [];
    selected = Number(states.at(-1) ?? previous.at(-1) ?? initial);
    el("query").value = "";
    cy.batch(() => {
      cy.$(".active,.used").removeClass("active used");
      for (const i of states) cy.$id("q" + i).addClass("active");
      // O motor identifica a coluna exata inclusive para Δ, α e ω.
      for (const arc of steps[pos]?.used ?? []) {
        cy.$id("q" + arc.from)
          .outgoers("edge")
          .forEach((edge: any) => {
            if (
              edge.target().id() === "q" + arc.to &&
              edge.data("keys").includes(cols[arc.column])
            )
              edge.addClass("used");
          });
      }
    });
    if (local) scope();
    else if (force && states.length > 1) {
      cy.fit(cy.$(".active"), 50);
      if (cy.zoom() > 1.24) {
        cy.zoom(1.24);
        cy.center(cy.$(".active"));
      }
    } else if (force || rows.length > 6) focusNode(selected);
  }
  /** Formata o conjunto de estados sem confundir ∅ e ε. */
  const names = (s: string) =>
    s
      ? s
          .split(",")
          .map((i) => "q" + i)
          .join(", ")
      : "∅";
  /** Cria uma linha clicável de histórico, com índice, símbolo e destinos. */
  function record(target: string, i: number) {
    const b = choice(target, "", () => {
      pause();
      show(i);
      if (target === "records") el("log").close();
    });
    b.innerHTML =
      "<span>" +
      i +
      "</span><b>" +
      (i ? escaped(symbolAt(i)) : "Início") +
      "</b><span>" +
      names(trace[i]) +
      "</span>";
    if (i === pos) b.className = "current";
    b.setAttribute(
      "aria-label",
      "Passo " +
        i +
        " · " +
        (i ? escaped(symbolAt(i)) : "início") +
        " · " +
        names(trace[i]),
    );
  }
  /** Renderiza uma janela de passos e a explicação do movimento observado. */
  function show(i: number) {
    if (!trace.length) return;
    const end = trace.length - 1;
    pos = Math.max(0, Math.min(i, end));
    el("player").hidden = false;
    el("history").hidden = false;
    el("seek").max = end;
    el("seek").value = pos;
    el("seek").disabled = !end;
    el("count").textContent = "Passo " + pos + " de " + end;
    el("prev").disabled = el("reset").disabled = pos === 0;
    el("next").disabled = el("last").disabled = pos === end;
    el("animate").disabled = !end;
    const strip = el("steps"),
      keep = strip.contains(document.activeElement);
    strip.replaceChildren();
    const limit = canvas.clientWidth < 450 ? 6 : 11,
      start = Math.max(
        0,
        Math.min(end - limit + 1, pos - Math.floor(limit / 2)),
      );
    for (let j = start; j <= Math.min(end, start + limit - 1); j++) {
      const b = choice("steps", j ? symbolAt(j) : "→", () => {
        pause();
        show(j);
      });
      b.setAttribute(
        "aria-label",
        "Passo " + j + (j ? " · " + symbolAt(j) : " inicial"),
      );
      b.title = b.getAttribute("aria-label")!;
      if (j === pos) b.setAttribute("aria-current", "step");
      if (j < pos) b.className = "read";
    }
    if (keep)
      strip.querySelector("[aria-current]").focus({ preventScroll: true });
    const now = names(trace[pos]),
      from = pos ? names(trace[pos - 1]) : "q" + initial;
    const added = steps[pos].epsilon.map((q) => "q" + q);
    const explanation = added.length
      ? " Por ε, alcançamos " + added.join(", ") + " sem consumir símbolo."
      : "";
    const caption =
      pos === end
        ? accepted
          ? "Palavra aceita"
          : "Palavra rejeitada"
        : pos
          ? "Lemos “" + symbolAt(pos) + "”"
          : "Antes da leitura";
    const reason =
      pos === end
        ? result?.reason === "outside"
          ? "O símbolo “" + symbolAt(pos) + "” não pertence ao alfabeto."
          : result?.reason === "empty"
            ? "Nenhum caminho continua com “" + symbolAt(pos) + "”."
            : accepted
              ? "A leitura terminou com pelo menos um estado final ativo."
              : "A leitura terminou sem um estado final ativo."
        : !pos
          ? "A seta indica o início. Acompanhe os caminhos possíveis."
          : !modified && model === 6
            ? "O resto da divisão por 3 até aqui é " + trace[pos] + "."
            : !modified && model === 1
              ? [
                  "Ambas as quantidades são pares.",
                  "Há uma quantidade ímpar de uns.",
                  "Há uma quantidade ímpar de zeros.",
                  "Ambas as quantidades são ímpares.",
                ][Number(trace[pos])]
              : (steps[pos].direct.length > 1
                  ? "Há mais de um destino. "
                  : "") +
                (end - pos === 1
                  ? "Falta um símbolo."
                  : "Faltam " + (end - pos) + " símbolos.");
    const flow =
      (pos ? from + " — " + symbolAt(pos) + " → " : "Ativos · ") + now;
    el("summary").textContent =
      flow + " · " + (pos === end ? caption : reason) + explanation;
    el("state").textContent = "Passo " + pos + " de " + end;
    el("msg").innerHTML =
      "<h2>" +
      escaped(caption) +
      "</h2><p>" +
      escaped(reason + explanation) +
      '</p><div class="flow">' +
      escaped(flow) +
      "</div>";
    el("events").replaceChildren();
    for (let j = Math.max(0, pos - 2); j <= pos; j++) record("events", j);
    highlight();
    if (pos === end) pause();
  }
  /** Interrompe o relógio antes de trocar o roteiro ou navegar manualmente. */
  function pause() {
    clearInterval(clock);
    clock = 0;
    icon(el("animate"), "play");
    el("animate").title = "Reproduzir";
    el("animate").setAttribute("aria-label", "Reproduzir");
  }
  /** Reproduz os quadros gravados na velocidade escolhida. */
  function animate() {
    if (clock) {
      pause();
      return;
    }
    if (pos === trace.length - 1) show(0);
    icon(el("animate"), "pause");
    el("animate").title = "Pausar";
    el("animate").setAttribute("aria-label", "Pausar");
    clock = window.setInterval(() => show(pos + 1), Number(el("speed").value));
  }
  el("animate").onclick = animate;
  el("speed").onchange = () => {
    if (clock) {
      pause();
      animate();
    }
  };
  el("seek").oninput = () => {
    pause();
    show(Number(el("seek").value));
  };
  for (const [id, index] of Object.entries({
    reset: (): number => 0,
    prev: () => pos - 1,
    next: () => pos + 1,
    last: () => trace.length - 1,
  }))
    el(id).onclick = () => {
      pause();
      show(index());
    };
  /** Pagina o histórico completo inclusive para palavras longas. */
  function historyPage(start: number) {
    logStart = start;
    el("records").replaceChildren();
    for (let j = start; j < Math.min(trace.length, start + 10); j++)
      record("records", j);
    el("earlier").disabled = !start;
    el("later").disabled = start + 10 >= trace.length;
  }
  el("history").onclick = () => {
    pause();
    historyPage(Math.floor(pos / 10) * 10);
    el("log").showModal();
  };
  el("earlier").onclick = () => historyPage(logStart - 10);
  el("later").onclick = () => historyPage(logStart + 10);
  /** Invalida a reprodução assim que houver rascunho ou entrada alterada. */
  function clearTrace(text: string) {
    pause();
    pending?.abort();
    pending = undefined;
    run.textContent = "Simular";
    trace = [];
    pos = 0;
    el("player").hidden = true;
    el("history").hidden = true;
    el("summary").textContent = text;
    el("msg").textContent = text;
    el("events").replaceChildren();
    el("state").textContent = "Simulação";
    el("hint").textContent = text;
    el("progress").hidden = true;
    cy?.$(".active,.used").removeClass("active used");
  }

  /** Mostra a coordenada do diagnóstico e devolve o foco ao campo que precisa de edição. */
  function diagnose(error: Invalid) {
    const messages = {
      duplicate: "Há uma coluna repetida. Use cada símbolo uma vez.",
      epsilon:
        "Para testar a palavra vazia, deixe a entrada em branco. Não digite ε.",
      unicode: "Símbolo Unicode incompleto.",
      initial: "Selecione o estado inicial.",
      final: "Confira os estados finais.",
      shape: "Aplique o alfabeto antes de simular.",
      destination:
        "Informe índices de 0 a " +
        (rows.length - 1) +
        " separados por vírgula.",
    };
    const where =
      error.position > 0
        ? "Posição " + error.position
        : error.row >= 0
          ? "q" + error.row + " · " + condition(cols[error.column] ?? "")
          : "Alfabeto";
    const text = where + " · " + messages[error.code];
    clearTrace(text);
    if (error.position > 0) {
      word.focus();
      return;
    }
    if (error.row >= 0) page = Math.floor(error.row / 20) * 20;
    if (!el("editor").open) openEditor();
    else table();
    el("hint").textContent = text;
    if (error.row >= 0 && error.column >= 0)
      el("matrix")
        .querySelectorAll("tbody tr")
        [error.row - page]?.cells[error.column + 3]?.firstChild.focus();
    else el("sigma").focus();
  }
  /** Uma execução por vez. Só o controlador ainda vigente pode publicar um resultado. */
  async function play(at = -1, check = false) {
    if (pending) {
      clearTrace("Cancelado. A palavra foi mantida.");
      return;
    }
    if (!provider || !ready) {
      clearTrace(unavailable);
      return;
    }
    if (el("sigma").value !== cols.join("") && !applyColumns()) return;
    clearTrace("Calculando o percurso…");
    const job = new AbortController();
    pending = job;
    run.textContent = "Cancelar";
    el("progress").hidden = false;
    try {
      const out = await provider.run(
        {
          alphabet: cols.join(""),
          rows,
          initial,
          finals,
          word: check ? "" : word.value,
        },
        job.signal,
      );
      if (pending !== job) return;
      pending = undefined;
      run.textContent = "Simular";
      el("progress").hidden = true;
      if (!out.ok) {
        diagnose(out);
        return;
      }
      const redraw = dirty || !result;
      result = out;
      dirty = false;
      if (redraw) {
        outgoing = rows.map(() => []);
        for (const arc of out.arcs) outgoing[arc.from].push(arc);
        graph();
        scope();
        fit();
      }
      if (check) {
        clearTrace("Tabela válida. Selecione Simular para testar a palavra.");
        el("editor").close();
        return;
      }
      steps = out.steps;
      accepted = out.accepted;
      trace = steps.map((step) => step.active.join(","));
      show(at < 0 ? trace.length - 1 : at);
    } catch (error) {
      if (pending === job) {
        clearTrace("Não foi possível calcular. Tente novamente.");
        console.error(error);
      } else if (!job.signal.aborted) throw error;
    }
  }
  run.onclick = () => play();
  word.oninput = () => clearTrace("Selecione Simular para ver o resultado.");
  word.onkeydown = (e: KeyboardEvent) => {
    if (e.key === "Enter" && !pending) play();
  };
  /** Substitui o modelo inteiro. Não misturar tabelas que têm o mesmo alfabeto. */
  function loadModel(id: number) {
    if (modified && !confirm("Descartar as alterações da tabela?")) return;
    clearTrace("Defina as transições.");
    notice("");
    model = id;
    dirty = false;
    modified = false;
    initial = 0;
    page = 0;
    selected = 0;
    local = false;
    grouped = false;
    result = undefined;
    outgoing = [];
    steps = [];
    const [abc, data, ends] = structuredClone(all[id]);
    rows = data.map((row) => row.map(String));
    finals = ends;
    cols = Array.from(abc);
    el("sigma").value = abc;
    el("title").textContent = titles[id];
    el("goal").textContent = goals[id];
    el("examples").replaceChildren();
    el("catalog").close();
    graph();
    local = id === 7;
    scope();
    fit();
    for (const text of samples[id])
      choice(
        "examples",
        text.length > 50 ? text.length + " × a" : text || "ε",
        () => {
          word.value = text;
          clearTrace("");
          play();
        },
      );
    word.value = samples[id][0] ?? "";
    run.disabled = !ready;
    run.setAttribute("aria-disabled", String(!ready));
    if (!ready) clearTrace(unavailable);
    else if (id !== 8) play(id === 0 ? 2 : id === 7 ? 498 : 0);
    else if (!el("editor").open) openEditor();
  }
  for (const id of [5, 6, 1, 0, 4, 2, 3, 7, 9, 8]) {
    const b = choice("options", titles[id], () => loadModel(id));
    const detail = document.createElement("span");
    detail.textContent = goals[id];
    b.append(detail);
  }
  el("browse").onclick = () => {
    pause();
    el("catalog").showModal();
  };
  el("credits").onclick = () => {
    pause();
    el("licenses").showModal();
  };
  el("help").onclick = () => {
    pause();
    el("guide").showModal();
  };
  /** Monta campos com identificação de linha e coluna para navegação assistida. */
  function table() {
    const t = document.createElement("table");
    el("matrix").replaceChildren(t);
    const head = t.createTHead().insertRow();
    for (const name of ["Estado", "Início", "Final", ...cols]) {
      const th = document.createElement("th");
      th.textContent = name === " " ? "espaço" : name;
      head.append(th);
    }
    const body = t.createTBody();
    el("backrows").disabled = !page;
    el("morerows").disabled = page + 20 >= rows.length;
    el("page").textContent =
      page + 1 + "–" + Math.min(rows.length, page + 20) + " de " + rows.length;
    rows.slice(page, page + 20).forEach((r, offset) => {
      const i = page + offset;
      const line = body.insertRow();
      line.insertCell().textContent = "q" + i;
      for (const [j, key] of ["Início", "Final", ...cols].entries()) {
        const field = document.createElement("input");
        field.type = "text";
        field.setAttribute("aria-label", "q" + i + " " + key);
        if (j < 2) {
          field.type = j ? "checkbox" : "radio";
          field.name = j ? "final" : "initial";
          field.checked = j ? finals.includes(i) : initial === i;
        } else field.value = r[j - 2] ?? "";
        field.oninput = () => {
          if (!j) initial = i;
          else if (j === 1)
            finals = field.checked
              ? [...finals, i]
              : finals.filter((n) => n !== i);
          else r[j - 2] = field.value;
          change();
        };
        line.insertCell().append(field);
      }
    });
  }

  /** Uma edição invalida imediatamente os passos anteriores, mas não a palavra. */
  function change() {
    modified = dirty = true;
    clearTrace("Confira a tabela ou volte para simular.");
    el("title").textContent = "Minha máquina";
    el("goal").textContent = "Altere a palavra e compare os percursos.";
    el("examples").replaceChildren();
  }
  function openEditor() {
    pause();
    table();
    el("hint").textContent = ready
      ? "Confira a tabela para atualizar o diagrama."
      : unavailable;
    el("editor").showModal();
  }
  el("editor").onclose = () => {
    if (dirty && !pending) {
      result = undefined;
      outgoing = [];
      local = false;
      graph();
      scope();
      fit();
      notice("Edição pendente. Simule para atualizar as setas.");
    }
  };
  el("edit").onclick = openEditor;
  el("restore").onclick = () => {
    loadModel(model);
    table();
  };
  el("backrows").onclick = () => {
    page -= 20;
    table();
  };
  el("morerows").onclick = () => {
    page += 20;
    table();
  };
  el("check").onclick = () => play(0, true);
  el("add").onclick = () => {
    rows.push(cols.map(() => ""));
    page = Math.floor((rows.length - 1) / 20) * 20;
    change();
    table();
    el("matrix").scrollTop = el("matrix").scrollHeight;
  };
  el("sigma").oninput = () => {
    change();
    el("hint").textContent = "Aplique o alfabeto para atualizar a tabela.";
  };
  /** Preserva por identidade de coluna os destinos que continuam em edição. */
  function applyColumns() {
    if (!ready || !provider) {
      el("hint").textContent = unavailable;
      return false;
    }
    const next = provider.alphabet(el("sigma").value);
    if ("ok" in next) {
      diagnose(next);
      return false;
    }
    if (
      cols.some((key, j) => !next.includes(key) && rows.some((r) => r[j])) &&
      !confirm("Remover as colunas excluídas e seus destinos?")
    )
      return false;
    rows = rows.map((r) => next.map((s) => r[cols.indexOf(s)] ?? ""));
    cols = next;
    change();
    table();
    return true;
  }
  el("apply").onclick = applyColumns;
  document.querySelectorAll(".chips button:not(#apply)").forEach((b) =>
    b.addEventListener("click", () => {
      el("sigma").value += b.textContent;
      applyColumns();
    }),
  );
  loadModel(0);
  let width = 0,
    height = 0;
  new ResizeObserver(() => {
    const w = canvas.clientWidth,
      h = canvas.clientHeight;
    if (w === width && h === height) return;
    width = w;
    height = h;
    cy.resize();
    if (local || rows.length <= 6) fit();
    else focusNode(selected);
    if (trace.length && !cy.$(".picked").length) show(pos);
  }).observe(canvas);
}
