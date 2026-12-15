import { test } from 'node:test'
import assert from 'node:assert/strict'
import { createServer } from 'node:http'
import { readFile } from 'node:fs/promises'
import { chromium } from 'playwright'
import { startClassic, formspreeTransport } from '../server/classic.mjs'

const services = JSON.parse(await readFile(new URL('../src/services.json', import.meta.url), 'utf8'))
const project = { service: 'showrooms', message: 'Synthetische Anfrage für den automatisierten Test.', name: 'Testperson', email: 'test@example.test' }

function close(server) {
  return new Promise((accept, reject) => server.close(error => error ? reject(error) : accept()))
}

test('Classic navigiert mobil und auf dem Desktop ohne horizontalen Überlauf', async t => {
  const { server, url } = await startClassic({ port: 0 })
  t.after(() => close(server))
  const browser = await chromium.launch()
  t.after(() => browser.close())

  for (const width of [320, 390, 768, 1150, 1151, 1280, 1440, 1920]) {
    const page = await browser.newPage({ viewport: { width, height: 850 } })
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.goto(url + '/classic')
    assert.equal(await page.locator('h1').count(), 1)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    await page.keyboard.press('Tab')
    assert.equal(await page.locator(':focus').textContent(), 'Zum Inhalt')
    await page.keyboard.press('Enter')
    assert.equal(await page.locator(':focus').getAttribute('id'), 'main')
    if (width <= 1150) await page.getByRole('button', { name: 'Menü', exact: true }).click()
    const mega = page.locator('.mega summary')
    await mega.focus()
    await page.keyboard.press('Enter')
    assert.equal(await page.locator('.mega[open] .mega-panel a').count(), 11)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), width)
    await page.keyboard.press('Tab')
    assert.equal(await page.locator(':focus').textContent(), '360° Webseiten')
    await page.keyboard.press('Escape')
    assert.equal(await page.locator('.mega[open]').count(), 0)
    assert.equal(await mega.evaluate(element => element === document.activeElement), true)
    if (width <= 1150) {
      await page.keyboard.press('Escape')
      assert.equal(await page.locator(':focus').textContent(), 'Menü')
    }
    await page.getByRole('link', { name: /3D · In Entwicklung/ }).click()
    await page.getByRole('heading', { name: 'Experience Hall' }).waitFor()
    await page.locator('.hall-brand-bar').getByRole('link', { name: 'Classic öffnen' }).click()
    await page.getByRole('heading', { name: /Digitale Welten/ }).waitFor()
    assert.deepEqual(errors, [], width + ' px')
    await page.close()
  }
})

test('Seiten, Leistungsrouten, Bilder, Metadaten und V4.1-Links', async t => {
  const { server, url } = await startClassic({ port: 0 })
  t.after(() => close(server))
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 320, height: 720 } })
  const routes = ['/', '/classic', '/360-welten', '/leistungen', '/portfolio', '/angebote', '/ueber-uns', '/faq', '/kontakt',
    '/impressum', '/datenschutz', '/agb', '/roadmap', '/experience', ...services.map(item => '/leistungen/' + item.slug)]
  const internalLinks = new Set()

  for (const path of routes) {
    const response = await page.goto(url + path)
    assert.equal(response.status(), 200, path)
    assert.equal(await page.locator('h1').count(), 1, path)
    assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320, path)
    assert.match(await page.title(), /MausOrbit$/)
    assert.ok(await page.locator('meta[name="description"]').getAttribute('content'))
    const links = await page.locator('a[href^="/"]').evaluateAll(anchors => anchors.map(anchor => anchor.pathname))
    links.forEach(link => internalLinks.add(link))
    for (const image of await page.locator('main img').all()) {
      await image.scrollIntoViewIfNeeded()
      await image.evaluate(img => img.decode())
    }
  }
  for (const link of internalLinks) assert.equal((await fetch(url + link)).status, 200, link)
  const direct = await page.goto(url + '/LEISTUNGEN/Webentwicklung/')
  assert.equal(direct.status(), 200)
  await page.getByRole('heading', { name: 'Eine Website, auf der Kunden schnell finden, was sie brauchen' }).waitFor()
  assert.match(await page.title(), /Webentwicklung/)
  await page.goto(url + '/#/webentwicklung?herkunft=alt')
  await page.waitForURL('**/leistungen/webentwicklung?herkunft=alt')
  assert.equal((await page.goto(url + '/fehlt')).status(), 404)
  await page.getByRole('heading', { name: 'Seite nicht gefunden' }).waitFor()
  await page.goto(url + '/faq')
  const question = page.getByText('Was brauche ich für eine erste Anfrage?', { exact: true })
  await question.focus()
  await page.keyboard.press('Enter')
  assert.equal(await page.locator('.faq details[open]').count(), 1)
  const sitemapResponse = await fetch(url + '/sitemap.xml')
  assert.equal(sitemapResponse.status, 200)
  const sitemapXml = await sitemapResponse.text()
  const brand = JSON.parse(await readFile(new URL('../../shared/branding/brand.json', import.meta.url), 'utf8'))
  const officialOrigin = new URL(brand.website).origin
  assert.equal(officialOrigin, 'https://mausorbitde.netlify.app')
  const locations = [...sitemapXml.matchAll(/<loc>([^<]+)<\/loc>/g)].map(match => new URL(match[1]))
  assert.ok(locations.every(location => location.origin === officialOrigin))
  const sitemapPaths = locations.map(location => location.pathname)
  assert.ok(sitemapPaths.includes('/classic') && sitemapPaths.includes('/experience'))
  for (const path of sitemapPaths) assert.equal((await fetch(url + path)).status, 200, 'sitemap ' + path)
  const robots = await (await fetch(url + '/robots.txt')).text()
  assert.match(robots, /Allow: \//)
  assert.ok(robots.split(/\r?\n/).includes('Sitemap: ' + officialOrigin + '/sitemap.xml'))
  await page.goto(url + '/angebote')
  await page.getByText('ab 790 €').first().waitFor()
  await page.goto(url + '/impressum')
  await page.getByText(/§ 5 DDG/).first().waitFor()
  await page.getByText(/CC BY 4\.0/).first().waitFor()
  await page.goto(url + '/datenschutz')
  await page.getByText(/Netlify/).first().waitFor()
  await page.getByText(/Formspree/).first().waitFor()
})

