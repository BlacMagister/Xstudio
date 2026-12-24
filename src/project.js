import { hierarchy } from './hierarchy.js'
import { guiTypes, guiXml, makeGui } from './gui-data.js'
import { materials, lava, behaviors } from './mechanics.js'
import { signal } from './signal.js'
import { base, empty, island, obby, catalog, object, pieces, shapes } from './world.js'
import { Matrix4, Euler, Vector3 } from 'three'

function check(ok, msg = 'Format proyek tidak valid.') {
  if (!ok) throw new Error(msg)
}
const validText = (s, max) =>
  typeof s === 'string' && s.length <= max && !/[\x00-\x08\x0b\x0c\x0e-\x1f]/.test(s)
export function validate(project) {
  check(validText(project?.name, 64) && project.name.trim() && typeof project.night === 'boolean')
  check(Object.keys(project).every((k) => ['name', 'items', 'night', 'gui'].includes(k)))
  check(Array.isArray(project.items) && project.items.length <= 400, 'Batas 400 objek.')
  if (project.gui !== undefined) {
    check(Array.isArray(project.gui) && project.gui.length <= 64, 'Maksimal 64 elemen UI.')
    for (const g of project.gui) {
      check(
        guiTypes.includes(g?.kind) &&
          Object.keys(g).every((k) => Object.hasOwn(makeGui(g.kind, 0), k)),
      )
      check(
        validText(g.name, 64) &&
          g.name.trim() &&
          validText(g.text, 512) &&
          typeof g.visible === 'boolean',
      )
      check(['color', 'bg'].every((k) => typeof g[k] === 'string' && /^#[0-9a-f]{6}$/i.test(g[k])))
      check(
        ['x', 'y', 'w', 'h', 'alpha'].every(
          (k) => Number.isFinite(g[k]) && g[k] >= 0 && g[k] <= 1,
        ) &&
          g.w >= 0.01 &&
          g.h >= 0.01 &&
          Number.isFinite(g.font) &&
          g.font >= 1 &&
          g.font <= 100,
        'Periksa ukuran atau posisi UI.',
      )
    }
  }
  const containers = new Map()
  let parts = 0,
    code = 0
  for (const o of project.items) {
    check(
      typeof o?.type === 'string' &&
        Object.hasOwn(catalog, o.type) &&
        validText(o.name, 64) &&
        o.name.trim(),
    )
    check(
      Object.keys(o).every((k) =>
        [
          'name',
          'type',
          'pos',
          'size',
          'rot',
          'color',
          'script',
          'material',
          'anchored',
          'locked',
          'collide',
          'transparency',
          'channel',
          'path',
        ].includes(k),
      ),
    )
    if (o.path !== undefined) {
      check(Array.isArray(o.path) && o.path.length <= 16, 'Maksimal 16 tingkat grup.')
      let parent = 0
      for (const g of o.path) {
        check(
          Number.isSafeInteger(g?.id) &&
            g.id > 0 &&
            g.id <= 2147483647 &&
            ['Model', 'Folder'].includes(g.kind) &&
            validText(g.name, 64) &&
            g.name.trim() &&
            Object.keys(g).length === 3,
        )
        const identity = JSON.stringify([parent, g.kind, g.name])
        check(
          !containers.has(g.id) || containers.get(g.id) === identity,
          'Hierarki grup tidak valid.',
        )
        containers.set(g.id, identity)
        parent = g.id
      }
    }
    if (o.channel !== undefined)
      check(Number.isInteger(o.channel) && o.channel >= 1 && o.channel <= 99, 'Saluran harus 1–99.')
    if (o.material !== undefined)
      check(typeof o.material === 'string' && Object.hasOwn(materials, o.material))
    for (const k of ['anchored', 'collide', 'locked'])
      check(o[k] === undefined || typeof o[k] === 'boolean')
    if (o.transparency !== undefined)
      check(Number.isFinite(o.transparency) && o.transparency >= 0 && o.transparency <= 1)
    check(typeof o.color === 'string' && /^#[0-9a-f]{6}$/i.test(o.color))
    check(validText(o.script, 20000), 'Skrip maksimal 20.000 karakter.')
    code += o.script.length
    for (const k of ['pos', 'rot', 'size'])
      check(
        Array.isArray(o[k]) &&
          o[k].length === 3 &&
          o[k].every((v) => Number.isFinite(v) && Math.abs(v) <= 10000),
      )
    check(
      o.size.every((n) => n >= 0.05 && n <= 512),
      'Ukuran harus 0,05–512.',
    )
    if (!catalog[o.type][2])
      check(
        o.size.every((n) => n === o.size[0] && n >= 0.25 && n <= 20),
        'Skala model harus seragam antara 0,25 dan 20.',
      )
    parts += pieces(o).length
  }
  check(parts <= 2400 && code <= 120000, 'Proyek terlalu besar.')
  return project
}

export function localPlan(text, project) {
  const q = text.toLowerCase()
  if (/lava|magma/.test(q))
    return {
      message: 'Buka gerbang dengan tombol merah muda. Injak pelontar kuning untuk mencapai finis.',
      template: 'lava',
    }
  if (/sinyal|suar/.test(q))
    return {
      message:
        'Dekati merah, kuning, biru lalu kembali ke spawn dalam 25 detik. Mainkan di Roblox.',
      template: 'signal',
    }
  if (/obby|parkour|rintangan/.test(q))
    return {
      message: 'Obby pelangi dengan koin dan garis finis.',
      template: 'obby',
      steps: Math.max(1, Math.min(60, Number(q.match(/\d+/)?.[0] || 10))),
    }
  if (/malam|siang|night|day/.test(q))
    return { message: 'Waktu diubah.', night: /malam|night/.test(q) }
  if (/pulau|island/.test(q)) return { message: 'Pulau Pinus siap.', template: 'island' }
  if (/kosong|empty/.test(q)) return { message: 'Workspace dikosongkan.', template: 'empty' }
  if (/baseplate/.test(q)) return { message: 'Baseplate dan spawn siap.', template: 'base' }
  if (/karakter|npc|robot|character/.test(q)) {
    const color =
      Object.entries({
        merah: '#f34045',
        kuning: '#f1b337',
        biru: '#3264ef',
        hijau: '#33ae72',
        ungu: '#9754ff',
      }).find(([k]) => q.includes(k))?.[1] || catalog.character[1]
    return {
      message: 'Karakter robot ditambahkan.',
      add: [{ type: 'character', color, pos: [0, 0, 6] }],
    }
  }
  const type =
    Object.keys(catalog).find(
      (key) => q.includes(key) || q.includes(catalog[key][0].toLowerCase()),
    ) || (/pohon/.test(q) ? 'tree' : null)
  if (type) {
    const count = Math.max(
      1,
      Math.min(30, Number(q.match(/\d+/)?.[0] || (type === 'coin' ? 5 : 1))),
    )
    const start = project.items.find((o) => o.type === 'spawn')?.pos || [0, 0, 0]
    return {
      message: count + ' ' + catalog[type][0] + ' ditambahkan.',
      add: Array.from({ length: count }, (_, i) => ({
        type,
        pos: [
          start[0] + (i % 5) * 3 - 1,
          start[1] + (catalog[type][2] ? 1.6 : 0),
          start[2] - 3 - Math.floor(i / 5) * 4,
        ],
      })),
    }
  }
  return {
    message:
      'Mode lokal bisa membuat obby, pulau, atau menambah objek. Hubungkan MCP untuk ide lain.',
  }
}
export function applyPlan(project, plan) {
  check(validText(plan?.message, 2000), 'Respons AI tidak valid.')
  check(
    !Object.keys(plan).some(
      (k) =>
        !['message', 'template', 'steps', 'name', 'night', 'add', 'update', 'remove'].includes(k),
    ),
    'Perintah AI tidak dikenal.',
  )
  let p = structuredClone(project)
  if (plan.template === 'island') p = island()
  else if (plan.template === 'lava') p = lava()
  else if (plan.template === 'signal') p = signal()
  else if (plan.template === 'base') p = base()
  else if (plan.template === 'obby') {
    const n = plan.steps ?? 10
    check(Number.isInteger(n) && n >= 1 && n <= 60)
    p = obby(n)
  } else if (plan.template === 'empty') p = empty()
  else check(!plan.template || plan.template === 'keep')
  if (plan.name !== undefined) p.name = plan.name
  if (plan.night !== undefined) p.night = plan.night
  for (const key of ['add', 'update', 'remove'])
    check(plan[key] === undefined || (Array.isArray(plan[key]) && plan[key].length <= 400))
  const validIndex = (i) => Number.isInteger(i) && i >= 0 && i < p.items.length
  function expand(attrs, type) {
    if (attrs.behavior !== undefined) {
      check(
        catalog[type]?.[2] &&
          typeof attrs.behavior === 'string' &&
          Object.hasOwn(behaviors, attrs.behavior) &&
          attrs.script === undefined,
      )
      attrs.script = behaviors[attrs.behavior]
      delete attrs.behavior
    }
  }
  for (const patch of plan.update || []) {
    const { index, ...attrs } = patch
    check(validIndex(index))
    expand(attrs, p.items[index].type)
    check(
      Object.keys(attrs).every((k) =>
        [
          'name',
          'color',
          'pos',
          'rot',
          'size',
          'script',
          'material',
          'anchored',
          'locked',
          'collide',
          'transparency',
          'channel',
        ].includes(k),
      ),
    )
    Object.assign(p.items[index], attrs)
  }
  if (plan.remove) {
    check(plan.remove.every(validIndex))
    p.items = p.items.filter((_, i) => !plan.remove.includes(i))
  }
  for (const entry of plan.add || []) {
    const { type, pos, ...attrs } = entry
    check(typeof type === 'string' && Object.hasOwn(catalog, type))
    expand(attrs, type)
    check(
      Object.keys(attrs).every((k) =>
        [
          'name',
          'color',
          'rot',
          'size',
          'script',
          'material',
          'anchored',
          'locked',
          'collide',
          'transparency',
          'channel',
        ].includes(k),
      ),
    )
    p.items.push(object(type, pos, attrs))
  }
  return validate(p)
}

const escapeXML = (s) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
const rad = Math.PI / 180
export const rotation = (arr) => new Euler(...arr.map((n) => n * rad), 'XYZ')
export function rbxlx(project) {
  validate(project)
  let id = 0
  const node = (type, name, props = '', children = '') =>
    `<Item class="${type}" referent="RBX${++id}"><Properties><string name="Name">${escapeXML(name)}</string>${props}</Properties>${children}</Item>`
  const vec = (arr) => arr.map((n, i) => `<${'XYZ'[i]}>${n}</${'XYZ'[i]}>`).join('')
  function renderObject(o) {
    const root = new Matrix4().makeRotationFromEuler(rotation(o.rot)).setPosition(...o.pos)
    const channel =
      o.script === behaviors.switch || o.script === behaviors.gate
        ? node(
            'IntValue',
            o.script === behaviors.gate ? 'XstudioGate' : 'XstudioChannel',
            '<int name="Value">' + (o.channel || 1) + '</int>',
          )
        : ''
    const script = o.script
      ? node(
          'Script',
          'Script',
          `<ProtectedString name="Source">${escapeXML(o.script)}</ProtectedString><bool name="Disabled">false</bool>`,
        )
      : ''
    const parts = pieces(o)
    const single = parts.length === 1
    const contents = parts
      .map((part) => {
        const scale = new Vector3(...o.size)
        const size = new Vector3(...part.s).multiply(scale)
        const matrix = root
          .clone()
          .multiply(
            new Matrix4()
              .makeRotationZ(part.angle)
              .setPosition(new Vector3(...part.p).multiply(scale)),
          )
        const values = matrix.elements
        const r = Array.from({ length: 9 }, (_, i) => {
          const row = Math.floor(i / 3),
            col = i % 3,
            k = 'R' + row + col
          return `<${k}>${values[col * 4 + row]}</${k}>`
        }).join('')
        const type = o.type === 'spawn' ? 'SpawnLocation' : 'Part'
        const shape = o.type === 'coin' ? 0 : shapes.includes(o.type) ? shapes.indexOf(o.type) : 1
        const props = `<bool name="Locked">${o.locked ?? false}</bool><bool name="Anchored">${o.anchored ?? true}</bool><float name="Transparency">${o.transparency ?? 0}</float><token name="Material">${materials[o.material] ?? 256}</token><bool name="CanCollide">${o.collide ?? part.solid}</bool><Vector3 name="size">${vec(size.toArray())}</Vector3><CoordinateFrame name="CFrame">${vec(values.slice(12, 15))}${r}</CoordinateFrame><Color3uint8 name="Color3uint8">${0xff000000 + parseInt(part.color.slice(1), 16)}</Color3uint8><token name="shape">${shape}</token><token name="TopSurface">0</token><token name="BottomSurface">0</token>`
        return node(type, single ? o.name : 'Part', props, single ? channel + script : '')
      })
      .join('')
    return single ? contents : node('Model', o.name, '', contents + script)
  }
  const renderTree = (entries) =>
    entries
      .map((n) =>
        n.item ? renderObject(n.item) : node(n.kind, n.name, '', renderTree(n.children)),
      )
      .join('')
  const models = renderTree(hierarchy(project.items).roots)
  return `<roblox version="4"><External>null</External><External>nil</External>${node('Workspace', 'Workspace', '', models)}${node('Lighting', 'Lighting', '<string name="TimeOfDay">' + (project.night ? '21' : '14') + ':00:00</string>')}${guiXml(project.gui, node, escapeXML)}</roblox>`
}
