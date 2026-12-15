import { test } from 'node:test'
import assert from 'node:assert/strict'
import { chromium, firefox, webkit } from 'playwright'
import { PerspectiveCamera, Vector3 } from 'three'
import layout from '../src/experience/furniture-layout.json' with { type: 'json' }
import axe from 'axe-core'
import { startClassic } from '../server/classic.mjs'

test('Experience lädt getrennt und synchronisiert Stationen und Classic', async t => {
  const { server, url } = await startClassic({ port: 0, transport: null })
  t.after(() => new Promise(resolve => server.close(resolve)))
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  t.after(() => browser.close())
  const p = await browser.newPage()
  const requested = []
  p.on('request', request => requested.push(request.url()))
  await p.goto(url + '/leistungen/ki-loesungen')
  assert.equal(requested.some(request => /HallEngine-/.test(request)), false)
  await p.getByRole('link', { name: /3D ·/ }).click()
  await p.waitForURL('**/experience?panel=ki')
  await p.locator('.hall-view[data-phase=ready]').waitFor()
  await p.getByRole('button', { name: 'Web', exact: true }).click()
  await p.waitForURL('**/experience?panel=web')
  await p.getByRole('button', { name: 'Textansicht' }).click()
  await p.getByText('Textansicht aktiv.').waitFor()
  await p.getByRole('link', { name: 'Classic öffnen', exact: true }).click()
  await p.waitForURL('**/leistungen/webentwicklung')
  assert.equal(await p.locator('canvas').count(), 0)
})

test('Experience bietet bei fehlendem WebGL eine zugängliche HTML-Ansicht', async t => {
  const { server, url } = await startClassic({ port: 0, transport: null })
  t.after(() => new Promise(resolve => server.close(resolve)))
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const p = await browser.newPage()
  await p.addInitScript(() => {
    const original = HTMLCanvasElement.prototype.getContext
    HTMLCanvasElement.prototype.getContext = function(type, ...args) {
      return type.startsWith('webgl') ? null : original.apply(this, [type, ...args])
    }
  })
  await p.goto(url + '/experience')
  await p.getByText('Die 3D-Ansicht ist gerade nicht verfügbar.').waitFor()
  await p.getByRole('button', { name: 'KI', exact: true }).click()
  await p.getByRole('link', { name: 'KI in Classic öffnen' }).waitFor()
})

test('Hallenstation reagiert auf einen 3D-Hotspot und führt zum gemeinsamen Formular', async t => {
  const submitted = []
  const { server, url } = await startClassic({ port: 0, transport: async data => { submitted.push(data) } })
  t.after(() => new Promise(resolve => server.close(resolve)))
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ reducedMotion: 'reduce', viewport: { width: 1440, height: 950 } })
  await page.goto(url + '/experience')
  await page.locator('[data-phase=ready]').waitFor()
  const canvas = await page.locator('.hall-view canvas').boundingBox()
  assert.ok(canvas)
  const camera = new PerspectiveCamera(56, canvas.width / canvas.height, 0.12, 120)
  camera.position.set(0, 2.75, 11.2)
  camera.lookAt(0, 2.6, -6.0)
  camera.updateMatrixWorld()
  const angle = layout.stations.find(item => item.id === 'apps').angle * Math.PI / 180
  const target = new Vector3(Math.sin(angle) * layout.stationRadius, 1.65,
    -Math.cos(angle) * layout.stationRadius).project(camera)
  await page.mouse.click(canvas.x + (target.x + 1) * canvas.width / 2, canvas.y + (1 - target.y) * canvas.height / 2)
  await page.waitForURL('**/experience?panel=apps')
  await page.getByText('Beispiel und Leistungsumfang').waitFor()

  await page.getByRole('button', { name: 'Kontakt', exact: true }).focus()
  await page.keyboard.press('Enter')
  await page.getByLabel('Was möchten Sie umsetzen?').fill('Rein synthetische Hallenanfrage für den Test.')
  await page.getByRole('button', { name: 'Weiter' }).click()
  await page.getByLabel('Name', { exact: true }).fill('Testperson')
  await page.getByLabel('E-Mail-Adresse', { exact: true }).fill('test@example.test')
  await page.getByRole('button', { name: 'Weiter' }).click()
  await page.getByRole('button', { name: 'Anfrage senden' }).click()
  await page.getByRole('heading', { name: 'Anfrage übermittelt' }).waitFor()
  assert.equal(submitted.length, 1)
})

