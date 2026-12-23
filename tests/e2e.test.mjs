// Pruebas en navegador sobre dist/. Necesita Playwright instalado en el entorno;
// si no está, se omiten (no es dependencia del proyecto).
import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, join, normalize } from 'node:path';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
let chromium;
try { ({ chromium } = require('playwright')); } catch { chromium = null; }
const skip = chromium ? false : 'Playwright no disponible';

const root = new URL('../dist/', import.meta.url).pathname;
const types = { '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.webp': 'image/webp', '.jpg': 'image/jpeg', '.xml': 'application/xml' };
let server, base, browser;

before(async () => {
  if (skip) return;
  server = createServer(async (req, res) => {
    let p = normalize(decodeURIComponent(new URL(req.url, 'http://x').pathname));
    let file = join(root, p);
    try { if ((await stat(file)).isDirectory()) file = join(file, 'index.html'); }
    catch { file = join(root, '404.html'); res.statusCode = 404; }
    try { res.setHeader('content-type', types[extname(file)] ?? 'application/octet-stream'); res.end(await readFile(file)); }
    catch { res.statusCode = 404; res.end('404'); }
  });
  await new Promise((r) => server.listen(0, r));
  base = `http://127.0.0.1:${server.address().port}`;
  browser = await chromium.launch();
});
after(async () => { await browser?.close(); server?.close(); });

// Bloquea terceros para que la prueba no dependa de la red.
async function page(opts = {}) {
  const ctx = await browser.newContext(opts);
  await ctx.route(/^https?:\/\/(?!127\.0\.0\.1)/, (r) => r.abort());
  return ctx.newPage();
}

test('#2 sin privacidad no navega y avisa; con privacidad abre Lystos', { skip }, async () => {
  const p = await page({ viewport: { width: 375, height: 812 } });
  await p.goto(base + '/');
  const btn = p.locator('#valoracion button[type="submit"]');
  await btn.scrollIntoViewIfNeeded();
  assert.equal(await btn.isEnabled(), true);
  const popups = [];
  p.context().on('page', (np) => popups.push(np));
  await btn.click();
  await p.waitForTimeout(300);
  assert.equal(popups.length, 0, 'no debe abrir Lystos sin aceptar la privacidad');
  const invalid = await p.locator('#valoracion input[required]').evaluate((el) => !el.checkValidity());
  assert.equal(invalid, true);
  assert.equal(await p.locator('#privacy-error').isVisible(), true, 'debe verse el aviso en español');
  assert.equal(await p.evaluate(() => document.activeElement?.id), 'privacy-consent');
  await p.locator('#valoracion input[required]').check();
  // La red de terceros está bloqueada: se comprueba la petición que sale hacia Lystos.
  const [popup, req] = await Promise.all([
    p.context().waitForEvent('page'),
    p.context().waitForEvent('request', (r) => r.url().includes('lystos.com')),
    btn.click(),
  ]);
  assert.ok(popup, 'debe abrir Lystos en una pestaña nueva');
  assert.match(req.url(), /^https:\/\/valuation\.lystos\.com\/\?clientId=2f57af09-10e9-47ce-a505-281fa60511e3$/);
  await p.context().close();
});

