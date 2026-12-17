const assert = require("node:assert/strict");
const { readFile } = require("node:fs/promises");
const { chromium } = require(process.env.BUSTOS_TEST_PLAYWRIGHT ?? "playwright");

const admin = "http://127.0.0.1:3410";

async function main() {
  const browser = await chromium.launch({ executablePath: process.env.BUSTOS_TEST_CHROMIUM });
  try {
    const context = await browser.newContext({ viewport: { width: 1220, height: 760 } });
    const password = (await readFile("manager/backend/var/local-demo/credencial.txt", "utf8")).trim();
    const login = await context.request.post(admin + "/api/admin/auth/login", {
      headers: { Origin: admin }, data: { email: "admin@bustos.test", password },
    });
    assert.equal(login.status(), 200);
    const page = await context.newPage();
    page.setDefaultTimeout(12000);
    await page.goto(admin + "/partes-globales?tab=header");
    const canvas = page.frameLocator("iframe");
    const home = canvas.locator('.desktop-nav [data-cms-nav-index="0"][data-cms-header-zone="nav-item"]');
    async function clickItem(item, options = {}) {
      await item.scrollIntoViewIfNeeded();
      const box = await item.boundingBox();
      assert.ok(box);
      await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2, options);
    }
    await home.waitFor();
    // Use a direct link for Inicio even when the native menu contains a submenu.
    const menuLink = canvas.locator('.desktop-nav > a[data-cms-header-zone="nav-item"]').first();
    await menuLink.waitFor();
    if (await home.evaluate(el => el.tagName === "BUTTON")) {
      await clickItem(menuLink);
      await page.getByTitle("Mover a la izquierda").click();
      await page.getByLabel("Texto", { exact: true }).fill("Inicio");
      await page.getByLabel("Enlace", { exact: true }).fill("/");
    }
    await canvas.locator('.desktop-nav > a[data-cms-nav-index="0"]').waitFor();
    assert.equal((await home.innerText()).trim(), "Inicio");
    const frame = page.frames().find(f => f.url().includes("/preview/global/"));
    assert.ok(frame);
    const start = frame.url();
    const check = async () => {
      assert.ok(frame.url() === start, "El lienzo salió del borrador");
      assert.equal(context.pages().length, 1);
      assert.equal(await canvas.locator("main[data-cms-revision]").count(), 0);
      assert.equal(await canvas.locator("a[href]").count(), 0);
    };
    await check();
    for (const item of [home, canvas.locator(".header-cta")]) {
      await clickItem(item, { clickCount: 2 });
      const input = canvas.getByLabel("Texto del enlace");
      await input.waitFor();
      await input.press("Escape");
      await check();
    }
    await clickItem(menuLink, { button: "middle" });
    await page.keyboard.down("Control");
    await clickItem(menuLink);
    await page.keyboard.up("Control");
    await check();
    await page.getByText("Vista previa", { exact: true }).click();
    await canvas.locator(".header-cta[href]").waitFor();
    await page.getByText("Volver a editar", { exact: true }).click();
    await canvas.locator(".header-cta:not([href])").waitFor();
    await clickItem(home, { clickCount: 2 });
    await canvas.getByLabel("Texto del enlace").waitFor();
    console.log("Edición sin navegación, vista previa y regreso a edición verificados.");

    for (const tab of ["footer", "formulario", "anuncios", "blog"]) {
      await page.goto(admin + "/partes-globales?tab=" + tab);
      if (tab === "anuncios") await page.getByText("Crear anuncio", { exact: true }).first().click();
      const field = canvas.locator("[data-part-field]:visible").first();
      await field.waitFor();
      await canvas.locator("a[href]").first().waitFor({ state: "detached" });
      await field.dblclick();
      const input = canvas.locator("input[data-cms-bridge-ui]");
      await input.fill("Prueba de edición");
      await input.press("Enter");
      await canvas.getByText("Prueba de edición", { exact: true }).first().waitFor();
      assert.equal(context.pages().length, 1);
      console.log("Edición directa verificada en " + tab);
    }
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error.message.split("token=")[0]); process.exitCode = 1; });