async function fillProject(page, url) {
  await page.goto(url + '/kontakt?leistung=showrooms')
  assert.equal(await page.getByLabel('Leistung (optional)', { exact: true }).inputValue(), 'showrooms')
  await page.getByLabel('Was möchten Sie umsetzen?').fill(project.message)
  await page.getByRole('button', { name: 'Weiter' }).click()
  assert.equal(await page.locator(':focus').textContent(), 'Ihre Kontaktdaten')
  await page.getByLabel('Name', { exact: true }).fill(project.name)
  await page.getByLabel('E-Mail-Adresse', { exact: true }).fill(project.email)
  await page.getByRole('button', { name: 'Weiter' }).click()
  await page.getByRole('heading', { name: 'Anfrage prüfen' }).waitFor()
}

test('Anfrage-Assistent prüft die Angaben und übergibt synthetische Daten an einen Testtransport', async t => {
  const attempts = []
  const testTransport = formspreeTransport(async (url, options) => {
      attempts.push({ url, options })
      const status = [422, 429, 200][attempts.length - 1]
      return Response.json({ ok: status === 200 }, { status })
    })
  const { server, url } = await startClassic({ port: 0, transport: testTransport })
  t.after(() => close(server))
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage()
  await fillProject(page, url)
  await page.getByRole('button', { name: 'Zurück' }).click()
  assert.equal(await page.getByLabel('E-Mail-Adresse', { exact: true }).inputValue(), project.email)
  await page.getByRole('button', { name: 'Weiter' }).click()
  await page.getByRole('button', { name: 'Anfrage senden' }).click()
  await page.getByRole('alert').waitFor()
  await page.getByRole('button', { name: 'Anfrage senden' }).click()
  await page.getByRole('alert').filter({ hasText: 'Bitte warten Sie kurz' }).waitFor()
  await page.locator('form').evaluate(form => {
    form.requestSubmit()
    form.requestSubmit()
  })
  await page.getByRole('heading', { name: 'Anfrage übermittelt' }).waitFor()
  assert.equal(attempts.length, 3)
  assert.equal(new Set(attempts.map(attempt => attempt.options.body)).size, 1)
  assert.equal(attempts[1].url, 'https://formspree.io/f/xvkrkban')
  assert.equal(attempts[1].options.method, 'POST')
  assert.equal(attempts[1].options.headers.Accept, 'application/json')
  assert.deepEqual(JSON.parse(attempts[1].options.body), {
    name: project.name, email: project.email, leistung: '360° Showrooms', message: project.message,
  })
})

test('Ohne Mail-Konfiguration zeigt die Vorschau einen gesperrten Versand', async t => {
  const { server, url } = await startClassic({ port: 0, transport: null })
  t.after(() => close(server))
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage()
  await fillProject(page, url)
  assert.equal(await page.getByRole('button', { name: 'Anfrage senden' }).isDisabled(), true)
  assert.deepEqual(await (await fetch(url + '/api/contact')).json(), { enabled: false })
  assert.equal((await fetch(url + '/api/contact', { method: 'POST' })).status, 503)
})

test('Lokale Bindung weicht einem belegten Port aus und prüft Versandvoraussetzungen', async t => {
  const foreign = createServer((request, response) => response.end('Fremddienst'))
  await new Promise(accept => foreign.listen(0, '127.0.0.1', accept))
  t.after(() => close(foreign))
  const foreignUrl = 'http://127.0.0.1:' + foreign.address().port
  const delivery = []
  const { server, url } = await startClassic({ port: foreign.address().port, transport: async data => delivery.push(data) })
  t.after(() => close(server))
  assert.equal(server.address().address, '127.0.0.1')
  assert.notEqual(url, foreignUrl)
  assert.equal(await (await fetch(foreignUrl)).text(), 'Fremddienst')
  const headers = { 'Content-Type': 'application/json', Origin: url }
  const post = (body, customHeaders = headers) => fetch(url + '/api/contact', { method: 'POST', headers: customHeaders, body })
  assert.equal((await post('{}')).status, 400)
  assert.equal((await post('{}', { ...headers, Origin: 'https://example.test' })).status, 403)
  const data = project
  assert.equal((await post(JSON.stringify(data))).status, 200)
  assert.deepEqual(delivery, [data])
  const response = await fetch(url)
  assert.match(response.headers.get('content-security-policy'), /frame-ancestors 'none'/)
  assert.match(response.headers.get('x-robots-tag'), /noindex/)
  const script = (await response.text()).match(/src="(\/assets\/[^"]+\.js)"/)?.[1]
  assert.ok(script)
  const asset = await fetch(url + script, { headers: { 'Accept-Encoding': 'gzip' } })
  assert.equal(asset.headers.get('content-encoding'), 'gzip')
  assert.match(asset.headers.get('cache-control'), /immutable/)
})
