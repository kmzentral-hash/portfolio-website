import { test } from 'node:test'
import assert from 'node:assert/strict'
import axe from 'axe-core'
import { chromium } from 'playwright'
import { startClassic } from '../server/classic.mjs'

test('Automatisierte Barrierefreiheitsprüfung für die wichtigsten Seitentypen', async t => {
  const { server, url } = await startClassic({ port: 0, transport: null })
  t.after(() => new Promise(resolve => server.close(resolve)))
  const browser = await chromium.launch()
  t.after(() => browser.close())
  const page = await browser.newPage({ viewport: { width: 390, height: 850 } })
  for (const route of ['/classic', '/leistungen/showrooms', '/angebote', '/portfolio', '/faq', '/kontakt', '/roadmap']) {
    await page.goto(url + route)
    await page.locator('h1').waitFor()
    if (route === '/classic') {
      await page.getByRole('button', { name: 'Menü', exact: true }).click()
      await page.locator('.mega summary').click()
    }
    await page.evaluate(axe.source)
    const result = await page.evaluate(() => window.axe.run({
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa'] },
    }))
    assert.deepEqual(result.violations.map(item => ({ id: item.id, nodes: item.nodes.map(node => node.target) })), [], route)
  }
})
