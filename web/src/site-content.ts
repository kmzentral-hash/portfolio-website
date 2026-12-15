export const packages = [
  {
    name: 'Web Starter', slug: 'webentwicklung',
    priceBuy: 'ab 790 €', priceRent: 'ab 49 € / Monat', priceSummary: 'ab 790 € (Kauf) oder ab 49 € / Monat (Miete)',
    fit: 'Sie möchten ein klar umrissenes Angebot vorstellen und einen einfachen Weg zur Anfrage schaffen.',
    scope: 'Eine kompakte Seite, die Ihr Angebot erklärt, auf dem Handy funktioniert und zum Kontakt führt.',
    driver: 'Vorhandene Texte und Bilder helfen beim Einstieg. Zusätzliche Sprachversionen oder eine individuelle Inhaltsproduktion beeinflussen den Aufwand.',
  },
  {
    name: 'Web Business', slug: 'webentwicklung',
    priceBuy: 'ab 1.890 €', priceRent: 'ab 99 € / Monat', priceSummary: 'ab 1.890 € (Kauf) oder ab 99 € / Monat (Miete)',
    fit: 'Ihre Kunden suchen nach unterschiedlichen Leistungen, Referenzen oder Antworten vor dem ersten Gespräch.',
    scope: 'Ein Auftritt mit Leistungsseiten, klarer Navigation und einer erweiterbaren Inhaltsstruktur.',
    driver: 'Die Zahl der Seitentypen, der Umzug bestehender Inhalte und die gewünschte redaktionelle Pflege bestimmen den Umfang.',
  },
  {
    name: '360° Starter', slug: 'rundgaenge',
    priceBuy: 'ab 1.190 €', priceRent: 'ab 79 € / Monat', priceSummary: 'ab 1.190 € (Kauf) oder ab 79 € / Monat (Miete)',
    fit: 'Sie wollen Besuchern einen einzelnen Standort oder einen kurzen Weg zeigen.',
    scope: 'Ein Rundgang mit abgestimmten Stationen, Infopunkten und Einbindung auf Ihrer Website.',
    driver: 'Anzahl der Stationen, vorhandene Panoramaaufnahmen und eine mögliche Neuaufnahme bestimmen den Aufwand.',
  },
  {
    name: '360° Premium', slug: '360-webseiten',
    priceBuy: 'ab 2.990 €', priceRent: 'ab 169 € / Monat', priceSummary: 'ab 2.990 € (Kauf) oder ab 169 € / Monat (Miete)',
    fit: 'Ihre Besucher sollen mehrere Räume erkunden und an einzelnen Stationen mit Inhalten arbeiten.',
    scope: 'Ein erweiterter 360° Auftritt mit mehreren Bereichen, Medieninhalten und individuell geplanten Interaktionen.',
    driver: 'Szenen, Medien, Produktdaten und der gewünschte Umfang der Interaktion beeinflussen die Kalkulation.',
  },
]

export const specialOffers = [
  { name: '3D-Showrooms & Produktansichten', slug: 'showrooms', price: 'ab 1.490 €', note: 'Interaktive Produktszenen, Hotspots und Integration auf Ihrer Website.' },
  { name: 'Produktkonfiguratoren', slug: 'konfiguratoren', price: 'ab 1.990 €', note: 'Variantenlogik, Preisregeln und direkte Beratungsanfrage.' },
  { name: 'Individuelle Web- & Business-Apps', slug: 'app-entwicklung', price: 'ab 1.490 €', note: 'Maßgeschneiderte Workflows, Dashboards und API-Anbindungen.' },
  { name: 'KI-Lösungen & digitale Assistenten', slug: 'ki-loesungen', price: 'ab 990 €', note: 'Wissensabruf, Prozessautomation und datenschutzbewusste Integration.' },
]

export const priceNote = 'Vorläufige Richtpreise (netto, ggf. zzgl. gesetzlicher USt.) zur ersten Budgetorientierung. Ein verbindliches Festpreis- oder Mietangebot erhalten Sie nach kurzer Klärung Ihres Projektumfangs.'

export const githubTools = [
  {
    name: 'UpdatePilot AI',
    summary: 'Erkennt verfügbare Windows-Softwareupdates, bewertet sie optional mit lokaler KI und simuliert Installationen sicher vorab.',
    url: 'https://github.com/kmzentral-hash/UpdatePilot-AI',
  },
  {
    name: 'PerformancePilot AI',
    summary: 'Lokale Windows-Systemdiagnose für CPU, Arbeitsspeicher, Speicherplatz und GPU mit verständlichen, regelbasierten Hinweisen.',
    url: 'https://github.com/kmzentral-hash/PerformancePilot-AI',
  },
  {
    name: 'BackupPilot AI',
    summary: 'Lokaler Open-Source-Backup-Manager für Windows mit verschlüsselten Restic-Sicherungen, Zeitplänen, Wiederherstellung und Browser-Dashboard.',
    url: 'https://github.com/kmzentral-hash/BackupPilot-AI',
  },
  {
    name: 'BelegFlow AI',
    summary: 'Lokale KI-Belegverwaltung mit OCR, automatischer Rechnungsanalyse, verschlüsselter Datenbank und Steuerberaterexport.',
    url: 'https://github.com/kmzentral-hash/BelegFlow-AI',
  },
  {
    name: 'MausOrbit Education',
    summary: '17 Lernspiele und fünf interaktive Weltstudien für die Grundschule. Offline nutzbar, ohne Schülerkonto. Version 0.1.0 · Entwicklungsvorschau.',
    url: 'https://github.com/kmzentral-hash/MausOrbit-Education',
  },
]

