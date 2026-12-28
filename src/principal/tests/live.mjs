/*! NDFASimulator · JeanCarloEM.com · SPDX-License-Identifier: MPL-2.0 · https://www.mozilla.org/MPL/2.0/ · https://github.com/JeanCarloEM/NDFASimulator · RCF principal P1–P27 */
import { chromium } from "playwright-core";
import assert from "node:assert/strict";
import sharp from "sharp";
const origin = "https://ndfasimulator.jcem.pro/";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  const errors = [];
  page.on("pageerror", (error) => errors.push(error.message));
  const response = await page.goto(origin + "?revisao=" + Date.now());
  assert.equal(response.status(), 200);
  await page.waitForSelector("#count", { timeout: 12000 });
  const repo = page.getByRole("link", { name: "Repositório no GitHub" });
  assert.equal(
    await repo.getAttribute("href"),
    "https://github.com/JeanCarloEM/NDFASimulator",
  );
  assert.ok(await repo.locator("svg").isVisible());
  assert.equal(await page.innerText("h1"), "Simulador de autômatos finitos");
  assert.match(await page.innerText(".byline"), /Jean Carlo EM/);
  assert.match(await page.innerText(".byline"), /MPL-2.0/);
  await page.locator("#credits").tap();
  await page.getByRole("dialog", { name: "Créditos e licenças" }).waitFor();
  const url = await page
    .locator('#licenses a[href*="avisos.txt"]')
    .evaluate((a) => a.href);
  const notices = await page.request.get(url);
  assert.equal(notices.status(), 200);
  assert.match(notices.headers()["content-type"], /^text\/plain/);
  const text = await notices.text();
  for (const label of [
    "Cytoscape Consortium",
    "Fonticons, Inc.",
    "Manrope",
    "Google LLC",
    "A Beautiful Site",
  ])
    assert.ok(text.includes(label), label);
  await page.keyboard.press("Escape");
  await page.locator(".jump").tap();
  await page.locator("#last").tap();
  assert.match(await page.innerText("#msg"), /aceita/);
  await page.locator("#theme").tap();
  assert.equal(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
    true,
  );
  const data = await page.evaluate(() => ({
    app: JSON.parse(
      document.querySelector('script[type="application/ld+json"]').textContent,
    ),
    icons: Array.from(
      document.querySelectorAll('link[rel$="icon"]'),
      (l) => l.href,
    ),
    alt: document.querySelector('[property="og:image:alt"]').content,
    og: document.querySelector('[property="og:image"]').content,
    canonical: document.querySelector("[rel=canonical]").href,
  }));
  assert.equal(data.canonical, origin);
  assert.ok(data.alt.includes("NDFASimulator"));
  assert.equal(data.app.image.length, 6);
  assert.equal(data.icons.length, 5);
  await Promise.all(
    [...data.icons, ...data.app.image, data.og].map(async (url) => {
      assert.equal(new URL(url).origin, new URL(origin).origin);
      const response = await page.request.get(url);
      assert.equal(response.status(), 200, url);
      assert.match(response.headers()["content-type"], /^image\/png/);
      const { width, height } = await sharp(await response.body()).metadata();
      assert.equal(
        width,
        url === data.og ? 1200 : Number(url.match(/-(\d+)\.png$/)[1]),
      );
      if (!url.includes("assinatura"))
        assert.equal(height, url === data.og ? 630 : width);
    }),
  );
  assert.deepEqual(errors, []);
  await page.click('a[href="principal/marca/manual.html"]');
  await page
    .getByText(/Assinatura/)
    .first()
    .waitFor();
  await page.goto(origin + "legado.html", { waitUntil: "domcontentloaded" });
  assert.equal(
    await page.locator("iframe").getAttribute("src"),
    "legado/index.html",
  );
  console.log(
    "Pages verificado. Apresentação, créditos, avisos, simulação, tema, URL canônica, dados estruturados, 12 imagens, manual e acesso ao legado.",
  );
} finally {
  await browser.close();
}
