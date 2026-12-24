import { test, expect } from '@playwright/test'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
const errors = []
test.beforeEach(async ({ page }) => {
  errors.length = 0
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await expect(page.locator('#name')).toHaveText('Dunia Baru')
})
test.afterEach(() => expect(errors).toEqual([]))
const read = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('xstudio-project-v1')))
async function add(page, type = 'block') {
  await page.click('#add')
  await page.click('[data-add="' + type + '"]')
}
const showAI = (page) => page.click('[data-tab="ai"]')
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
  await showAI(page)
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
  expect((await read(page)).items).toEqual([])
  // get_view is pinned to the revision at the start of the request. Wait for the
  // browser's next sync so we check the undo, not the previous remote edit.
  await expect
    .poll(
      async () => {
        const scene = await client.callTool({ name: 'get_scene', arguments: {} })
        return JSON.parse(scene.content[0].text).project.items
      },
      { timeout: 9000 },
    )
    .toEqual([])
  const screenshot = await client.callTool({ name: 'get_view', arguments: {} })
  expect(screenshot.content[0].type).toBe('image')
  await client.close()
  await page.click('#provider')
  await page.click('#end')
})
test('mock publishing only shows link after confirmed response', async ({ page }) => {
  await add(page)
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
  await showAI(page)
  await page.click('#provider')
  await page.click('#link')
  const original = await page.inputValue('#url')
  await page.reload()
  await showAI(page)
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
  await showAI(page)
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
  await add(page)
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
  expect(calls[0].body.name).toBe('Dunia Baru.rbxlx')
})
test('Lava Rush XML reopens with working channel controls', async ({ page }) => {
  await showAI(page)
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
  await add(page)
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

test('fresh and new projects contain no geometry and reload preserves manual edits', async ({
  page,
}) => {
  await expect(page.locator('#count')).toHaveText('0')
  await expect(page.locator('#list button')).toHaveCount(0)
  await expect(page.locator('#test')).toBeDisabled()
  await expect(page.locator('#publish')).toBeDisabled()
  await page.click('#project')
  const download = page.waitForEvent('download')
  await page.click('#export')
  const file = await (await download).path()
  const { readFile } = await import('node:fs/promises')
  expect(await readFile(file, 'utf8')).not.toMatch(/class="(Part|SpawnLocation|Model)"/)
  await page.click('#dismiss')
  await add(page)
  expect((await read(page)).items[0].pos).toEqual([0, 0.5, 0])
  await page.reload()
  await expect(page.locator('#count')).toHaveText('1')
  await page.click('#project')
  await page.click('#new')
  expect((await read(page)).items).toEqual([])
  await page.click('#undo')
  expect((await read(page)).items[0].type).toBe('block')
  await page.click('#project')
  await page.setInputFiles('#file', file)
  await page.click('#importPlace')
  expect((await read(page)).items).toEqual([])
  await page.reload()
  await expect(page.locator('#count')).toHaveText('0')
  await page.click('#templates')
  await page.click('[data-template="base"]')
  expect((await read(page)).items.map((o) => o.type)).toEqual(['block', 'spawn'])
})

test('all five Part shapes, lock and properties survive XML round trip', async ({ page }) => {
  const shapes = ['ball', 'block', 'cylinder', 'wedge', 'corner']
  for (const type of shapes) await add(page, type)
  await page.click('#lock')
  await page.fill('#propFilter', 'posisi')
  await expect(page.locator('#material')).toBeHidden()
  await page.fill('[data-field=pos][data-i="0"]', '7.5')
  await page.locator('[data-field=pos][data-i="0"]').blur()
  await page.fill('#propFilter', '')
  await page.click('#project')
  const download = page.waitForEvent('download')
  await page.click('#export')
  await page.setInputFiles('#file', await (await download).path())
  await page.click('#importPlace')
  const imported = await read(page)
  expect(imported.items.map((o) => o.type)).toEqual(shapes)
  expect(imported.items.at(-1).locked).toBe(true)
  expect(imported.items.at(-1).pos[0]).toBe(7.5)
})

test('multi selection edits a batch with one undo, snap and local space persist', async ({
  page,
}) => {
  await add(page)
  await add(page, 'cylinder')
  await page.click('#multi')
  await page.click('#list button:first-child')
  await expect(page.locator('#list .selected')).toHaveCount(2)
  await page.click('#paint')
  await page.click('[data-color="#3683fa"]')
  expect((await read(page)).items.map((o) => o.color)).toEqual(['#3683fa', '#3683fa'])
  await page.click('#undo')
  expect((await read(page)).items.every((o) => o.color !== '#3683fa')).toBe(true)
  await page.keyboard.press('Control+a')
  await page.keyboard.press('Control+d')
  expect((await read(page)).items.length).toBe(4)
  await page.keyboard.press('Delete')
  expect((await read(page)).items.length).toBe(2)
  await page.click('[data-ribbon=model]')
  await page.click('#space')
  await page.click('#snap')
  await page.fill('#studs', '0.25')
  await page.fill('#degrees', '45')
  await page.click('#setSnap')
  await page.reload()
  await expect(page.locator('#snapStatus')).toContainText('0.25 stud')
  await expect(page.locator('#snapStatus')).toContainText('45°')
  await page.click('[data-ribbon=model]')
  await expect(page.locator('#space')).toHaveText('Local')
  await page.keyboard.press('4')
  await expect(page.locator('[data-mode=rotate]')).toHaveAttribute('aria-pressed', 'true')
})

test('mobile insertion, script tree, Test Here, pause and stop preserve the project', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 })
  await add(page, 'coin')
  await page.click('#mobilelist')
  await expect(page.locator('#list .child')).toHaveText('Script')
  await page.click('#list .child')
  await expect(page.locator('#code')).toHaveValue(/coin.Touched/)
  await page.click('#dismiss')
  await page.click('#close')
  await page.click('[data-ribbon=script]')
  await page.click('#checkScripts')
  await expect(page.locator('#output')).toHaveText('Sintaks Luau valid.', { timeout: 16000 })
  await page.click('#dismiss')
  const original = await read(page)
  await page.click('#testHere')
  await expect(page.locator('#joy')).toBeVisible()
  await page.click('#pause')
  await expect(page.locator('#joy')).toBeHidden()
  const paused = await page.textContent('#hud')
  await page.waitForTimeout(350)
  expect(await page.textContent('#hud')).toBe(paused)
  await page.click('#pause')
  await expect(page.locator('#hud')).not.toHaveText(paused)
  await page.click('#stop')
  expect(await read(page)).toEqual(original)
  await page.setViewportSize({ width: 740, height: 360 })
  await page.click('#mobileprops')
  await expect(page.locator('#objname')).toHaveValue('Koin')
})

