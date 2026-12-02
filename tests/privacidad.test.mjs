// Política de privacidad en español (/privacidad/) y en inglés (/en/privacy/),
// y los formularios que remiten a ella. Ejecutar después de `npm run build`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';

const distUrl = (p) => new URL(`../dist/${p}`, import.meta.url);
const read = (p) => readFileSync(distUrl(p), 'utf8');
const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, '').replace(/<style[\s\S]*?<\/style>/g, '')
  .replace(/<[^>]+>/g, ' ').replace(/&nbsp;| /g, ' ').replace(/\s+/g, ' ');
const body = (html) => html.slice(html.indexOf('<article'), html.indexOf('</article>'));
// Cada apartado con su número y cuántas viñetas, filas y párrafos lleva hasta el siguiente encabezado.
const headings = (html) => body(html).split(/(?=<h[23][\s>])/).slice(1).map((part) => {
  const [, level, title] = part.match(/^<h([23])[^>]*>([\s\S]*?)<\/h\1>/);
  const count = (re) => (part.match(re) ?? []).length;
  const num = text(title).trim().match(/^[\d.]+/)?.[0] ?? '(sin número)';
  return `h${level} ${num} li=${count(/<li[\s>]/g)} tr=${count(/<tr[\s>]/g)} p=${count(/<p[\s>]/g)}`;
});

const EMAIL = 'procesos.comercial@protonmail.com';
const ES = 'privacidad/index.html';
const EN = 'en/privacy/index.html';

test('la política en inglés existe en /en/privacy/ con lang="en"', () => {
  assert.ok(existsSync(distUrl(EN)), 'falta dist/en/privacy/index.html');
  assert.match(read(EN), /<html lang="en"/);
  assert.match(read(ES), /<html lang="es"/);
});

test('/en/privacy/ está en el sitemap', () => {
  const sitemap = readdirSync(distUrl('')).filter((f) => /^sitemap-\d+\.xml$/.test(f)).map(read).join('');
  assert.match(sitemap, /<loc>https:\/\/yaddielasesorinmobiliario\.com\/en\/privacy\/<\/loc>/);
});

test('ninguna política publica huecos, marcas ni rayas', () => {
  for (const p of [ES, EN]) {
    const t = text(body(read(p)));
    assert.doesNotMatch(t, /\[\[|\]\]|CONFIRMAR|\(\*\)/, p);
    assert.doesNotMatch(t, /\u2014/, `${p}: sin raya`);
  }
});

test('ES y EN tienen los mismos apartados, en el mismo orden', () => {
  const es = headings(read(ES));
  const en = headings(read(EN));
  // Resumen y 12 apartados (h2), más 2.1 a 2.9 y 3.1 a 3.7 (h3).
  assert.equal(es.length, 29, `apartados en ES: ${es.length}`);
  assert.deepEqual(en, es);
});

test('datos del responsable: nombre, NIF del aviso legal, domicilio y email de privacidad', () => {
  const nif = read('aviso-legal/index.html').match(/NIF:?<\/strong>\s*([0-9A-Z]{9})/)[1];
  for (const p of [ES, EN]) {
    const t = text(body(read(p)));
    assert.match(t, /Yaddiel Samper/, p);
    assert.ok(t.includes(nif), `${p}: NIF`);
    assert.ok(t.includes('Calle Dr. Antonio González, 9, 38205 La Laguna, Santa Cruz de Tenerife'), `${p}: domicilio`);
    assert.ok(t.includes(EMAIL), `${p}: email`);
    assert.match(read(p), new RegExp(`href="mailto:${EMAIL.replace(/\./g, '\\.')}"`), `${p}: mailto`);
  }
});

