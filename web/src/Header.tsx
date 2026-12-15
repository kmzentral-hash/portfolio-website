import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import { groups } from './service-groups'
import services from './services.json'
import { experiencePath, findPanel, panelAtRoute } from './experience/panels'
import { normalizePagePath } from './page-path.mjs'

const nav = [['/classic', 'Startseite'], ['/360-welten', '360° Welten'], ['/portfolio', 'Portfolio'], ['/angebote', 'Angebote'], ['/ueber-uns', 'Über uns'], ['/faq', 'FAQ']]

export default function Header() {
  const [open, setOpen] = useState(false)
  const header = useRef<HTMLElement>(null)
  const toggle = useRef<HTMLButtonElement>(null)
  const mega = useRef<HTMLDetailsElement>(null)
  const location = useLocation()
  const pathname = normalizePagePath(location.pathname)
  const inHall = pathname === '/' || pathname === '/experience'
  const activePanel = inHall ? findPanel(new URLSearchParams(location.search).get('panel')) : panelAtRoute(pathname)

  useEffect(() => {
    function closeOutside(event: PointerEvent) {
      if (event.target instanceof Node && !header.current?.contains(event.target)) {
        setOpen(false)
        mega.current?.removeAttribute('open')
      }
    }
    function reset() {
      setOpen(false)
      mega.current?.removeAttribute('open')
    }
    const desktop = matchMedia('(min-width: 1151px)')
    document.addEventListener('pointerdown', closeOutside)
    desktop.addEventListener('change', reset)
    return () => {
      document.removeEventListener('pointerdown', closeOutside)
      desktop.removeEventListener('change', reset)
    }
  }, [])

  function close() {
    setOpen(false)
    mega.current?.removeAttribute('open')
  }

  return <header ref={header} className="header" onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) close()
  }} onKeyDown={event => {
    if (event.key !== 'Escape') return
    if (mega.current?.open) {
      mega.current.open = false
      mega.current.querySelector('summary')?.focus()
    } else if (open) {
      close()
      toggle.current?.focus()
    }
  }}>
    <div className="wrap header-inner">
      <Link to="/classic" className="brand" onClick={close}>
        <img src="/branding/logo.webp" alt="" width="44" height="44" />
        <span>maus<strong>orbit.de</strong></span>
      </Link>
      <button ref={toggle} className="menu-toggle secondary" aria-controls="primary-nav" aria-expanded={open}
        onClick={() => open ? close() : setOpen(true)}>{open ? 'Schließen' : 'Menü'}</button>
      <nav id="primary-nav" aria-label="Hauptnavigation" className={open ? 'navigation open' : 'navigation'}>
        {nav.slice(0, 2).map(([path, label]) => <NavLink key={path} to={path} end onClick={close}>{label}</NavLink>)}
        <details ref={mega} className="mega">
          <summary className={location.pathname.startsWith('/leistungen') ? 'active' : ''}>Leistungen</summary>
          <div className="mega-panel">
            {groups.map(group => <div key={group.title}>
              <strong>{group.menu}</strong>
              {services.filter(service => group.slugs.includes(service.slug)).map(service =>
                <NavLink key={service.slug} to={'/leistungen/' + service.slug} onClick={close}>{service.title}</NavLink>)}
            </div>)}
            <NavLink className="mega-overview" to="/leistungen" end onClick={close}>Alle Leistungen</NavLink>
          </div>
        </details>
        {nav.slice(2).map(([path, label]) => <NavLink key={path} to={path} onClick={close}>{label}</NavLink>)}
        <NavLink to="/kontakt" onClick={close}>Kontakt</NavLink>
      </nav>
      <div className="view-switch" role="group" aria-label="Ansicht">
        <Link to={inHall ? activePanel?.route ?? '/classic' : pathname} className={inHall ? '' : 'selected'} onClick={close}>Classic</Link>
        <NavLink to={experiencePath(activePanel)} onClick={close}>3D · In Entwicklung</NavLink>
      </div>
    </div>
  </header>
}
