// Versión en inglés: portada y páginas legales, enlazadas con su par en español.
// Ejecutar después de `npm run build`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync, readdirSync } from 'node:fs';

const distUrl = (p) => new URL(`../dist/${p}`, import.meta.url);
const SITE = 'https://yaddielasesorinmobiliario.com';
const PARES = [['/', '/en/'], ['/privacidad/', '/en/privacy/'], ['/cookies/', '/en/cookies/'], ['/aviso-legal/', '/en/legal-notice/'],
  ['/recursos/', '/en/resources/'], ['/webs-para-asesores/', '/en/websites-for-agents/']];
const GRACIAS = ['/en/thank-you/', '/en/websites-for-agents/thank-you/'];
const read = (ruta) => {
  const url = distUrl(`${ruta.slice(1)}index.html`);
  assert.ok(existsSync(url), `falta la página ${ruta}`);
  return readFileSync(url, 'utf8');
};
const text = (html) => html.replace(/<script[\s\S]*?<\/script>/g, ' ').replace(/<style[\s\S]*?<\/style>/g, ' ')
  .replace(/<[^>]+>/g, ' ').replace(/&nbsp;|\s+/g, ' ');
const alternates = (html) => Object.fromEntries([...html.matchAll(/<link rel="alternate" hreflang="([^"]+)" href="([^"]+)"/g)].map((m) => [m[1], m[2]]));
const nav = (html) => html.slice(html.indexOf('<nav'), html.indexOf('</nav>'));
const selector = (html) => [...nav(html).matchAll(/<a [^>]*class="nav-lang[^>]*>/g)].map((m) => m[0]);

test('cada página con traducción apunta a las dos versiones y a sí misma como canónica', () => {
  for (const [es, en] of PARES) {
    for (const ruta of [es, en]) {
      const html = read(ruta);
      assert.deepEqual(alternates(html), { es: SITE + es, en: SITE + en, 'x-default': SITE + es }, ruta);
      assert.ok(html.includes(`<link rel="canonical" href="${SITE}${ruta}"`), `${ruta}: canonical`);
      assert.match(html, new RegExp(`<html lang="${ruta === en ? 'en' : 'es'}"`));
      assert.ok(html.includes(`og:locale" content="${ruta === en ? 'en_GB' : 'es_ES'}"`), `${ruta}: og:locale`);
    }
  }
});

test('una página sin traducción no anuncia versión inglesa y su selector lleva a la portada en inglés', () => {
  for (const ruta of ['/blog/', '/gracias/', '/webs-para-asesores/gracias/']) {
    const html = read(ruta);
    assert.deepEqual(alternates(html), {}, ruta);
    assert.ok(selector(html).length > 0, `${ruta}: falta el selector`);
    for (const a of selector(html)) assert.match(a, /href="\/en\/"/);
  }
});

test('el selector del menú lleva a la misma página en el otro idioma', () => {
  for (const [es, en] of PARES) {
    for (const [ruta, destino, idioma] of [[es, en, 'en'], [en, es, 'es']]) {
      const enlaces = selector(read(ruta));
      assert.ok(enlaces.length > 0, `${ruta}: falta el selector`);
      for (const a of enlaces) {
        assert.ok(a.includes(`href="${destino}"`), `${ruta}: ${a}`);
        assert.ok(a.includes(`hreflang="${idioma}"`), `${ruta}: ${a}`);
      }
    }
  }
});

test('las páginas en inglés están en el sitemap', () => {
  const sitemap = readdirSync(distUrl('')).filter((f) => /^sitemap-\d+\.xml$/.test(f))
    .map((f) => readFileSync(distUrl(f), 'utf8')).join('');
  for (const [, en] of PARES) assert.ok(sitemap.includes(`<loc>${SITE}${en}</loc>`), en);
});

test('no queda español en las páginas en inglés', () => {
  for (const en of [...PARES.map((p) => p[1]), ...GRACIAS]) {
    const html = read(en);
    // La política de privacidad cita nombres oficiales en español: ahí se revisa solo lo común.
    const main = html.slice(html.indexOf('<main'), html.indexOf('</main>'));
    const t = text(en === '/en/privacy/' ? html.replace(main, '') : html)
      .replace(/Yaddiel Samper \| Asesor Inmobiliario/g, '');
    const restos = t.match(/\b(el|los|las|una|para|con|qué|tu|mi|por|del|valoración|gratuita|vendedores|inversores|asesor|aviso|privacidad|contacto|reseñas|rechazar|aceptar|saltar)\b/gi);
    assert.equal(restos, null, `${en}: ${restos}`);
    const atributos = [...html.matchAll(/(?:aria-label|alt|title)="([^"]+)"/g)].map((m) => m[1]).join(' | ');
    assert.doesNotMatch(atributos, /\b(Abrir|Aviso|Mapa|oficina|Reseñas|Asesor|Servicio|Ficha)\b/, en);
  }
});

test('lo que sigue en español se avisa: todo enlace desde /en/ a una página en español lo dice', () => {
  for (const en of [...PARES.map((p) => p[1]), ...GRACIAS]) {
    for (const [, attrs, contenido] of read(en).matchAll(/<a ([^>]*href="\/(?!en\/)[^"]*"[^>]*)>([\s\S]*?)<\/a>/g)) {
      if (attrs.includes('nav-lang')) continue;
      if (/href="\/(npl-due-diligence-checklist-canary-islands|5-mistakes-investors-make-with-funds-in-spain)\.pdf"/.test(attrs)) continue; // PDF en inglés
      assert.match(attrs, /hreflang="es"/, attrs);
      assert.match(text(contenido), /in Spanish/, attrs);
    }
  }
});

test('portada en inglés: mismas cifras y mismos datos que la española', () => {
  const es = text(read('/'));
  const en = text(read('/en/'));
  for (const [enEs, enEn] of [['6,5%', '6.5%'], ['5,8%', '5.8%'], ['23,12%', '23.12%'], ['850.000 €', '€850,000'], ['3x', '3x'], ['+3', '3+'], ['24h', '24 hours']]) {
    assert.ok(es.includes(enEs), `ES: ${enEs}`);
    assert.ok(en.includes(enEn), `EN: ${enEn}`);
  }
  for (const dato of ['+34 679 89 10 27', 'yaddiel.samper@century21.es', 'Saray Ramos', 'Nido Gomera', 'Jose Edgar Padron']) assert.ok(en.includes(dato), dato);
  assert.match(en, /translated from Spanish/i, 'las reseñas avisan de que son traducciones');
});

test('portada en inglés: la valoración exige privacidad y enlaza la política en inglés', () => {
  const html = read('/en/');
  const val = html.slice(html.indexOf('id="valoracion"'));
  const form = val.match(/<form[\s\S]*?<\/form>/)[0];
  assert.match(form, /action="https:\/\/valuation\.lystos\.com"/);
  assert.match(form, /type="checkbox"[^>]*required/);
  assert.match(form, /href="\/en\/privacy\/"/);
  const boton = text(form.match(/<button[\s\S]*?<\/button>/)[0]).trim();
  assert.ok(text(read('/en/privacy/')).includes(`"${boton}"`), 'la política cita el botón con su texto');
});

test('páginas legales en inglés: mismos apartados y mismos enlaces externos que en español', () => {
  const cuerpo = (h) => h.slice(h.indexOf('<article'), h.indexOf('</article>'));
  const forma = (h) => (cuerpo(h).match(/<(h1|h2|h3|li|p|code|button)[\s>]/g) ?? []).map((s) => s.slice(1, -1));
  for (const [es, en] of PARES.slice(2, 4)) assert.deepEqual(forma(read(en)), forma(read(es)), en);
  assert.match(text(read('/en/legal-notice/')), /61439429N/);
  assert.deepEqual(cuerpo(read('/en/cookies/')).match(/<code>[^<]+/g), cuerpo(read('/cookies/')).match(/<code>[^<]+/g));
});

test('recursos y webs para asesores en inglés: misma estructura que en español', () => {
  const forma = (h) => (h.slice(h.indexOf('<main'), h.indexOf('</main>'))
    .match(/<(h1|h2|h3|li|p|input|select|option|textarea|button|dt|dd|tr|td)[\s>]/g) ?? []).map((x) => x.slice(1, -1));
  for (const [es, en] of PARES.slice(4)) assert.deepEqual(forma(read(en)), forma(read(es)), en);
});

test('formularios en inglés: mismo formulario de Netlify y mismos campos que en español', () => {
  // Netlify guarda las respuestas por nombre de formulario: si cambian los campos, se pierden datos.
  const forms = (h) => Object.fromEntries((h.match(/<form[^>]*data-netlify[\s\S]*?<\/form>/g) ?? []).map((f) => [
    f.match(/<form[^>]* name="([^"]+)"/)[1], [...f.replace(/<form[^>]*>/, '').matchAll(/ name="([^"]+)"/g)].map((m) => m[1])]));
  const acciones = { 'checklist-npl': '/en/thank-you/?recurso=checklist', 'guia-errores': '/en/thank-you/?recurso=guia', 'webs-asesores': '/en/websites-for-agents/thank-you/' };
  for (const [es, en] of PARES.slice(4)) {
    const html = read(en);
    assert.deepEqual(forms(html), forms(read(es)), en);
    for (const nombre of Object.keys(forms(html))) {
      const form = html.match(new RegExp(`<form[^>]* name="${nombre}"[\\s\\S]*?</form>`))[0];
      assert.ok(form.includes(`action="${acciones[nombre]}"`), nombre);
      assert.ok(form.includes(`name="form-name" value="${nombre}"`), nombre);
      assert.match(form, /href="\/en\/privacy\/"/, nombre);
    }
  }
});

test('webs para asesores en inglés: mismos precios y mismas cifras medidas', () => {
  const es = text(read('/webs-para-asesores/')), en = text(read('/en/websites-for-agents/'));
  for (const [a, b] of [['550 €', '€550'], ['1.200 €', '€1,200'], ['50 €/mes', '€50/month'], ['120 €/mes', '€120/month'], ['45 €/h', '€45/hour']]) {
    assert.ok(es.includes(a), a); assert.ok(en.includes(b), b);
  }
  assert.match(en, /IGIC \(7%\)/);
  assert.match(en, /clients in Spain/i, 'los precios son los de España');
  const cifras = (h) => [...h.matchAll(/data-metric="[^"]+"[^>]*>\s*(\d+)/g)].map((m) => m[1]);
  assert.deepEqual(cifras(read('/en/websites-for-agents/')), cifras(read('/webs-para-asesores/')));
});

test('las páginas de gracias en inglés no se indexan ni salen en el sitemap', () => {
  const sitemap = readFileSync(distUrl('sitemap-0.xml'), 'utf8');
  for (const ruta of GRACIAS) {
    assert.match(read(ruta), /<meta name="robots" content="noindex/, ruta);
    assert.ok(!sitemap.includes(ruta), ruta);
  }
});
