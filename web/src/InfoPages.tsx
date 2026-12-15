import { Link, useSearchParams } from 'react-router-dom'
import PageIntro from './PageIntro'
import ProjectForm from './ProjectForm'
import { Illustration } from './ServicePages'
import services from './services.json'
import { cases, githubTools, packages, priceNote, questions, specialOffers } from './site-content'

export function Offers() {
  return <>
    <PageIntro label="Angebote" title="Welcher Umfang passt zu Ihrem Projekt?"
      description="Vergleichen Sie vier Einstiege für Website und 360° inklusive vorläufiger Richtpreise für Kauf und Miete. Zu jedem Paket sehen Sie Leistungsumfang und Preisfaktoren." />
    <section className="wrap section">
      <div className="comparison">{packages.map(item => <article className="card" key={item.name}>
        <h2>{item.name}</h2><p>{item.fit}</p><dl>
          <dt>Möglicher Umfang</dt><dd>{item.scope}</dd><dt>Wovon hängt der Preis ab?</dt><dd>{item.driver}</dd>
          <dt>Richtpreis (Kauf)</dt><dd>{item.priceBuy}</dd>
          <dt>Richtpreis (Miete)</dt><dd>{item.priceRent}</dd>
        </dl><Link to={'/kontakt?leistung=' + item.slug}>{item.name} besprechen</Link>
      </article>)}</div>
      <p className="notice">{priceNote}</p>
      <div className="cards" style={{ marginTop: '1.5rem' }}>{specialOffers.map(offer => <article className="card" key={offer.name}>
        <h3>{offer.name}</h3>
        <p><strong>{offer.price}</strong> · {offer.note}</p>
        <Link to={'/kontakt?leistung=' + offer.slug}>Projekt anfragen</Link>
      </article>)}</div>
    </section>
    <section className="band"><div className="wrap section feature">
      <div><h2>Kauf, Miete oder individuelles Projekt</h2><p>Beim Kauf klären wir, was übergeben wird und wer den Betrieb übernimmt. Bei einem Mietmodell gehören Laufzeit, laufende Leistungen und Kosten in das Angebot. Für Apps, KI, Konfiguratoren und andere Sonderprojekte stimmen wir den Umfang individuell ab.</p></div>
      <div><h2>Was steht im Angebot?</h2><p>Sie sollen Leistungen, benötigte Vorarbeiten, laufende Kosten und Abnahme nachvollziehen können. Für eine erste Einordnung genügen das Ziel, vorhandene Inhalte und, falls bekannt, ein Wunschtermin.</p>
        <Link className="button" to="/kontakt">Projektangebot anfragen</Link></div>
    </div></section>
  </>
}

export function Portfolio() {
  return <>
    <PageIntro label="Portfolio" title="Open-Source-Tools & Projektideen"
      description="Open-Source-Werkzeuge auf GitHub, die Lernplattform MausOrbit Education und Projektkonzepte aus Kundensicht." />
    <section className="wrap section">
      <h2>MausOrbit Open-Source-Tools auf GitHub</h2>
      <div className="cards">{githubTools.map(tool => <article className="card" key={tool.name}>
        <h3>{tool.name}</h3>
        <p>{tool.summary}</p>
        {tool.url ? <a href={tool.url} target="_blank" rel="noopener noreferrer">Repository auf GitHub öffnen ↗</a> : <span>GitHub-Link folgt nach Veröffentlichung.</span>}
      </article>)}</div>
    </section>
    <section className="wrap section"><div className="cards">{cases.map(item => <article className="card visual-card" key={item.slug}>
      <Illustration service={services.find(service => service.slug === item.slug)!} />
      <div className="card-body"><h2>{item.title}</h2><dl>
        <dt>Ausgangslage</dt><dd>{item.challenge}</dd><dt>So erlebt es der Besucher</dt><dd>{item.solution}</dd>
        <dt>Sinnvoller erster Schritt</dt><dd>{item.result}</dd>
      </dl><Link to={'/leistungen/' + item.slug}>{services.find(service => service.slug === item.slug)?.title} kennenlernen</Link></div>
    </article>)}</div></section>
    <section className="band"><div className="wrap section"><h2>Erkennen Sie eine ähnliche Aufgabe?</h2>
      <p>Schildern Sie uns Ihren konkreten Fall. Gemeinsam klären wir, was ein erster Entwurf beantworten soll.</p><Link className="button" to="/kontakt">Eigenes Projekt schildern</Link>
    </div></section>
  </>
}

