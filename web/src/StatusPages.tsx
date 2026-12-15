import { Link } from 'react-router-dom'
import PageIntro from './PageIntro'
import roadmap from './roadmap.json'

type LegalSection = { heading: string; paragraphs: string[]; bullets?: string[] }

const legalContent: Record<'impressum' | 'datenschutz' | 'agb', {
  title: string
  description: string
  basisHref: string
  basisLabel: string
  sections: LegalSection[]
}> = {
  impressum: {
    title: 'Impressum',
    description: 'Pflichtangaben nach § 5 DDG und § 18 Abs. 2 MStV sowie Bild-, Audio- und Modellnachweise. Individuelle Anbieterdaten vor Veröffentlichung prüfen.',
    basisHref: 'https://www.gesetze-im-internet.de/ddg/__5.html',
    basisLabel: '§ 5 DDG',
    sections: [
      {
        heading: 'Angaben gemäß § 5 DDG',
        paragraphs: [
          'MausOrbit – Digitale Erlebniswelten, Webentwicklung, Apps & KI',
          'Diensteanbieter: [Platzhalter: Vollständiger Name oder Firma und Rechtsform]',
          'Anschrift: [Platzhalter: Straße, Hausnummer, PLZ Ort, Deutschland]',
        ],
      },
      {
        heading: 'Kontakt',
        paragraphs: [
          'E-Mail: [Platzhalter: kontakt@mausorbit.de]',
          'Telefon: [Platzhalter: +49 ...]',
          'Website: https://mausorbitde.netlify.app',
        ],
      },
      {
        heading: 'Umsatzsteuer, Register & Inhaltlich Verantwortlicher',
        paragraphs: [
          'Umsatzsteuer-ID: [Platzhalter: USt-IdNr. gemäß § 27a UStG oder Hinweis auf § 19 UStG Kleinunternehmerregelung]',
          'Registergericht / Registernummer (sofern vorhanden): [Platzhalter: Amtsgericht / HRB ...]',
          'Inhaltlich verantwortlich gemäß § 18 Abs. 2 MStV: [Platzhalter: Name und Anschrift wie oben]',
        ],
      },
      {
        heading: 'Verbraucherstreitbeilegung (§ 36 VSBG)',
        paragraphs: [
          'Wir sind weder verpflichtet noch grundsätzlich bereit, an Streitbeilegungsverfahren vor einer Verbraucherschlichtungsstelle teilzunehmen.',
        ],
      },
    ],
  },
  datenschutz: {
    title: 'Datenschutzerklärung',
    description: 'Informationen zur Verarbeitung personenbezogener Daten gemäß Art. 13 DSGVO (inklusive Netlify-Hosting und Formspree-Kontaktformular).',
    basisHref: 'https://eur-lex.europa.eu/legal-content/DE/TXT/?uri=CELEX%3A32016R0679',
    basisLabel: 'Art. 13 DSGVO',
    sections: [
      {
        heading: '1. Verantwortliche Stelle',
        paragraphs: [
          'Verantwortlich für die Datenverarbeitung auf dieser Website ist: [Platzhalter: Name / Firma, Anschrift, E-Mail-Adresse wie im Impressum].',
        ],
      },
      {
        heading: '2. Hosting über Netlify & Zugriffsdaten',
        paragraphs: [
          'Diese Website wird bei Netlify, Inc. (2325 3rd Street, Suite 29, San Francisco, CA 94104, USA) gehostet. Beim Aufruf der Seiten erfasst der Webserver technisch notwendige Protokolldaten (u. a. IP-Adresse, Datum, Uhrzeit, angeforderte URL, Browsertyp), um Auslieferung, Stabilität und Sicherheit zu gewährleisten (Art. 6 Abs. 1 lit. f DSGVO).',
          'Die Datenübertragung erfolgt SSL-/TLS-verschlüsselt. Mit Netlify besteht eine Vereinbarung zur Auftragsverarbeitung (DPA gemäß Art. 28 DSGVO); Übermittlungen in die USA werden über das EU-US Data Privacy Framework (DPF) sowie EU-Standardvertragsklauseln (SCC) abgesichert.',
        ],
      },
      {
        heading: '3. Kontaktformular über Formspree',
        paragraphs: [
          'Wenn Sie das Projektformular absenden, werden Ihre Eingaben (ausgewählte Leistung, Projektbeschreibung, Name und E-Mail-Adresse) über den Dienst Formspree, Inc. (USA) an unser Zielpostfach weitergeleitet.',
          'Die Verarbeitung erfolgt zur Bearbeitung Ihrer vorvertraglichen oder allgemeinen Anfrage (Art. 6 Abs. 1 lit. b bzw. lit. f DSGVO). Ihre Angaben werden nur so lange gespeichert, wie dies für die Bearbeitung und etwaige gesetzliche Aufbewahrungsfristen erforderlich ist. Auch Formspree stützt Drittlandtransfers auf Standardvertragsklauseln und setzt technische Schutzmechanismen gegen Missbrauch ein.',
        ],
      },
      {
        heading: '4. Lokale Ressourcen ohne Tracking',
        paragraphs: [
          'Wir setzen keine Werbe-Cookies, keine externen Webfont-CDNs und keine Reichweiten-Tracker ein. Alle 3D-Modelle, Texturen, SVG-Grafiken und Sprachdateien werden direkt vom eigenen Hosting-Ursprung geladen.',
        ],
      },
      {
        heading: '5. Ihre Betroffenenrechte',
        paragraphs: [
          'Sie haben im Rahmen der gesetzlichen Vorgaben jederzeit folgende Rechte:',
        ],
        bullets: [
          'Auskunft über Ihre gespeicherten Daten (Art. 15 DSGVO)',
          'Berichtigung unrichtiger Daten (Art. 16 DSGVO)',
          'Löschung oder Einschränkung der Verarbeitung (Art. 17, 18 DSGVO)',
          'Datenübertragbarkeit (Art. 20 DSGVO) und Widerspruch (Art. 21 DSGVO)',
          'Widerruf erteilter Einwilligungen (Art. 7 Abs. 3 DSGVO) sowie Beschwerde bei einer Datenschutzaufsichtsbehörde (Art. 77 DSGVO)',
        ],
      },
    ],
  },
  agb: {
    title: 'Allgemeine Geschäftsbedingungen',
    description: 'Vorläufige Geschäftsbedingungen für Webentwicklung, 360°-Erlebniswelten, Apps und KI-Lösungen (§§ 305 ff. BGB). Vor produktiver Verwendung juristisch prüfen.',
    basisHref: 'https://www.gesetze-im-internet.de/bgb/__305.html',
    basisLabel: '§ 305 BGB',
    sections: [
      {
        heading: '1. Geltungsbereich & Vertragstyp',
        paragraphs: [
          'Diese AGB gelten für Verträge zwischen MausOrbit ([Platzhalter: Rechtsform/Inhaber]) und seinen Kunden über Konzeption, Gestaltung, Programmierung, 3D-/360°-Umsetzungen und digitale Anwendungen.',
          'Individuelle Entwicklungs- und Gestaltungsprojekte (z. B. Websites, 360°-Showrooms, Apps) werden vorbehaltlich abweichender Vereinbarung als Werkvertrag (§ 631 BGB), laufende Beratung, Hosting, Pflege oder zeitbasierte Unterstützung als Dienstvertrag (§ 611 BGB) erbracht.',
        ],
      },
      {
        heading: '2. Angebote & vorläufige Richtpreise',
        paragraphs: [
          'Auf der Website genannte Preise sind vorläufige Richtwerte zur ersten Orientierung. Verbindliche Preise, Leistungsumfänge und Termine ergeben sich ausschließlich aus dem individuellen schriftlichen Angebot.',
        ],
      },
      {
        heading: '3. Mitwirkungspflichten des Kunden',
        paragraphs: [
          'Der Kunde stellt erforderliche Inhalte (Texte, Markenmaterial, rechtlich freigegebene Medien, Zugänge) rechtzeitig bereit. Verzögerungen durch fehlende Zuarbeit verlängern vereinbarte Ausführungsfristen angemessen.',
        ],
      },
      {
        heading: '4. Abnahme (§ 640 BGB)',
        paragraphs: [
          'Nach Bereitstellung des vereinbarten Werks prüft der Kunde die Leistung innerhalb von 14 Tagen. Erfolgt innerhalb dieser Frist keine begründete Rüge wesentlicher Mängel oder wird das Ergebnis produktiv genutzt, gilt das Werk als abgenommen.',
        ],
      },
      {
        heading: '5. Vergütung & Nutzungsrechte (§ 31 UrhG)',
        paragraphs: [
          'Bei Kaufmodellen erwirbt der Kunde die vertraglich vereinbarten Nutzungsrechte erst mit vollständiger Zahlung der vereinbarten Vergütung. Bei Mietmodellen gilt das Nutzungsrecht für die vereinbarte Vertragslaufzeit.',
          'Eingesetzte Open-Source-Komponenten (z. B. MIT-, Apache-2.0- oder CC-Lizenzen) unterliegen vorrangig den jeweiligen Open-Source-Lizenzbedingungen.',
        ],
      },
      {
        heading: '6. Gewährleistung, Haftung & Schlussbestimmungen',
        paragraphs: [
          'MausOrbit haftet unbeschränkt für Vorsatz, grobe Fahrlässigkeit sowie Schäden aus der Verletzung von Leben, Körper oder Gesundheit. Bei leichter Fahrlässigkeit wird – soweit gesetzlich zulässig – nur bei Verletzung wesentlicher Vertragspflichten und begrenzt auf den vertragstypischen, vorhersehbaren Schaden gehaftet.',
          'Es gilt das Recht der Bundesrepublik Deutschland. Sollten einzelne Bestimmungen unwirksam sein, bleibt die Wirksamkeit der übrigen Bestimmungen unberührt.',
        ],
      },
    ],
  },
}

