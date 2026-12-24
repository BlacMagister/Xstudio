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
