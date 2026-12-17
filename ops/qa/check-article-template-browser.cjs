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
    page.setDefaultTimeout(18000);
    const frame = page.frameLocator("iframe").first();
    const doc = async path => {
      const response = await fetch("http://127.0.0.1:3411/api/v1/public/document?" + new URLSearchParams({path}));
      assert.ok(response.ok);
      return response.json();
    };
    const article = await doc("/recursos/registrar-marca-colombia");
    page.on("dialog", dialog => dialog.accept());
    for (const width of [1220, 390]) {
      await page.setViewportSize({width, height:760});
      await page.goto(admin + "/borradores/" + article.id);
      await frame.locator("h1[contenteditable]").waitFor();
      assert.equal(await frame.locator("header,footer").count(), 0);
      assert.equal(await frame.locator(".article-grid .article-card").count(), 3);
      assert.equal(await frame.locator(".article-grid [contenteditable]").count(), 0);
      await frame.locator("h1").fill("Título de prueba");
      await page.getByRole("button", {name:"Guardar borrador", exact:true}).and(page.locator(":enabled")).waitFor();
      await frame.locator(".cms-article-cover-wrap").click();
      const close = page.getByLabel("Cerrar selector de imagen");
      await close.waitFor();
      await page.keyboard.press("Escape");
      await close.waitFor({state:"hidden"});
      assert.equal(await page.getByText("Contenido",{exact:true}).count(),0);
      const body=page.locator(".inline-article-body .tiptap");
      await body.waitFor();
      assert.doesNotMatch(await body.innerText(),/AutorIA Blog|Sobre Henry Bustos|Leer artículo|Contactar al equipo/);
      await body.locator("p").first().click();
      await page.keyboard.type("Prueba inline");
      assert.match(await body.innerText(),/Prueba inline/);
      const slot=frame.locator("#article-writing-space");
      await page.waitForTimeout(300);
      const space=await slot.boundingBox(),rect=await page.locator(".inline-article-body").boundingBox();
      assert.ok(space && rect && ["x","y","width","height"].every(k=>Math.abs(space[k]-rect[k])<2),JSON.stringify({space,rect}));
      await page.getByLabel("Mostrar barra de herramientas").click();
      await page.getByRole("button",{name:"Insertar imagen",exact:true}).first().click();
      await page.locator('[role="dialog"] li button[aria-pressed]').first().click();
      await page.getByText("Usar esta imagen",{exact:true}).click();
      await page.getByLabel("Ocultar barra de herramientas").click();
      await page.locator(".tiptap").first().waitFor();
      const image = page.locator("img[data-drag-handle]").first();
      await image.waitFor();
      {
        await image.click();
        const done = page.getByRole("button", {name:"Listo", exact:true}).first();
        await done.waitFor();
        for (const offset of [0,160]) {
          await page.locator("main").evaluate((el,y) => el.scrollTop+=y, offset);
          const rect = await image.boundingBox(), btn = await done.boundingBox();
          assert.ok(rect && btn && btn.x>=rect.x && btn.y>=rect.y &&
            btn.x+btn.width<=rect.x+rect.width && btn.y+btn.height<=rect.y+rect.height);
        }
      }
      console.log("Plantilla verificada a",width,"px");
    }
    await page.setViewportSize({width:1440,height:900});
    await page.goto(admin+"/partes-globales?tab=blog");
    await page.getByText("Ocultar panel",{exact:true}).click();
    await page.locator(".global-controls").waitFor({state:"detached"});
    await page.getByText("Mostrar panel",{exact:true}).click();
    await page.locator(".global-controls").waitFor();
    const home = await doc("/"), en = await doc("/en");
    await page.goto(admin+"/borradores/"+home.id);
    await frame.locator("main[data-cms-revision]").waitFor();
    await page.getByText("Vista previa",{exact:true}).click();
    for(const destination of [en,home]) {
      await frame.locator(".language-switch").first().click();
      await page.waitForURL("**/"+destination.id+"?vista=1");
      await frame.locator("main[data-cms-revision]").waitFor();
      await page.getByText("Volver a editar",{exact:true}).waitFor();
    }
    console.log("Panel global e idiomas verificados");
  } finally {
    await browser.close();
  }
}
main().catch(error=>{console.error(error.message);process.exitCode=1});
