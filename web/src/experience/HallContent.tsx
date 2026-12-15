import { Link } from 'react-router-dom'
import services from '../services.json'
import { cases, githubTools, packages, priceNote, questions } from '../site-content'
import ProjectForm from '../ProjectForm'
import type { Panel } from './panels'

export default function HallContent({ panel, compact }: { panel?: Panel; compact: boolean }) {
  const service = services.find(item => item.slug === panel?.service)
  return <article className="card hall-content" aria-labelledby="hall-content-title">
    <h2 id="hall-content-title" aria-live="polite">{panel?.label ?? 'Die Halle im Überblick'}</h2>
    {!panel && <p>Sieben Stationen führen Sie zu Leistungen, Beispielen, Angeboten und Kontakt.</p>}
    {service && <>
      <p>{service.summary}</p>
      <details className="content-detail" open={!compact}>
        <summary>Beispiel und Leistungsumfang</summary>
        <p>{service.example}</p>
        <ul className="check-list">{service.features.map(item => <li key={item}>{item}</li>)}</ul>
      </details>
      <Link to={'/kontakt?leistung=' + service.slug}>{service.cta}</Link>
    </>}
    {panel?.id === 'portfolio' && <>
      <p>Open-Source-Tools auf GitHub und Projektkonzepte aus Kundensicht.</p>
      <details className="content-detail" open>
        <summary>Open-Source-Tools auf GitHub ({githubTools.length})</summary>
        <ul className="check-list">
          {githubTools.map(tool => <li key={tool.name}>
            <strong>{tool.name}</strong>: {tool.summary}{' '}
            {tool.url ? <a href={tool.url} target="_blank" rel="noopener noreferrer">Auf GitHub ansehen ↗</a> : <span>GitHub-Link folgt nach Veröffentlichung.</span>}
          </li>)}
        </ul>
      </details>
      {cases.map(item => <details className="content-detail" key={item.slug}>
        <summary>{item.title}</summary>
        <img src={'/visuals/' + item.slug + '.svg'} alt="" width="600" height="390" loading="lazy"
          className="illustration" />
        <p>{item.solution}</p>
      </details>)}
    </>}
    {panel?.id === 'preise' && <>
      <p>{priceNote}</p>
      {packages.map(item => <details className="content-detail" key={item.name}>
        <summary>{item.name}</summary>
        <p><strong>{item.priceSummary}</strong></p>
        <p>{item.scope}</p>
        <p>{item.driver}</p>
      </details>)}
    </>}
    {panel?.id === 'kontakt' && <ProjectForm selected="" />}
    {panel?.id !== 'kontakt' && <details className="content-detail">
      <summary>Häufige Fragen</summary>
      <ul className="check-list">{questions[0].entries.map(([question]) => <li key={question}>{question}</li>)}</ul>
      <Link to="/faq">Alle Antworten lesen</Link>
    </details>}
    {panel && <div className="actions"><Link className="button secondary" to={panel.route}>
      {panel.label} in Classic öffnen
    </Link></div>}
  </article>
}
