// Genera los dos PDF en inglés de /en/resources/ en public/.
// Uso: node scripts/pdf-recursos-en.mjs (necesita Playwright disponible en el entorno; no es dependencia de la web).
import { createRequire } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const { chromium } = createRequire(import.meta.url)('playwright');
const publico = (p) => fileURLToPath(new URL(`../public/${p}`, import.meta.url));
const fuente = (familia, archivo, estilo = 'normal') =>
  `@font-face{font-family:'${familia}';font-style:${estilo};font-weight:300 700;src:url(data:font/woff2;base64,${readFileSync(publico(`fonts/${archivo}`)).toString('base64')}) format('woff2')}`;

const css = `
${fuente('Fraunces', 'fraunces-latin.woff2')}
${fuente('Fraunces', 'fraunces-italic-latin.woff2', 'italic')}
${fuente('Outfit', 'outfit-latin.woff2')}
* { box-sizing: border-box; margin: 0; padding: 0; }
body { font: 400 9.6pt/1.5 'Outfit', sans-serif; color: #3d382c; }
h1, h2, h3 { font-family: 'Fraunces', serif; font-weight: 500; color: #1A1710; }
header { border-bottom: 1.5pt solid #8B3A2B; padding-bottom: 12pt; margin-bottom: 12pt; }
header p.tipo { color: #8B3A2B; font-weight: 500; font-size: 8.5pt; letter-spacing: .08em; text-transform: uppercase; margin-bottom: 4pt; }
h1 { font-size: 24pt; line-height: 1.12; }
h1 em { color: #8B3A2B; font-weight: 400; }
.intro { font-size: 10.4pt; margin-bottom: 14pt; }
section { margin-bottom: 13pt; }
h2 { font-size: 13.5pt; line-height: 1.25; margin-bottom: 5pt; break-after: avoid; }
h2 span { color: #8B3A2B; margin-right: 5pt; }
ul { list-style: none; }
li { display: grid; grid-template-columns: 11pt 205pt 1fr; gap: 8pt; padding: 5pt 0; border-top: .5pt solid #ddd6c8; break-inside: avoid; }
li i { width: 10pt; height: 10pt; border: 1pt solid #8B3A2B; border-radius: 2pt; margin-top: 2pt; }
li b { font-weight: 500; color: #1A1710; }
.error { break-inside: avoid; margin-bottom: 16pt; }
.solucion { background: #F8F6F1; padding: 8pt 11pt; margin-top: 7pt; border-radius: 4pt; }
.solucion h3 { font-size: 10.5pt; color: #8B3A2B; margin-bottom: 2pt; }
.cierre { break-inside: avoid; background: #8B3A2B; color: #F8F6F1; padding: 12pt 14pt; border-radius: 4pt; }
.cierre h2 { color: #F8F6F1; }
.cierre a { color: #F8F6F1; font-weight: 500; }
`;
const contacto = 'yaddielasesorinmobiliario.com/en/';

