import { island, object } from './world.js'

// This source travels inside the .rbxlx and only runs on a Roblox server.
const mission = `local Players = game:GetService("Players")
local start = script.Parent
local nodes = {}
for i = 1, 3 do
    local node = workspace:WaitForChild("Suar " .. i, 10)
    if not node or not node:IsA("BasePart") then
        warn("Suar hilang", i)
        return
    end
    node.Material = Enum.Material.Neon
    local light = Instance.new("PointLight")
    light.Color = node.Color
    light.Range = 12
    light.Brightness = 2
    light.Parent = node
    nodes[i] = node
end
local names = {"MERAH", "KUNING", "BIRU"}
local function guide(target)
    local panel = Instance.new("BillboardGui")
    panel.Size = UDim2.fromOffset(92, 32)
    panel.StudsOffset = Vector3.new(0, 3.4, 0)
    panel.AlwaysOnTop = true
    panel.Adornee = target
    local tag = Instance.new("TextLabel")
    tag.Size = UDim2.fromScale(1,1)
    tag.Text = "▼"
    tag.Font = Enum.Font.GothamBold
    tag.TextSize = 24
    tag.BackgroundTransparency = 1
    tag.TextColor3 = Color3.new(1,1,1)
    tag.TextStrokeTransparency = 0.3
    tag.Parent = panel
    return panel
end
local function play(player)
    local gui = Instance.new("ScreenGui")
    gui.Name = "LastSignal"
    gui.ResetOnSpawn = false
    gui.Parent = player:WaitForChild("PlayerGui")
    local hud = Instance.new("TextLabel")
    hud.Size = UDim2.new(0.74, 0, 0, 42)
    hud.Position = UDim2.fromScale(0.13, 0.04)
    hud.Font = Enum.Font.GothamBold
    hud.TextColor3 = Color3.new(1,1,1)
    hud.BackgroundColor3 = Color3.fromRGB(25,20,53)
    hud.TextScaled = true
    hud.Parent = gui
    local cap = Instance.new("UITextSizeConstraint")
    cap.MaxTextSize = 19
    cap.Parent = hud
    Instance.new("UICorner",hud)
    local marker = guide(nodes[1])
    marker.Parent = gui
    local stage, deadline, best = 1, nil, nil
    while player.Parent and gui.Parent do
        local target = nodes[stage] or start
        marker.Adornee = target
        local character = player.Character
        local root = character and character:FindFirstChild("HumanoidRootPart")
        local now = time()
        local remaining = deadline and (deadline - now) or 25
        local hint = stage == 4 and "KEMBALI KE SPAWN" or ("DEKATI SUAR " .. names[stage])
        hud.Text = (stage - 1) .. "/3   ·   " .. hint .. "   ·   " .. math.ceil(math.max(0,remaining)) .. "s"
        if remaining <= 0 then
            hud.Text = "Sinyal hilang! Coba lagi."
            stage, deadline = 1, nil
            task.wait(2)
        elseif root and (root.Position - target.Position).Magnitude < 4.8 then
            if stage == 1 then deadline = now + 25 end
            if stage == 4 then
                local elapsed = now - (deadline - 25)
                best = math.min(best or elapsed, elapsed)
                hud.Text = string.format("Sinyal pulih!  %.1fs   ·   Rekor %.1fs", elapsed, best)
                stage, deadline = 1, nil
                task.wait(4)
            else
                stage += 1
            end
        end
        task.wait(0.1)
    end
end
Players.PlayerAdded:Connect(play)
for _,player in Players:GetPlayers() do task.spawn(play, player) end`

export function signal() {
  const p = island()
  p.night = true
  p.name = 'Sinyal Terakhir'
  p.items.find((o) => o.type === 'spawn').script = mission
  for (const [i, [x, z, color]] of [
    [-12, 1, '#ff3951'],
    [12, 4, '#ffcd16'],
    [1, -6, '#379dff'],
  ].entries()) {
    p.items.push(
      object('block', [x, 0.3, z], {
        name: 'Pijakan ' + (i + 1),
        size: [3, 0.6, 3],
        color: '#484575',
      }),
    )
    p.items.push(
      object('block', [x, 2.1, z], { name: 'Suar ' + (i + 1), size: [1.4, 3, 1.4], color }),
    )
  }
  return p
}
