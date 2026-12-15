export default function PageIntro({ label, title, description }: { label: string; title: string; description?: string }) {
  return <div className="page-intro"><div className="wrap">
    <p className="eyebrow">{label}</p><h1>{title}</h1>{description && <p className="lede">{description}</p>}
  </div></div>
}
