// Run from the NEXUS checkout with its Playwright dev dependency installed.
// Pass the packaged PWA URL (HTTPS or localhost) as the first argument.
const { chromium } = require("playwright");
const assert = require("node:assert/strict");

const url = process.argv[2] || "http://127.0.0.1:46300/ghost-survivor/";
const channel = process.env.GHOST_BROWSER || "msedge";
const button = (page, name) => page.getByRole("button", { name }).first();

async function launchMenu(page) {
  const start = Date.now();
  await page.goto(url, { waitUntil: "domcontentloaded" });
  const semantics = page.locator("flt-semantics-placeholder");
  await semantics.waitFor({ state: "attached" });
  await semantics.evaluate((el) => el.click());
  await button(page, /JUGAR/i).waitFor();
  return Date.now() - start;
}

async function enterWorld(page, mode) {
  await button(page, /JUGAR/i).click();
  await button(page, mode).click();
  await button(page, /entrar en|comenzar|iniciar/i).click();
  await button(page, /pausa/i).waitFor();
}

async function desktopPlay(page) {
  const client = await page.context().newCDPSession(page);
  await client.send("Performance.enable");
  const entries = [];
  client.on("Tracing.dataCollected", ({ value }) => {
    for (const event of value) {
      if (event.name === "DrawFrame") entries.push(event.ts);
    }
  });
  await client.send("Tracing.start", {
    categories: "disabled-by-default-devtools.timeline.frame",
    transferMode: "ReportEvents",
  });
  const start = Date.now();
  await page.keyboard.down("d");
  await page.waitForTimeout(650);
  await page.keyboard.press("Space");
  await page.keyboard.up("d");
  await page.keyboard.press("q");
  await page.keyboard.press("e");
  await page.keyboard.press("r");
  await page.keyboard.down("ArrowDown");
  await page.waitForTimeout(650);
  await page.keyboard.up("ArrowDown");
  await page.waitForTimeout(5200);
  const durationMs = Date.now() - start;
  const endTrace = new Promise((resolve) => client.once("Tracing.tracingComplete",resolve));
  await client.send("Tracing.end");
  await endTrace;
  const { metrics } = await client.send("Performance.getMetrics");
  const metric = (name) => metrics.find((m) => m.name === name)?.value;
  await client.detach();
  const hud = await page.locator("body").ariaSnapshot();
  assert.match(hud, /oleada|wave|objetivo/i);
  assert.match(hud, /0:0[1-9]|00:0[1-9]|0:[1-9][0-9]/);
  // This is Chromium compositor throughput, independent of the simulation tick.
  const frames = new Set(entries).size;
  return { width: 1040, height: 585, durationMs, compositorFrames: frames,
    compositorFps: frames ? +(1000 * frames / durationMs).toFixed(1) : null,
    jsHeapMiB: +(metric("JSHeapUsedSize") / 1048576).toFixed(1), hud };
}

async function main() {
  const browser = await chromium.launch({ channel, args: ["--enable-unsafe-swiftshader"] });
  try {
    const context = await browser.newContext({ viewport: { width: 1040, height: 585 }, hasTouch: true });
    const page = await context.newPage();
    page.setDefaultTimeout(45000);
    const errors = [];
    page.on("pageerror", (e) => errors.push(String(e.message)));
    const loadMs = await launchMenu(page);
    await enterWorld(page, /entrenamiento/i);
    const rendering = await desktopPlay(page);
    await page.keyboard.press("Escape");
    await button(page, /continuar|reanudar/i).click();
    await button(page, /pausa/i).click();
    await button(page, /volver al menú|salir al menú/i).click();
    const cache = await page.evaluate(async () => {
      await navigator.serviceWorker.ready;
      const name = (await caches.keys()).find((n) => n.startsWith("ghost-"));
      if (!name) throw new Error("Sin caché offline de Ghost Survivor");
      const files = (await (await caches.open(name)).keys()).map((r) => new URL(r.url).pathname);
      return { name, files: files.length, audio: files.filter((p) => p.includes("/audio/")).length,
        engine: files.some((p) => p.endsWith(".wasm")), entry: files.some((p)=>p.endsWith("index.html")) };
    });
    assert.ok(cache.engine && cache.entry && cache.audio > 0, JSON.stringify(cache));
    await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
    await context.setOffline(true);
    const offlineLoadMs = await launchMenu(page);
    await enterWorld(page, /aventura/i);
    await button(page, /dash/i).tap();
    await button(page, /pausa/i).tap();
    await button(page, /continuar|reanudar/i).waitFor();
    await page.setViewportSize({ width: 390, height: 844 });
    assert.match(await page.locator("body").ariaSnapshot({ timeout: 10000 }).then(async (initial)=>{
      if (/gira|horizontal/i.test(initial)) return initial;
      await page.waitForTimeout(500); return page.locator("body").ariaSnapshot();
    }), /gira|horizontal/i);
    assert.deepEqual(errors, []);
    console.log(JSON.stringify({ browser: channel, version: browser.version(), url,
      loadMs, offlineLoadMs, cache, rendering, pauseResume: true, offlineAdventure: true,
      portraitPrompt: true, pageErrors: errors }, null, 2));
  } finally {
    await browser.close();
  }
}

main().catch((err) => { console.error(err); process.exitCode = 1; });
