// Comprueba el HTML generado en dist/. Ejecutar después de `npm run build`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';

const read = (p) => readFileSync(new URL(`../dist/${p}`, import.meta.url), 'utf8');
const index = read('index.html');
const blogPost = read('blog/' + readFileSync(new URL('../dist/rss.xml', import.meta.url), 'utf8')
  .match(/<link>https:\/\/yaddielasesorinmobiliario\.com\/blog\/([^<]+?)\/?<\/link>/)[1] + '/index.html');

const section = (html, id) => {
  const start = html.indexOf(`id="${id}"`);
  assert.ok(start > -1, `falta la sección #${id}`);
  const end = html.indexOf('</section>', start);
  return html.slice(start, end);
};

test('#1 teléfono y email se pueden pulsar en contacto y pie', () => {
  const contacto = section(index, 'contacto');
  assert.match(contacto, /href="tel:\+34679891027"/);
  assert.match(contacto, /href="mailto:yaddiel\.samper@century21\.es"/);
  const footer = blogPost.slice(blogPost.indexOf('<footer'));
  assert.match(footer, /href="tel:\+34679891027"/);
  assert.match(footer, /href="mailto:procesos\.comercial@protonmail\.com"/);
});

test('#1 el hero ofrece WhatsApp o llamada', () => {
  const hero = section(index, 'inicio');
  assert.match(hero, /href="https:\/\/wa\.me\/34679891027/);
});

test('#2 valoración: privacidad obligatoria, sin casilla de comerciales, botón activo', () => {
  const val = section(index, 'valoracion');
  const inputs = val.match(/<input[^>]*type="checkbox"[^>]*>/g) ?? [];
  // La casilla de comerciales se quitó: el formulario es un GET a Lystos y no guardaba nada.
  assert.equal(inputs.length, 1, 'una sola casilla');
  const required = inputs.filter((i) => /\brequired\b/.test(i));
  assert.equal(required.length, 1, 'la casilla es obligatoria');
  assert.match(val, /política de privacidad/i);
  assert.doesNotMatch(val, /comunicaciones comerciales/i);
  assert.doesNotMatch(val, /aria-disabled="true"/);
  assert.doesNotMatch(val, /btn-primary-disabled/);
  assert.match(val, /<form[^>]*action="https:\/\/valuation\.lystos\.com/);
});

test('#2 no promete "nunca compartidos con terceros"', () => {
  assert.doesNotMatch(index, /Nunca compartidos con terceros/i);
  assert.match(section(index, 'valoracion'), /Lystos/);
});

test('#4 sin CSS de Google Fonts ni gtag.js en el HTML inicial', () => {
  for (const html of [index, blogPost]) {
    assert.doesNotMatch(html, /fonts\.googleapis\.com/);
    assert.doesNotMatch(html, /<script[^>]+src="https:\/\/www\.googletagmanager\.com/);
  }
  assert.match(index, /rel="preload"[^>]*\/fonts\/fraunces-latin\.woff2/);
});

test('#5 404 propia en español con enlaces útiles', () => {
  assert.ok(existsSync(new URL('../dist/404.html', import.meta.url)));
  const nf = read('404.html');
  assert.match(nf, /<html lang="es"/);
  assert.match(nf, /no existe/i);
  for (const href of ['/#valoracion', '/#inversores', '/blog']) {
    assert.ok(nf.includes(`href="${href}"`), `falta enlace a ${href}`);
  }
  assert.match(nf, /<meta name="robots" content="noindex/);
});

test('#6 todos los iframes estáticos tienen title', () => {
  const iframes = index.match(/<iframe[^>]*>/g) ?? [];
  assert.ok(iframes.length >= 1);
  for (const f of iframes) assert.match(f, /title="[^"]+"/);
});

test('#14 sin "3x" duplicado, sin "03" suelto y menú con tilde', () => {
  assert.doesNotMatch(index, /hero-badge/);
  assert.doesNotMatch(index, /sect-sellers-bg-num/);
  assert.match(index, />Valoración gratuita</);
  assert.doesNotMatch(index, /Valoracion gratuita/);
});

test('#12 el aviso legal muestra el NIF del titular', () => {
  assert.match(read('aviso-legal/index.html'), /NIF:?<\/strong>\s*61439429N/);
});

test('#10 cada artículo tiene su propia imagen OG de 1200×630', () => {
  const slugs = [...readFileSync(new URL('../dist/rss.xml', import.meta.url), 'utf8')
    .matchAll(/<link>https:\/\/yaddielasesorinmobiliario\.com\/blog\/([^<]+?)\/?<\/link>/g)].map((m) => m[1]);
  assert.ok(slugs.length > 0);
  const images = new Set();
  for (const slug of slugs) {
    const html = read(`blog/${slug}/index.html`);
    const og = html.match(/<meta property="og:image" content="([^"]+)"/)[1];
    assert.equal(og, `https://yaddielasesorinmobiliario.com/og/${slug}.png`);
    const png = readFileSync(new URL(`../dist/og/${slug}.png`, import.meta.url));
    assert.equal(png.subarray(1, 4).toString(), 'PNG');
    assert.equal(png.readUInt32BE(16), 1200);
    assert.equal(png.readUInt32BE(20), 630);
    images.add(png.length);
  }
  assert.ok(images.size > 1, 'las imágenes deben ser distintas entre artículos');
});
