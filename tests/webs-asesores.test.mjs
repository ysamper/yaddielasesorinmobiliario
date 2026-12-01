// Página /webs-para-asesores: oferta de diseño web para otros asesores.
// Comprueba el HTML generado en dist/. Ejecutar después de `npm run build`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';

const distUrl = (p) => new URL(`../dist/${p}`, import.meta.url);
const read = (p) => readFileSync(distUrl(p), 'utf8');
const PAGE = 'webs-para-asesores/index.html';
const THANKS = 'webs-para-asesores/gracias/index.html';

const page = () => {
  assert.ok(existsSync(distUrl(PAGE)), 'falta dist/webs-para-asesores/index.html');
  return read(PAGE);
};
const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '')
  .replace(/<[^>]+>/g, ' ').replace(/&nbsp;| /g, ' ').replace(/\s+/g, ' ');
const sitemap = () => readdirSync(distUrl('')).filter((f) => /^sitemap-\d+\.xml$/.test(f))
  .map((f) => read(f)).join('');

test('la página existe con H1, título, descripción y canonical propios', () => {
  const html = page();
  const h1s = html.match(/<h1[\s>][\s\S]*?<\/h1>/g) ?? [];
  assert.equal(h1s.length, 1, 'un solo h1');
  assert.match(text(h1s[0]), /Webs para asesores inmobiliarios\.\s*Hechas por un asesor\./);
  assert.match(html, /<title>[^<]*Webs para asesores inmobiliarios[^<]*<\/title>/);
  assert.match(html, /<meta name="description" content="[^"]{70,160}"/);
  assert.match(html, /<link rel="canonical" href="https:\/\/yaddielasesorinmobiliario\.com\/webs-para-asesores\/?"/);
});

test('precios de la tarifa de España, sin IGIC, sin inventar otros', () => {
  const t = text(page());
  for (const p of ['550 €', '1.200 €', '50 €/mes', '120 €/mes', '45 €/h']) {
    assert.ok(t.includes(p), `falta el precio ${p}`);
  }
  assert.match(t, /sin IGIC \(7 %\)/i);
  assert.match(t, /A presupuesto/);
  const euros = [...t.matchAll(/(\d{1,3}(?:\.\d{3})*) €/g)].map((m) => m[1]);
  for (const e of euros) assert.ok(['550', '1.200', '50', '120', '45'].includes(e), `precio no tarifado: ${e} €`);
});

test('no menciona a Oh My Sweetness ni a su clienta', () => {
  assert.doesNotMatch(page(), /sweetness|arle\b|aletys/i);
});

test('el panel "Esta web es el ejemplo" muestra cifras medidas con fecha y el nº real de artículos', () => {
  const html = page();
  const start = html.indexOf('id="ejemplo"');
  assert.ok(start > -1, 'falta la sección #ejemplo');
  const panel = html.slice(start, html.indexOf('</section>', start));
  assert.match(text(panel), /Medido el \d{1,2} de [a-z]+ de \d{4}/);
  const lh = [...panel.matchAll(/data-metric="lighthouse-[a-z-]+"[^>]*>\s*(\d{1,3})\s*</g)].map((m) => +m[1]);
  assert.equal(lh.length, 4, 'cuatro cifras de Lighthouse');
  for (const n of lh) assert.ok(n >= 0 && n <= 100);
  const posts = (read('rss.xml').match(/<item>/g) ?? []).length;
  assert.match(panel, new RegExp(`data-metric="articulos"[^>]*>\\s*${posts}\\s*<`), `debe mostrar ${posts} artículos`);
});

test('formulario Netlify con honeypot, campos etiquetados y privacidad obligatoria', () => {
  const html = page();
  const form = html.match(/<form[^>]*name="webs-asesores"[\s\S]*?<\/form>/)?.[0];
  assert.ok(form, 'falta el formulario webs-asesores');
  assert.match(form, /data-netlify="true"/);
  assert.match(form, /netlify-honeypot="bot-field"/);
  assert.match(form, /method="POST"/i);
  assert.match(form, /action="\/webs-para-asesores\/gracias\/"/);
  assert.match(form, /<input type="hidden" name="form-name" value="webs-asesores"/);
  for (const name of ['nombre', 'email']) {
    assert.match(form, new RegExp(`<input[^>]*name="${name}"[^>]*required`), `${name} obligatorio`);
  }
  const ids = [...form.matchAll(/<(?:input|select|textarea)(?![^>]*type="(?:hidden|submit)")(?![^>]*name="bot-field")[^>]*\bid="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(ids.length >= 4, 'al menos 4 campos visibles');
  for (const id of ids) assert.match(form, new RegExp(`<label[^>]*for="${id}"`), `falta label para #${id}`);
  const checks = form.match(/<input[^>]*type="checkbox"[^>]*>/g) ?? [];
  assert.equal(checks.filter((c) => /\brequired\b/.test(c)).length, 1, 'privacidad obligatoria');
  assert.match(form, /href="\/privacidad"/);
});

test('botones de la cabecera: reunión (al formulario) y WhatsApp', () => {
  const html = page();
  assert.match(html, /href="#hablamos"[^>]*>[^<]*Reserva 30 minutos/);
  assert.match(html, /href="https:\/\/wa\.me\/34679891027\?text=[^"]+"[^>]*>[^<]*Escríbeme por WhatsApp/);
});

test('página de gracias en español, noindex y fuera del sitemap', () => {
  assert.ok(existsSync(distUrl(THANKS)), 'falta la página de gracias');
  const g = read(THANKS);
  assert.match(g, /<meta name="robots" content="noindex/);
  assert.match(g, /<html lang="es"/);
  const sm = sitemap();
  assert.match(sm, /<loc>https:\/\/yaddielasesorinmobiliario\.com\/webs-para-asesores\/<\/loc>/);
  assert.doesNotMatch(sm, /webs-para-asesores\/gracias/);
});

test('entradas: menú principal, pie y una línea al final de la home', () => {
  const index = read('index.html');
  const footer = index.slice(index.indexOf('<footer'));
  assert.match(footer, /href="\/webs-para-asesores"/);
  const nav = index.slice(index.indexOf('<nav'), index.indexOf('</nav>'));
  assert.match(nav, /<a href="\/webs-para-asesores" class="nav-link"[^>]*>\s*Para asesores y oficinas\s*<\/a>/);
  const main = index.slice(0, index.indexOf('<footer'));
  assert.match(main, /href="\/webs-para-asesores"[^>]*>[\s\S]{0,200}?<\/a>/);
  assert.match(text(main), /¿Eres asesor y necesitas una web como esta\?/);
});

test('la política de privacidad cubre las solicitudes de diseño web', () => {
  assert.match(text(read('privacidad/index.html')), /diseño web/i);
});
