// Exercise the APK's bundled HTML under the native CSP, with a simulated file picker.
import { chromium } from '@playwright/test'
import { execFileSync } from 'node:child_process'
import { readFileSync, existsSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'
const html = execFileSync('unzip', ['-p', 'dist/Xstudio.apk', 'assets/index.html'], {
  maxBuffer: 7000000,
})
assert.deepEqual(html, readFileSync('dist/index.html'))
const native = readFileSync('android/src/id/xstudio/editor/EditorActivity.java', 'utf8')
const csp = native
  .match(/String csp = "(.+?)"\s*\+ "(.+?)";/)
  .slice(1)
  .join('')
const browser = await chromium.launch({
  executablePath: existsSync('/usr/bin/chromium') ? '/usr/bin/chromium' : undefined,
  args: ['--enable-unsafe-swiftshader'],
})
try {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 2,
  })
  page.setDefaultTimeout(24000)
  const errors = [],
    calls = []
  page.on('pageerror', (e) => errors.push(e.message))
  page.on('console', (m) => {
    if (m.type() === 'error') errors.push(m.text())
  })
  await page.addInitScript(() => {
    window.calls = []
    window.XstudioAndroid = {
      request(id, method, raw) {
        const body = JSON.parse(raw)
        window.calls.push({ method, body })
        window.xstudioReply(id, JSON.stringify(method === 'save' ? true : null), '')
      },
    }
  })
  const app = 'https://appassets.androidplatform.net/editor/'
  await page.route('**/*', (route) => {
    if (route.request().url() === app)
      return route.fulfill({
        status: 200,
        contentType: 'text/html',
        headers: { 'Content-Security-Policy': csp },
        body: html,
      })
    calls.push(route.request().url())
    return route.abort()
  })
  mkdirSync('dist/screens', { recursive: true })
  const snap = async (name) => {
    await page.waitForTimeout(220)
    await page.screenshot({ path: 'dist/screens/' + name + '.png', scale: 'css' })
  }
  await page.goto(app)
  await page.waitForSelector('#name')
  assert.equal(await page.textContent('#count'), '0')
  assert.equal(
    await page.evaluate(() => !!document.querySelector('#scene').getContext('webgl2')),
    true,
  )
  await snap('blank')
  await page.tap('#project')
  await page.tap('#export')
  const xml = await page.evaluate(() => window.calls[0].body.data)
  assert(!xml.includes('class="Part"') && !xml.includes('class="SpawnLocation"'))
  await page.tap('#add')
  await page.tap('[data-add=block]')
  await page.tap('#paint')
  await page.tap('[data-color="#3683fa"]')
  await page.waitForSelector('#toast', { state: 'hidden' })
  await snap('edit')
  await page.tap('[data-ribbon=script]')
  await page.tap('#openScript')
  await page.fill('#code', 'local part = script.Parent\nlocal x = \n')
  await page.tap('#compile')
  await page.waitForSelector('#lineError', { timeout: 18000 })
  await page.tap('#lineError')
  await page.fill(
    '#code',
    'local part = script.Parent\npart.Anchored = true\npart.CanCollide = true',
  )
  await page.tap('#compile')
  await page.waitForFunction(() => document.querySelector('#output').textContent.includes('valid.'))
  await snap('script')
  await page.fill(
    '#code',
    'local part = script.Parent\nlocal naik = Vector3.new(0, 3, 0)\npart.Position += naik\nprint(part.Name, part.Position.Y)',
  )
  await page.tap('#runCode')
  await page.waitForFunction(() =>
    document.querySelector('#transcript .ok')?.textContent.includes('3.5'),
  )
  await snap('part-console')
  await page.tap('#keep')
  await page.tap('[data-ribbon=home]')
  await page.tap('#mobileprops')
  await snap('properties')
  await page.tap('#close')
  await page.reload()
  await page.waitForFunction(() => document.querySelector('#count')?.textContent === '1')
  await page.tap('#project')
  await page.tap('#chooseTemplate')
  await page.tap('[data-template=island]')
  await snap('island')
  await page.tap('#test')
  await page.tap('#pause')
  await snap('play')
  await page.tap('#stop')
  await page.tap('#project')
  await page.tap('#new')
  for (const [width, height] of [
    [320, 640],
    [360, 740],
    [412, 915],
    [768, 1024],
    [844, 390],
    [915, 412],
    [1024, 768],
    [1366, 768],
  ]) {
    await page.setViewportSize({ width, height })
    await page.waitForTimeout(110)
    const state = await page.evaluate(() => {
      const scene = document.querySelector('#scene').getBoundingClientRect()
      const bar = document.querySelector('header')
      return [
        scene.width,
        scene.height,
        bar.scrollWidth <= bar.clientWidth,
        document.documentElement.scrollWidth === window.innerWidth,
      ]
    })
    assert(state[0] > 250 && state[1] > 200 && state[2] && state[3], JSON.stringify(state))
    console.log(width, height, state)
    if (width === 844 || width === 1366) await snap('blank-' + width)
  }
  await page.tap('#project')
  await page.tap('#chooseTemplate')
  await page.tap('[data-template=island]')
  await page.tap('#toolbox')
  await page.tap('#list button:nth-child(3)')
  await snap('studio')
  await page.tap('#hideLibrary')
  await page.setViewportSize({ width: 915, height: 412 })
  await page.tap('#home')
  await snap('landscape')
  await page.tap('[data-ribbon=ui]')
  await page.tap('[data-gui-add=TextButton]')
  await snap('gui')
  await page.tap('#project')
  await page.tap('#new')
  assert.equal(await page.locator('#screenUI .widget').count(), 0)
  await page.tap('#sourceDesk')
  await page.fill(
    '#code',
    '-- Hitung skor ronde\nlocal function total(koin, bonus)\n    return koin * 10 + bonus\nend\n\nkoin = 8\nbonus = 15\nskor = total(koin, bonus)\nprint("Skor akhir", skor)',
  )
  await page.tap('#runCode')
  await page.waitForFunction(() =>
    document.querySelector('#transcript .ok')?.textContent.includes('95'),
  )
  await page.tap('#vars')
  await snap('console')
  await page.tap('#keep')
  assert.equal(await page.textContent('#count'), '0')
  await page.tap('#project')
  await page.tap('#chooseTemplate')
  await page.tap('[data-template=lava]')
  await page.tap('#sourceDesk')
  await page.locator('#scriptNames button').nth(1).tap()
  await page.tap('[data-side=outlineList]')
  await page.tap('#findProject')
  await page.fill('#queryFiles', 'Touched')
  await page.locator('#queryFiles').blur()
  await snap('source')
  await page.tap('#dismiss')
  await page.tap('#commands')
  await page.fill('#commandQuery', 'gerbang')
  await page.locator('#commandQuery').blur()
  await snap('palette')
  await page.tap('#dismiss')
  await page.tap('[data-ribbon=view]')
  await page.tap('#dataViewBtn')
  await page.selectOption('#dataKind', 'script')
  assert((await page.locator('#dataScroll tbody tr').count()) > 2)
  await snap('data')
  await page.tap('#dismiss')
  await page.tap('#versionsBtn')
  await page.fill('#versionLabel', 'Lava Rush · Gerbang')
  await page.tap('#versionForm button')
  await page.waitForSelector('.versionRow')
  await snap('versions')
  await page.tap('#dismiss')
  console.log('errors', errors, 'network', calls)
  assert.deepEqual(errors, [])
  assert.deepEqual(calls, [])
} finally {
  await browser.close()
}
