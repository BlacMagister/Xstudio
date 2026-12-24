local roblox=require("@lune/roblox")
local fs=require("@lune/fs")
local luau=require("@lune/luau")
for _,name in {"Lava-Rush","Sinyal-Terakhir","Obby-Pelangi","Pulau-Pinus"} do
 local root=roblox.deserializePlace(fs.readFile("dist/examples/"..name..".rbxlx"))
 local w=root:GetService("Workspace")
 assert(w:FindFirstChildOfClass("SpawnLocation"))
 local count=0
 for _,o in w:GetDescendants() do
  if o:IsA("Script") then
    count += 1
    luau.compile(o.Source)
  end
 end
 print(name, #w:GetDescendants(),count)
end

local function workspaceItems(name)
 local place = roblox.deserializePlace(fs.readFile("dist/examples/"..name..".rbxlx"))
 return place:GetService("Workspace"):GetChildren()
end
assert(#workspaceItems("Empty") == 0)
local parts = workspaceItems("Shapes")
assert(#parts == 5)
for index, part in parts do
 assert(part.Shape.Value == index - 1)
 assert(part.Locked)
 assert(part.CFrame.Position.X == (index - 1) * 6)
end
print("Empty and Shapes OK")
local place=roblox.deserializePlace(fs.readFile("dist/examples/Hierarchy.rbxlx"))
local folder=place:GetService("Workspace"):FindFirstChild("Map")
assert(folder:IsA("Folder"))
assert(folder:FindFirstChild("Set & A"):FindFirstChildOfClass("Part"))
local gui=place:GetService("StarterGui"):FindFirstChildOfClass("ScreenGui")
assert(gui:FindFirstChildOfClass("Frame"))
local label=gui:FindFirstChildOfClass("TextLabel")
assert(label.Text=="Label" and math.abs(label.Size.X.Scale-0.36)<1e-5)
assert(gui:FindFirstChildOfClass("TextButton").Text=="Button")
print("Hierarchy and GUI OK")
