import { coinScript, finishScript, object } from './world.js'

export const materials = {
  Plastic: 256,
  SmoothPlastic: 272,
  Neon: 288,
  Wood: 512,
  Metal: 1088,
  Grass: 1280,
  Glass: 1568,
}
const start = `local part = script.Parent
part.Touched:Connect(function(hit)
    local character = hit.Parent
    local player = game.Players:GetPlayerFromCharacter(character)
    if not player then return end
    local root = character:FindFirstChild("HumanoidRootPart")
    if not root then return end
`
export const behaviors = {
  checkpoint:
    start +
    `    local at = part.Position + Vector3.new(0, part.Size.Y/2 + 4, 0)
    if player:GetAttribute("LastCheckpoint") == at then return end
    player:SetAttribute("LastCheckpoint", at)
    local tag = Instance.new("BillboardGui")
    tag.Size = UDim2.fromOffset(160,40)
    tag.Adornee = root
    tag.StudsOffset = Vector3.new(0,4,0)
    tag.Parent = player:WaitForChild("PlayerGui")
    local label = Instance.new("TextLabel")
    label.Text = "Checkpoint!"
    label.BackgroundTransparency = 1
    label.TextColor3 = Color3.fromRGB(120,255,220)
    label.TextStrokeTransparency = 0.35
    label.Size = UDim2.fromScale(1,1)
    label.TextScaled = true
    label.Parent = tag
    game:GetService("Debris"):AddItem(tag, 1.5)
end)`,
  hazard:
    start +
    `    local spawn = workspace:FindFirstChildWhichIsA("SpawnLocation", true)
    local destination = player:GetAttribute("LastCheckpoint")
    if not destination and spawn then
        destination = spawn.Position + Vector3.new(0,spawn.Size.Y/2 + 4,0)
    end
    if destination then
        root.AssemblyLinearVelocity = Vector3.zero
        character:PivotTo(CFrame.new(destination))
    else
        character:FindFirstChildOfClass("Humanoid").Health = 0
    end
end)`,
  jump:
    start +
    `    local v = root.AssemblyLinearVelocity
    if v.Y <= 5 then root.AssemblyLinearVelocity = Vector3.new(v.X, 74, v.Z) end
end)`,
  switch:
    start +
    `    if part:GetAttribute("Opened") then return end
    local channel = part:FindFirstChild("XstudioChannel")
    if not channel then return end
    for _,entry in workspace:GetDescendants() do
        if entry:IsA("IntValue") and entry.Name=="XstudioGate" and entry.Value==channel.Value and entry.Parent:IsA("BasePart") then
            entry.Parent.CanCollide = false
            entry.Parent.Transparency = 1
            part:SetAttribute("Opened",true)
            part.Color = Color3.fromRGB(85,255,149)
        end
    end
end)`,
  gate: `-- XstudioGate is opened by the matching switch.
script.Parent.CanCollide = true`,
  coin: coinScript,
  finish: finishScript,
}
export const labels = {
  switch: 'Tombol',
  gate: 'Gerbang',
  checkpoint: 'Checkpoint',
  hazard: 'Lava',
  jump: 'Pelontar',
  coin: 'Koin',
  finish: 'Finis',
}
const lookup = new Map(Object.entries(behaviors).map(([k, s]) => [s, k]))
export const behaviorOf = (o) => lookup.get(o.script) || ''

export function lava() {
  const items = [
    object('spawn', [0, 0, 0], { size: [9, 1, 9] }),
    object('block', [0, -5, -31], {
      name: 'Lava',
      size: [38, 1, 84],
      color: '#fc4a26',
      material: 'Neon',
      script: behaviors.hazard,
    }),
  ]
  const pad = (x, y, z, action, name, color, size = [6, 1, 6]) =>
    items.push(
      object('block', [x, y, z], {
        name,
        color,
        size,
        material: action ? 'Neon' : 'Metal',
        script: behaviors[action] || '',
      }),
    )
  items.push(
    object('block', [3, 0.62, 1], {
      name: 'Tombol gerbang',
      size: [2.5, 0.25, 2.5],
      color: '#f887f1',
      script: behaviors.switch,
      channel: 1,
      material: 'Neon',
    }),
  )
  items.push(
    object('block', [0, 5, -5.4], {
      name: 'Gerbang plasma',
      size: [12, 10, 0.7],
      color: '#c03eef',
      script: behaviors.gate,
      channel: 1,
      transparency: 0.4,
      material: 'Neon',
    }),
  )
  pad(0, 0.4, -8, '', 'Batu bara', '#674287')
  pad(-3, 1, -15, 'checkpoint', 'Pos 1', '#20bdad')
  pad(-5, 1, -22, 'jump', 'Pelontar', '#f9b922')
  pad(-3, 8, -31, 'checkpoint', 'Pos 2', '#20bdad', [9, 1, 9])
  pad(3, 8, -37, '', 'Jembatan', '#514c81', [5, 1, 5])
  pad(6, 8, -44, 'jump', 'Pelontar', '#f9b922')
  pad(2, 15, -53, '', 'Puncak', '#785587', [8, 1, 8])
  pad(-2, 15, -61, 'finish', 'Gerbang finis', '#46e777', [9, 1, 9])
  for (const [x, y, z] of [
    [0, 2.5, -8],
    [-3, 10, -31],
    [3, 10, -37],
    [2, 17, -53],
  ])
    items.push(object('coin', [x, y, z]))
  for (const s of [-1, 1]) {
    pad(-2 + s * 4, 19, -63, '', 'Gerbang', '#6d43c6', [1, 8, 1])
    for (let i = 0; i < 9; i++) {
      const h = 4 + ((i * 13) % 7) + i
      pad(16 * s, h / 2 - 5, -i * 8, '', 'Basalt', '#453458', [3, h, 4])
      pad(16 * s, h - 5, -i * 8, '', 'Bara', '#ff763a', [3.1, 0.35, 4.1])
    }
  }
  pad(-2, 23, -63, '', 'Gerbang', '#de9eff', [9, 0.75, 1])
  return { name: 'Lava Rush', night: false, items }
}
