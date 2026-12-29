export type Idioma = 'es' | 'en';

// Páginas que existen en los dos idiomas. Añadir aquí el par al traducir una página:
// de esta lista salen el selector del menú y las etiquetas hreflang.
const PARES: Record<Idioma, string>[] = [
  { es: '/', en: '/en/' },
  { es: '/privacidad/', en: '/en/privacy/' },
  { es: '/cookies/', en: '/en/cookies/' },
  { es: '/aviso-legal/', en: '/en/legal-notice/' },
  { es: '/recursos/', en: '/en/resources/' },
  { es: '/webs-para-asesores/', en: '/en/websites-for-agents/' },
];

export function traducciones(pathname: string): Record<Idioma, string> | undefined {
  const ruta = pathname.endsWith('/') ? pathname : `${pathname}/`;
  return PARES.find((par) => par.es === ruta || par.en === ruta);
}
