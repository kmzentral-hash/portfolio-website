# MausOrbit · Digitale Welten, die man erleben kann

**[Offizielle Website](https://mausorbitde.netlify.app/)** · [Classic](https://mausorbitde.netlify.app/classic) · [Portfolio](https://mausorbitde.netlify.app/portfolio) · [360°-Portfolio](https://mausorbitde.netlify.app/experience?panel=portfolio)

Dieses Repository enthält die aktuelle MausOrbit-Webanwendung: eine 360°-Experience-Hall mit zugänglicher Textansicht und eine klassische Website mit Leistungen, Portfolio und Kontakt. React, TypeScript, Vite und Three.js/React Three Fiber. Das Portfolio verlinkt unter anderem [MausOrbit Education](https://github.com/kmzentral-hash/MausOrbit-Education).

## Lokal starten

Voraussetzung: Node.js 24 und npm.

```sh
cd web
npm ci
npm run build
npm start
```

Der lokale Server nennt seine Adresse im Terminal. Mit `npm run dev` startet der Entwicklungsserver. `npm run lint` prüft den Code. Für die Browser-Suite zunächst `npx playwright install` in `web/`, dann `npm test`.

## Hosting

`web/dist/` ist der statische Produktionsbuild für Netlify. GitHub Pages im Repository-Stamm leitet bestehende Seitenadressen an die offizielle Website weiter. So gibt es nicht zwei öffentliche Kontaktformulare. Für einen eigenen Betrieb den Formspree-Endpunkt und die Anbieterangaben anpassen. Die Rechtstexte enthalten Platzhalter und sind keine Rechtsfreigabe. Kein Suchmaschinen-Index für den Build mit diesen Platzhaltern.

## Lizenz

Der eigene aktuelle Quellcode steht unter der [MIT-Lizenz](LICENSE). Logos und Marken werden nicht als MIT-Material freigegeben. Für Schrift-, Modell-, Audio- und Bildmaterial gelten die jeweils dokumentierten Bedingungen: [Drittanbieter-Lizenzen](THIRD_PARTY_LICENSES.md) · [Medieninventar](docs/ASSET_REGISTER.json). Frühere Apache-2.0-Stände behalten ihre Lizenz in der Git-Historie.
