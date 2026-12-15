export const panels = [
  { id: 'web', label: 'Web', route: '/leistungen/webentwicklung', service: 'webentwicklung' },
  { id: 'welten', label: '360° Welten', route: '/360-welten', service: '360-webseiten' },
  { id: 'apps', label: 'Apps', route: '/leistungen/app-entwicklung', service: 'app-entwicklung' },
  { id: 'ki', label: 'KI', route: '/leistungen/ki-loesungen', service: 'ki-loesungen' },
  { id: 'portfolio', label: 'Portfolio', route: '/portfolio', service: null },
  { id: 'preise', label: 'Preise', route: '/angebote', service: null },
  { id: 'kontakt', label: 'Kontakt', route: '/kontakt', service: null },
] as const

export type Panel = (typeof panels)[number]
export type PanelId = Panel['id']

export function findPanel(id: string | null) {
  return panels.find(panel => panel.id === id)
}

export function panelAtRoute(path: string) {
  return panels.find(panel => panel.route === path) ??
    (path === '/leistungen/360-webseiten' ? findPanel('welten') : undefined)
}

export function experiencePath(panel?: Panel) {
  return panel ? '/experience?panel=' + panel.id : '/experience'
}

export type Direction = 'forward' | 'back' | 'left' | 'right'
export type Quality = 'compact' | 'full'
