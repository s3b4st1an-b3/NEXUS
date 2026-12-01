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
test("the mascot follows the pointer without intercepting clicks and respects reduced motion", async ({
  page,
}) => {
  await page.goto("/");
  const mascot = page.locator("[data-nexus-mascot]");
  await expect(mascot).toBeVisible();
  await expect(mascot).toHaveCSS("pointer-events", "none");
  const start = await mascot.evaluate(
    (element) => element.getBoundingClientRect().x,
  );
  await page.mouse.move(600, 350, { steps: 8 });
  await expect
    .poll(() => mascot.evaluate((element) => element.getBoundingClientRect().x))
    .toBeGreaterThan(start + 5);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(mascot).toBeHidden();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/cuenta/");
  await expect(mascot).toBeVisible();
  await page.getByRole("checkbox", { name: /mascota/ }).uncheck();
  await expect(mascot).toHaveCount(0);
  await page.goto("/");
  await expect(mascot).toHaveCount(0);
});

test("Spotlight follows the welcome and connects its selection to the cart", async ({
  page,
}) => {
  test.setTimeout(65_000);
  await page.goto("/");
  await expect(page.locator("video")).toHaveCount(0);
  const spot = page.getByRole("region", { name: "MUNDOS DESTACADOS." });
  expect(
    await spot.evaluate((section) => section.previousElementSibling?.id),
  ).toBe("inicio");
  await expect(
    spot.getByRole("heading", { name: "Cyberpunk 2077" }),
  ).toBeVisible();
  await expect(spot.getByRole("button", { name: /^Mostrar / })).toHaveCount(12);
  await spot.getByRole("button", { name: "Videojuego siguiente" }).click();
  await expect(spot.getByRole("heading", { name: "Elden Ring" })).toBeVisible();
  await page.keyboard.press("ArrowLeft");
  await expect(
    spot.getByRole("heading", { name: "Cyberpunk 2077" }),
  ).toBeVisible();
  await expect(
    spot.getByRole("button", { name: /Ampliar captura/ }),
  ).toHaveCount(3);
  await spot.getByRole("button", { name: "Favorito: Cyberpunk 2077" }).click();
  await expect(
    spot.getByRole("button", { name: "Favorito: Cyberpunk 2077" }),
  ).toHaveAttribute("aria-pressed", "true");
  await spot
    .getByRole("button", { name: "Agregar Cyberpunk 2077 al carrito" })
    .click();
  await expect(
    page.getByRole("dialog").getByText("Cyberpunk 2077"),
  ).toBeVisible();
});

test("Spotlight retains images and controls without WebGL", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.addInitScript(() => {
    const getContext = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      mode: string,
      options?: object,
    ) {
      if (mode.startsWith("webgl")) return null;
      return Reflect.apply(getContext, this, [mode, options]);
    } as typeof getContext;
  });
  await page.goto("/");
  const spot = page.getByRole("region", { name: "MUNDOS DESTACADOS." });
  await spot.getByRole("button", { name: "Mostrar Elden Ring" }).click();
  await expect(spot.getByRole("heading", { name: "Elden Ring" })).toBeVisible();
  await expect(spot.locator("[data-spot-stage] img")).toBeVisible();
  await expect(
    spot.getByRole("button", { name: "Pausar Spotlight" }),
  ).toHaveCount(0);
  await expect(spot.locator("canvas")).toHaveCount(0);
});
test("capture galleries open an in-page viewer with keyboard zoom", async ({
  page,
  context,
}) => {
  test.setTimeout(65_000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of ["/", "/producto/cyberpunk-2077/"]) {
    await page.goto(path);
    const thumbnail = page.getByRole("button", {
      name: "Ampliar captura 1 de Cyberpunk 2077",
    });
    await thumbnail.click();
    const viewer = page.getByRole("dialog", {
      name: /Cyberpunk 2077.*Captura 1/,
    });
    await expect(
      viewer.getByRole("img", { name: "Captura 1 de Cyberpunk 2077" }),
    ).toBeVisible();
    expect(context.pages()).toHaveLength(1);
    await viewer.getByRole("button", { name: "Aumentar zoom" }).click();
    await expect(viewer.getByText("150%", { exact: true })).toBeVisible();
    const imageArea = viewer.getByRole("region", { name: /Imagen ampliada/ });
    expect(
      await imageArea.evaluate((node) => node.scrollWidth > node.clientWidth),
    ).toBe(true);
    await page.keyboard.press("-");
    await expect(viewer.getByText("100%", { exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(viewer).toBeHidden();
    await expect(thumbnail).toBeFocused();
  }
});

test("the popular games carousel schedules an advance every 1900 milliseconds", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.setTimeout = new Proxy(window.setTimeout, {
      apply(schedule, receiver, args) {
        if (args[1] === 1900) performance.mark("popular-advance");
        return Reflect.apply(schedule, receiver, args);
      },
    });
  });
  await page.goto("/");
  const carousel = page.getByRole("region", { name: /Videojuegos populares/ });
  await carousel.scrollIntoViewIfNeeded();
  await expect
    .poll(() =>
      page.evaluate(
        () => performance.getEntriesByName("popular-advance").length,
      ),
    )
    .toBeGreaterThan(0);
  await expect(carousel.locator(".carousel-controls .caption")).not.toHaveText(
    /^1\s*\//,
    { timeout: 7000 },
  );
});