const checklist = {
  archivo: 'npl-due-diligence-checklist-canary-islands.pdf',
  titulo: 'NPL due diligence checklist for the Canary Islands',
  cuerpo: () => {
    const fases = [
      ['Asset pre-analysis', [
        ['Type of debt identified', 'Residential mortgage, commercial mortgage or no real security.'],
        ['Holder of the asset verified', 'Bank, fund, servicer or mixed portfolio.'],
        ['Nominal debt known', 'Outstanding amount according to the current creditor.'],
        ['Discount on nominal calculated', '% discount requested on the outstanding debt.'],
        ['Access to basic documents confirmed', 'The seller provides the minimum information needed for the analysis.'],
      ]],
      ['Land registry due diligence', [
        ['Land registry extract (nota simple) requested and reviewed', 'Current status of the property at the Land Registry (Registro de la Propiedad).'],
        ['Additional charges identified', 'Attachments, precautionary entries or charges registered after the mortgage.'],
        ["Debtor's ownership verified", 'The property is in the name of the person listed as the debtor.'],
        ['Main mortgage identified', 'Ranking, amount and status of the mortgage securing the debt.'],
        ["Owners' association (comunidad) payments up to date", "Outstanding debts with the owners' association that pass to the new owner."],
      ]],
      ['Court due diligence', [
        ['Status of the proceedings identified', 'Current stage: claim, enforcement or auction.'],
        ['Court and case number known', 'To follow the case file directly.'],
        ['Estimated time to resolution calculated', 'Realistic estimate based on the current stage of the process.'],
        ["Debtor's history reviewed", 'Other active proceedings or attachments against the debtor.'],
        ['Presence of occupants checked', 'Legal status of anyone occupying the property.'],
        ['Possibility of an out-of-court agreement assessed', 'Whether negotiating directly with the debtor is viable.'],
      ]],
      ['Asset valuation', [
        ['Independent valuation requested', "Not the fund's. Your own valuation or one from an independent appraiser."],
        ['Physical condition of the property inspected', 'In-person visit or technical report on its current condition.'],
        ['Refurbishment cost estimated', 'If the property needs further investment before it can be marketed.'],
        ['Market value in the area cross-checked', 'Real price per m² in the specific area, not the island average.'],
        ['Rental or sale demand in the area verified', 'The asset has a real market of buyers or tenants.'],
      ]],
      ['Deal analysis', [
        ['ROI calculated with all costs', 'Debt price + transaction costs + refurbishment + time.'],
        ['Tied-up capital and estimated timeline accepted', 'The investor can keep that capital locked in for as long as needed.'],
        ['Financing of the deal defined', 'Own funds preferred. Bank financing: check viability.'],
      ]],
    ];
    const puntos = fases.reduce((n, [, items]) => n + items.length, 0);
    return `<header><p class="tipo">Checklist</p><h1>NPL due diligence. <em>${puntos} points to check before making any offer in the Canary Islands.</em></h1></header>
<p class="intro">Before you approach any fund with an offer, this checklist helps you decide whether the asset deserves your time and capital. A red flag does not rule out the deal, but it does call for further analysis before moving forward.</p>
${fases.map(([fase, items], i) => `<section><h2><span>${i + 1}</span>${fase}</h2><ul>${items.map(([a, b]) => `<li><i></i><b>${a}</b><p>${b}</p></li>`).join('')}</ul></section>`).join('')}
<div class="cierre"><h2>Not sure about one of these points?</h2><p>Write to me before making an offer. I have spent three years closing NPL deals in the Canary Islands and I can help you interpret what you find. <a href="https://${contacto}">${contacto}</a></p></div>`;
  },
};

