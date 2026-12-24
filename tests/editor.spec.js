import { test, expect } from '@playwright/test'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
const errors = []
test.beforeEach(async ({ page }) => {
  errors.length = 0
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.locator('#name')).toHaveText('Pulau Pinus')
})
test.afterEach(() => expect(errors).toEqual([]))
const read = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('xstudio-project-v1')))
test('touch editing, local prompt, undo, save and play', async ({ browser }) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('http://127.0.0.1:3100')
  await page.tap('#mobileai')
  await page.tap('[data-prompt="Buat robot biru"]')
  expect((await read(page)).items.at(-1).type).toBe('character')
  await page.tap('#undo')
  await page.tap('#redo')
  await page.tap('#add')
  await page.tap('[data-add="ball"]')
  await page.tap('#details')
  await page.fill('#objname', 'Bola tes')
  await page.locator('#objname').blur()
  expect((await read(page)).items.at(-1).name).toBe('Bola tes')
  await page.tap('#close')
  await page.tap('#copy')
  await page.tap('#delete')
  await page.tap('#mobileai')
  await page.fill('#composer textarea', 'buat obby 12 tahap')
  await page.tap('#send')
  await expect(page.locator('#name')).toHaveText('Obby Pelangi')
  await page.reload()
  await expect(page.locator('#name')).toHaveText('Obby Pelangi')
  await page.tap('#test')
  await page.tap('#jump')
  await page.tap('#stop')
  await page.tap('#project')
  const file = page.waitForEvent('download')
  await page.tap('#export')
  expect((await file).suggestedFilename()).toBe('Obby Pelangi.rbxlx')
  await page.close()
})
test('MCP to browser, revision and undo', async ({ page }) => {
  await page.click('#provider')
  await page.click('#link')
  const url = await page.inputValue('#url')
  await page.click('#dismiss')
  const client = new Client({ name: 'playwright', version: '1' })
  await client.connect(new StreamableHTTPClientTransport(new URL(url)))
  const result = await client.callTool({
    name: 'edit_scene',
    arguments: {
      revision: 0,
      message: 'Karakter siap',
      add: [{ type: 'character', name: 'Orion', pos: [0, 0, 5] }],
    },
  })
  expect(result.isError).toBeFalsy()
  await expect(page.locator('#messages')).toContainText('Karakter siap', { timeout: 9000 })
  expect((await read(page)).items.at(-1).name).toBe('Orion')
  await expect(page.locator('#events')).toContainText('Tambah 1 objek')
  await page.locator('.event[data-kind="edit"]').first().click()
  await expect(page.locator('#details span')).toHaveText('Orion')
  await page.click('#undo')
  expect((await read(page)).items.at(-1).name).not.toBe('Orion')
  const screenshot = await client.callTool({ name: 'get_view', arguments: {} })
  expect(screenshot.content[0].type).toBe('image')
  await client.close()
  await page.click('#provider')
  await page.click('#end')
})
test('mock publishing only shows link after confirmed response', async ({ page }) => {
  for (const key of ['wrong-key', 'fake-key']) {
    await page.click('#publish')
    await page.fill('#place', '123')
    await page.fill('#secret', key)
    await page.click('#next')
    await page.click('#confirm')
    await expect(page.locator('#clear')).toBeVisible()
    if (key === 'wrong-key') {
      await expect(page.locator('#status')).toContainText('Akses ditolak')
      await expect(page.locator('dialog a')).toHaveCount(0)
    } else
      await expect(page.locator('dialog a')).toHaveAttribute(
        'href',
        'https://www.roblox.com/games/123',
      )
    await page.click('#clear')
  }
  expect(JSON.stringify(await page.evaluate(() => ({ ...localStorage })))).not.toContain('fake-key')
})
test('MCP stays through reload and a replacement URL revokes the original', async ({
  page,
  request,
}) => {
  await page.click('#provider')
  await page.click('#link')
  const original = await page.inputValue('#url')
  await page.reload()
  await page.click('#provider')
  await expect(page.locator('#url')).toHaveValue(original)
  await page.click('#rotate')
  await expect(page.locator('#url')).not.toHaveValue(original)
  const next = await page.inputValue('#url')
  expect((await request.post(original, { data: {} })).status()).toBe(410)
  await page.click('#end')
  await expect(page.locator('#provider')).toContainText('Hubungkan MCP')
  expect((await request.post(next, { data: {} })).status()).toBe(410)
})
test('built-in game rules, properties and Luau compiler', async ({ page }) => {
  await page.click('[data-prompt="Buat Lava Rush"]')
  await expect(page.locator('#name')).toHaveText('Lava Rush')
  await page.click('#test')
  await expect(page.locator('#hud')).toContainText('koin')
  await page.click('#stop')
  await page.click('[data-tab="explorer"]')
  await page.fill('#search', 'Puncak')
  await page.click('#list button')
  await page.selectOption('#behavior', 'checkpoint')
  await page.selectOption('#material', 'Glass')
  await page.uncheck('#collide')
  await page.click('#script')
  await page.click('#compile')
  await expect(page.locator('#output')).toHaveText('Sintaks Luau valid.', { timeout: 16000 })
  await page.fill('#code', 'local x = ')
  await page.click('#compile')
  await expect(page.locator('#output')).toContainText(':1: Expected', { timeout: 16000 })
  const obj = (await read(page)).items.find((o) => o.name === 'Puncak')
  expect(obj.script).toContain('LastCheckpoint')
  expect(obj.material).toBe('Glass')
  expect(obj.collide).toBe(false)
})
test('Android bridge sends XML to the native publisher and uses the document picker', async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.calls = []
    window.XstudioAndroid = {
      request(id, method, raw) {
        const body = JSON.parse(raw)
        window.calls.push({ method, body })
        const reply = {
          vault: { saved: false },
          save: true,
          open: JSON.stringify({ name: 'File HP', night: false, items: [] }),
          publish: { operation: 'operations/1' },
          status: { done: true, revision: '2' },
        }[method]
        window.xstudioReply(id, JSON.stringify(reply), '')
      },
    }
  })
  await page.reload()
  await page.click('#project')
  await page.click('#export')
  await page.click('#publish')
  await page.fill('#place', '123')
  await page.fill('#secret', 'secret-test')
  await expect(page.locator('dialog')).toContainText('langsung ke Roblox')
  await page.click('#next')
  await page.click('#confirm')
  await expect(page.locator('#status')).toContainText('Terbit')
  await page.click('#clear')
  await page.click('#project')
  await page.click('#open')
  await expect(page.locator('#name')).toHaveText('File HP')
  const calls = await page.evaluate(() => window.calls)
  expect(calls.map((c) => c.method)).toEqual(['save', 'vault', 'publish', 'status', 'open'])
  expect(calls[0].body.data).toBe(calls[2].body.xml)
  expect(calls[0].body.name).toBe('Pulau Pinus.rbxlx')
})
test('Lava Rush XML reopens with working channel controls', async ({ page }) => {
  await page.click('[data-prompt="Buat Lava Rush"]')
  await page.click('#project')
  const saved = page.waitForEvent('download')
  await page.click('#export')
  const file = await (await saved).path()
  await page.setInputFiles('#file', file)
  await page.click('#importPlace')
  const imported = await read(page)
  expect(imported.name).toBe('Impor Roblox')
  expect(imported.items.find((o) => o.name === 'Gerbang plasma').channel).toBe(1)
  expect(imported.items.find((o) => o.name === 'Tombol gerbang').script).toContain('XstudioGate')
})
test('saved key stays native and the last published Place can be updated', async ({ page }) => {
  await page.addInitScript(() => {
    window.XstudioAndroid = {
      request(id, method, raw) {
        const body = JSON.parse(raw)
        if (method === 'publish') window.sent = body
        window.xstudioReply(
          id,
          JSON.stringify(
            {
              vault: { saved: true },
              publish: { operation: 'operations/1' },
              status: { done: true, revision: 4 },
            }[method],
          ),
          '',
        )
      },
    }
  })
  await page.reload()
  await page.click('#publish')
  await expect(page.locator('#secret')).toBeHidden()
  await page.fill('#place', '321')
  await page.click('#next')
  await page.click('#confirm')
  await page.click('#clear')
  expect((await page.evaluate(() => window.sent)).useSaved).toBe(true)
  await page.reload()
  await expect(page.locator('#publish')).toContainText('Perbarui')
  await page.click('#publish')
  await expect(page.locator('#place')).toHaveValue('321')
})
