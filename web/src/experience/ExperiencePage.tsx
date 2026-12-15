import { lazy, Suspense, useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import HallContent from './HallContent'
import CanvasBoundary from './CanvasBoundary'
import { findPanel, panels } from './panels'
import type { PanelId, Quality } from './panels'
import type { ScreenRect } from './HallEngine'
import './experience.css'

const Engine = lazy(() => import('./HallEngine'))

const compactQuery = '(max-width: 700px), (max-height: 500px) and (pointer: coarse)'
const motionQuery = '(prefers-reduced-motion: reduce)'

function observeLayout(change: () => void) {
  const queries = [matchMedia(compactQuery), matchMedia(motionQuery)]
  for (const query of queries) query.addEventListener('change', change)
  return () => { for (const query of queries) query.removeEventListener('change', change) }
}

function layoutSnapshot() {
  return Number(matchMedia(compactQuery).matches) + 2 * Number(matchMedia(motionQuery).matches)
}

function LoadingView() {
  return <div className="hall-message" role="status">
    <strong>Die 3D-Halle wird vorbereitet.</strong><progress aria-label="3D-Halle lädt" />
  </div>
}

export default function ExperiencePage() {
  const [params, setParams] = useSearchParams()
  const panel = findPanel(params.get('panel'))
  const layout = useSyncExternalStore(observeLayout, layoutSnapshot)
  const quality: Quality = layout % 2 ? 'compact' : 'full'
  const reducedMotion = layout >= 2
  const [show3d, setShow3d] = useState(true)
  const [attempt, setAttempt] = useState(0)
  const [viewMode, setViewMode] = useState<'home' | 'main'>('home')
  const [glideTick, setGlideTick] = useState(0)
  const [fullscreen, setFullscreen] = useState(false)
  const [panelOverlayOpen, setPanelOverlayOpen] = useState(() => panel?.id === 'kontakt')
  const [screenRect, setScreenRect] = useState<ScreenRect | null>(null)
  const stageRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    function updateFullscreen() {
      setFullscreen(document.fullscreenElement === stageRef.current)
    }
    document.addEventListener('fullscreenchange', updateFullscreen)
    return () => document.removeEventListener('fullscreenchange', updateFullscreen)
  }, [])

  const toggleFullscreen = useCallback(async () => {
    const target = stageRef.current
    if (!target) return
    try {
      if (document.fullscreenElement === target) await document.exitFullscreen()
      else await target.requestFullscreen()
    } catch {
      setFullscreen(false)
    }
  }, [])

  const select = useCallback((id?: PanelId, mode: 'home' | 'main' = 'home', from3dClick = false) => {
    setViewMode(mode)
    setGlideTick(value => value + 1)
    if (id && id === panel?.id) {
      if (from3dClick) setPanelOverlayOpen(open => !open)
      return
    }
    setPanelOverlayOpen(id === 'kontakt')
    const next = new URLSearchParams(params)
    if (id) next.set('panel', id)
    else next.delete('panel')
    setParams(next, { preventScrollReset: true })
  }, [panel?.id, params, setParams])

  const fallback = <div className="hall-message" role="status">
    <strong>Die 3D-Ansicht ist gerade nicht verfügbar.</strong>
    <p>Alle Themen und Classic-Seiten sind weiterhin erreichbar.</p>
    <button className="secondary" type="button" onClick={() => setAttempt(value => value + 1)}>3D erneut laden</button>
  </div>

  return <section className="hall-page" aria-labelledby="hall-title">
    <div className="wrap">
      <div className="hall-intro">
        <div>
          <p className="eyebrow">MausOrbit · 3D</p>
          <h1 id="hall-title">Experience Hall</h1>
          <p>Klicken Sie auf den Boden oder ein Panel zum Hinschweben — ziehen zum Umsehen.</p>
        </div>
        <Link className="button secondary" to={panel?.route ?? '/classic'}>Classic öffnen</Link>
      </div>
      <div className="hall-layout">
        <div ref={stageRef} className={'hall-stage' + (show3d ? ' hall-stage-immersive' : '')}
          onKeyDown={event => { if (event.key === 'Escape' && panelOverlayOpen) setPanelOverlayOpen(false) }}>
          <div className="hall-scene">
            {show3d ? <CanvasBoundary key={attempt} fallback={<div className="hall-message" role="status">
              <strong>Die 3D-Ansicht ist gerade nicht verfügbar.</strong>
              <p>Alle Themen und Classic-Seiten sind weiterhin erreichbar.</p>
              <button type="button" className="secondary" onClick={() => window.location.reload()}>Seite neu laden</button>
            </div>}>
              <Suspense fallback={<LoadingView />}>
                <Engine panel={panel?.id} viewMode={viewMode} glideTick={glideTick}
                  selectPanel={(id, from3d) => select(id, 'home', from3d)}
                  selectMain={() => select(undefined, 'main')}
                  panelOverlayOpen={panelOverlayOpen}
                  onScreenRectChange={setScreenRect}
                  quality={quality} reducedMotion={reducedMotion} loading={<LoadingView />} fallback={fallback} />
              </Suspense>
            </CanvasBoundary> : <div className="hall-message"><p>Textansicht aktiv.</p></div>}

            {show3d && <div className="hall-brand-bar">
              <button type="button" className="hall-brand-logo" onClick={() => select(undefined, 'home')}
                title="Zur Startansicht">
                <img src="/branding/logo.webp" alt="" width="30" height="30" />
                <span>maus<strong>orbit</strong>.de</span>
              </button>
              <Link className="hall-brand-link" to={panel?.route ?? '/classic'}>Classic öffnen</Link>
            </div>}

            {show3d && panel && <div className="hall-panel-action">
              <button type="button" className="hall-panel-action-btn" aria-pressed={panelOverlayOpen}
                onClick={() => setPanelOverlayOpen(open => !open)}>
                {panel.id === 'kontakt'
                  ? (panelOverlayOpen ? 'Kontaktformular schließen' : 'Kontaktformular öffnen')
                  : (panelOverlayOpen ? `${panel.label} schließen` : `${panel.label} · Details & Funktionen`)}
              </button>
            </div>}

            {show3d && panel && panelOverlayOpen && screenRect && <div className="hall-inpanel-screen"
              role="region" aria-label={`${panel.label} – Interaktiver Panel-Screen`}
              style={{ left: screenRect.left, top: screenRect.top, width: screenRect.width, height: screenRect.height }}>
              <div className="hall-inpanel-head">
                <span className="hall-inpanel-eyebrow">MAUSORBIT · {panel.label.toUpperCase()}</span>
                <button type="button" className="hall-inpanel-close" onClick={() => setPanelOverlayOpen(false)}>
                  ✕ Zurück zur Präsentation
                </button>
              </div>
              <div className="hall-inpanel-body">
                <HallContent panel={panel} compact={false} />
              </div>
            </div>}
          </div>

          <div className="hall-dock-wrap">
            <nav className="hall-dock" aria-label="Themen der Experience Hall">
              <div className="hall-dock-actions">
                <button type="button" className="hall-dock-btn hall-dock-home"
                  aria-pressed={!panel && viewMode === 'home'} onClick={() => select(undefined, 'home')}>Home</button>
              </div>
              <span className="hall-dock-sep" aria-hidden="true" />
              <div className="hall-dock-group">
                {panels.slice(0, 3).map(item => <button key={item.id} type="button" className="hall-dock-btn"
                  aria-pressed={item.id === panel?.id} onClick={() => select(item.id)}>{item.label}</button>)}
                <button type="button" className="hall-dock-btn hall-dock-home"
                  aria-pressed={!panel && viewMode === 'main'} onClick={() => select(undefined, 'main')}>MausOrbit</button>
                {panels.slice(3).map(item => <button key={item.id} type="button" className="hall-dock-btn"
                  aria-pressed={item.id === panel?.id} onClick={() => select(item.id)}>{item.label}</button>)}
              </div>
              <span className="hall-dock-sep" aria-hidden="true" />
              <div className="hall-dock-actions">
                {show3d && document.fullscreenEnabled && <button type="button" className="hall-dock-btn"
                  aria-pressed={fullscreen} onClick={() => void toggleFullscreen()}>
                  {fullscreen ? 'Vollbild beenden' : 'Vollbild'}
                </button>}
                <button type="button" className="hall-dock-btn" onClick={() => setShow3d(value => !value)}>
                  {show3d ? 'Textansicht' : '3D-Ansicht öffnen'}
                </button>
              </div>
            </nav>
          </div>
        </div>
        {!(show3d && panelOverlayOpen && screenRect)
          ? <HallContent panel={panel} compact={quality === 'compact'} />
          : <aside className="card hall-content">
            <h2>{panel?.label}</h2>
            <p>Die interaktive Ansicht ist direkt im 3D-Panel geöffnet.</p>
            <button type="button" className="secondary" onClick={() => setPanelOverlayOpen(false)}>
              Im 3D-Panel schließen
            </button>
          </aside>}
      </div>
    </div>
  </section>
}
