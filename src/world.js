// Each entry is [label, default color, dimensions]. Prefabs use uniform scale.
export const catalog = {
  block: ['Balok', '#a3a2a5', [4, 1, 2]],
  ball: ['Bola', '#ff9352', [3, 3, 3]],
  cylinder: ['Silinder', '#a3a2a5', [4, 2, 2]],
  wedge: ['Baji', '#a3a2a5', [4, 2, 4]],
  corner: ['Baji sudut', '#a3a2a5', [4, 2, 4]],
  spawn: ['Spawn', '#f2f5ff', [4, 0.3, 4]],
  coin: ['Koin', '#ffbd16', [1.5, 1.5, 0.38]],
  character: ['Karakter', '#5369f6'],
  tree: ['Pinus', '#27ad6b'],
  house: ['Rumah', '#f15d35'],
  crate: ['Peti', '#c58442'],
  fence: ['Pagar', '#bc753f'],
  rock: ['Batu', '#8f9db6'],
  island: ['Pulau', '#85d847'],
  bridge: ['Jembatan', '#e6984c'],
}
// Roblox PartType tokens, shared by the viewer, importer and exporter.
export const shapes = ['ball', 'block', 'cylinder', 'wedge', 'corner']
export function empty() {
  return { name: 'Dunia Baru', night: false, items: [] }
}

export const coinScript = `local coin = script.Parent
local busy = false
coin.Touched:Connect(function(hit)
    local player = game.Players:GetPlayerFromCharacter(hit.Parent)
    if busy or not player then return end
    busy = true
    player:SetAttribute("Coins", (player:GetAttribute("Coins") or 0) + 1)
    coin.Transparency = 1
    task.wait(5)
    coin.Transparency = 0
    busy = false
end)`
export const finishScript = `local pad = script.Parent
pad.Touched:Connect(function(hit)
    local player = game.Players:GetPlayerFromCharacter(hit.Parent)
    if not player or player:GetAttribute("Win") then return end
    player:SetAttribute("Win", true)
    local gui = Instance.new("ScreenGui")
    gui.Parent = player:WaitForChild("PlayerGui")
    local label = Instance.new("TextLabel")
    label.Size = UDim2.fromScale(1, 0.16)
    label.Position = UDim2.fromScale(0, 0.15)
    label.Text = "FINISH!"
    label.TextScaled = true
    label.TextColor3 = Color3.new(1,1,1)
    label.BackgroundColor3 = Color3.fromRGB(70,40,210)
    label.Parent = gui
    game:GetService("Debris"):AddItem(gui, 4)
end)`
export function object(type, pos, options = {}) {
  const [name, color, size] = catalog[type]
  return {
    type,
    name,
    color,
    pos,
    rot: [0, 0, 0],
    size: size?.slice() || [1, 1, 1],
    script: type === 'coin' ? coinScript : '',
    ...options,
  }
}
export function island() {
  const items = [
    object('island', [0, 0, 0]),
    object('house', [-5, 0, -4]),
    object('bridge', [7, 0, 3]),
    object('spawn', [-4, 0.16, 9]),
  ]
  const add = (type, x, z, s = 1, yaw = 0, color = catalog[type][1]) =>
    items.push(object(type, [x, 0, z], { size: [s, s, s], rot: [0, yaw, 0], color }))
  for (const [x, z, s] of [
    [-13, -8, 1.37],
    [-14, 0, 0.94],
    [-11, 6, 0.73],
    [2, -10, 1.1],
    [12, -8, 1.28],
    [15, -3, 0.88],
    [13, 8, 0.95],
    [2, 10, 0.57],
  ])
    add('tree', x, z, s, 0, s < 1 ? '#35bc60' : '#19a577')
  for (const [x, z, s] of [
    [-14, 4, 1],
    [-12, 4, 0.65],
    [10, -4, 1.1],
    [11, -2, 0.5],
    [14, 6, 0.8],
    [1, 11, 0.8],
    [-10, -9, 1.1],
  ])
    add('rock', x, z, s, x * 3)
  add('fence', -12, 10)
  add('fence', -7.9, 10)
  add('fence', 12, -0.2)
  add('fence', 15, 2, 0.94, 90)
  add('crate', 0.7, 2, 1, -12)
  add('crate', 2.6, 0.4, 0.72, 8)
  return { name: 'Pulau Pinus', night: false, items }
}
export function base() {
  return {
    name: 'Baseplate',
    night: false,
    items: [
      object('block', [0, -0.5, 0], { name: 'Baseplate', color: '#999b9e', size: [36, 1, 36] }),
      object('spawn', [0, 0.15, 8]),
    ],
  }
}
export function obby(count = 10) {
  const items = [object('spawn', [0, 0, 0], { size: [9, 1, 9] })]
  const colors = [
    '#ff5566',
    '#ff893b',
    '#ffd536',
    '#88e452',
    '#26d4ad',
    '#49bcff',
    '#6567f9',
    '#bc69ff',
    '#ff65af',
  ]
  for (let i = 1; i <= count; i++) {
    const x = Math.round(Math.sin(i * 0.9) * 4),
      y = i * 0.65,
      z = -i * 8
    const end = i === count
    items.push(
      object('block', [x, y, z], {
        size: end ? [9, 1, 9] : [5, 1, 5],
        name: end ? 'Finish' : 'Pos ' + i,
        color: end ? '#15dc84' : colors[(i - 1) % colors.length],
        script: end ? finishScript : '',
      }),
    )
    if (i % 2 === 1 && !end) items.push(object('coin', [x, y + 2, z]))
  }
  return { name: 'Obby Pelangi', night: false, items }
}

