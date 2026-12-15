import { Link, useParams } from 'react-router-dom'
import PageIntro from './PageIntro'
import { NotFound } from './StatusPages'
import { groups } from './service-groups'
import type { Service } from './service-groups'
import services from './services.json'

export function Illustration({ service }: { service: Service }) {
  return <img className="illustration" src={'/visuals/' + service.slug + '.svg'} alt=""
    width="600" height="390" loading="lazy" decoding="async" />
}

function ServiceCards({ items }: { items: Service[] }) {
  return <div className="cards">{items.map(service => <article className="card visual-card" key={service.slug}>
    <Illustration service={service} />
    <div className="card-body">
      <h3><Link to={'/leistungen/' + service.slug}>{service.title}</Link></h3>
      <p>{service.summary}</p>
    </div>
  </article>)}</div>
}

export function Home() {
  return <>
    <section className="hero">
      <div className="wrap hero-inner">
        <div>
          <p className="eyebrow">MausOrbit · Web, Apps, KI und 360°</p>
          <h1>Digitale Welten,<br /><span>die man erleben kann.</span></h1>
          <p className="lede">Zeigen Sie Räume, bevor Gäste ankommen. Machen Sie Produkte leichter erklärbar. Oder erleichtern Sie Ihrem Team einen aufwendigen Arbeitsschritt mit einer passenden Website, App oder KI-Anwendung.</p>
          <div className="actions"><Link className="button" to="/leistungen">Leistungen entdecken</Link><Link className="button secondary" to="/kontakt">Projekt unverbindlich besprechen</Link></div>
        </div>
        <img className="hero-image" src="/branding/hero.webp" alt="MausOrbit Cybermouse in leuchtend blauen Orbitalringen"
          width="900" height="900" fetchPriority="high" />
      </div>
    </section>
    <section className="wrap section">
      <h2>Was möchten Sie erreichen?</h2>
      <p className="lede">Wählen Sie Ihr Ziel. Die Beispiele helfen Ihnen dabei, die passende Leistung zu finden.</p>
      <div className="cards">{groups.map(group => <article className="card visual-card" key={group.title}>
        <Illustration service={services.find(service => service.slug === group.slugs[0])!} />
        <div className="card-body"><h3>{group.title}</h3><p>{group.description}</p>
          <ul>{services.filter(service => group.slugs.includes(service.slug)).map(service =>
            <li key={service.slug}><Link to={'/leistungen/' + service.slug}>{service.title}</Link></li>)}</ul>
        </div>
      </article>)}</div>
    </section>
    <section className="band"><div className="wrap section feature">
      <div><h2>Sie bringen die Idee. Wir klären den Weg.</h2><p>Erzählen Sie uns, für wen das Projekt gedacht ist und was heute noch schwerfällt. Gemeinsam finden wir heraus, welche erste Version schon etwas bewirken kann.</p><Link to="/ueber-uns">So arbeiten wir mit Ihnen zusammen</Link></div>
      <ol className="process">
        <li><strong>Verstehen.</strong> Wir klären Ziel, Zielgruppe und vorhandene Inhalte.</li>
        <li><strong>Abstecken.</strong> Sie erfahren, welche Funktionen, Inhalte und Schritte sinnvoll sind.</li>
        <li><strong>Umsetzen.</strong> Sie prüfen den Entwurf und das Ergebnis anhand der vereinbarten Anforderungen.</li>
        <li><strong>Übergeben.</strong> Wir klären, wie Sie die Lösung weiter nutzen und pflegen können.</li>
      </ol>
    </div></section>
    <section className="wrap section feature">
      <div><h2>Wie könnte das für Sie aussehen?</h2><p>Sehen Sie am Beispiel eines Veranstaltungsorts, eines Showrooms oder eines Regals, wie aus einer Kundenfrage eine digitale Lösung wird.</p><Link to="/portfolio">Drei Projektideen ansehen</Link></div>
      <div className="card"><h3>Sie haben schon etwas im Kopf?</h3><p>Ein paar Sätze genügen. Schreiben Sie uns, was sich für Ihre Kunden oder Ihr Team verbessern soll.</p><Link className="button" to="/kontakt">Projektidee beschreiben</Link></div>
    </section>
  </>
}