export function About() {
  return <>
    <PageIntro label="Über MausOrbit" title="Wir machen Technik gemeinsam planbar"
      description="MausOrbit verbindet Webentwicklung, 3D und KI. Wir beginnen beim Alltag Ihrer Kunden oder Ihres Teams und klären mit Ihnen, welche Technik dafür sinnvoll ist." />
    <section className="wrap section feature">
      <div><h2>Ein gemeinsames Verständnis zuerst</h2><p>Vor der Gestaltung besprechen wir, welche Aufgaben Ihre Besucher erledigen sollen. Soll ein Gast einen Eingang finden, ein Interessent eine Variante auswählen oder Ihr Team einen Vorgang schneller nachverfolgen können?</p><p>Wir setzen Prioritäten und halten fest, woran Sie das Ergebnis bei der Abnahme erkennen können.</p></div>
      <article className="card"><h2>Wie die Lösung zu Ihnen passt</h2><p>Nach Möglichkeit setzen wir offene Technik und dokumentierte Schnittstellen ein. Das erleichtert es, Inhalte oder Funktionen später weiterzuentwickeln. Wer die Anwendung betreibt, pflegt und aktualisiert, klären wir beim Projektstart.</p></article>
    </section>
    <section className="band"><div className="wrap section feature">
      <div><h2>Was Sie im Projekt entscheiden</h2><p>Sie geben Rückmeldung zu Entwurf und Inhalten, bestimmen zusammen mit uns den sinnvollen Umfang und prüfen die Lösung anhand der vereinbarten Anforderungen.</p><Link to="/angebote">Projektumfang und Modelle vergleichen</Link></div>
      <div><h2>Lassen Sie uns über Ihre Idee sprechen</h2><p>Ein bestehender Webauftritt, ein Entwurf oder eine kurze Beschreibung geben uns einen guten Ausgangspunkt.</p><Link className="button" to="/kontakt">Projektidee beschreiben</Link></div>
    </div></section>
  </>
}

export function FAQ() {
  return <>
    <PageIntro label="FAQ" title="Häufige Fragen" description="Antworten zur ersten Anfrage, zur Umsetzung und dazu, wie Ihr Projekt später betrieben werden kann." />
    <section className="wrap section faq">{questions.map(group => <section key={group.title} className="faq-group">
      <h2>{group.title}</h2>{group.entries.map(([question, answer]) => <details key={question}>
        <summary>{question}</summary><p>{answer}</p></details>)}</section>)}
      <div className="actions"><Link className="button" to="/kontakt">Eigene Frage stellen</Link><Link className="button secondary" to="/angebote">Angebote ansehen</Link></div>
    </section>
  </>
}

export function Contact() {
  const [params] = useSearchParams()
  const selected = services.find(item => item.slug === params.get('leistung'))?.slug ?? ''
  return <>
    <PageIntro label="Kontakt" title="Was möchten Sie möglich machen?"
      description="Ein paar Sätze genügen. Erzählen Sie uns, für wen das Projekt gedacht ist und was einfacher, besser oder anschaulicher werden soll." />
    <section className="wrap section contact-layout">
      <ProjectForm key={selected} selected={selected} />
      <aside className="card" aria-labelledby="contact-next">
        <h2 id="contact-next">Was passiert danach?</h2>
        <p>Wir prüfen Ihre Anfrage und melden uns per E-Mail zu Ihrer Idee und möglichen nächsten Schritten. Gegebenenfalls fragen wir nach Details, damit Sie eine bessere Einschätzung bekommen.</p>
        <p>Ein vorhandener Link oder ein Wunschtermin ist hilfreich, falls Sie ihn schon kennen.</p>
      </aside>
    </section>
  </>
}
