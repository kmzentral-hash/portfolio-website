# MausOrbit · Digitale Welten, die man erleben kann

**[Offizielle Website](https://mausorbitde.netlify.app/)** · [Classic](https://mausorbitde.netlify.app/classic) · [Portfolio](https://mausorbitde.netlify.app/portfolio) · [360°-Portfolio](https://mausorbitde.netlify.app/experience?panel=portfolio)

Dieses Repository enthält die aktuelle MausOrbit-Webanwendung: eine 360°-Experience-Hall mit zugänglicher Textansicht und eine klassische Website mit Leistungen, Portfolio und Kontakt. React, TypeScript, Vite und Three.js/React Three Fiber. Das Portfolio verlinkt unter anderem [MausOrbit Education](https://github.com/kmzentral-hash/MausOrbit-Education).

## Schnellstart unter Windows

1. [Aktuelles ZIP herunterladen](https://github.com/kmzentral-hash/portfolio-website/archive/refs/heads/main.zip) und vollständig entpacken.
2. Im entpackten Ordner **`web/start.bat` doppelklicken**. Die App startet im Standardbrowser. Kein npm, Git oder Administratorrecht nötig.
3. Das Starter-Fenster offen lassen, solange die lokale Website laufen soll. Ein belegter Standardport wird automatisch umgangen.

Wenn keine passende Node.js-Laufzeit vorhanden ist, lädt der Starter einmalig die offizielle portable Windows-Laufzeit mit fest hinterlegter SHA-256-Prüfsumme. Danach funktioniert der Start offline. Startdateien werden vor der Nutzung geprüft; fehlende oder beschädigte Website-Dateien werden aus einem verifizierten Bundle wiederhergestellt. Das Laufzeitprotokoll liegt in `web/.mausorbit-runtime/bootstrap.log`.

Der Starter prüft höchstens täglich auf einen neueren Website-Build. **`web\start.bat -Update`** lädt einen gemeldeten Build nach ausdrücklichem Aufruf, prüft ZIP und Einzeldateien und aktiviert ihn erst nach lokalem HTTP-Test. Frühere Builds bleiben erhalten; Quellcode, Starter und Systemeinstellungen werden nicht überschrieben. **`-Offline`** unterbindet Netz-Zugriffe des Starters; **`-CheckOnly`** prüft ohne Browserstart.

Für Entwicklung: Node.js 24 und npm, dann in `web/` `npm ci`, `npm run build` und `npm start`. `npm run dev` startet Vite. Für die Browser-Suite zunächst `npx playwright install`, dann `npm test`.

Windows-Sicherheitsrichtlinien bleiben unverändert. Wenn die Organisation PowerShell-Skripte blockiert, wird die Sperre nicht umgangen.

Für einen neuen kompatiblen Starter-Build nach dem Vite-Build in `web/` `python portable/pack.py <höhere-zehnstellige-buildnummer>` ausführen (Python 3.12+). `portable/site.zip` und `portable/bundle.json` gemeinsam einchecken. Änderungen, die gleichzeitig einen neuen lokalen Server erfordern, als neues GitHub-ZIP verteilen und nicht als isoliertes Bundle-Update.

## Hosting

`web/dist/` ist der statische Produktionsbuild für Netlify. GitHub Pages im Repository-Stamm leitet bestehende Seitenadressen an die offizielle Website weiter. So gibt es nicht zwei öffentliche Kontaktformulare. Für einen eigenen Betrieb den Formspree-Endpunkt und die Anbieterangaben anpassen. Die Rechtstexte enthalten Platzhalter und sind keine Rechtsfreigabe. Kein Suchmaschinen-Index für den Build mit diesen Platzhaltern.

## Lizenz

Der eigene aktuelle Quellcode steht unter der [MIT-Lizenz](LICENSE). Logos und Marken werden nicht als MIT-Material freigegeben. Für Schrift-, Modell-, Audio- und Bildmaterial gelten die jeweils dokumentierten Bedingungen: [Drittanbieter-Lizenzen](THIRD_PARTY_LICENSES.md) · [Medieninventar](docs/ASSET_REGISTER.json). Frühere Apache-2.0-Stände behalten ihre Lizenz in der Git-Historie.
