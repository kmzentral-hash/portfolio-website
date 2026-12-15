import { spawn } from 'node:child_process'
import { resolve } from 'node:path'
import { startClassic } from './classic.mjs'

const [, , path, ...options] = process.argv
if (!path || options.some(option => !['--check-only', '--no-browser'].includes(option))) throw new Error('Invalid portable start options.')
const check = options.includes('--check-only')
const { server, url } = await startClassic({ port: check ? 0 : 5173, contentRoot: resolve(path) })
try {
  const page = await fetch(url + '/classic', { signal: AbortSignal.timeout(6000) })
  if (!page.ok || !(await page.text()).includes('id="root"')) throw new Error('Classic health check failed.')
  if (!check) {
    console.log('MausOrbit lokal: ' + url + '/  (Classic: ' + url + '/classic)')
    if (!options.includes('--no-browser') && process.platform === 'win32') {
      const browser = spawn(resolve(process.env.SystemRoot ?? 'C:/Windows', 'System32', 'rundll32.exe'), ['url.dll,FileProtocolHandler', url + '/'], { windowsHide: true })
      browser.on('error', () => console.log('Bitte die angezeigte Adresse im Browser oeffnen.'))
    }
  }
} catch (error) {
  server.close()
  throw error
} finally {
  if (check) server.close()
}