const guia = {
  archivo: '5-mistakes-investors-make-with-funds-in-spain.pdf',
  titulo: '5 mistakes investors make before negotiating with a fund in Spain',
  cuerpo: () => {
    const errores = [
      ["Arriving without understanding the fund's valuation logic",
        "An investor who does not know how a fund values its portfolio arrives at the negotiation thinking about the market value of the property. The fund thinks about the nominal value of the debt, the cost of recovery and the time to resolution. They are two completely different frames of reference. When the investor's offer does not fit the fund's frame, the negotiation starts with the investor in a weak position. The fund spots it in the first few minutes and adjusts its stance accordingly.",
        'Before making any offer, learn how the fund calculates the price of its portfolio. The discount is not calculated on the value of the property. It is calculated on the nominal value of the debt and the recovery risk.'],
      ['Cutting due diligence short to close faster',
        'The pressure to close before another buyer appears leads many investors to skip or rush due diligence. It is the most expensive mistake of all. An undetected charge at the Land Registry, an additional attachment or a debtor with other active proceedings can stall the deal for months or make it unviable to recover the asset. The time you save in the analysis stage is lost many times over in the resolution stage.',
        'Due diligence is not negotiable. Full land registry check, status of the court proceedings, debtor history and independent valuation of the asset. If the fund does not give you time for that, it is a warning sign, not a reason to rush.'],
      ['Confusing the price of the debt with the value of the property',
        "In a conventional sale, the reference price is the market value of the property. In an NPL, the reference price is the nominal value of the debt and the estimated cost of recovery. An investor who bases the offer on the value of the property is using the wrong frame. They may be overpaying or undervaluing the asset, depending on the relationship between the debt and the real value. Either way, the offer has no internal logic from the fund's perspective.",
        'First define the nominal value of the debt, the status of the proceedings and the cost of recovery. Then work out what discount on that nominal value makes the deal profitable for you. That is your entry price.'],
      ['Underestimating the real time to resolution',
        'Investors who calculate their return on an NPL deal tend to use optimistic timelines. Six months, a year at most. The reality in Spain can be very different depending on the court, the stage of the proceedings and the situation of the debtor. A process at an early stage can take two years or more to be resolved. Every extra month with the capital tied up reduces the annualised return on the deal. An asset that looks attractive on paper can become a liquidity problem if the timeline runs longer than expected.',
        'Always calculate three timeline scenarios: optimistic, realistic and pessimistic. If the deal is only profitable in the optimistic scenario, the asset does not fit your risk profile. Ask the advisor or the lawyer what the realistic timeline is for the current stage of the proceedings.'],
      ['Not qualifying the type of NPL before moving forward',
        'Not all NPL assets are the same. A debt secured by a mortgage on a residential property in a high-demand area is completely different from a debt on an industrial asset in an illiquid area. Many investors move ahead with the analysis of an asset without first determining whether the type of asset fits their profile. The result is time and resources spent analysing deals that should never have passed the first filter.',
        'Before asking for documents or starting due diligence, answer three questions: What type of underlying asset does the debt have? Is there a real market of buyers or tenants in that area? Does the time to resolution fit my investment horizon? If any answer is no, rule out the asset before investing more time.'],
    ];
    return `<header><p class="tipo">Mini guide</p><h1>5 mistakes investors make <em>before negotiating with a fund in Spain. And how to avoid them.</em></h1></header>
<p class="intro">I have spent three years brokering deals between private investors and investment funds in the Canary Islands. I have seen the same mistakes repeated again and again. They are not mistakes of capital. They are mistakes of process. This guide covers the five most expensive ones and how to avoid them before you sit down to negotiate.</p>
${errores.map(([a, b, c], i) => `<div class="error"><h2><span>${i + 1}</span>${a}</h2><p>${b}</p><div class="solucion"><h3>The solution</h3><p>${c}</p></div></div>`).join('')}
<div class="cierre"><h2>Are you analysing a deal with a fund?</h2><p>Write to me before making any offer. I have spent three years closing this type of deal in the Canary Islands and I can help you avoid these mistakes. <a href="https://${contacto}">${contacto}</a></p></div>`;
  },
};

const browser = await chromium.launch();
try {
  const page = await browser.newPage();
  for (const { archivo, titulo, cuerpo } of [checklist, guia]) {
    await page.setContent(`<!doctype html><html lang="en"><head><meta charset="utf-8"><title>${titulo}</title><style>${css}</style></head><body>${cuerpo()}</body></html>`);
    await page.evaluate(() => document.fonts.ready);
    await page.pdf({
      path: publico(archivo), format: 'A4', printBackground: true, tagged: true,
      margin: { top: '16mm', bottom: '19mm', left: '17mm', right: '17mm' },
      displayHeaderFooter: true, headerTemplate: '<span></span>',
      footerTemplate: `<div style="font:7.5px Helvetica,Arial,sans-serif;color:#5c5546;width:100%;padding:0 17mm;display:flex;justify-content:space-between"><span>Yaddiel Samper · Real estate advisor · NPL Tenerife</span><span>${contacto} · <span class="pageNumber"></span>/<span class="totalPages"></span></span></div>`,
    });
    console.log(archivo);
  }
} finally {
  await browser.close();
}
