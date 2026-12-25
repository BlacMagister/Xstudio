// Only scalar values are passed for a test copy of a Part. No host objects
// cross the boundary on return. Never submit project text without a Run action.
const bootstrap = String.raw`
local globals={}
local lines={}
local quota=0
local function format(v)
  local kind=type(v)
  if kind=="table" then return "{…}  "..tostring(#v).." item" end
  if kind=="function" then return "function" end
  return string.sub(tostring(v),1,800)
end
local function emit(prefix,...)
  if quota>=8192 or #lines>=100 then return end
  local parts={}
  for i=1,math.min(select("#",...),24) do
    parts[i]=format(select(i,...))
  end
  local line=string.sub(prefix..table.concat(parts,"  "),1,1000)
  table.insert(lines,line)
  quota=quota+#line+1
end
local str=table.clone(string)
local tbl=table.clone(table)
str.rep=function(text,n)
  assert(type(text)=="string" and type(n)=="number" and #text*n<=262144 and n<=262144,"string.rep limit")
  return string.rep(text,n)
end
tbl.create=function(n,value)
  assert(type(n)=="number" and n<=65536,"table.create limit")
  return table.create(n,value)
end
local builtins={
  Vector3=table.freeze({new=vector.create,zero=vector.create(0,0,0),one=vector.create(1,1,1)}),
  math=math,table=table.freeze(tbl),string=table.freeze(str),utf8=utf8,bit32=bit32,vector=vector,
  pairs=pairs,ipairs=ipairs,next=next,select=select,tonumber=tonumber,tostring=tostring,
  assert=assert,type=type,typeof=typeof,unpack=unpack,error=error,pcall=pcall,
  xpcall=xpcall,rawequal=rawequal,rawget=rawget,rawset=rawset,rawlen=rawlen,
  print=function(...) emit("",...) end,warn=function(...) emit("warn  ",...) end,
}
setmetatable(globals,{__index=builtins})
local properties={"Name","Position","Size","Anchored","CanCollide","Locked","Transparency"}
return function(chunk,name,class,x,y,z,w,h,d,anchor,collide,locked,alpha)
  -- Recreate the active Part on each command. No generated source or scene writes.
  globals.script=nil
  builtins.script=nil
  local original,part
  if name then
    original={Name=name,ClassName=class,Position=vector.create(x,y,z),Size=vector.create(w,h,d),
      Anchored=anchor,CanCollide=collide,Locked=locked,Transparency=alpha}
    part=table.clone(original)
    setmetatable(part,{
      __index=function(_,key) error(tostring(key).." tidak tersedia pada salinan Part lokal.",2) end,
      __newindex=function(_,key) error(tostring(key).." tidak didukung pada salinan Part lokal.",2) end,
    })
    builtins.script=table.freeze({Parent=part,Name="Script"})
  end
  quota=0
  lines={}
  setfenv(chunk,globals)
  local results=table.pack(pcall(chunk))
  if results.n>1 then emit(results[1] and "→  " or "",unpack(results,2,math.min(results.n,25))) end
  if quota>=8192 or #lines>=100 then table.insert(lines,"…") end
  if part and results[1] then
    for _,key in ipairs(properties) do
      local value=rawget(part,key)
      if value~=original[key] then emit("Salinan · "..key.."  ", original[key],"→",value) end
    end
  end
  local variables={}
  for k,v in pairs(globals) do
    if type(k)=="string" then
      local name=string.gsub(string.sub(k,1,64),"[%c]"," ")
      local value=string.gsub(string.sub(format(v),1,120),"[%c]"," ")
      table.insert(variables,name.."\t"..type(v).."\t"..value)
      if #variables>=100 then break end
    end
  end
  table.sort(variables)
  return results[1],table.concat(lines,"\n"),table.concat(variables,"\n")
end
`
export async function session(vm) {
  const [run] = await vm.loadstring(bootstrap, 'Session', true)()
  return async (source, expression = false, parent = []) => {
    let chunk
    if (expression) {
      try {
        chunk = vm.loadstring('return ' + source, 'Console', true)
      } catch {}
    }
    chunk ??= vm.loadstring(source, 'Console', true)
    const [ok, text, variables] = await run(chunk, ...parent)
    return { ok, text, variables }
  }
}