// The viewer and Roblox exporter share this geometry in studs.
export function pieces(item) {
  const out = []
  function box(x, y, z, w, h, d, color, angle = 0, solid = true) {
    out.push({ p: [x, y, z], s: [w, h, d], color, angle, solid })
  }
  const c = item.color,
    wood = '#89452b',
    trim = '#67332a',
    cream = '#ffebb2'
  switch (item.type) {
    case 'character':
      // Explorer suit, boots and a glass visor
      for (const side of [-1, 1]) {
        box(side * 0.52, 1, 0, 0.92, 1.8, 0.88, '#374460')
        box(side * 0.52, 0.36, 0.12, 0.98, 0.72, 1.28, '#1b2543')
        box(side * 1.47, 2.99, 0, 0.84, 1.66, 0.92, c)
        box(side * 1.47, 3.66, 0, 0.9, 0.45, 1, '#ebf3ff')
        box(side * 1.47, 2.18, 0, 0.8, 0.49, 0.85, '#233459')
        box(side * 1.1, 4.98, 0, 0.23, 0.74, 0.65, c)
      }
      box(0, 3, 0, 2, 2, 1.14, c)
      box(0, 2.29, 0, 2.04, 0.24, 1.2, '#28304c')
      box(0, 3.35, 0.62, 1.1, 0.6, 0.21, '#eef6ff')
      box(0, 3.35, 0.75, 0.77, 0.32, 0.1, '#3ad9cc')
      box(0, 3, -0.83, 1.82, 1.78, 0.61, '#394464')
      box(0, 4.93, 0, 2, 1.83, 1.81, '#e2eeff')
      box(0, 5.04, 0.86, 1.85, 1, 0.46, '#101c37')
      for (const side of [-1, 1]) box(side * 0.38, 5.1, 1.11, 0.2, 0.42, 0.08, '#51edff')
      box(0, 5.83, 0, 1.14, 0.19, 1.81, c)
      break
    case 'tree':
      box(0, 2, 0, 1.25, 4, 1.25, wood)
      for (let i = 0; i < 3; i++) {
        const w = 5.8 - i * 1.35,
          y = 3.8 + i * 1.85
        box(0, y, 0, w, 2.15, w * 0.74, i === 2 ? '#62d44a' : c)
        box(0, y, 0, w * 0.74, 2.16, w, i === 1 ? '#45c84b' : c)
      }
      box(0, 9, 0, 1.55, 1.6, 1.55, '#86df48')
      break
    case 'rock':
      box(0, 0.8, 0, 2.6, 1.65, 2.2, c, 0.16)
      box(-0.5, 0.65, 0.6, 2, 1.3, 1.9, c, -0.2)
      break
    case 'house':
      box(0, 2.9, 0, 10, 5.8, 8, cream)
      for (let i = 0; i < 10; i++) box(0, 6 + i * 0.41, 0, 10 - i, 0.46, 8, cream)
      for (const sign of [-1, 1]) {
        const x = sign * 3
        box(x, 7.91, 0, 8.2, 0.65, 10.6, c, -sign * 0.68)
        box(x, 7.52, 0, 8.1, 0.55, 10.45, trim, -sign * 0.68)
        for (const z of [-4, 4]) box(4.87 * sign, 2.9, z, 0.56, 5.8, 0.56, wood)
        box(x, 3.12, 4, 2.36, 2.46, 0.35, wood)
        box(x, 3.15, 4.2, 1.9, 2, 0.15, '#58cdff')
        box(x, 3.12, 4.31, 0.16, 2, 0.1, cream)
        box(x, 3.12, 4.31, 1.9, 0.16, 0.1, cream)
        box(x, 1.86, 4.2, 2.75, 0.25, 0.62, trim)
        box(5 * sign, 3, 0, 0.25, 2.7, 3, wood)
        box(5.16 * sign, 3, 0, 0.1, 2.25, 2.56, '#68dafe')
        box(5.24 * sign, 3, 0, 0.1, 2.3, 0.18, cream)
        box(5.24 * sign, 3, 0, 0.1, 0.18, 2.6, cream)
      }
      box(0, 10.48, 0, 0.75, 0.52, 10.8, '#ff9441')
      box(3.1, 9.6, -2, 1.55, 4, 1.6, wood)
      box(3.1, 11.7, -2, 1.95, 0.52, 2, trim)
      box(0, 5.65, 4.1, 10.2, 0.36, 0.38, wood)
      box(0, 7.67, 4.12, 1.84, 1.84, 0.28, wood)
      box(0, 7.67, 4.31, 1.4, 1.4, 0.16, '#7ddbff')
      box(0, 2.28, 4.14, 2.64, 4.56, 0.38, trim)
      box(0, 2.14, 4.37, 2.16, 4.28, 0.16, '#cc6a2c')
      box(0.64, 2.1, 4.58, 0.34, 0.34, 0.32, '#ffcf36')
      box(0, 0.23, 4.8, 3.7, 0.46, 1.45, wood)
      break
    case 'fence':
      for (const x of [-2, 2]) box(x, 1, 0, 0.5, 2, 0.5, c)
      for (const y of [0.6, 1.46]) box(0, y, 0, 4, 0.32, 0.32, c)
      break
    case 'crate':
      box(0, 1.3, 0, 2.5, 2.5, 2.5, wood)
      for (const i of [-1, 1]) {
        for (const j of [-1, 1]) {
          box(i * 1.16, 1.3 + j * 1.16, 0, 0.32, 0.32, 2.72, c)
          box(i * 1.16, 1.3, j * 1.16, 0.32, 2.6, 0.32, c)
          box(0, 1.3 + j * 1.16, i * 1.16, 2.72, 0.32, 0.32, c)
        }
        box(0, 1.3, 1.25, 3, 0.28, 0.17, c, i * 0.78)
      }
      break
    case 'bridge':
      for (let i = -4; i <= 4; i++)
        box(0.84 * i, 0.22 + 0.26 * Math.cos(i * 0.36), 0, 0.8, 0.43, 4, c)
      for (const z of [-1.95, 1.95]) {
        for (const x of [-3.45, 0, 3.45]) box(x, 0.91, z, 0.46, 2.62, 0.46, wood)
        box(0, 1.92, z, 7, 0.3, 0.3, c)
      }
      break
    case 'island': {
      box(0, -4, 0, 32, 5, 24, '#975638')
      box(0, -6, 0, 28, 4, 21, '#694434')
      box(0, -8, 0, 22, 3, 16, '#534251')
      box(0, -9, 0, 16, 4, 10, '#494058')
      for (const [x, z, w, d] of [
        [-6.5, 0, 23, 24],
        [-6, 0, 16, 29],
        [1, 0, 8, 27],
        [13.5, 0, 9, 22],
        [12.5, 0, 7, 26],
      ]) {
        box(x, -2.9, z, w - 0.2, 3.9, d - 0.2, '#b36a3b')
        box(x, -0.63, z, w, 1.26, d, c)
      }
      box(7, -1.2, 0, 4.04, 1.62, 26, '#23c8f7', 0, false)
      for (const s of [-1, 1]) {
        for (let i = 0; i < 4; i++)
          box(
            5.52 + i,
            -3.95 - (i % 3),
            s * 12.91,
            1.02,
            7.1 + (i % 3) * 2,
            0.8,
            i % 2 ? '#28cafc' : '#56e5ff',
            0,
            false,
          )
      }
      for (let i = 0; i < 8; i++)
        box(
          -5 + i * 0.14,
          0.025,
          1.74 + i * 1.36,
          3.15,
          0.065,
          1.4,
          i % 2 ? '#f8cf73' : '#ffd986',
          0,
          false,
        )
      box(-0.42, 0.024, 3, 8.1, 0.06, 2.45, '#ffd986', 0, false)
      let seed = 47
      const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
      for (let i = 0; i < 93; i++) {
        const x = random() * 30 - 15,
          z = random() * 21 - 10.5
        if ((x > 4 && x < 10) || (x > -7 && x < -2) || Math.abs(z - 3) < 1.5) continue
        if (i % 3 === 0) {
          box(x, 0.27, z, 0.14, 0.54, 0.14, '#339a39', 0, false)
          box(
            x,
            0.58,
            z,
            0.58,
            0.38,
            0.54,
            ['#fff7e5', '#ff6946', '#ffe132'][(i % 5) % 3],
            0,
            false,
          )
        } else
          box(
            x,
            0.035,
            z,
            0.4 + random(),
            0.08,
            0.34,
            random() < 0.5 ? '#67bf40' : '#acdf51',
            0,
            false,
          )
      }
      break
    }
    default:
      box(0, 0, 0, 1, 1, 1, c, 0, item.type !== 'coin')
  }
  return out
}
