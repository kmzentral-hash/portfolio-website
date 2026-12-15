import { useEffect, useRef } from 'react'
import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom'
import Header from './Header'
import ExperiencePage from './experience/ExperiencePage'
import { About, Contact, FAQ, Offers, Portfolio } from './InfoPages'
import { Home, ServiceDetail, Services } from './ServicePages'
import { Legal, NotFound, Roadmap } from './StatusPages'
import pageTitles from './page-titles.json'
import services from './services.json'
import { normalizePagePath } from './page-path.mjs'

const titles: Readonly<Record<string, string>> = pageTitles

function legacyDestination(hash: string) {
  if (!/^#\/(?![/\\])/.test(hash)) return undefined
  const destination = hash.slice(1)
  const [path] = destination.split(/[?#]/)
  const slug = normalizePagePath(path).slice(1)
  if (services.some(service => service.slug === slug)) {
    return '/leistungen/' + slug + destination.slice(path.length)
  }
  return destination
}

export default function App() {
  const location = useLocation()
  const main = useRef<HTMLElement>(null)
  const previousPage = useRef(location.pathname)
  const pathname = normalizePagePath(location.pathname)
  const legacy = legacyDestination(location.hash)
  useEffect(() => {
    const service = services.find(item => pathname === '/leistungen/' + item.slug)
    const title = service?.title ?? titles[pathname] ?? 'Seite nicht gefunden'
    document.title = title + ' | MausOrbit'
    document.querySelector('meta[name="description"]')?.setAttribute('content',
      service?.summary ?? main.current?.querySelector('.lede')?.textContent ?? title + ' bei MausOrbit')
    const changedPage = previousPage.current !== pathname
    previousPage.current = pathname
    if (location.hash) {
      const target = document.getElementById(location.hash.slice(1))
      target?.scrollIntoView()
      if (target && changedPage) main.current?.focus({ preventScroll: true })
      return
    }
    window.scrollTo(0, 0)
    if (changedPage) main.current?.focus({ preventScroll: true })
  }, [pathname, location.hash])
  return <>
    <a className="skip" href="#main" onClick={event => { event.preventDefault(); main.current?.focus() }}>Zum Inhalt</a>
    <Header />
    <main id="main" ref={main} tabIndex={-1}>
      {legacy ? <Navigate replace to={legacy} /> : <Routes location={{ ...location, pathname }}>
        <Route index element={<ExperiencePage />} />
        <Route path="/classic" element={<Home />} />
        <Route path="/leistungen" element={<Services />} />
        <Route path="/leistungen/:slug" element={<ServiceDetail />} />
        <Route path="/360-welten" element={<Services immersive />} />
        <Route path="/portfolio" element={<Portfolio />} />
        <Route path="/angebote" element={<Offers />} />
        <Route path="/ueber-uns" element={<About />} />
        <Route path="/faq" element={<FAQ />} />
        <Route path="/kontakt" element={<Contact />} />
        <Route path="/impressum" element={<Legal kind="impressum" />} />
        <Route path="/datenschutz" element={<Legal kind="datenschutz" />} />
        <Route path="/agb" element={<Legal kind="agb" />} />
        <Route path="/roadmap" element={<Roadmap />} />
        <Route path="/experience" element={<ExperiencePage />} />
        <Route path="*" element={<NotFound />} />
      </Routes>}
    </main>
    <footer><div className="wrap footer">
      <Link to="/classic" className="footer-brand">MausOrbit</Link>
      <nav aria-label="Rechtliches und Projektstatus">
        <Link to="/impressum">Impressum</Link><Link to="/datenschutz">Datenschutz</Link>
        <Link to="/agb">AGB</Link><Link to="/roadmap">Release-Roadmap</Link>
      </nav>
    </div></footer>
  </>
}