export const educationPortfolioTool = githubTools.find(tool => tool.name === 'MausOrbit Education')

export const cases = [
  {
    slug: 'showrooms', title: 'Eine neue Kollektion im Showroom entdecken',
    challenge: 'Ein Einrichtungshaus möchte eine Kollektion online zeigen. Bilder im Katalog geben einen Eindruck, lassen aber offen, wie einzelne Stücke im Raum zusammenwirken.',
    solution: 'Die Besucher wählen einen Einrichtungsstil, gehen durch einen Beispielraum und öffnen am Möbelstück Informationen zu Maßen und Material. Wer Beratung möchte, nimmt den Produktbezug mit in die Anfrage.',
    result: 'Für eine erste Version reichen ein Raum und wenige Produkte. Daran lässt sich prüfen, ob Auswahl, Produktinformationen und Anfrageweg verständlich sind.',
  },
  {
    slug: 'rundgaenge', title: 'Vor einer Veranstaltung den richtigen Eingang finden',
    challenge: 'Bei einem Veranstaltungsort gibt es mehrere Eingänge und viel Abstimmungsbedarf rund um Anmeldung, Aufzüge und Räume.',
    solution: 'Der Rundgang beginnt draußen am Eingang, führt über den Empfang und bietet Abzweigungen zu Veranstaltungssälen. Beschriftete Hinweise ergänzen einen Textwegweiser.',
    result: 'Die erste Version könnte den häufigsten Besucherweg abdecken. Im Test sollen Erstbesucher angeben können, wo sie sich anmelden und welchen Weg sie von dort nehmen.',
  },
  {
    slug: 'konfiguratoren', title: 'Regalvarianten im Beratungsgespräch vergleichen',
    challenge: 'Ein Hersteller bietet ein Regalsystem mit mehreren Breiten, Oberflächen und Ergänzungen an. Es ist schwer, aus Tabellen die passende Kombination abzulesen.',
    solution: 'Die Produktauswahl aktualisiert eine Vorschau und zeigt, welche Ergänzungen zur gewählten Breite passen. Die Auswahl wird für die Beratungsanfrage zusammengefasst.',
    result: 'Für den Entwurf genügen eine Produktlinie und die wichtigsten Optionen. Vor der Erweiterung lässt sich prüfen, ob die Regeln verständlich und die Angaben für den Vertrieb vollständig sind.',
  },
]

export const questions = [
  { title: 'Erste Anfrage und Angebot', entries: [
    ['Was brauche ich für eine erste Anfrage?', 'Schreiben Sie in ein paar Sätzen, für wen das Projekt gedacht ist und was es verbessern soll. Ein Link oder eine kleine Auswahl vorhandener Inhalte kann helfen.'],
    ['Muss ich mich schon für eine Leistung entscheiden?', 'Lassen Sie die Leistung im Formular offen, wenn mehrere Möglichkeiten infrage kommen. Beschreiben Sie Ihr Ziel, dann lässt sich die passende Lösung im Gespräch eingrenzen.'],
    ['Wie werden Preise und Termine ermittelt?', 'Unsere Richtpreise geben eine erste Orientierung. Auf Basis von Umfang, vorhandenem Material und gewünschten Funktionen erstellen wir ein transparentes Festpreis- oder Mietangebot.'],
  ] },
  { title: 'Umsetzung und Betrieb', entries: [
    ['Kann eine bestehende Webseite um 360° erweitert werden?', 'Oft ist eine Einbindung auf einer vorhandenen Website möglich. Dazu prüfen wir das eingesetzte System, den passenden Einstieg und die Bedienung auf dem Handy.'],
    ['Welche Inhalte eignen sich für einen virtuellen Rundgang?', 'Grundrisse, Fotos oder Panoramen und eine Liste wichtiger Stationen helfen bei der Planung. Besonders wertvoll sind Hinweise auf die Fragen Ihrer Besucher vor Ort.'],
    ['Kann ich die Webseite selbst betreiben?', 'Wo es zum Projekt passt, planen wir einen eigenständigen Betrieb ohne laufende Plattformbindung und dokumentieren die Übergabe. Wir klären auch, welche Änderungen Ihr Team selbst vornehmen möchte.'],
    ['Kann ich später mit weiteren Funktionen ausbauen?', 'Wir besprechen schon beim Einstieg, welche Erweiterungen wahrscheinlich sind. Das hilft, Daten, Inhalte und technische Schnittstellen passend zu planen.'],
    ['Wie funktioniert die Experience Hall?', 'Die MausOrbit Experience Hall startet direkt unter „/“ als begehbare 3D-Umgebung und bleibt über den Umschalter jederzeit mit der klassischen Website unter „/classic“ verbunden.'],
  ] },
]