test('decisiones de Chester aplicadas en ES y EN', () => {
  const es = text(body(read(ES)));
  const en = text(body(read(EN)));
  assert.ok(es.includes('Si me escribes a mi dirección @century21.es, para temas de datos usa mejor el correo de privacidad de arriba.'));
  assert.equal(es.match(/century21\.es/g).length, 1);
  assert.equal(en.match(/century21\.es/g).length, 1);
  assert.ok(es.includes('los guardo 12 meses desde el último contacto si no trabajamos juntos; si me pides que no te escriba, guardo lo mínimo para no volver a hacerlo durante 5 años'));
  assert.match(es, /Derechos: escríbeme al correo de privacidad; si tu petición afecta a la oficina, se la traslado\./);
  assert.match(en, /Your rights: write to the privacy email; if your request concerns the office, I will pass it on\./);
  assert.ok(es.includes('El mapa de la oficina de la página de inicio se carga desde Google Maps al abrir la página, y Google recibe tu dirección IP.'));
  assert.ok(en.includes('If you write to my @century21.es address, for data matters please use the privacy email above instead.'));
  assert.ok(en.includes('I keep it for 12 months from our last contact if we do not work together; if you ask me not to write to you, I keep the minimum needed so that I never do so again, for 5 years'));
  assert.ok(en.includes('The office map on the home page loads from Google Maps when you open the page, and Google receives your IP address.'));
  assert.doesNotMatch(es, /Reviso la lista/);
  assert.doesNotMatch(en, /review the list/i);
  assert.doesNotMatch(es, /Responsabilidad:/);
  assert.doesNotMatch(en, /Responsibility:/);
  for (const t of [es, en]) {
    assert.doesNotMatch(t, /Lighthouse/);
    assert.match(t, /Calendly/);
    assert.match(t, /Beehiiv/);
  }
});

// Trozo de HTML entre el encabezado que empieza por `from` y el siguiente encabezado h2/h3.
const sectionHtml = (html, from) => {
  const b = body(html);
  const start = b.search(new RegExp(`<h[23][^>]*>${from.replace(/\./g, '\\.')}`));
  assert.ok(start > -1, `falta el apartado ${from}`);
  const next = b.slice(start + 4).search(/<h[23][\s>]/);
  return b.slice(start, next === -1 ? undefined : start + 4 + next);
};

test('3.5 no promete consultar la Lista Robinson (aún no hay consulta)', () => {
  for (const p of [ES, EN]) assert.doesNotMatch(text(sectionHtml(read(p), '3.5')), /Robinson/, p);
});

test('derechos: procedimiento de resolución de conflictos de la Lista Robinson (Reglamento SLR, art. 19.10)', () => {
  const es = sectionHtml(read(ES), '7.');
  const en = sectionHtml(read(EN), '7.');
  for (const s of [es, en]) {
    assert.match(s, /href="https:\/\/legal\.adigital\.org\/protocolo-adrc\/"/);
    assert.match(s, /href="https:\/\/www\.listarobinson\.es\/"/);
    assert.match(text(s), /Protocolo de atención de derechos y de resolución de conflictos/);
    assert.match(text(s), /Adigital/);
  }
  assert.match(text(es), /inscrito en la Lista Robinson/);
  assert.match(text(es), /procedimiento de resolución de conflictos del Servicio de Lista Robinson/);
  assert.match(text(en), /registered on the Robinson List/);
  assert.match(text(en), /conflict resolution procedure of the Robinson List Service/);
});

test('la home: una sola casilla (la de privacidad) y Lystos descrito igual que en la política', () => {
  const index = read('index.html');
  const start = index.indexOf('id="valoracion"');
  const val = index.slice(start, index.indexOf('</section>', start));
  const inputs = val.match(/<input[^>]*type="checkbox"[^>]*>/g) ?? [];
  assert.equal(inputs.length, 1);
  assert.match(inputs[0], /\brequired\b/);
  assert.doesNotMatch(val, /marketing-consent|comunicaciones comerciales/i);
  assert.doesNotMatch(val, /encargado del tratamiento/);
  assert.match(text(val), /Lystos, el proveedor de la herramienta de valoración/);
  assert.match(text(body(read(ES))), /Lystos \(Next Proptech, S\.L\., España\) es el proveedor de la herramienta de valoración/);
});

test('recursos: los dos formularios enlazan la privacidad y no prometen newsletter', () => {
  const html = read('recursos/index.html');
  const forms = html.match(/<form[\s\S]*?<\/form>/g) ?? [];
  assert.equal(forms.length, 2);
  for (const f of forms) {
    assert.match(f, /href="\/privacidad\/"/);
    assert.match(text(f), /Descargar el recurso no te suscribe a la newsletter\./);
    assert.doesNotMatch(f, /newsletter semanal si te interesa/);
  }
});

test('cookies y aviso legal: el email de contacto es el de privacidad', () => {
  for (const p of ['cookies/index.html', 'aviso-legal/index.html']) {
    const b = body(read(p));
    assert.match(b, new RegExp(`mailto:${EMAIL.replace(/\./g, '\\.')}`), p);
    assert.doesNotMatch(b, /century21\.es/, p);
  }
  assert.match(read('aviso-legal/index.html'), /\+34 679 89 10 27/);
});