export function Legal({ kind }: { kind: keyof typeof legalContent }) {
  const { title, description, basisHref, basisLabel, sections } = legalContent[kind]
  return <><PageIntro label="Rechtliches" title={title} description={description} />
    <section className="wrap section legal-doc">
      {sections.map(section => <article key={section.heading} style={{ marginBottom: '1.75rem' }}>
        <h2>{section.heading}</h2>
        {section.paragraphs.map(text => <p key={text}>{text}</p>)}
        {section.bullets && <ul className="check-list">{section.bullets.map(item => <li key={item}>{item}</li>)}</ul>}
      </article>)}
      <p>Rechtsgrundlage: <a href={basisHref} target="_blank" rel="noopener">{basisLabel}</a></p>
      {kind === 'impressum' && <article style={{ marginTop: '2rem' }}>
        <h2>Bild-, Audio- und 3D-Modellnachweise</h2>
        <ul className="check-list">
          <li><strong>Markenbilder, Vektorgrafiken, Hallenarchitektur & 3D-Avatar:</strong> Eigenerstellung von MausOrbit.</li>
          <li><strong>Wanderfalke (CC BY 4.0):</strong> <a href="https://vinish.dev/free-3d-models/eagles-hawks-and-owls#peregrine-falcon" target="_blank" rel="noopener">Peregrine Falcon von Vinish.dev</a> unter <a href="https://creativecommons.org/licenses/by/4.0/" target="_blank" rel="noopener">CC BY 4.0</a> (für die Experience Hall skaliert und mit animierter Flugbahn versehen).</li>
          <li><strong>Materialien & Naturmodelle (CC0 1.0):</strong> Marble001 & Onyx015 (<a href="https://ambientcg.com/" target="_blank" rel="noopener">ambientCG</a>), Radkow Lake HDRI sowie Pachira Aquatica 01 & Calathea Orbifolia 01 (<a href="https://polyhaven.com/" target="_blank" rel="noopener">Poly Haven</a>), Field Mouse (<a href="https://mint.gg/free-3d-models/field-mouse" target="_blank" rel="noopener">Mint</a>) und Piper-Sprachstimmen (Thorsten-Voice & Piper Mike).</li>
        </ul>
      </article>}
    </section></>
}

