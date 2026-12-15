import services from '../services.json'
import { cases, githubTools, educationPortfolioTool, packages, questions } from '../site-content'
import { panels } from './panels'
import type { PanelId } from './panels'

export type PresentationSlide = {
  eyebrow: string
  heading: string
  body?: string
  bullets?: string[]
  footer: string
  visual?: string
}

function buildServiceSlides(slug: string, label: string): PresentationSlide[] {
  const service = services.find(item => item.slug === slug)
  if (!service) {
    return [{ eyebrow: 'MAUSORBIT · LEISTUNG', heading: label, footer: 'Details rechts ansehen' }]
  }
  return [
    {
      eyebrow: `MAUSORBIT · ${label.toUpperCase()}`,
      heading: service.heading,
      body: service.summary,
      footer: service.cta,
      visual: `/visuals/${service.slug}.svg`,
    },
    {
      eyebrow: `${label.toUpperCase()} · LEISTUNGSUMFANG`,
      heading: service.title,
      bullets: service.features.slice(0, 4),
      footer: `Für: ${service.audience}`,
    },
    {
      eyebrow: `${label.toUpperCase()} · PRAXISBEISPIEL`,
      heading: 'Konkreter Einsatz',
      body: service.example,
      footer: service.cta,
      visual: `/visuals/${service.slug}.svg`,
    },
  ]
}

const decks: Record<PanelId, PresentationSlide[]> = {
  web: buildServiceSlides('webentwicklung', 'Web'),
  welten: buildServiceSlides('360-webseiten', '360° Welten'),
  apps: buildServiceSlides('app-entwicklung', 'Apps'),
  ki: buildServiceSlides('ki-loesungen', 'KI'),
  portfolio: [
    {
      eyebrow: 'PORTFOLIO · OPEN-SOURCE-TOOLS',
      heading: 'MausOrbit Tools auf GitHub',
      bullets: githubTools.filter(tool => tool !== educationPortfolioTool).map(tool => `${tool.name}: ${tool.summary}`),
      footer: 'Direktlinks zu GitHub im Panel rechts',
    },
    ...(educationPortfolioTool ? [{
      eyebrow: 'PORTFOLIO · LERNPLATTFORM',
      heading: educationPortfolioTool.name,
      body: educationPortfolioTool.summary,
      footer: educationPortfolioTool.url ? 'Quellcode und Offline-Version über GitHub' : 'GitHub-Link folgt nach Veröffentlichung',
    }] : []),
    ...cases.map((item, idx) => ({
      eyebrow: `PORTFOLIO · KONZEPT ${idx + 1}/${cases.length}`,
      heading: item.title,
      body: item.solution,
      footer: item.result,
      visual: `/visuals/${item.slug}.svg`,
    })),
  ],
  preise: [
    {
      eyebrow: 'ANGEBOTE · WEB-PAKETE',
      heading: 'Web Starter & Business',
      bullets: packages.slice(0, 2).map(p => `${p.name} (${p.priceBuy}): ${p.scope}`),
      footer: 'Vorläufige Richtpreise netto · Kauf oder Miete möglich',
    },
    {
      eyebrow: 'ANGEBOTE · 360°-PAKETE',
      heading: '360° Starter & Premium',
      bullets: packages.slice(2, 4).map(p => `${p.name} (${p.priceBuy}): ${p.scope}`),
      footer: 'Vorläufige Richtpreise netto · Modular erweiterbar',
    },
    {
      eyebrow: 'ANGEBOTE · KALKULATION',
      heading: questions[0].entries[2][0],
      body: questions[0].entries[2][1],
      footer: 'Unverbindliche Ersteinschätzung anfordern',
    },
  ],
  kontakt: [
    {
      eyebrow: 'KONTAKT · IN 3 SCHRITTEN',
      heading: 'Ihr Projekt starten',
      bullets: [
        '1. Vorhaben und Ziel kurz beschreiben',
        '2. Kontaktdaten angeben',
        '3. Anfrage direkt absenden',
      ],
      footer: 'Direkt im Formular rechts starten',
    },
    {
      eyebrow: 'KONTAKT · ERSTE ANFRAGE',
      heading: questions[0].entries[0][0],
      body: questions[0].entries[0][1],
      footer: 'Unverbindliche Rückmeldung zu Umfang & Ablauf',
    },
    {
      eyebrow: 'KONTAKT · BERATUNG',
      heading: questions[0].entries[1][0],
      body: questions[0].entries[1][1],
      footer: 'Klicken & Anfrage rechts ausfüllen',
    },
  ],
}

export const mainDisplaySlides = [
  {
    kind: 'brand' as const,
    tagline: 'Digitale Welten,',
    tagline2: 'die man erleben kann.',
    subline: 'Webseiten, die man betreten kann.',
  },
  {
    kind: 'promise' as const,
    eyebrow: 'MAUSORBIT · LEISTUNGSVERSPRECHEN',
    heading: 'Maximal flexibel. Kosteneffizient.',
    bullets: [
      'Maximal kundenorientiert & individuell',
      'Innovative Open-Source-Technologien',
      'Lokal, schnell und barrierefrei nutzbar',
    ],
  },
  {
    kind: 'modes' as const,
    eyebrow: 'MAUSORBIT · ZWEI ANSICHTEN',
    heading: 'Classic & 3D Experience Hall',
    bullets: [
      'Synchronisierte Inhalte aus einer Quelle',
      'Klassische Website & begehbare 3D-Halle',
      'Nahtloser Wechsel jederzeit möglich',
    ],
  },
]

export function getSlidesForPanel(id: PanelId): PresentationSlide[] {
  return decks[id] ?? [{ eyebrow: 'MAUSORBIT', heading: panels.find(p => p.id === id)?.label ?? id, footer: '' }]
}
