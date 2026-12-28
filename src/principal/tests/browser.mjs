/*! NDFASimulator · JeanCarloEM.com · SPDX-License-Identifier: MPL-2.0 · https://www.mozilla.org/MPL/2.0/ · https://github.com/JeanCarloEM/NDFASimulator · RCF principal P1–P27 */
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import http from "node:http";
import { build } from "esbuild";
const root = path.resolve("preview");
let replacement;
const server = http.createServer((req, res) => {
  const pathname = new URL(req.url ?? "/", "http://127.0.0.1").pathname;
  if (replacement && pathname === "/principal/lab.js") {
    res.setHeader("Content-Type", "text/javascript");
    return res.end(replacement);
  }
  const file = path.resolve(
    root,
    "." + (pathname === "/" ? "/index.html" : pathname),
  );
  if (
    !file.startsWith(root + path.sep) ||
    !fs.existsSync(file) ||
    !fs.statSync(file).isFile()
  ) {
    res.writeHead(404);
    return res.end();
  }
  res.setHeader(
    "Content-Type",
    {
      ".html": "text/html; charset=utf-8",
      ".js": "text/javascript",
      ".css": "text/css",
      ".svg": "image/svg+xml",
      ".woff2": "font/woff2",
      ".png": "image/png",
    }[path.extname(file)] || "application/octet-stream",
  );
  fs.createReadStream(file).pipe(res);
});
await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
const base = "http://127.0.0.1:" + server.address().port;
/** Executa o produto real em origem HTTP isolada. */
async function verify() {
  const browser = await chromium.launch({ channel: "chrome" });
  try {
    const page = await browser.newPage({
      viewport: { width: 1240, height: 900 },
      hasTouch: true,
    });
    page.setDefaultTimeout(10000);
    const errors = [];
    page.on("console", (m) => {
      if (m.type() === "error" && !m.text().includes("falha controlada"))
        console.error(m.text().slice(0, 180));
    });
    page.on("pageerror", (e) => {
      console.error(e.message);
      errors.push(e.message);
    });
    const field = (id) => page.locator("#" + id);
    const click = (id) => field(id).click();
    const select = async (n) => {
      await click("browse");
      await page.locator("#options button").nth(n).click();
      if (n !== 9) await field("count").waitFor();
    };
    const preview = async (file) => {
      if (process.env.PREVIEW)
        await page.screenshot({ path: path.join(root, file + ".png") });
    };
    await page.goto(base);
    await field("count").waitFor();
    await page.evaluate(() => document.fonts.ready);
    for (const colorScheme of ["dark", "light", "dark", "light"]) {
      await page.emulateMedia({ colorScheme });
      await page.waitForFunction(
        (dark) => document.body.classList.contains("night") === dark,
        colorScheme === "dark",
        { timeout: 5000 },
      );
    }
    await page.waitForTimeout(250);
    await preview("laboratorio");
    for (const [selector, attr] of [
      ["script[src]", "src"],
      ["link[rel=stylesheet]", "href"],
      ["#licenses a[href*='avisos.txt']", "href"],
    ])
      assert.match(
        await page.locator(selector).getAttribute(attr),
        /\?v=[0-9a-f]{16}$/,
      );
    const repo = page.getByRole("link", { name: "Repositório no GitHub" });
    assert.equal(
      await repo.getAttribute("href"),
      "https://github.com/JeanCarloEM/NDFASimulator",
    );
    assert.ok(await repo.locator("svg").isVisible());
    assert.equal(
      await page.locator("h1").innerText(),
      "Simulador de autômatos finitos",
    );
    assert.match(await page.locator(".byline").innerText(), /Jean Carlo EM/);
    assert.equal(
      await page.locator(".byline [rel=license]").getAttribute("href"),
      "https://www.mozilla.org/MPL/2.0/",
    );
    const before = await field("count").innerText();
    const notices = fs.readFileSync("preview/principal/avisos.txt", "utf8");
    for (const name of [
      "The Cytoscape Consortium",
      "Fonticons, Inc.",
      "Google LLC",
      "A Beautiful Site",
      "The Manrope Project Authors",
      "free-brands-svg-icons",
      "reactive-element",
      "lit-html",
      "lit-element",
    ])
      assert.ok(notices.includes(name), name);
    for (const width of [320, 390, 1240]) {
      await page.setViewportSize({ width, height: 900 });
      const colorScheme = width === 390 ? "dark" : "light";
      await page.emulateMedia({ colorScheme });
      await page.waitForTimeout(350);
      await page.evaluate(() => window.scrollTo(0, 0));
      await preview("produto-" + width);
      if (width < 1091) {
        await page.locator(".jump").tap();
        assert.ok(
          await field("word").evaluate((b) => document.activeElement === b),
        );
      }
      await page.locator(".site-footer").scrollIntoViewIfNeeded();
      await preview("rodape-" + width);
      await page.evaluate(() => window.scrollTo(0, 0));
      await field("credits").press("Enter");
      const dialog = page.getByRole("dialog", { name: "Créditos e licenças" });
      await dialog.waitFor();
      assert.ok(await dialog.evaluate((d) => d.scrollWidth <= d.clientWidth));
      for (const label of [
        "Cytoscape.js",
        "Web Awesome",
        "Font Awesome Free",
        "Manrope",
        "Localize",
        "Lit",
      ])
        assert.ok((await dialog.innerText()).includes(label));
      await preview("creditos-" + width);
      await page.keyboard.press("Escape");
      assert.ok(
        await field("credits").evaluate((b) => document.activeElement === b),
      );
      assert.equal(await field("count").innerText(), before);
    }
    await click("help");
    await page.getByRole("dialog", { name: "Como usar o simulador" }).waitFor();
    await page.keyboard.press("Escape");
    await page.locator(".skip").press("Enter");
    assert.ok(
      await field("laboratorio").evaluate((d) => document.activeElement === d),
    );
    await page.evaluate(() => window.scrollTo(0, 0));

    const night = () =>
      page.evaluate(() => document.body.classList.contains("night"));
    const originalStep = await field("count").innerText();
    assert.equal(
      await field("theme").getAttribute("aria-label"),
      "Ativar tema escuro",
    );
    await field("theme").tap();
    assert.equal(await night(), true);
    assert.equal(
      await field("theme").getAttribute("aria-label"),
      "Ativar tema claro",
    );
    assert.equal(await field("autoTheme").isChecked(), false);
    await field("theme").press("Space");
    assert.equal(await night(), false);
    await field("theme").press("Enter");
    assert.equal(await night(), true);
    await click("autoTheme");
    assert.equal(await night(), false);
    assert.equal(await field("count").innerText(), originalStep);
    await page.evaluate(() => window.scrollTo(0, 0));
    /** Consulta um estado sem alterar o passo corrente. */
    const inspect = async (n) => {
      await field("query").fill(String(n));
      await field("query").press("Enter");
      return field("inspect").innerText();
    };
    await inspect(1);
    assert.equal(
      await page.locator("#inspect button").filter({ hasText: "laço" }).count(),
      2,
    );
    await click("group");
    assert.match(await inspect(1), /q1 → q1 \(laço\) · ler “0” ou “1”/);
    const loop = page.locator("#inspect button").filter({ hasText: "laço" });
    await loop.press("Enter");
    assert.match(await field("inspect").innerText(), /“0” ou “1”/);
    assert.equal(await field("count").innerText(), "Passo 2 de 4");
    await click("center");
    await click("last");
    assert.match(await field("msg").innerText(), /aceita/);
    await page.locator("#examples button").nth(2).tap();
    await page.getByText("Palavra rejeitada", { exact: true }).waitFor();
    await page.evaluate(() => {
      const b = document.querySelector("#run");
      b.click();
      b.click();
    });
    assert.match(await field("msg").innerText(), /Cancelado/);
    await select(5);
    assert.match(await inspect(0), /Δ \(dígito de 0 a 9\)/);
    assert.match(await inspect(3), /ler “,”/);
    await select(6);
    assert.match(await inspect(0), /ω \(letra/);
    await select(4);
    assert.match(await inspect(1), /ε \(sem consumir símbolo\)/);
    assert.equal(await field("group").isVisible(), false);
    assert.match(await field("inspect").innerText(), /q0 → q1/);
    assert.match(await field("inspect").innerText(), /q1 → q0/);
    await select(8);
    await click("next");
    await page.waitForTimeout(300);
    await preview("lacos");
    const step = await field("count").innerText();
    // Reconstrói a lista que o aluno lê e compara com as cinco entradas da tabela.
    for (const arrows of [5, 3, 5]) {
      assert.equal(
        await field("totals").innerText(),
        "5 transições · " + arrows + " setas",
      );
      await inspect(0);
      const links = await page.locator("#inspect button").allTextContents();
      assert.equal(links.length, arrows);
      const expanded = links.flatMap((text) => {
        const [pair, keys] = text.split(" · ");
        return keys
          .replace("ler ", "")
          .split(" ou ")
          .map((key) => pair + " " + key);
      });
      assert.deepEqual(
        expanded.sort(),
        [
          "q0 → q0 (laço) “0”",
          "q0 → q0 (laço) “1”",
          "q0 → q1 “a”",
          "q0 → q1 “b”",
          "q0 → q1 ε (sem consumir símbolo)",
        ].sort(),
      );
      assert.equal(await field("count").innerText(), step);
      await click("center");
      await click("group");
    }
    await select(7);
    await field("query").fill("999");
    await field("query").press("Enter");
    assert.match(await field("inspect").innerText(), /q999 · final/);
    assert.match(await field("inspect").innerText(), /q998 → q999 · ler “a”/);
    assert.ok(await field("common").isVisible());
    await click("center");
    await click("fit");
    await page.waitForTimeout(350);
    await preview("geral");
    await click("local");
    await click("last");
    await click("prev");
    await page.setViewportSize({ width: 390, height: 880 });
    await click("theme");
    assert.equal(await night(), true);
    await page.waitForTimeout(350);
    await preview("celular");
    assert.match(await field("scope").innerText(), /997/);
    await click("history");
    await click("earlier");
    assert.equal(await page.locator("#records button").count(), 10);
    await page.keyboard.press("Escape");
    await click("edit");
    await click("morerows");
    assert.equal(await page.locator("#matrix tbody tr").count(), 20);
    await page.keyboard.press("Escape");
    await click("reset");
    assert.match(await field("count").innerText(), /Passo 0 /);
    await click("expand");
    await page.keyboard.press("Escape");
    await select(4);
    assert.match(await field("msg").innerText(), /q1 sem consumir/);
    await select(3);
    await field("speed").selectOption("600");
    await click("animate");
    await page.waitForFunction(() =>
      document.querySelector("#count").textContent.startsWith("Passo 3"),
    );
    await click("animate");
    assert.equal(
      await field("animate").getAttribute("aria-label"),
      "Reproduzir",
    );
    let count = 0;
    for (let i = 0; i < 10; i++) {
      await select(i);
      if (i === 9) await page.keyboard.press("Escape");
      for (const width of [320, 390, 768, 1280]) {
        await page.setViewportSize({ width, height: 850 });
        for (const mode of ["dark", "light"]) {
          if ((await night()) !== (mode === "dark")) await click("theme");
          assert.equal(await night(), mode === "dark");
          assert.equal(
            await page.evaluate(
              () => document.documentElement.scrollWidth <= innerWidth,
            ),
            true,
            "Refluxo " + [i, width, mode],
          );
          count++;
        }
      }
    }
    await click("edit");
    await field("sigma").fill("🐙<");
    await click("apply");
    await click("add");
    await page.getByLabel("q0 🐙").fill("1,,2");
    await click("check");
    await page.waitForFunction(() =>
      document.getElementById("hint").innerText.includes("Informe índices"),
    );
    await page.getByLabel("q0 🐙").fill("1");
    await page.getByLabel("q1 Final").check();
    await click("check");
    await field("editor").waitFor({ state: "hidden" });
    await field("word").fill("🐙");
    await click("run");
    await page.getByText("Palavra aceita", { exact: true }).waitFor();
    assert.equal(await field("count").innerText(), "Passo 1 de 1");
    await field("word").fill("<");
    await click("run");
    await page.getByText("Palavra rejeitada", { exact: true }).waitFor();
    assert.match(await field("msg").innerText(), /Nenhum caminho/);
    // Substitui a composição inteira. O pacote de teste não pode incluir o motor.
    const fake = await build({
      stdin: {
        resolveDir: process.cwd(),
        contents: `
    import {mount} from './ui/index.tsx'
    let calls=0
    mount({
      version:location.hash==='#v2'?2:1,
      alphabet:()=>[],
      run(){
        calls++
        document.body.dataset.calls=String(calls)
        if(calls===1)return new Promise(resolve=>document.addEventListener('late',()=>resolve({ok:false,code:'initial',position:0}),{once:true}))
        if(calls===2)return Promise.resolve({ok:false,code:'epsilon',position:1})
        return Promise.reject(Error('falha controlada'))
      }
    })
  `,
      },
      bundle: true,
      minify: true,
      write: false,
      metafile: true,
    });
    assert.ok(
      !Object.keys(fake.metafile.inputs).some((p) =>
        /^(core|integration)\//.test(p),
      ),
    );
    replacement = fake.outputFiles[0].contents;
    await page.goto(base + "/#v2");
    await page.reload();
    assert.equal(await field("run").locator("button").isDisabled(), true);
    assert.match(await field("msg").innerText(), /Motor indisponível/);
    await click("edit");
    await field("sigma").fill("01");
    await page.keyboard.press("Escape");
    await page.goto(base);
    await page.reload();
    await click("run");
    assert.match(await field("msg").innerText(), /Cancelado/);
    await click("run");
    await page.evaluate(() => document.dispatchEvent(new Event("late")));
    assert.match(await field("msg").innerText(), /palavra vazia/);
    await click("run");
    assert.match(await field("msg").innerText(), /Não foi possível calcular/);
    assert.deepEqual(errors, []);
    console.log(
      count +
        " combinações sem transbordamento. Temas, execução e navegação OK.",
    );
  } finally {
    await browser.close();
  }
}
verify()
  .catch((e) => {
    console.error(e);
    process.exitCode = 1;
  })
  .finally(() => server.close());
