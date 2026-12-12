// Genera public/isla-tenerife.svg: costa de Tenerife y curvas de nivel de 1200 y 2400 m,
// en terracota fino. Es la firma de la home (una sola vez, en la sección de inversores).
//
// La geometría ya está calculada para la tarjeta de visita (coordenadas en píxeles Mercator):
//   node scripts/isla-tenerife.mjs /Users/admin/Proyectos/tarjeta-visita/v2/datos/geo.json
// Mismas cotas y mismo filtro (líneas de más de 20 puntos) que la función `isla` de
// tarjeta-visita/v4/generar.py. Sin dependencias: solo Node.
import { readFileSync, writeFileSync } from 'node:fs';

const geo = JSON.parse(readFileSync(process.argv[2], 'utf8'));
const ANCHO = 240; // unidades del viewBox
const COTAS = [1200, 2400];
const TOLERANCIA = 0.6; // simplificación Douglas-Peucker, en unidades del viewBox

const [x0, y0, x1, y1] = geo.bbox;
const s = ANCHO / (x1 - x0);
const alto = (y1 - y0) * s;
const pt = ([x, y]) => [(x - x0) * s, (y - y0) * s];

function simplifica(p, tol) {
  if (p.length < 3) return p;
  const [ax, ay] = p[0], [bx, by] = p[p.length - 1];
  const dx = bx - ax, dy = by - ay, len = Math.hypot(dx, dy) || 1;
  let max = 0, idx = 0;
  for (let i = 1; i < p.length - 1; i++) {
    const d = Math.abs(dy * p[i][0] - dx * p[i][1] + bx * ay - by * ax) / len;
    if (d > max) { max = d; idx = i; }
  }
  if (max <= tol) return [p[0], p[p.length - 1]];
  return [...simplifica(p.slice(0, idx + 1), tol).slice(0, -1), ...simplifica(p.slice(idx), tol)];
}

// Un anillo (primer punto = último) se parte por el punto más lejano antes de simplificar:
// Douglas-Peucker sobre un segmento de longitud cero lo reduce a nada.
function simplificaLinea(p, tol) {
  const [ax, ay] = p[0], [bx, by] = p[p.length - 1];
  if (Math.hypot(bx - ax, by - ay) > tol) return simplifica(p, tol);
  let lejos = 0, max = 0;
  p.forEach(([x, y], i) => { const dd = Math.hypot(x - ax, y - ay); if (dd > max) { max = dd; lejos = i; } });
  return [...simplifica(p.slice(0, lejos + 1), tol).slice(0, -1), ...simplifica(p.slice(lejos), tol)];
}

const d = (linea, cerrada) => {
  const p = simplificaLinea(linea.map(pt), TOLERANCIA);
  return 'M' + p.map(([x, y]) => `${x.toFixed(1)} ${y.toFixed(1)}`).join('L') + (cerrada ? 'Z' : '');
};

const costa = d(geo.costa, true);
const curvas = COTAS.flatMap((c) => geo.curvas[String(c)].filter((l) => l.length > 20).map((l) => d(l, false)));

const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-2 -2 ${ANCHO + 4} ${(alto + 4).toFixed(1)}" width="${ANCHO + 4}" height="${(alto + 4).toFixed(0)}">
<g fill="none" stroke="#8B3A2B" stroke-linejoin="round" stroke-linecap="round" vector-effect="non-scaling-stroke">
<path d="${costa}" stroke-width="1" vector-effect="non-scaling-stroke"/>
<g stroke-width="0.75" stroke-opacity="0.7">${curvas.map((c) => `<path d="${c}" vector-effect="non-scaling-stroke"/>`).join('')}</g>
</g>
</svg>
`;
writeFileSync(new URL('../public/isla-tenerife.svg', import.meta.url), svg);
console.log(`isla-tenerife.svg: ${ANCHO}×${alto.toFixed(0)}, ${curvas.length} curvas, ${svg.length} bytes`);
