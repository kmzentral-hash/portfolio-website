import { useEffect, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import services from './services.json'

const FORMSPREE_ENDPOINT = 'https://formspree.io/f/xvkrkban'

export default function ProjectForm({ selected }: { selected: string }) {
  const [data, setData] = useState({ service: selected, message: '', name: '', email: '' })
  const [step, setStep] = useState(1)
  const [available, setAvailable] = useState<boolean | null>(null)
  const [directFormspree, setDirectFormspree] = useState(false)
  const [sending, setSending] = useState(false)
  const [sent, setSent] = useState(false)
  const [error, setError] = useState('')
  const stepHeading = useRef<HTMLHeadingElement>(null)
  const activeSend = useRef<AbortController | null>(null)

  useEffect(() => {
    const controller = new AbortController()
    fetch('/api/contact', { signal: AbortSignal.any([controller.signal, AbortSignal.timeout(10000)]) }).then(async response => {
      const contentType = response.headers.get('content-type') ?? ''
      if (response.ok && contentType.includes('application/json')) {
        const result = await response.json()
        if (!controller.signal.aborted) {
          setDirectFormspree(false)
          setAvailable(result?.enabled === true)
        }
        return
      }
      // Static hosting (e.g. Netlify without local Node API): submit directly to Formspree
      if (!controller.signal.aborted) {
        setDirectFormspree(true)
        setAvailable(true)
      }
    }).catch(() => {
      if (!controller.signal.aborted) setAvailable(false)
    })
    return () => controller.abort()
  }, [])

  useEffect(() => () => activeSend.current?.abort(), [])

  useEffect(() => {
    if (step > 1 || sent) stepHeading.current?.focus()
  }, [step, sent])

  function update(field: keyof typeof data, value: string) {
    setData(previous => ({ ...previous, [field]: value }))
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (step < 3) {
      if (step === 1 && data.message.trim().length < 20) {
        setError('Bitte beschreiben Sie Ihr Projekt mit mindestens 20 Zeichen.')
        return
      }
      if (step === 2 && !data.name.trim()) {
        setError('Bitte geben Sie Ihren Namen ein.')
        return
      }
      setStep(step + 1)
      return
    }
    if (!available || activeSend.current) return
    const controller = new AbortController()
    activeSend.current = controller
    setSending(true)
    try {
      const endpoint = directFormspree ? FORMSPREE_ENDPOINT : '/api/contact'
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
        body: JSON.stringify(data),
        signal: AbortSignal.any([controller.signal, AbortSignal.timeout(15000)]),
      })
      if (response.status === 429) {
        setError('Es wurden gerade mehrere Anfragen versucht. Bitte warten Sie kurz und versuchen Sie es dann erneut.')
        return
      }
      const result = await response.json()
      if (controller.signal.aborted) return
      if (!response.ok || result?.ok !== true) throw new Error('Versand fehlgeschlagen')
      setSent(true)
      setData({ service: '', message: '', name: '', email: '' })
    } catch {
      if (!controller.signal.aborted) setError('Die Nachricht konnte nicht bestätigt werden. Bitte versuchen Sie es erneut.')
    } finally {
      activeSend.current = null
      if (!controller.signal.aborted) setSending(false)
    }
  }

  const service = services.find(item => item.slug === data.service)

  if (sent) return <div className="card contact-form"><h2 tabIndex={-1} ref={stepHeading}>Anfrage übermittelt</h2>
    <p>Danke für Ihre Anfrage. Formspree hat sie angenommen.</p><Link to="/">Zur Startseite</Link></div>

  return <form className="card contact-form" onSubmit={submit}>
    <p className="eyebrow">Schritt {step} von 3</p>
    <h2 tabIndex={-1} ref={stepHeading}>{['Ihr Projekt', 'Ihre Kontaktdaten', 'Anfrage prüfen'][step - 1]}</h2>
    {available === false && <p className="notice">Der E-Mail-Versand ist in dieser Installation noch nicht eingerichtet. Sie können die Anfrage bis zur Vorschau vorbereiten.</p>}
    {step === 1 && <>
      <label htmlFor="service">Leistung <span className="field-note">(optional)</span></label>
      <select id="service" value={data.service} onChange={event => update('service', event.target.value)}>
        <option value="">Ich bin noch unsicher und möchte beraten werden</option>
        {services.map(service => <option key={service.slug} value={service.slug}>{service.title}</option>)}
      </select>
      <label htmlFor="message">Was möchten Sie umsetzen?</label>
      <p className="field-help" id="message-help">{service?.prompt ??
        'Beschreiben Sie das Ziel und für wen es gedacht ist. Nennen Sie gern, was heute noch schwierig ist.'}</p>
      <textarea id="message" aria-describedby="message-help" rows={5} required minLength={20} maxLength={4000} value={data.message}
        onChange={event => update('message', event.target.value)} />
    </>}
    {step === 2 && <>
      <label htmlFor="name">Name</label>
      <input id="name" autoComplete="name" required maxLength={100} value={data.name}
        onChange={event => update('name', event.target.value)} />
      <label htmlFor="email">E-Mail-Adresse</label>
      <input id="email" type="email" autoComplete="email" pattern="[^\s@]+@[^\s@]+\.[^\s@]+" required maxLength={254} value={data.email}
        onChange={event => update('email', event.target.value)} />
      <p>Informationen zur Verarbeitung finden Sie im <Link to="/datenschutz" target="_blank" rel="noopener">Datenschutz (neuer Tab)</Link>.</p>
    </>}
    {step === 3 && <dl className="review">
      <dt>Leistung</dt><dd>{service?.title ?? 'Beratung'}</dd>
      <dt>Projekt</dt><dd>{data.message}</dd>
      <dt>Name</dt><dd>{data.name}</dd>
      <dt>E-Mail-Adresse</dt><dd>{data.email}</dd>
    </dl>}
    {error && <p className="error" role="alert">{error}</p>}
    <div className="actions">
      {step > 1 && <button type="button" className="secondary" disabled={sending} onClick={() => {
        setError('')
        setStep(step - 1)
        requestAnimationFrame(() => stepHeading.current?.focus())
      }}>Zurück</button>}
      <button type="submit" disabled={step === 3 && (!available || sending)}>
        {step < 3 ? 'Weiter' : sending ? 'Wird gesendet …' : 'Anfrage senden'}
      </button>
    </div>
  </form>
}