test('Experience bleibt auf Chromium, Firefox und WebKit bedienbar', async t => {
  const { server, url } = await startClassic({ port: 0, transport: null })
  t.after(() => new Promise(resolve => server.close(resolve)))
  for (const browserType of [chromium, firefox, webkit]) {
    const browser = await browserType.launch(browserType === chromium ?
      { args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] } : {})
    try {
      const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', hasTouch: true })
      await page.goto(url + '/experience?panel=preise')
      await page.getByRole('heading', { name: 'Preise', exact: true }).waitFor()
      const outcome = await page.locator('[data-phase=ready]').or(
        page.getByText('Die 3D-Ansicht ist gerade nicht verfügbar.', { exact: true }),
      ).first().waitFor().then(async () => await page.locator('[data-phase=ready]').count() ? 'WebGL' : 'HTML-Fallback')
      t.diagnostic(browserType.name() + ' ' + browser.version() + ': ' + outcome)
      await page.getByRole('button', { name: 'Textansicht' }).click()
      await page.getByText('Textansicht aktiv.').waitFor()
      const topics = page.getByRole('navigation', { name: 'Themen der Experience Hall' })
      for (const [label, id] of [
        ['Web', 'web'], ['360° Welten', 'welten'], ['Apps', 'apps'], ['KI', 'ki'],
        ['Portfolio', 'portfolio'], ['Kontakt', 'kontakt'], ['Preise', 'preise'],
      ]) {
        const station = topics.getByRole('button', { name: label, exact: true })
        await station.focus()
        await page.keyboard.press('Enter')
        await page.waitForURL('**/experience?panel=' + id)
        await page.getByRole('heading', { name: label, exact: true }).waitFor()
        assert.equal(await station.getAttribute('aria-pressed'), 'true')
      }
      await page.getByText('Web Starter', { exact: true }).focus()
      await page.keyboard.press('Enter')
      assert.equal(await page.locator('.hall-content details[open]').count(), 1)
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 390)
      await page.getByRole('link', { name: 'Preise in Classic öffnen' }).click()
      await page.waitForURL('**/angebote')
      await page.goBack()
      await page.getByRole('heading', { name: 'Preise', exact: true }).waitFor()
    } finally {
      await browser.close()
    }
  }
})

test('Axe prüft die Hallennavigation und das eingebettete Kontaktformular', async t => {
  const { server, url } = await startClassic({ port: 0, transport: null })
  t.after(() => new Promise(resolve => server.close(resolve)))
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce' })
  await page.goto(url + '/experience?panel=kontakt')
  await page.locator('[data-phase=ready]').waitFor()
  await page.evaluate(axe.source)
  const result = await page.evaluate(() => window.axe.run({
    runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'] },
  }))
  assert.deepEqual(result.violations.map(item => ({ id: item.id, nodes: item.nodes.map(node => node.target) })), [])
})

test('Cybermouse-Avatar-GLB lädt ohne Fehler und Sprachguide wechselt DE/EN', async t => {
  const { server, url } = await startClassic({ port: 0, transport: null })
  t.after(() => new Promise(resolve => server.close(resolve)))
  const browser = await chromium.launch({ args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] })
  t.after(() => browser.close())

  const desktop = await browser.newPage({ viewport: { width: 1440, height: 900 }, reducedMotion: 'reduce' })
  const errors = []
  const responses = new Map()
  desktop.on('pageerror', error => errors.push(error.message))
  desktop.on('response', response => responses.set(new URL(response.url()).pathname, response.status()))
  await desktop.goto(url + '/')
  await desktop.locator('.hall-view[data-phase=ready][data-interior=ready]').waitFor()
  await desktop.waitForFunction(() => performance.getEntriesByType('resource').some(item => item.name.includes('mausorbit-avatar-medium.glb')))
  assert.equal(responses.get('/experience/mausorbit-avatar-medium.glb'), 200)
  await desktop.getByRole('button', { name: 'Cybermouse', exact: true }).click()
  await desktop.getByRole('button', { name: 'Einführung anhören', exact: true }).waitFor()
  await desktop.getByLabel('English', { exact: true }).check()
  await desktop.getByRole('button', { name: 'Listen to the introduction', exact: true }).waitFor()
  await desktop.getByText('Read the introduction', { exact: true }).waitFor()
  assert.match(await desktop.locator('.hall-guide audio').getAttribute('src') ?? '', /cybermouse-en\.mp3$/)
  assert.deepEqual(errors, [])
  await desktop.close()

  const mobile = await browser.newPage({ viewport: { width: 390, height: 844 }, reducedMotion: 'reduce', hasTouch: true })
  const mobileErrors = []
  const mobileResponses = new Map()
  mobile.on('pageerror', error => mobileErrors.push(error.message))
  mobile.on('response', response => mobileResponses.set(new URL(response.url()).pathname, response.status()))
  await mobile.goto(url + '/')
  await mobile.locator('.hall-view[data-phase=ready][data-interior=ready]').waitFor()
  await mobile.waitForFunction(() => performance.getEntriesByType('resource').some(item => item.name.includes('mausorbit-avatar-low.glb')))
  assert.equal(mobileResponses.get('/experience/mausorbit-avatar-low.glb'), 200)
  assert.equal(await mobile.evaluate(() => document.documentElement.scrollWidth), 390)
  assert.deepEqual(mobileErrors, [])
  await mobile.close()
})