test('touch gizmo and surface drag snap relative to the original center and support undo', async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    hasTouch: true,
    isMobile: true,
  })
  page.on('pageerror', (e) => errors.push(e.message))
  await page.goto('/')
  await add(page)
  const session = await page.context().newCDPSession(page)
  const touch = (type, x, y) =>
    session.send('Input.dispatchTouchEvent', {
      type,
      touchPoints: type === 'touchEnd' ? [] : [{ x, y }],
    })
  const { x, y, width, height } = await page.locator('#scene').boundingBox()
  const cx = x + width / 2,
    cy = y + height / 2
  // The positive Y handle is directly above the first inserted block in the default view.
  await touch('touchStart', cx, cy - 85)
  await touch('touchMove', cx, cy - 150)
  await touch('touchMove', cx, cy - 190)
  await expect(page.locator('#measure')).toBeVisible()
  await touch('touchEnd')
  await expect(page.locator('#measure')).toBeHidden()
  const pos = (await read(page)).items[0].pos
  expect(pos[1]).toBeGreaterThan(0.5)
  expect(Number.isInteger(pos[1] - 0.5)).toBe(true)
  await page.tap('#undo')
  await page.tap('[data-mode="select"]')
  await page.tap('#mobilelist')
  await page.tap('#list button')
  await page.tap('#close')
  await touch('touchStart', cx, cy)
  // Slow down at release. A single 90px flick suppresses the next tap in Chromium.
  for (const dx of [18, 36, 54, 72, 87, 89, 90]) await touch('touchMove', cx + dx, cy)
  await touch('touchEnd')
  const moved = (await read(page)).items[0].pos
  expect(moved[1]).toBe(0.5)
  expect(moved[0]).toBeGreaterThan(0)
  await page.tap('#undo')
  await expect.poll(async () => (await read(page)).items[0].pos).toEqual([0, 0.5, 0])
  await page.close()
})

test('locked parts ignore viewport taps and remain accessible via Explorer', async ({ page }) => {
  await add(page)
  await page.click('#lock')
  await page.keyboard.press('1')
  await page.keyboard.press('Escape')
  await page.click('#scene')
  await expect(page.locator('#actions')).toBeHidden()
  await page.click('#list button')
  await expect(page.locator('#locked')).toBeChecked()
  await page.uncheck('#locked')
  await page.keyboard.press('Escape')
  await page.click('#scene')
  await expect(page.locator('#actions')).toBeVisible()
})
