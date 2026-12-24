import { behaviorOf } from './mechanics.js'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { TransformControls } from 'three/addons/controls/TransformControls.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { pieces, catalog } from './world.js'
import { rotation } from './project.js'

const cube = new T.BoxGeometry(),
  sphere = new T.SphereGeometry(0.5, 24, 16)
const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })
const vec = (...args) => new T.Vector3(...args)
function makeMesh(parts, round = false) {
  const shapes = parts.map(({ p, s, color, angle }) => {
    const g = (round ? sphere : cube)
      .clone()
      .scale(...s)
      .rotateZ(angle)
      .translate(...p)
    const tint = new T.Color(color)
    const colors = new Float32Array(g.attributes.position.count * 3)
    for (let i = 0; i < colors.length; i += 3) tint.toArray(colors, i)
    g.setAttribute('color', new T.BufferAttribute(colors, 3))
    return g
  })
  const mesh = new T.Mesh(mergeGeometries(shapes), material)
  mesh.castShadow = mesh.receiveShadow = true
  return mesh
}

export function viewer(canvas, { select, change }) {
  const renderer = new T.WebGLRenderer({ canvas, antialias: true, alpha: true })
  renderer.setPixelRatio(Math.min(2, window.devicePixelRatio))
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(38, 1, 0.1, 4000)
  const gizmo = new TransformControls(camera, canvas)
  scene.add(gizmo.getHelper())
  const orbit = new OrbitControls(camera, canvas)
  orbit.minDistance = 2
  orbit.maxDistance = 3000
  orbit.maxPolarAngle = Math.PI * 0.94
  const light = new T.DirectionalLight(0xfff5e4, 2.05)
  light.position.set(-28, 54, 31)
  light.castShadow = true
  light.shadow.mapSize.set(1536, 1536)
  Object.assign(light.shadow.camera, {
    top: 35,
    bottom: -35,
    right: 35,
    left: -35,
    near: 1,
    far: 155,
  })
  light.shadow.normalBias = 0.045
  light.shadow.bias = -0.00045
  const hemi = new T.HemisphereLight(0xf5fbff, 0xffe1f5, 1.84)
  scene.add(light, hemi)
  const group = new T.Group()
  const grid = new T.GridHelper(100, 50, 0x626783, 0xf8fcff)
  grid.material.transparent = true
  grid.material.opacity = 0.38
  grid.position.y = 0.09
  grid.visible = false
  scene.add(group, grid)
  const outline = new T.Box3Helper(new T.Box3(), 0xffffff)
  outline.material.depthTest = false
  outline.renderOrder = 10
  outline.visible = false
  scene.add(outline)
  const clouds = new T.Group()
  scene.add(clouds)
  for (const [x, y, z, s] of [
    [-36, 12, -24, 1.4],
    [-7, 19, -48, 1],
    [20, 10, -34, 1.15],
    [36, 5, -14, 0.8],
    [-42, 4, 16, 0.8],
    [-24, -12, 26, 0.8],
    [38, -7, 9, 0.84],
    [15, 18, 39, 1.2],
    [-26, 20, 32, 1],
  ]) {
    const cloud = makeMesh(
      [
        [-4, 0, 0, 6, 2, 4],
        [0, 0.8, 0, 5, 3.6, 5],
        [4, 0, 0, 4, 2, 3],
      ].map(([a, b, c, w, h, d]) => ({ p: [a, b, c], s: [w, h, d], angle: 0, color: '#ffffff' })),
    )
    cloud.material = new T.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.72,
      depthWrite: false,
    })
    cloud.castShadow = false
    cloud.position.set(x, y, z)
    cloud.scale.setScalar(s)
    clouds.add(cloud)
  }
  let project,
    index = -1,
    mode = 'select',
    dirty = true,
    autoFit = true,
    playing = false
  function render() {
    dirty = true
  }
  function fit(bounds, dir = vec(0.46, 0.59, 1)) {
    const dim = bounds.getSize(vec())
    orbit.target.copy(bounds.getCenter(vec()))
    const portrait = camera.aspect < 0.85
    if (dim.z > dim.x * 2) dir = vec(0.23, 0.87, 1)
    const distance = Math.max(
      7,
      ((dim.x + dim.z * Math.abs(dir.x) * 0.76) / camera.aspect) * (portrait ? 1.75 : 1.56),
      Math.max(dim.y + 0.4 * dim.z, dim.y * 0.9 + dim.x * 0.36) * 1.8,
      dim.z * 1.58,
    )
    camera.position.copy(orbit.target).addScaledVector(dir.normalize(), Math.min(2950, distance))
    orbit.update()
    render()
  }
  function home() {
    const box = new T.Box3().setFromObject(group)
    if (box.isEmpty()) box.setFromCenterAndSize(vec(), vec(16, 10, 16))
    fit(box)
    autoFit = true
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    camera.clearViewOffset()
    camera.aspect = w / h
    if (!playing && w <= 820 && w < h) camera.setViewOffset(w, h, -29, 0, w, h)
    camera.updateProjectionMatrix()
    renderer.setSize(w, h, false)
    gizmo.setSize(Math.min(1.7, 560 / h))
    if (autoFit && !playing) home()
    render()
  }
  new ResizeObserver(resize).observe(canvas)
  orbit.addEventListener('change', render)
  orbit.addEventListener('start', () => {
    autoFit = false
  })
  gizmo.addEventListener('change', render)
  gizmo.addEventListener('dragging-changed', (e) => {
    orbit.enabled = !e.value
  })
  gizmo.addEventListener('objectChange', () => {
    const mesh = group.children[index]
    if (!mesh) return
    if (!catalog[project.items[index].type][2]) {
      const axis = 'XYZ'.indexOf(gizmo.axis)
      mesh.scale.setScalar(T.MathUtils.clamp(mesh.scale.getComponent(Math.max(axis, 0)), 0.25, 20))
    } else mesh.scale.clampScalar(0.05, 512)
  })
  function sync() {
    const m = group.children[index]
    if (!m) return
    const round = (n) => Number(n.toFixed(3))
    change({
      pos: m.position.toArray().map(round),
      rot: m.rotation
        .toArray()
        .slice(0, 3)
        .map((r) => round((r * 180) / Math.PI)),
      size: m.scale.toArray().map(round),
    })
  }
  gizmo.addEventListener('mouseUp', sync)
  canvas.addEventListener('pointercancel', () => {
    if (gizmo.dragging) gizmo.pointerUp(null)
  })
  function tool(i, kind) {
    index = i
    mode = kind
    gizmo.detach()
    const mesh = group.children[i]
    outline.visible = !!mesh && !playing
    if (mesh && kind !== 'select' && !playing) {
      gizmo.setMode(kind)
      gizmo.attach(mesh)
    }
    render()
  }
  function load(p, i, kind) {
    project = p
    gizmo.detach()
    for (const m of group.children) {
      m.geometry.dispose()
      if (m.material !== material) m.material.dispose()
    }
    group.clear()
    for (const o of p.items) {
      const mesh = makeMesh(pieces(o), ['ball', 'coin'].includes(o.type))
      if (o.material || o.transparency) {
        mesh.material =
          o.material === 'Neon' ? new T.MeshBasicMaterial({ vertexColors: true }) : material.clone()
        if (o.material === 'Metal') {
          mesh.material.metalness = 0.35
          mesh.material.roughness = 0.35
        }
        if (o.material === 'SmoothPlastic' || o.material === 'Glass') mesh.material.roughness = 0.18
        mesh.material.transparent = !!o.transparency
        mesh.material.opacity = 1 - (o.transparency || 0)
        mesh.castShadow = mesh.material.opacity > 0.4
      }
      mesh.position.fromArray(o.pos)
      mesh.scale.fromArray(o.size)
      mesh.rotation.copy(rotation(o.rot))
      group.add(mesh)
    }
    canvas.parentElement.classList.toggle('night', p.night)
    light.color.set(p.night ? 0x96b4ff : 0xfff5e4)
    hemi.intensity = p.night ? 0.64 : 1.84
    clouds.visible = p.name !== 'Obby Pelangi'
    for (const cloud of clouds.children) cloud.material.opacity = p.night ? 0.12 : 0.72
    tool(i, kind)
  }
  const ray = new T.Raycaster()
  let start
  canvas.addEventListener('pointerdown', (e) => {
    start = e.isPrimary && !gizmo.dragging && e.button === 0 ? [e.clientX, e.clientY] : null
  })
  canvas.addEventListener('pointerup', (e) => {
    if (!start || playing || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 6) return
    start = null
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2(((e.clientX - r.x) * 2) / r.width - 1, 1 - ((e.clientY - r.y) * 2) / r.height),
      camera,
    )
    const hit = ray.intersectObjects(group.children, false)[0]
    select(hit ? group.children.indexOf(hit.object) : -1)
  })
  const axis = document.querySelector('#axis')
  const directions = [vec(1, 0, 0), vec(0, 1, 0), vec(0, 0, 1)]
  function updateAxis() {
    const inv = camera.quaternion.clone().invert()
    const ctx = axis.getContext('2d')
    ctx.clearRect(0, 0, 168, 168)
    const points = directions
      .flatMap((dir, i) =>
        [1, -1].map((sign) => ({
          p: dir.clone().multiplyScalar(sign).applyQuaternion(inv),
          i,
          sign,
        })),
      )
      .sort((a, b) => a.p.z - b.p.z)
    for (const { p, i, sign } of points) {
      const x = 84 + p.x * 57,
        y = 84 - p.y * 57
      ctx.fillStyle = ctx.strokeStyle = ['#fb5365', '#23bc79', '#3687ff'][i]
      ctx.lineWidth = 5
      ctx.beginPath()
      ctx.moveTo(84, 84)
      ctx.lineTo(x, y)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(x, y, sign > 0 ? 19 : 8, 0, 2 * Math.PI)
      ctx.fill()
      if (sign > 0) {
        ctx.fillStyle = 'white'
        ctx.textAlign = 'center'
        ctx.font = 'bold 22px sans-serif'
        ctx.fillText('XYZ'[i], x, y + 8)
      }
    }
  }
  const actor = makeMesh(
    [
      [0, 2, 0, 1.7, 1.8, 0.95, '#8654ff'],
      [0, 3.52, 0, 1.35, 1.25, 1.2, '#ffd472'],
      ...[-1, 1].flatMap((s) => [
        [s * 1.1, 2, 0, 0.54, 1.7, 0.84, '#ffcb68'],
        [s * 0.47, 0.6, 0, 0.8, 1.2, 0.83, '#25418f'],
      ]),
    ].map(([x, y, z, w, h, d, color]) => ({ p: [x, y, z], s: [w, h, d], color, angle: 0 })),
  )
  scene.add(actor)
  actor.visible = false
  const keys = new Set(),
    stick = vec()
  let velocity = 0,
    grounded = false,
    old,
    spawn,
    solids
  const hud = document.querySelector('#hud')
  let triggers = [],
    score = 0,
    elapsed = 0,
    won = false,
    notice = '',
    noticeUntil = 0
  function feedback(text) {
    notice = text
    noticeUntil = elapsed + 1.6
  }
  function processTriggers(at, inside, dt) {
    if (!won) elapsed += dt
    for (const trigger of triggers) {
      const { box, action, mesh } = trigger
      if (trigger.open) continue
      if (!mesh.visible && elapsed >= trigger.showAt) mesh.visible = true
      const touching = inside(box) && at.y <= box.max.y + 0.12 && at.y + 4 >= box.min.y
      if (!touching) {
        trigger.on = false
        continue
      }
      if (trigger.on || !mesh.visible) continue
      trigger.on = true
      if (action === 'switch') {
        for (const gate of triggers)
          if (gate.action === 'gate' && gate.channel === trigger.channel) {
            gate.open = true
            gate.mesh.visible = false
            solids = solids.filter((b) => b.mesh !== gate.mesh)
            feedback('Gerbang terbuka')
          }
      }
      if (action === 'hazard') {
        respawn()
        feedback('Coba lagi')
        break
      }
      if (action === 'checkpoint') {
        spawn.set(mesh.position.x, box.max.y + 0.1, mesh.position.z)
        feedback('Checkpoint!')
      }
      if (action === 'jump' && velocity <= 0) {
        velocity = 39
        grounded = false
        feedback('Lompat!')
      }
      if (action === 'coin') {
        score++
        mesh.visible = false
        trigger.showAt = elapsed + 5
        feedback('+1 koin')
      }
      if (action === 'finish') won = true
    }
    const info =
      (won ? 'Finis!' : elapsed < noticeUntil ? notice : score + ' koin') +
      ' · ' +
      elapsed.toFixed(1) +
      's'
    if (hud.textContent !== info) hud.textContent = info
  }
  function respawn() {
    actor.position.copy(spawn)
    velocity = 0
    grounded = false
  }
  function jump() {
    if (grounded) {
      velocity = 24
      grounded = false
    }
  }
  window.addEventListener('keydown', (e) => {
    if (playing) {
      keys.add(e.code)
      if (e.code === 'Space') jump()
    }
  })
  window.addEventListener('keyup', (e) => keys.delete(e.code))
  window.addEventListener('blur', () => {
    keys.clear()
    stick.setScalar(0)
  })
  function play(on) {
    playing = on
    actor.visible = on
    tool(index, mode)
    grid.visible = on ? false : document.querySelector('#grid').classList.contains('active')
    keys.clear()
    stick.setScalar(0)
    if (on) {
      old = [camera.position.clone(), orbit.target.clone(), autoFit]
      const start = project.items.find((o) => o.type === 'spawn')
      spawn = start ? vec(...start.pos).add(vec(0, start.size[1] / 2 + 0.1, 0)) : vec(0, 8, 0)
      respawn()
      orbit.target.copy(spawn)
      camera.position.copy(spawn).add(vec(0, 10, 15))
      orbit.enablePan = false
      group.updateMatrixWorld()
      score = elapsed = noticeUntil = 0
      won = false
      triggers = project.items.flatMap((o, i) => {
        const action = behaviorOf(o),
          mesh = group.children[i]
        return action
          ? [
              {
                action,
                channel: o.channel || 1,
                mesh,
                box: new T.Box3().setFromObject(mesh),
                on: false,
                showAt: 0,
              },
            ]
          : []
      })
      hud.hidden = !triggers.length
      solids = project.items.flatMap((o, i) =>
        pieces(o)
          .filter((part) => o.collide ?? part.solid)
          .map((part) => {
            const matrix = new T.Matrix4().makeRotationZ(part.angle).setPosition(...part.p)
            const box = new T.Box3()
              .setFromCenterAndSize(vec(), vec(...part.s))
              .applyMatrix4(matrix.premultiply(group.children[i].matrixWorld))
            box.mesh = group.children[i]
            return box
          }),
      )
    } else {
      for (const t of triggers) t.mesh.visible = true
      orbit.enablePan = true
      camera.position.copy(old[0])
      orbit.target.copy(old[1])
      autoFit = old[2]
    }
    orbit.update()
    resize()
    render()
  }
  function step(dt) {
    const at = actor.position
    const forward = camera.getWorldDirection(vec())
    forward.y = 0
    forward.normalize()
    const side = forward.clone().cross(vec(0, 1, 0))
    const move = forward
      .multiplyScalar(+keys.has('KeyW') - keys.has('KeyS') - stick.z)
      .addScaledVector(side, +keys.has('KeyD') - keys.has('KeyA') + stick.x)
      .clampLength(0, 1)
    if (move.lengthSq() > 0) actor.rotation.y = Math.atan2(move.x, move.z)
    const inside = (b) =>
      at.x >= b.min.x - 0.54 &&
      at.x <= b.max.x + 0.54 &&
      at.z >= b.min.z - 0.54 &&
      at.z <= b.max.z + 0.54
    for (const k of ['x', 'z']) {
      const prev = at[k]
      at[k] += move[k] * dt * 15
      if (solids.some((b) => inside(b) && at.y + 0.55 < b.max.y && at.y + 3.9 > b.min.y))
        at[k] = prev
    }
    velocity -= 60 * dt
    const next = at.y + velocity * dt
    let floor = -Infinity
    for (const b of solids)
      if (inside(b) && b.max.y <= at.y + 0.55) floor = Math.max(floor, b.max.y)
    grounded = next <= floor && velocity <= 0
    at.y = grounded ? floor : next
    if (grounded) velocity = 0
    if (at.y < spawn.y - 40) respawn()
    processTriggers(at, inside, dt)
    const offset = vec()
      .copy(at)
      .add(vec(0, 2, 0))
      .sub(orbit.target)
    camera.position.add(offset)
    orbit.target.add(offset)
    orbit.update()
  }
  let last = 0
  renderer.setAnimationLoop((time) => {
    if (playing) {
      step(Math.min(0.04, (time - last) / 1000))
      render()
    }
    last = time
    if (!dirty) return
    dirty = false
    if (outline.visible) outline.box.setFromObject(group.children[index]).expandByScalar(0.04)
    const look = camera.getWorldDirection(vec())
    for (const c of clouds.children) c.visible = c.position.clone().sub(orbit.target).dot(look) > 5
    renderer.render(scene, camera)
    updateAxis()
  })
  return {
    load,
    home,
    tool,
    play,
    jump,
    stick,
    thumbnail() {
      renderer.render(scene, camera)
      const frame = document.createElement('canvas')
      const scale = Math.min(1, 640 / Math.max(canvas.width, canvas.height))
      frame.width = Math.max(1, Math.round(canvas.width * scale))
      frame.height = Math.max(1, Math.round(canvas.height * scale))
      const ctx = frame.getContext('2d')
      ctx.fillStyle = project.night ? '#262b60' : '#99d1ff'
      ctx.fillRect(0, 0, frame.width, frame.height)
      ctx.drawImage(canvas, 0, 0, frame.width, frame.height)
      return frame.toDataURL('image/jpeg', 0.7).split(',')[1]
    },
    focus() {
      if (index >= 0) {
        fit(new T.Box3().setFromObject(group.children[index]))
        autoFit = false
      } else home()
    },
    grid(on) {
      grid.visible = on
      render()
    },
    zoom(f) {
      camera.position.sub(orbit.target).multiplyScalar(f).add(orbit.target)
      orbit.update()
      autoFit = false
      render()
    },
  }
}