export function Roadmap() {
  const tasks = roadmap.phases.flatMap(phase => phase.tasks)
  const done = tasks.filter(task => task.done).length
  const next = tasks.find(task => !task.done)
  return <>
    <PageIntro label={roadmap.release} title="MausOrbit – Mini-Roadmap bis zum Release" description={roadmap.goal} />
    <section className="wrap section roadmap">
      <p>Ausgangsversion <strong>{roadmap.baseline}</strong></p>
      <p>Lokaler Projektordner <code>{roadmap.projectFolder}</code></p>
      <label htmlFor="roadmap-progress">Fortschritt <strong>{done} / {tasks.length} · {Math.round(done / tasks.length * 100)} %</strong></label>
      <progress id="roadmap-progress" value={done} max={tasks.length} />
      <div className="comparison">{roadmap.phases.map((phase, index) => <article className="card" key={phase.title}>
        <h2>Phase {index + 1} · {phase.title}</h2>
        <p>{phase.tasks.filter(task => task.done).length}/{phase.tasks.length} abgeschlossen</p>
        <ol start={phase.tasks[0].id}>{phase.tasks.map(task => <li key={task.id}>
          {task.text}{task.done && <strong> · Geprüft</strong>}</li>)}</ol>
      </article>)}</div>
      <h2>Verbindlicher Arbeitsablauf</h2><ul>{roadmap.workflow.map(step => <li key={step}>{step}</li>)}</ul>
      <p>{roadmap.requirements}</p>
      {next
        ? <p><strong>Nächste offene Aufgabe {String(next.id).padStart(2, '0')} · {next.text}</strong></p>
        : <p><strong>Alle {tasks.length} Classic- & Integrationsaufgaben geprüft.</strong></p>}
    </section>
  </>
}

export function NotFound() {
  return <><PageIntro label="404" title="Seite nicht gefunden" /><div className="wrap section"><Link to="/">Zur Startseite</Link></div></>
}
