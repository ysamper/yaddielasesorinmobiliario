// El checklist en español anuncia los puntos que de verdad contiene, en la web y en el PDF.
// Ejecutar después de `npm run build`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { inflateSync } from 'node:zlib';

const leer = (p) => readFileSync(new URL(`../${p}`, import.meta.url));
const PDF = 'public/checklist-due-diligence-npl-canarias.pdf';

// ReportLab guarda el texto en ASCII85 + Flate.
function ascii85(datos) {
  const limpio = datos.toString('latin1').replace(/\s|~>$/g, '').replace(/z/g, '!!!!!');
  const bytes = [];
  for (let i = 0; i < limpio.length; i += 5) {
    const grupo = limpio.slice(i, i + 5);
    const n = [...grupo.padEnd(5, 'u')].reduce((a, c) => a * 85 + c.charCodeAt(0) - 33, 0);
    bytes.push(...[24, 16, 8, 0].map((d) => Math.floor(n / 2 ** d) % 256).slice(0, grupo.length - 1));
  }
  return Buffer.from(bytes);
}
const textoPdf = (pdf) => [...pdf.toString('latin1').matchAll(/ASCII85Decode[\s\S]*?stream\r?\n([\s\S]*?)endstream/g)]
  .map((m) => inflateSync(ascii85(Buffer.from(m[1].trim(), 'latin1'))).toString('latin1')).join('\n');

test('el checklist anuncia en el PDF y en la web tantos puntos como casillas tiene', () => {
  const pdf = textoPdf(leer(PDF));
  // Cada casilla es el glifo «n».
  const casillas = pdf.match(/\(n\) Tj/g)?.length;
  assert.equal(Number(pdf.match(/\((\d+) puntos que revisar/)[1]), casillas);
  const pagina = leer('dist/recursos/index.html').toString();
  assert.equal(Number(pagina.match(/(\d+) puntos que revisar/)[1]), casillas);
  assert.match(pagina, new RegExp(`>${casillas}</[a-z]+>\\s*<[^>]+>Puntos de due diligence`));
});

test('la descarga de la página de gracias es el mismo PDF que el público', () => {
  const b64 = leer('dist/gracias/index.html').toString().match(/checklistB64\s*=\s*"([^"]+)"/)[1];
  assert.ok(Buffer.from(b64, 'base64').equals(leer(PDF)));
});
