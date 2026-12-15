import type services from './services.json'

export const groups = [
  { title: 'Räume online zeigen', menu: '360° & Erlebniswelten', description: 'Geben Sie Gästen Orientierung, zeigen Sie eine Ausstellung oder erzählen Sie eine Geschichte in einem virtuellen Raum.', slugs: ['360-webseiten', 'rundgaenge', 'showrooms', 'erlebniswelten'] },
  { title: 'Produkte verständlich machen', menu: '3D & Produktdesign', description: 'Zeigen Sie Details aus mehreren Blickwinkeln, erklären Sie die Bedienung oder lassen Sie Kunden Varianten ausprobieren.', slugs: ['produkte', 'animationen', 'konfiguratoren'] },
  { title: 'Website oder Arbeitsablauf verbessern', menu: 'Web, Apps & KI', description: 'Machen Sie Ihr Angebot leichter auffindbar oder entwickeln Sie ein Werkzeug für eine wiederkehrende Aufgabe.', slugs: ['webentwicklung', 'app-entwicklung', 'ki-loesungen'] },
]

export type Service = (typeof services)[number]
