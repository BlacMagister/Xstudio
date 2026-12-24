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
  await page.click('#undo')
  expect((await read(page)).items.at(-1).name).not.toBe('Orion')
  await client.close()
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
