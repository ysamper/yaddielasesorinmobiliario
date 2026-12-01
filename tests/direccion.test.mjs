// Dirección de la oficina: una sola y la misma en toda la web (pie, home, mapa,
// aviso legal, privacidad y datos estructurados). Ejecutar después de `npm run build`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname;
const read = (p) => readFileSync(join(dist, p), 'utf8');
const htmlFiles = (dir = dist) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? htmlFiles(p) : f.endsWith('.html') ? [p] : [];
});
const STREET = 'Calle Dr. Antonio González, 9';
const flat = (html) => html.replace(/<br\s*\/?>/g, ' ').replace(/\s+/g, ' ');

test('ninguna página conserva la dirección anterior', () => {
  for (const f of htmlFiles()) {
    assert.doesNotMatch(readFileSync(f, 'utf8'), /Av\. El Paso|Majuelos|38108/, f.replace(dist, ''));
  }
});

test('pie, home, aviso legal y privacidad muestran la dirección nueva', () => {
  const index = read('index.html');
  assert.ok(flat(index.slice(index.indexOf('<footer'))).includes(STREET), 'pie');
  assert.ok(flat(index.slice(0, index.indexOf('<footer'))).includes(`${STREET} 38205 La Laguna`), 'bloque de contacto de la home');
  for (const p of ['aviso-legal/index.html', 'privacidad/index.html']) {
    assert.ok(flat(read(p)).includes(`${STREET}, 38205 La Laguna, Santa Cruz de Tenerife`), p);
  }
});

test('los datos estructurados llevan la dirección nueva', () => {
  const blocks = [...read('index.html').matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)]
    .map((m) => JSON.parse(m[1]));
  const nodes = blocks.flatMap((b) => b['@graph'] ?? [b]);
  const biz = nodes.find((n) => n['@type'] === 'LocalBusiness');
  assert.ok(biz, 'falta LocalBusiness');
  assert.deepEqual(biz.address, { '@type': 'PostalAddress', streetAddress: STREET, addressLocality: 'La Laguna',
    addressRegion: 'Santa Cruz de Tenerife', postalCode: '38205', addressCountry: 'ES' });
});

test('el mapa de la home apunta a la dirección nueva', () => {
  const iframe = read('index.html').match(/<iframe[^>]*google\.com\/maps[^>]*>/)?.[0];
  assert.ok(iframe, 'falta el mapa');
  const src = iframe.match(/src="([^"]+)"/)[1].replace(/&amp;/g, '&');
  assert.match(decodeURIComponent(src), /Dr\. Antonio González, 9.*38205 La Laguna/);
  assert.match(iframe, /title="[^"]*Dr\. Antonio González/);
});
