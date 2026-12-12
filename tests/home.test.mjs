// Home pulida (unslop, modo pulido): lo que se quitó no vuelve y la ficha de operación
// solo lleva datos del artículo. Ejecutar después de `npm run build`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../dist/${p}`, import.meta.url), 'utf8');
const index = read('index.html');
const main = index.slice(index.indexOf('<main'), index.indexOf('</main>'));
const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<[^>]+>/g, ' ').replace(/&nbsp;|\s+/g, ' ');
const ARTICULO = '/blog/nadie-te-cuenta-operacion-850000-euros';

const section = (id) => {
  const start = index.indexOf(`id="${id}"`);
  assert.ok(start > -1, `falta la sección #${id}`);
  return index.slice(start, index.indexOf('</section>', start));
};

test('home: sin franja marquee ni N.1 sin fuente', () => {
  assert.doesNotMatch(main, /marquee/);
  assert.doesNotMatch(text(main), /N\.1/);
  assert.doesNotMatch(text(main), /Volumen de transacciones/);
  assert.match(text(main), /3x/);
});

test('home: sin numerales fantasma, marco desplazado ni comillas gigantes', () => {
  assert.doesNotMatch(main, /inv-card-watermark|diff-numeral|hero-photo-frame|review-quote-mark/);
});

test('ficha de operación: solo datos del artículo y enlace a él', () => {
  const inv = section('inversores');
  const ficha = inv.slice(inv.indexOf('class="op-ficha'));
  assert.ok(inv.includes('class="op-ficha'), 'falta la ficha');
  const t = text(ficha.slice(0, ficha.indexOf('</article>')));
  for (const dato of ['850.000 €', 'Inversor privado de Madrid', 'Vendedor: fondo de inversión', 'junio de 2026']) {
    assert.ok(t.includes(dato), `falta «${dato}» en la ficha`);
  }
  assert.doesNotMatch(t, /cerrad|vendid|firmad|rentabilidad|Tenerife/i, 'la ficha no puede decir más que el artículo');
  const enlace = ficha.match(/<a [^>]*href="([^"]+)"/);
  assert.ok(enlace, 'la ficha enlaza al artículo');
  assert.equal(enlace[1].replace(/\/$/, ''), ARTICULO);
  assert.ok(read(`${ARTICULO.slice(1)}/index.html`).includes('850.000 euros'), 'el artículo enlazado existe');
});

test('firma: las curvas de Tenerife aparecen una sola vez y el SVG existe', () => {
  assert.equal((main.match(/isla-tenerife\.svg/g) ?? []).length, 1);
  const svg = read('isla-tenerife.svg');
  assert.ok((svg.match(/<path /g) ?? []).length >= 3, 'costa y al menos dos curvas');
  assert.match(svg, /stroke="#8B3A2B"/);
});

test('CSS de la home sin animaciones en bucle', () => {
  const hojas = [...index.matchAll(/<link[^>]+rel="stylesheet"[^>]+href="([^"]+)"/g)].map((m) => read(m[1].slice(1)));
  const enLinea = [...index.matchAll(/<style[^>]*>([\s\S]*?)<\/style>/g)].map((m) => m[1]);
  const css = [...hojas, ...enLinea].join('\n');
  assert.ok(css.includes('.hero'), 'no se encontró el CSS de la home');
  assert.doesNotMatch(css, /\binfinite\b/);
  assert.doesNotMatch(css, /\.hero:{1,2}before/, 'sin halo radial en el hero');
  assert.doesNotMatch(css, /\.cta-box:{1,2}(before|after)/, 'sin escuadras en la caja de valoración');
});
