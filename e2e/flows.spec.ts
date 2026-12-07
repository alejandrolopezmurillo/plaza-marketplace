import { expect, test, type Page } from "@playwright/test";

async function login(page: Page, who: "admin" | "comprador" | "vendedor") {
  await page.context().clearCookies();
  await page.goto("/ingresar");
  await page.getByLabel("Correo").fill(`${who}@plaza.test`);
  await page.getByLabel("Contraseña").fill("Plaza-demo-2026");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page.getByRole("button", { name: "Salir" })).toBeVisible();
}

const title = "Florero de prueba E2E";

test("cabeceras de seguridad y accesos indebidos", async ({ page }) => {
  const response = await page.goto("/");
  expect(response!.headers()["content-security-policy"]).toContain("frame-ancestors 'none'");
  expect(response!.headers()["x-content-type-options"]).toBe("nosniff");
  for (const path of ["/admin", "/vender", "/carrito"]) {
    await page.goto(path);
    await expect(page).toHaveURL(/\/ingresar/);
  }
  await login(page, "comprador");
  for (const path of ["/admin", "/vender"]) {
    await page.goto(path);
    await expect(page.getByText("Tu cuenta no tiene acceso")).toBeVisible();
  }
});

test("publicar, comprar, vender y moderar", async ({ page }) => {
  const violations: string[] = [];
  page.on("console", (m) => m.text().includes("Content Security Policy") && violations.push(m.text()));

  await login(page, "vendedor");
  await page.goto("/vender/nuevo");
  await page.getByLabel("Título").fill(title);
  await page.getByLabel("Descripción").fill("Florero de cerámica para la prueba");
  await page.getByLabel("Precio (COP)").fill("45000");
  await page.getByLabel("Fotos").setInputFiles({ name: "a.png", mimeType: "image/png", buffer: Buffer.from("iVBORw0KGgoAAAANSUhEUgAAAAIAAAACCAIAAAD91JpzAAAACXBIWXMAAAPoAAAD6AG1e1JrAAAAEklEQVQImWOIsr8QZX+BAUIBACWyBaXL1KtiAAAAAElFTkSuQmCC", "base64") });
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.getByRole("heading", { name: title })).toBeVisible();

  await login(page, "comprador");
  await page.goto("/buscar?q=florero");
  await page.getByRole("link", { name: new RegExp(title) }).click();
  await page.getByRole("button", { name: "Agregar al carrito" }).click();
  await expect(page.getByRole("status")).toContainText("Carrito actualizado");
  await page.goto("/comprar");
  await page.getByLabel("Dirección").fill("Calle 10 # 20-30");
  await page.getByLabel("Ciudad").fill("Medellín");
  await page.getByLabel("Teléfono").fill("3001234567");
  await page.getByRole("button", { name: "Confirmar compra" }).click();
  await expect(page.getByText("¡Compra confirmada!")).toBeVisible();

  await login(page, "vendedor");
  await page.goto("/vender/ventas");
  await page.getByRole("button", { name: "Marcar enviado" }).click();
  await expect(page.getByRole("button", { name: "Marcar entregado" })).toBeVisible();

  await login(page, "admin");
  await page.goto("/admin?ver=publicaciones");
  await page.locator("div", { has: page.getByText(title, { exact: true }) }).last().getByRole("button", { name: "Pausar" }).click();
  await page.goto(`/buscar?q=florero`);
  await expect(page.getByText("No hay productos con esos filtros.")).toBeVisible();
  expect(violations).toEqual([]);
});

test("login no redirige fuera del sitio y limita intentos", async ({ page }) => {
  await page.goto("/ingresar?callbackUrl=https://example.com");
  await page.getByLabel("Correo").fill("comprador@plaza.test");
  await page.getByLabel("Contraseña").fill("Plaza-demo-2026");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page).toHaveURL("http://localhost:3100/");

  await page.context().clearCookies();
  await page.goto("/ingresar");
  for (let i = 0; i < 6; i++) {
    await page.getByLabel("Correo").fill("nadie@plaza.test");
    await page.getByLabel("Contraseña").fill("incorrecta-123");
    await page.getByRole("button", { name: "Ingresar" }).click();
    await expect(page.getByRole("button", { name: "Ingresar" })).toBeEnabled();
  }
  await expect(page.locator("form [role=alert]")).toContainText("Correo o contraseña incorrectos");
});

test("un error no borra el formulario y una foto grande se avisa", async ({ page }) => {
  await login(page, "vendedor");
  await page.goto("/vender/nuevo");
  await page.getByLabel("Título").fill("Mesa de centro");
  await page.getByLabel("Descripción").fill("Mesa de madera para la sala");
  await page.getByLabel("Precio (COP)").fill("50000");
  await page.getByLabel("Precio anterior").fill("40000");
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.locator("form [role=alert]")).toContainText("precio anterior");
  await expect(page.getByLabel("Título")).toHaveValue("Mesa de centro");

  await page.getByLabel("Fotos").setInputFiles({ name: "g.jpg", mimeType: "image/jpeg", buffer: Buffer.alloc(3 * 1024 * 1024) });
  await page.getByRole("button", { name: "Publicar" }).click();
  await expect(page.locator("form [role=alert]")).toContainText("2 MB");
});

test("al ingresar vuelve a la página que se pedía", async ({ page }) => {
  await page.goto("/compras");
  await page.getByLabel("Correo").fill("comprador@plaza.test");
  await page.getByLabel("Contraseña").fill("Plaza-demo-2026");
  await page.getByRole("button", { name: "Ingresar" }).click();
  await expect(page).toHaveURL("http://localhost:3100/compras");
});
