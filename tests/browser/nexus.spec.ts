import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

test("browse, add to favorites, apply coupon and finish a demo order", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    "DESBLOQUEA",
  );
  await page.getByRole("button", { name: "Buscar en NEXUS" }).click();
  await page.getByRole("searchbox").fill("cyberpunk");
  await page
    .getByRole("dialog")
    .getByRole("link", { name: "Cyberpunk 2077" })
    .click();
  await page.getByRole("button", { name: "Favorito: Cyberpunk 2077" }).click();
  await page
    .getByRole("button", { name: "Agregar Cyberpunk 2077 al carrito" })
    .click();
  await page
    .getByRole("dialog", { name: "Tu carrito" })
    .getByRole("link", { name: "Ver carrito" })
    .click();
  await page.getByLabel("Cupón de demostración").fill("NEXUS10");
  await page.getByRole("button", { name: "Aplicar", exact: true }).click();
  await expect(page.getByText("Cupón aplicado.")).toBeVisible();
  await expect(page.getByRole("main").getByText(/80\.910 COP/)).toBeVisible();
  await page.reload();
  await expect(page.getByRole("main").getByText("Cupón NEXUS10")).toBeVisible();
  await page.getByRole("link", { name: "Continuar a NEXUS Pay" }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await expect(
    page.getByText("Escribe un alias", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Usar alias de prueba" }).click();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("radio", { name: "Nequi" }).check();
  await page.getByRole("button", { name: "Continuar", exact: true }).click();
  await page.getByRole("button", { name: "Simular pago" }).click();
  await expect(
    page.getByRole("heading", { name: "Pago aprobado." }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Abrir biblioteca" }).click();
  await expect(
    page.getByRole("heading", { name: "Cyberpunk 2077" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Simular instalación" }).click();
  await expect(
    page.getByText("Cyberpunk 2077: acceso simulado."),
  ).toBeVisible();
  await page.goto("/favoritos/");
  await expect(
    page.getByRole("heading", { name: "Cyberpunk 2077" }),
  ).toBeVisible();
  await page.goto("/cuenta/");
  await expect(page.getByText("Aprobado", { exact: true })).toBeVisible();
  expect(errors).toEqual([]);
});

for (const [status, heading] of [
  ["Rechazado", "Pago rechazado."],
  ["Pendiente", "Pago pendiente."],
  ["Cancelado", "Pago cancelado."],
]) {
  test(`demo order ${status.toLowerCase()} does not deliver content`, async ({
    page,
  }) => {
    await page.goto("/producto/interstellar/");
    await page.getByRole("link", { name: "Comprar ahora" }).click();
    await page.getByRole("button", { name: "Usar alias de prueba" }).click();
    await page.getByRole("button", { name: "Continuar", exact: true }).click();
    await page.getByLabel("Resultado de prueba").selectOption(status);
    await page.getByRole("button", { name: "Continuar", exact: true }).click();
    await page.getByRole("button", { name: "Simular pago" }).click();
    await expect(page.getByRole("heading", { name: heading })).toBeVisible();
    await page.goto("/biblioteca/");
    await expect(page.getByText("Tu biblioteca aún está vacía.")).toBeVisible();
    await page.goto("/carrito/");
    await expect(
      page.getByRole("link", { name: "Interstellar", exact: true }).first(),
    ).toBeVisible();
  });
}

test("catalog combines URL filters and progressive results", async ({
  page,
}) => {
  await page.goto("/videojuegos/");
  await expect(
    page.getByRole("status").filter({ hasText: "40 títulos" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Cargar más títulos" }).click();
  await expect(page.locator(".product-card")).toHaveCount(24);
  await page.getByLabel("Buscar título").fill("elden");
  await expect(page).toHaveURL(/\?q=elden/);
  await expect(page.locator(".product-card")).toHaveCount(1);
  await page.getByLabel("Precio máximo").selectOption("50000");
  await expect(
    page.getByRole("heading", { name: "Sin coincidencias." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Limpiar filtros" }).first().click();
  await expect(page.locator(".product-card")).toHaveCount(12);
});

test("responsive pages and keyboard-operated carousel", async ({ page }) => {
  test.setTimeout(75_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of [320, 375, 390, 768, 1024, 1440, 1920, 2560]) {
    await page.setViewportSize({ width, height: 850 });
    for (const path of ["/", "/videojuegos/", "/producto/cyberpunk-2077/"]) {
      await page.goto(path);
      await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
        `${width}px ${path}`,
      ).toBeLessThanOrEqual(width);
    }
  }
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/");
  await page.getByRole("button", { name: "Abrir menú" }).click();
  await expect(
    page
      .getByRole("dialog", { name: "Menú" })
      .getByRole("link", { name: "Películas" }),
  ).toBeVisible();
  await page.keyboard.press("Escape");
  const featured = page.getByRole("region", { name: "Videojuegos destacados" });
  await featured.getByRole("button", { name: "Diapositiva siguiente" }).focus();
  await page.keyboard.press("ArrowRight");
  await expect(
    featured.getByRole("button", { name: "Ver Red Dead Redemption 2" }),
  ).toHaveAttribute("aria-pressed", "true");
});

test("automated accessibility checks of home, catalog, product and account", async ({
  page,
}) => {
  test.setTimeout(75_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of [
    "/",
    "/peliculas/",
    "/producto/cyberpunk-2077/",
    "/cuenta/",
  ]) {
    await page.goto(path);
    const result = await new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"])
      .analyze();
    expect(
      result.violations.map(({ id, nodes }) => ({
        id,
        targets: nodes.map((node) => node.target),
      })),
      path,
    ).toEqual([]);
  }
});
test("the arcade finale is below the footer and scrubs forward and backward", async ({
  page,
}) => {
  test.setTimeout(60_000);
  for (const viewport of [
    { width: 1440, height: 900 },
    { width: 390, height: 844 },
  ]) {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await expect(page.locator("#nexus img")).toHaveAttribute(
      "src",
      "/images/branding/arcade-neon.webp",
    );
    const finale = page.getByRole("region", { name: /última\s*partida/i });
    const afterFooter = await finale.evaluate(
      (section) =>
        document.querySelector("footer")?.nextElementSibling === section,
    );
    expect(afterFooter).toBe(true);
    const chapter = finale.locator("[data-scrub]");
    const video = finale.locator("video");
    await chapter.evaluate((section) =>
      window.scrollTo(0, section.getBoundingClientRect().top + window.scrollY),
    );
    await expect
      .poll(() =>
        video.evaluate((element) => (element as HTMLVideoElement).readyState),
      )
      .toBeGreaterThanOrEqual(1);

    const seek = (progress: number) =>
      chapter.evaluate((section, fraction) => {
        const top = section.getBoundingClientRect().top + window.scrollY;
        const travel = section.scrollHeight - window.innerHeight;
        window.scrollTo(0, top + travel * fraction);
      }, progress);
    const readProgress = () =>
      video.evaluate((element) => {
        const media = element as HTMLVideoElement;
        return media.currentTime / media.duration;
      });
    await seek(0.78);
    await expect.poll(readProgress).toBeGreaterThan(0.7);
    await seek(0.23);
    await expect.poll(readProgress).toBeLessThan(0.3);
    await expect.poll(readProgress).toBeGreaterThan(0.15);
    expect(
      await video.evaluate((element) => (element as HTMLVideoElement).paused),
    ).toBe(true);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(viewport.width);
    await expect(finale.getByRole("img", { name: /Game Over/ })).toBeAttached();
    const frame = await video.boundingBox();
    expect(frame?.width).toBe(viewport.width);
  }
});

test("the mascot walks without intercepting clicks and respects reduced motion", async ({
  page,
}) => {
  await page.goto("/");
  const mascot = page.locator("[data-nexus-mascot]");
  await expect(mascot).toBeVisible();
  await expect(mascot).toHaveCSS("pointer-events", "none");
  const start = await mascot.evaluate(
    (element) => element.getBoundingClientRect().x,
  );
  await expect
    .poll(() => mascot.evaluate((element) => element.getBoundingClientRect().x))
    .toBeGreaterThan(start + 5);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(mascot).toBeHidden();
  const finale = page.getByRole("region", { name: /última\s*partida/i });
  await expect(finale.locator("[data-scrub]")).toHaveAttribute(
    "data-scrub",
    "false",
  );
  await expect(finale.locator("video")).toHaveJSProperty("controls", true);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/cuenta/");
  await expect(mascot).toBeVisible();
  await page.getByRole("checkbox", { name: /mascota/ }).uncheck();
  await expect(mascot).toHaveCount(0);
  await page.goto("/");
  await expect(finale.locator("[data-scrub]")).toHaveAttribute(
    "data-scrub",
    "false",
  );
  await expect(mascot).toHaveCount(0);
});

test("the opening video scrubs before the hero and featured games advance without a click", async ({
  page,
}) => {
  await page.goto("/");
  const intro = page.getByRole("region", { name: "Entrada a NEXUS" });
  const video = intro.locator("video");
  await expect
    .poll(() =>
      video.evaluate((element) => (element as HTMLVideoElement).readyState),
    )
    .toBeGreaterThan(0);
  const chapter = intro.locator("[data-scrub]");
  await chapter.evaluate((element) =>
    window.scrollTo(0, (element.scrollHeight - innerHeight) * 0.63),
  );
  await expect
    .poll(() =>
      video.evaluate((element) => {
        const media = element as HTMLVideoElement;
        return media.currentTime / media.duration;
      }),
    )
    .toBeGreaterThan(0.5);
  await expect(
    intro.getByRole("link", { name: "Entrar a NEXUS" }),
  ).toHaveAttribute("href", "#inicio");
  const featured = page.getByRole("region", { name: "Videojuegos destacados" });
  expect(await featured.locator(".carousel-slide").count()).toBe(8);
  await featured.locator(".carousel-viewport").hover();
  const current = featured.locator(".carousel-dots button[aria-pressed=true]");
  const slide = await current.getAttribute("aria-label");
  await expect(current).not.toHaveAttribute("aria-label", slide!, {
    timeout: 6500,
  });
  await expect(page.locator('a[href*="pinterest"]')).toHaveCount(0);
});