test('#6 etiquetas del pie con contraste ≥ 4,5:1', { skip }, async () => {
  const p = await page();
  await p.goto(base + '/');
  const ratio = await p.locator('.footer-contact-label').first().evaluate((el) => {
    const rgb = (s) => s.match(/\d+(\.\d+)?/g).slice(0, 3).map(Number);
    const lum = ([r, g, b]) => { const f = (c) => { c /= 255; return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4; };
      return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
    let bgEl = el; let bg = 'rgba(0, 0, 0, 0)';
    while (bgEl && /rgba\(0, 0, 0, 0\)|transparent/.test(bg)) { bg = getComputedStyle(bgEl).backgroundColor; bgEl = bgEl.parentElement; }
    const a = lum(rgb(getComputedStyle(el).color)), b = lum(rgb(bg));
    return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
  });
  assert.ok(ratio >= 4.5, `contraste ${ratio.toFixed(2)}:1`);
  await p.context().close();
});

test('#8 a 375×812 el titular y los dos botones caben en la primera pantalla', { skip }, async () => {
  const p = await page({ viewport: { width: 375, height: 812 } });
  await p.goto(base + '/');
  await p.waitForTimeout(1500); // animaciones de entrada
  for (const sel of ['.hero-headline', '.hero-actions a[href="#inversores"]', '.hero-actions a[href="#valoracion"]']) {
    const box = await p.locator(sel).boundingBox();
    assert.ok(box && box.y + box.height <= 812, `${sel} termina en ${box && Math.round(box.y + box.height)} px`);
  }
  await p.context().close();
});

test('#9 sin JavaScript todas las secciones se ven', { skip }, async () => {
  const p = await page({ javaScriptEnabled: false });
  await p.goto(base + '/');
  const hidden = await p.$$eval('h2, .reveal', (els) => els.filter((e) => getComputedStyle(e).opacity === '0').length);
  assert.equal(hidden, 0);
  await p.context().close();
});

test('#11 la tarjeta destacada del blog no deja hueco vacío a 1440', { skip }, async () => {
  const p = await page({ viewport: { width: 1440, height: 900 } });
  await p.goto(base + '/');
  const { card, content } = await p.locator('.blog-card--feat').evaluate((el) => {
    // Altura real del texto de cada bloque (el extracto crece con flex y ocultaría el hueco).
    const kids = [...el.children].reduce((s, c) => {
      const r = document.createRange(); r.selectNodeContents(c);
      const cs = getComputedStyle(c);
      return s + r.getBoundingClientRect().height + parseFloat(cs.paddingTop) + parseFloat(cs.paddingBottom);
    }, 0);
    return { card: el.getBoundingClientRect().height, content: kids };
  });
  assert.ok(card - content < 120, `hueco de ${Math.round(card - content)} px (tarjeta ${Math.round(card)} px)`);
  await p.context().close();
});

test('webs-para-asesores: sin scroll horizontal a 375, 768 y 1440', { skip }, async () => {
  for (const width of [375, 768, 1440]) {
    const p = await page({ viewport: { width, height: 900 } });
    await p.goto(`${base}/webs-para-asesores/`);
    const over = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    assert.ok(over <= 0, `a ${width}px sobra ${over}px de ancho`);
    await p.context().close();
  }
});

test('webs-para-asesores: el formulario se recorre con teclado y exige privacidad', { skip }, async () => {
  const p = await page({ viewport: { width: 375, height: 812 } });
  await p.goto(`${base}/webs-para-asesores/`);
  await p.click('a[href="#hablamos"]');
  await p.focus('#wa-nombre');
  const order = [];
  for (let i = 0; i < 8; i++) {
    order.push(await p.evaluate(() => document.activeElement.id || document.activeElement.textContent.trim()));
    await p.keyboard.press('Tab');
  }
  for (const id of ['wa-nombre', 'wa-email', 'wa-tipo', 'wa-web', 'wa-mensaje', 'wa-privacidad']) {
    assert.ok(order.includes(id), `#${id} no recibe foco con Tab: ${order.join(', ')}`);
  }
  await p.fill('#wa-nombre', 'Prueba');
  await p.fill('#wa-email', 'prueba@example.com');
  const valid = await p.evaluate(() => document.querySelector('form[name="webs-asesores"]').checkValidity());
  assert.equal(valid, false, 'sin privacidad el formulario no es válido');
  await p.check('#wa-privacidad');
  assert.equal(await p.evaluate(() => document.querySelector('form[name="webs-asesores"]').checkValidity()), true);
  await p.context().close();
});

test('menú: cada enlace cabe en una línea y "Para asesores y oficinas" se ve en todos los anchos', { skip }, async () => {
  for (const width of [375, 768, 900, 1024, 1180, 1280, 1440]) {
    const p = await page({ viewport: { width, height: 900 } });
    await p.goto(`${base}/`);
    const burger = await p.isVisible('.nav-toggle');
    if (burger) { await p.click('.nav-toggle'); await p.waitForTimeout(500); }
    const r = await p.evaluate(() => {
      const nav = document.querySelector('nav.site-nav');
      // Líneas de texto distintas que ocupa un enlace (por su coordenada vertical).
      const lines = (el) => { const rg = document.createRange(); rg.selectNodeContents(el);
        return new Set([...rg.getClientRects()].map((c) => Math.round(c.top))).size; };
      const items = [...nav.querySelectorAll('.nav-link, .nav-cta')];
      const link = nav.querySelector('a.nav-link[href="/webs-para-asesores"]');
      const box = link?.getBoundingClientRect();
      const brand = nav.querySelector('.nav-brand').getBoundingClientRect();
      // El texto no debe invadir el margen interior del menú (lateral o barra).
      const panel = nav.querySelector('.nav-actions');
      const limit = panel.getBoundingClientRect().right - parseFloat(getComputedStyle(panel).paddingRight);
      const rg = document.createRange(); if (link) rg.selectNodeContents(link);
      const textRight = link ? Math.max(...[...rg.getClientRects()].map((c) => c.right)) : Infinity;
      return { found: !!link, visible: !!box && box.width > 0 && box.left >= 0 && box.right <= innerWidth,
        inside: textRight <= limit + 0.5, textRight, limit,
        wrapped: items.filter((el) => lines(el) > 1).map((el) => el.textContent.trim()),
        gap: items[0].getBoundingClientRect().left - brand.right };
    });
    assert.ok(r.found, `a ${width}px no hay enlace en el menú`);
    assert.ok(r.visible, `a ${width}px el enlace no se ve`);
    assert.ok(r.inside, `a ${width}px el texto se sale del menú (${Math.round(r.textRight)} > ${Math.round(r.limit)})`);
    assert.deepEqual(r.wrapped, [], `a ${width}px se parten en dos líneas: ${r.wrapped.join(', ')}`);
    if (!burger) assert.ok(r.gap >= 24, `a ${width}px el menú se pega a la marca (${Math.round(r.gap)} px)`);
    await p.context().close();
  }
});

test('blog: la lista de artículos se ve al entrar, en móvil, tableta y escritorio', { skip }, async () => {
  for (const viewport of [{ width: 375, height: 812 }, { width: 768, height: 1024 }, { width: 1440, height: 900 }]) {
    const p = await page({ viewport });
    await p.goto(base + '/blog/');
    await p.waitForTimeout(1200);
    const visible = await p.locator('.blog-card').first().evaluate((el) => {
      for (let n = el; n; n = n.parentElement) if (Number(getComputedStyle(n).opacity) < 1) return false;
      return true;
    });
    assert.equal(visible, true, `la primera tarjeta es invisible a ${viewport.width} px`);
    await p.context().close();
  }
});

test('blog y recursos: el contenido no toca el borde de la pantalla ni queda bajo el menú', { skip }, async () => {
  for (const ruta of ['/blog/', '/recursos/']) {
    for (const width of [375, 768]) {
      const p = await page({ viewport: { width, height: 812 } });
      await p.goto(base + ruta);
      const m = await p.evaluate(() => {
        const cajas = [...document.querySelectorAll('main .section-inner')].map((el) => {
          const s = getComputedStyle(el);
          const r = el.getBoundingClientRect();
          return { izq: r.left + parseFloat(s.paddingLeft), der: innerWidth - r.right + parseFloat(s.paddingRight) };
        });
        return {
          margen: Math.min(...cajas.flatMap((c) => [c.izq, c.der])),
          etiqueta: document.querySelector('main .section-tag').getBoundingClientRect().top,
          menu: document.querySelector('nav.site-nav').getBoundingClientRect().bottom,
        };
      });
      assert.ok(m.margen >= 20, `${ruta} a ${width} px: margen lateral de ${m.margen} px`);
      assert.ok(m.etiqueta >= m.menu + 8, `${ruta} a ${width} px: la etiqueta (${m.etiqueta}) queda bajo el menú (${m.menu})`);
      await p.context().close();
    }
  }
});

test('blog: la página tiene un H1', { skip }, async () => {
  const p = await page();
  await p.goto(base + '/blog/');
  assert.equal(await p.locator('h1').count(), 1);
  await p.context().close();
});
