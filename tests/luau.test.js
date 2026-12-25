import test from 'node:test'
import assert from 'node:assert/strict'
import { LuauState } from 'luau-web'
import { session } from '../src/runtime.js'
import { outline, findLines } from '../src/code-index.js'

test('symbol offsets ignore long comments, escaped strings and multiline strings', () => {
  const text = [
    '--[=[',
    'function fake() end',
    ']=]',
    'local a = [[',
    'local function nope()',
    ' ]]',
    'local function say()',
    'part.Touched:Connect(function(hit)',
    'model.run = function()',
    'function module:reset()',
  ].join('\n')
  const symbols = outline(text)
  assert.deepEqual(
    symbols.map((s) => s.name),
    ['say', 'part.Touched', 'model.run', 'module:reset'],
  )
  for (const symbol of symbols)
    assert.equal(text.slice(symbol.offset, symbol.offset + symbol.name.length), symbol.name)
})
test('literal cross-file search, case sensitivity, offsets and result limit', () => {
  const docs = ['Hello\nA.B[]', 'a.b[]', 'A_B[]']
  assert.deepEqual(
    findLines(docs, 'a.b[]').map((m) => [m.index, m.offset]),
    [
      [0, 6],
      [1, 0],
    ],
  )
  assert.equal(findLines(docs, 'a.b[]', true).length, 1)
  assert.equal(findLines(docs, 'a.b[]', false, 1).length, 1)
})
test('Luau console has bounded output and no host bindings', async () => {
  const vm = await LuauState.createAsync()
  try {
    const run = await session(vm)
    assert.equal(
      (
        await run(
          'return type(getfenv),type(game),type(require),type(loadstring),type(XstudioAndroid)',
        )
      ).text,
      '→  nil  nil  nil  nil  nil',
    )
    assert.equal((await run('for i=1,1000 do print(i) end')).text.split('\n').length, 101)
    assert.equal((await run('warn("test")')).text, 'warn  test')
    assert.equal((await run('error("bad")')).ok, false)
    assert.equal((await run('value=11; return value')).text, '→  11')
    assert.equal((await run('value * 2', true)).text, '→  22')
  } finally {
    vm.destroy()
  }
})

test('Part context is a fresh copy per invocation and object names stay data', async () => {
  const vm = await LuauState.createAsync()
  try {
    const run = await session(vm)
    const name = 'b"); error("unexpected'
    const part = [name, 'Part', 1, 2, 3, 4, 5, 6, true, false, false, 0.25]
    const first = await run(
      'local p=script.Parent; print(p.Name,p.CanCollide,p.Size.X); p.Position += Vector3.new(0,1,0); p.Anchored = false',
      false,
      part,
    )
    assert.equal(first.ok, true, first.text)
    assert.ok(first.text.includes(name + '  false  4'))
    assert.match(first.text, /Position.*1, 3, 3/)
    assert.match(first.text, /Anchored.*false/)
    assert.equal((await run('script.Parent.Position.Y', true, part)).text, '→  2')
    assert.equal((await run('script.Parent.Touched', true, part)).ok, false)
    assert.equal((await run('script', true)).text, '→  nil')
  } finally {
    vm.destroy()
  }
})