export function Services({ immersive = false }: { immersive?: boolean }) {
  const relevantGroups = immersive ? groups.slice(0, 1) : groups
  const items = immersive ? services.filter(service => groups[0].slugs.includes(service.slug)) : services
  return <>
    <PageIntro label="Leistungen" title={immersive ? '360° Welten' : 'Digitale Lösungen im Überblick'}
      description={immersive
        ? 'Lassen Sie Menschen einen Ort erkunden, Produkte entdecken oder einer Geschichte durch mehrere Stationen folgen.'
        : 'Beginnen Sie mit dem, was Sie erreichen möchten. Zu jeder Leistung finden Sie ein Beispiel, den möglichen Umfang und Hinweise für die Planung.'} />
    <section className="wrap section">
      <h2>{immersive ? 'Welches Erlebnis passt zu Ihrem Ziel?' : 'Nach Ihrem Ziel einsteigen'}</h2>
      <ul className="section-links" aria-label="Leistungen nach Ziel">
        {relevantGroups.flatMap(group => immersive ? items.map(service =>
          <li key={service.slug}><Link to={'/leistungen/' + service.slug}>{service.title}</Link></li>) :
          <li key={group.title}><a href={'#gruppe-' + group.slugs[0]}>{group.title}</a></li>)}
      </ul>
      {immersive && <p className="lede">Ein Rundgang zeigt einen Ort. Ein Showroom führt zu Produkten. Eine 360° Website verbindet gewohnte Webseiten mit einer räumlichen Ansicht. Eine Erlebniswelt baut eine Geschichte oder Aufgabe um mehrere Stationen auf.</p>}
      {relevantGroups.map(group => <section className="service-group" id={'gruppe-' + group.slugs[0]} key={group.title}>
        <h2>{group.title}</h2><p>{group.description}</p>
        <ServiceCards items={items.filter(service => group.slugs.includes(service.slug))} />
      </section>)}
    </section>
    <section className="band"><div className="wrap section"><h2>Welche Lösung passt zu Ihrer Idee?</h2>
      <p>Beschreiben Sie das Ziel in Ihren eigenen Worten. Im Formular können Sie die Auswahl der Leistung offenlassen.</p>
      <Link className="button" to="/kontakt">Beratung anfragen</Link>
    </div></section>
  </>
}

export function ServiceDetail() {
  const { slug } = useParams()
  const service = services.find(item => item.slug === slug)
  if (!service) return <NotFound />
  const contact = '/kontakt?leistung=' + service.slug
  const related = services.filter(item => item.slug !== service.slug &&
    groups.find(group => group.slugs.includes(service.slug))?.slugs.includes(item.slug))
  return <>
    <section className="page-intro"><div className="wrap feature">
      <div><Link to="/leistungen">← Alle Leistungen</Link><p className="eyebrow">{service.title}</p>
        <h1>{service.heading}</h1><p className="lede">{service.summary}</p>
        <Link className="button" to={contact}>{service.cta}</Link>
      </div><Illustration service={service} />
    </div></section>
    <section className="wrap section feature">
      <div><h2>Wann lohnt sich das?</h2><p>{service.description}</p><p><strong>Geeignet für</strong> {service.audience}</p></div>
      <article className="card"><h2>So könnte es aussehen</h2><p>{service.example}</p></article>
    </section>
    <section className="band"><div className="wrap section feature">
      <div><h2>Was kann das Projekt umfassen?</h2>
        <ul className="check-list">{service.features.map(feature => <li key={feature}>{feature}</li>)}</ul>
      </div>
      <div><h2>Was hilft uns beim Einstieg?</h2><p>{service.inputs}</p>
        <details className="content-detail"><summary>Technik und Umsetzung</summary><p>{service.technical}</p></details>
        <details className="content-detail"><summary>{service.question}</summary><p>{service.answer}</p></details>
      </div>
    </div></section>
    <section className="wrap section feature">
      <div><h2>Passt das zu Ihrem Projekt?</h2><p>{service.prompt}</p>
        <Link className="button" to={contact}>{service.cta}</Link>
      </div>
      <div><h2>Ähnliche Leistungen</h2><ul className="check-list">{related.map(item =>
        <li key={item.slug}><Link to={'/leistungen/' + item.slug}>{item.title}</Link></li>)}</ul></div>
    </section>
  </>
}
