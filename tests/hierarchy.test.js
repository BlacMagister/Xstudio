import assert from 'node:assert/strict'
import test from 'node:test'
import { object, empty } from '../src/world.js'
import { validate, rbxlx } from '../src/project.js'
import { makeGui } from '../src/gui-data.js'
import { duplicate, wrap } from '../src/hierarchy.js'

const project = (paths) => ({
  ...empty(),
  items: paths.map((path, i) => object('block', [i * 4, 0, 0], { path })),
})
const a = { kind: 'Folder', id: 1, name: 'A' }
const b = { kind: 'Model', id: 2, name: 'B' }

test('reject cycles, conflicting ancestry and unsupported group classes', () => {
  for (const paths of [
    [[a, a]],
    [[a, b], [b]],
    [[a], [{ ...a, name: 'C' }]],
    [[{ ...a, kind: 'Script' }]],
  ])
    assert.throws(() => validate(project(paths)))
})
test('partial selection retains each unselected sibling and keeps group copies independent', () => {
  const { items } = project([[a, b], [a, b], [a], []])
  const wrapped = wrap(items, [0, 2], 'Model').items
  validate({ ...empty(), items: wrapped })
  assert.deepEqual(wrapped[1].path, [a, b])
  assert.deepEqual(
    wrapped[0].path.map((g) => g.id),
    [1, 3],
  )
  const clones = duplicate(wrapped, [0, 2])
  assert.deepEqual(
    clones[1].path.map((g) => g.id),
    [1, 4],
  )
  assert.deepEqual(items[0].path, [a, b])
})
test('screen GUI validation and escaping preserve plain text without inserting XML', () => {
  const gui = makeGui('TextLabel', 0)
  gui.text = '<Item class="Script">&'
  const xml = rbxlx({ ...empty(), gui: [gui] })
  assert.match(xml, /&lt;Item class="Script"&gt;&amp;/)
  assert.doesNotMatch(xml, /<Item class="Script"/)
  for (const patch of [
    { w: 0 },
    { alpha: 1.2 },
    { kind: 'Script' },
    { font: NaN },
    { text: 9 },
    { source: 'code' },
  ])
    assert.throws(() => validate({ ...empty(), gui: [{ ...gui, ...patch }] }))
})
