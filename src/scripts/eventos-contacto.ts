// Envía a Google Analytics un evento por cada contacto. Solo si el visitante
// aceptó las cookies y nunca con datos personales: el nombre del evento basta.
declare global { interface Window { gtag?: (...args: unknown[]) => void } }

const ENLACES: [prefijo: string, evento: string][] = [
  ['https://wa.me/', 'clic_whatsapp'],
  ['tel:', 'clic_telefono'],
  ['mailto:', 'clic_email'],
  ['https://calendly.com/', 'clic_calendly'],
];

const FORMULARIOS: Record<string, string> = {
  'valoracion-form': 'solicitud_valoracion',
  'checklist-npl': 'descarga_checklist',
  'guia-errores': 'descarga_guia',
  'webs-asesores': 'solicitud_web_asesor',
};

function aceptoCookies(): boolean {
  try {
    return JSON.parse(localStorage.getItem('cookie-consent-v1') ?? 'null')?.value === 'accepted';
  } catch {
    // Sin almacenamiento o con un valor dañado no consta el permiso: no se mide.
    return false;
  }
}

function enviar(evento: string | undefined) {
  if (evento && aceptoCookies()) window.gtag?.('event', evento);
}

document.addEventListener('click', (e) => {
  const href = (e.target as Element).closest?.('a[href]')?.getAttribute('href');
  if (href) enviar(ENLACES.find(([prefijo]) => href.startsWith(prefijo))?.[1]);
});

document.addEventListener('submit', (e) => {
  const form = e.target as HTMLFormElement;
  enviar(FORMULARIOS[form.id] ?? FORMULARIOS[form.getAttribute('name') ?? '']);
});

export {};
