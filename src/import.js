import { Euler, Matrix4 } from 'three'
import { object, coinScript, shapes } from './world.js'
import { validate } from './project.js'
import { materials } from './mechanics.js'

// Narrow XML importer. Unsupported hierarchy and assets never execute in the editor.
export function parsePlace(text) {
  if (text.length > 4000000 || /<!DOCTYPE|<!ENTITY/i.test(text)) throw Error('XML tidak didukung.')
  const doc = new DOMParser().parseFromString(text, 'application/xml')
  if (doc.documentElement.tagName !== 'roblox' || doc.querySelector('parsererror'))
    throw Error('XML rusak.')
  const root = doc.querySelector('roblox > Item[class="Workspace"]')
  if (!root) throw Error('Workspace tidak ditemukan.')
  const project = { name: 'Impor Roblox', night: false, items: [] }
  const child = (el, name) => Array.from(el?.children || []).find((c) => c.tagName === name)
  const prop = (item, key) =>
    Array.from(child(item, 'Properties')?.children || []).find(
      (c) => c.getAttribute('name') === key,
    )
  const val = (el, k, d) => prop(el, k)?.textContent ?? d
  const value = (el, k, d) => Number(child(el, k)?.textContent ?? d)
  const vector = (el, fallback) => ['X', 'Y', 'Z'].map((k, i) => value(el, k, fallback[i]))
  const time = val(doc.querySelector('roblox > Item[class="Lighting"]'), 'TimeOfDay', '14:00')
  const hour = Number(time.split(':')[0])
  project.night = hour >= 18 || hour < 6
  let omitted = 0
  for (const el of root.querySelectorAll('Item')) {
    const kind = el.getAttribute('class')
    if (!['SpawnLocation', 'Part', 'WedgePart', 'CornerWedgePart'].includes(kind)) {
      if (!['Folder', 'Model', 'Script'].includes(kind)) omitted++
      continue
    }
    const cframe = prop(el, 'CFrame')
    const pos = vector(cframe, [0, 0, 0])
    const size = vector(prop(el, 'size') || prop(el, 'Size'), [4, 1, 2])
    const matrix = new Matrix4()
    for (let i = 0; i < 3; i++)
      for (let j = 0; j < 3; j++)
        matrix.elements[j * 4 + i] = value(cframe, 'R' + i + j, i === j ? 1 : 0)
    const rot = new Euler()
      .setFromRotationMatrix(matrix)
      .toArray()
      .slice(0, 3)
      .map((v) => Number(((v * 180) / Math.PI).toFixed(4)))
    const hex = (Number(val(el, 'Color3uint8', 0x989ba2)) & 0xffffff).toString(16).padStart(6, '0')
    const source = Array.from(el.children).find(
      (c) => c.getAttribute('class') === 'Script' && val(c, 'Disabled', 'false') !== 'true',
    )
    const script = source ? val(source, 'Source', '') : ''
    const shape =
      kind === 'WedgePart' ? 3 : kind === 'CornerWedgePart' ? 4 : Number(val(el, 'shape', '1'))
    const type =
      kind === 'SpawnLocation'
        ? 'spawn'
        : script === coinScript && shape === 0
          ? 'coin'
          : shapes[shape] || 'block'
    const opts = {
      name: val(el, 'Name', kind).trim().slice(0, 64) || kind,
      rot,
      size,
      script,
      color: '#' + hex,
      locked: val(el, 'Locked', 'false') === 'true',
      anchored: val(el, 'Anchored', 'false') === 'true',
      collide: val(el, 'CanCollide', 'true') === 'true',
      transparency: Number(val(el, 'Transparency', 0)),
      material:
        Object.keys(materials).find((k) => materials[k] === Number(val(el, 'Material', 256))) ||
        'Plastic',
    }
    const channel = Array.from(el.children).find(
      (c) =>
        c.getAttribute('class') === 'IntValue' &&
        ['XstudioChannel', 'XstudioGate'].includes(val(c, 'Name', '')),
    )
    if (channel) opts.channel = Number(val(channel, 'Value', '1'))
    project.items.push(object(type, pos, opts))
    if (project.items.length > 400) throw Error('Maksimal 400 objek.')
  }
  if (!project.items.length && root.querySelector('Item'))
    throw Error('Tidak ada Part yang didukung.')
  return { project: validate(project), omitted }
}
