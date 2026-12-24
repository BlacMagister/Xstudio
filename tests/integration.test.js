import test from 'node:test'
import assert from 'node:assert/strict'
import { Client } from '@modelcontextprotocol/sdk/client/index.js'
import { StreamableHTTPClientTransport } from '@modelcontextprotocol/sdk/client/streamableHttp.js'
import { server, handle } from '../server.js'
import { base, island, obby, object } from '../src/world.js'
import { validate, applyPlan, localPlan, rbxlx } from '../src/project.js'
import { audit } from '../src/audit.js'

test('MCP client edits, audits and syncs to browser, rejects conflicts and revoked links', async (t) => {
  const http = server()
  await new Promise((r) => http.listen(0, '127.0.0.1', r))
  t.after(() => http.close())
  const url = 'http://127.0.0.1:' + http.address().port
  const post = async (path, body) =>
    fetch(url + path, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    })
  const session = await (await post('/api/connect', { project: island() })).json()
  assert.equal((await post('/api/sync', { ...session, owner: 'unknown' })).status, 410)
  const client = new Client({ name: 'editor-test', version: '1.0' })
  const path = '/mcp/' + session.id
  await client.connect(new StreamableHTTPClientTransport(new URL(url + path)))
  t.after(() => client.close())
  assert.deepEqual((await client.listTools()).tools.map((t) => t.name).sort(), [
    'audit_scene',
    'edit_scene',
    'get_scene',
    'get_view',
  ])
  const tool = async (name, args = {}) => client.callTool({ name, arguments: args })
  const scene = JSON.parse((await tool('get_scene')).content[0].text)
  assert.equal(scene.revision, 0)
  const args = {
    revision: 0,
    message: 'Robot siap',
    add: [{ type: 'character', pos: [0, 0, 4], color: '#3366ff' }],
  }
  const result = await tool('edit_scene', args)
  assert.ok(!result.isError, JSON.stringify(result))
  assert.ok((await tool('edit_scene', args)).isError)
  assert.ok(
    (await tool('edit_scene', { ...args, revision: 1, add: [{ type: 'unknown' }] })).isError,
  )
  const next = await (await post('/api/sync', session)).json()
  assert.equal(next.project.items.at(-1).type, 'character')
  assert.equal(next.revision, 1)
  assert.ok(JSON.parse((await tool('audit_scene')).content[0].text).parts > 300)
  await post('/api/sync', { ...session, revision: 1, project: base(), prompt: 'buat game' })
  assert.equal(JSON.parse((await tool('get_scene')).content[0].text).prompt, 'buat game')
  await post('/api/disconnect', session)
  assert.equal((await post(path, {})).status, 410)
})
test('publishing uses Roblox multipart XML, polls exact asset, and demands confirmation', async () => {
  const config = { placeId: '123', confirm: '123', project: obby() }
  let count = 0
  const fake = async (url, opts) => {
    count++
    assert.equal(opts.headers['x-api-key'], 'abcde')
    if (count === 1) {
      assert.equal(url, 'https://apis.roblox.com/assets/v1/assets/123')
      assert.equal(opts.method, 'PATCH')
      assert.deepEqual(JSON.parse(opts.body.get('request')), {
        assetId: 123,
        assetType: 'Place',
        published: true,
      })
      assert.match(await opts.body.get('fileContent').text(), /SpawnLocation/)
      return Response.json({ path: 'operations/test-id' })
    }
    assert.equal(url, 'https://apis.roblox.com/assets/v1/operations/test-id')
    return Response.json({
      done: count > 2,
      response: { path: 'assets/123', isPublished: true, revisionId: '13' },
    })
  }
  const call = (path, body) => handle('/api/' + path, body, 'abcde', fake)
  await assert.rejects(call('publish', { ...config, confirm: '321' }))
  await assert.rejects(call('publish', { ...config, placeId: '../' }))
  const state = await call('publish', config)
  const check = { ...state, placeId: '123' }
  assert.equal((await call('status', check)).done, false)
  assert.deepEqual(await call('status', check), { done: true, revision: '13' })
  await assert.rejects(call('status', { ...check, placeId: '999' }))
  await assert.rejects(call('status', { operation: 'operations/../../x' }))
  assert.equal(count, 4)
})
test('no false success for unpublished, failed, or denied operations', async () => {
  const check = (resp) =>
    handle('/api/status', { operation: 'operations/id', placeId: '123' }, 'abcde', async () => resp)
  for (const data of [
    { done: true, response: { path: 'assets/123', isPublished: false } },
    { error: { code: 3 } },
    { done: true },
  ])
    await assert.rejects(check(Response.json(data)))
  await assert.rejects(check(new Response(null, { status: 403 })), /Akses/)
})
test('local prompt, audit, validation and safe XML encoding', () => {
  const p = base()
  const q = applyPlan(p, localPlan('buat obby 12 tahap', p))
  assert.equal(q.items.filter((o) => o.type === 'block').length, 12)
  assert.deepEqual(audit(q).warnings, [])
  assert.equal(p.items.length, 2)
  const robot = applyPlan(p, localPlan('buat karakter robot merah', p)).items.at(-1)
  assert.equal(robot.color, '#f34045')
  for (const patch of [
    { size: [-2, 1, 2] },
    { pos: [0, 0, NaN] },
    { type: 'toString' },
    { script: '\x01' },
    { color: '<svg>' },
  ]) {
    assert.throws(() => validate({ ...p, items: [{ ...robot, ...patch }] }))
  }
  p.items.push(object('block', [0, 2, 8]), robot, robot)
  assert.ok(audit(p).warnings.length >= 3)
  p.items[0].script = 'if a < b then print("a&b") end'
  assert.ok(rbxlx(p).includes('a &lt; b then print("a&amp;b")'))
})
test('timed signal example has three distinct targets and a server script', () => {
  const initial = island()
  const game = applyPlan(initial, localPlan('Buat game Sinyal Terakhir', initial))
  assert.equal(game.items.filter((o) => o.name.startsWith('Suar ')).length, 3)
  assert.equal(audit(game).scripts, 1)
  assert.equal(game.night, true)
  assert.match(rbxlx(game), /PlayerAdded/)
})

test('mechanics map to matching Roblox channels and reject invalid input', () => {
  const next = applyPlan(base(), {
    message: 'gate',
    add: [
      { type: 'block', pos: [2, 0, 0], behavior: 'switch', channel: 7 },
      { type: 'block', pos: [-2, 0, 0], behavior: 'gate', channel: 7 },
    ],
  })
  assert.match(rbxlx(next), /XstudioGate/)
  assert.match(rbxlx(next), /XstudioChannel/)
  assert.throws(() => applyPlan(next, { message: '', update: [{ index: 1, channel: 0 }] }))
  assert.throws(() => applyPlan(next, { message: '', update: [{ index: 0, transparency: 2 }] }))
})
test('MCP stays available across a fresh Node process', async () => {
  const { execFileSync } = await import('node:child_process')
  const { session } = await import('../mcp.js')
  const info = session('/api/connect', { project: base() })
  try {
    const code =
      "import {session} from './mcp.js'; const res=session('/api/sync',JSON.parse(process.env.OWNER));console.log(res.revision)"
    const state = execFileSync(process.execPath, ['--input-type=module', '-e', code], {
      env: { ...process.env, OWNER: JSON.stringify(info) },
    })
    assert.equal(state.toString().trim(), '0')
  } finally {
    session('/api/disconnect', info)
  }
})

test('empty and baseplate have different semantics and empty projects cannot publish', async () => {
  const initial = island()
  const blank = applyPlan(initial, localPlan('dunia kosong', initial))
  assert.deepEqual(blank, { name: 'Dunia Baru', night: false, items: [] })
  assert.deepEqual(applyPlan(blank, localPlan('baseplate', blank)), base())
  assert.equal(audit(blank).parts, 0)
  assert.doesNotMatch(rbxlx(blank), /class="(Part|SpawnLocation|Model)"/)
  await assert.rejects(
    handle('/api/publish', { placeId: '123', confirm: '123', project: blank }, 'abcde', () =>
      assert.fail('no network call'),
    ),
    /kosong/,
  )
})

test('PartType tokens match Roblox and locked must be boolean', () => {
  const types = ['ball', 'block', 'cylinder', 'wedge', 'corner']
  const p = applyPlan(base(), {
    message: 'bentuk',
    template: 'empty',
    add: types.map((type, i) => ({ type, pos: [i * 6, 0, 0], locked: true })),
  })
  const xml = rbxlx(p)
  assert.deepEqual(
    [...xml.matchAll(/<token name="shape">(\d+)<\/token>/g)].map((m) => Number(m[1])),
    [0, 1, 2, 3, 4],
  )
  assert.equal(xml.match(/<bool name="Locked">true<\/bool>/g).length, 5)
  assert.throws(() => applyPlan(p, { message: '', update: [{ index: 0, locked: 'false' }] }))
})
