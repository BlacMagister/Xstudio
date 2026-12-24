import { behaviorOf } from './mechanics.js'
import * as T from 'three'
import { OrbitControls } from 'three/addons/controls/OrbitControls.js'
import { TransformControls } from 'three/addons/controls/TransformControls.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { pieces, catalog, object } from './world.js'
import { rotation } from './project.js'

import { surfaceDrag } from './drag.js'
import { primitives, constructionGrid } from './geometry.js'

const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: 1 })
const vec = (...args) => new T.Vector3(...args)
function makeMesh(parts, type) {
  const shapes = parts.map(({ p, s, color, angle }) => {
    const g = (primitives[type] || primitives.block)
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
  // Bound fill rate on high-DPI phones, especially during playtests.
  const pixelRatio = Math.min(2, window.devicePixelRatio)
  renderer.setPixelRatio(pixelRatio)
  renderer.shadowMap.enabled = true
  renderer.shadowMap.type = T.PCFSoftShadowMap
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(38, 1, 0.1, 4000)
  const gizmo = new TransformControls(camera, canvas)
  scene.add(gizmo.getHelper())
  // Only change visible handles. Keep the larger picking volumes for touch.
  const handles = gizmo.getHelper().children.find((o) => o.isTransformControlsGizmo)?.gizmo
  for (const handle of handles?.translate?.children || []) {
    if (!/^[XYZ]$/.test(handle.name)) continue
    const axis = 'XYZ'.indexOf(handle.name)
    const factor = handle.geometry.parameters?.radiusTop === 0 ? 1.16 : 1.85
    handle.geometry.scale(...[0, 1, 2].map((i) => (i === axis ? 1 : factor)))
  }
  for (const handle of handles?.scale?.children || []) {
    if (
      !/^[XYZ]$/.test(handle.name) ||
      !handle.geometry.isBufferGeometry ||
      handle.geometry.type !== 'BoxGeometry'
    )
      continue
    handle.geometry.computeBoundingBox()
    const center = handle.geometry.boundingBox.getCenter(vec())
    handle.geometry.dispose()
    handle.geometry = new T.SphereGeometry(0.065, 16, 12).translate(...center.toArray())
  }
  const orbit = new OrbitControls(camera, canvas)
  orbit.mouseButtons.RIGHT = T.MOUSE.ROTATE
  orbit.mouseButtons.MIDDLE = T.MOUSE.PAN
  orbit.minDistance = 2
  orbit.maxDistance = 3000
  orbit.maxPolarAngle = Math.PI
  const light = new T.DirectionalLight(0xfff5e4, 2.05)
  light.position.set(-28, 54, 31)
  light.castShadow = true
  const shadowSize = window.matchMedia('(pointer:coarse)').matches ? 1024 : 1536
  light.shadow.mapSize.set(shadowSize, shadowSize)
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
  const grid = constructionGrid()
  scene.add(group, grid)
  const outline = new T.Box3Helper(new T.Box3(), 0x008cff)
  outline.material.depthWrite = false
  outline.renderOrder = 10
  outline.visible = false
  scene.add(outline)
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
    if (!group.children.length) {
      orbit.target.set(0, 0, 0)
      camera.position.set(9, 7, 16)
      orbit.update()
      autoFit = true
      render()
      return
    }
    const box = new T.Box3().setFromObject(group)
    if (box.isEmpty()) box.setFromCenterAndSize(vec(), vec(16, 10, 16))
    fit(box)
    autoFit = true
  }
  // Render thumbnails on demand with the existing GL context. No asset downloads.
  const previews = new Map()
  function preview(type) {
    if (previews.has(type)) return previews.get(type)
    const item = object(type, [0, 0, 0]),
      mesh = makeMesh(pieces(item), type)
    mesh.scale.fromArray(item.size)
    const box = new T.Box3().setFromObject(mesh)
    const target = box.getCenter(vec())
    const size = box.getSize(vec()).length() * 0.54
    const lens = new T.OrthographicCamera(-size, size, size, -size, 0.01, 10 * size + 10)
    lens.position.copy(target).addScaledVector(vec(0.67, 0.55, 1).normalize(), size * 3)
    lens.lookAt(target)
    const sample = new T.Scene(),
      sun = new T.DirectionalLight(0xfff9ea, 2.3)
    sun.position.set(3, 7, 4)
    sample.add(mesh, sun, new T.HemisphereLight(0xffffff, 0xb0c2f1, 1.65))
    const length = Math.min(144, canvas.width, canvas.height)
    if (length < 1) return ''
    const viewport = renderer.getViewport(new T.Vector4())
    renderer.setViewport(0, 0, length / renderer.getPixelRatio(), length / renderer.getPixelRatio())
    renderer.render(sample, lens)
    const thumb = document.createElement('canvas')
    thumb.width = thumb.height = length
    thumb
      .getContext('2d')
      .drawImage(canvas, 0, canvas.height - length, length, length, 0, 0, length, length)
    renderer.setViewport(viewport)
    mesh.geometry.dispose()
    const src = thumb.toDataURL()
    previews.set(type, src)
    render()
    return src
  }
  function resize() {
    const { clientWidth: w, clientHeight: h } = canvas
    if (!w || !h) return
    camera.clearViewOffset()
    camera.aspect = w / h
    camera.updateProjectionMatrix()
    const ratio = Math.min(pixelRatio, Math.sqrt((playing ? 600000 : 1400000) / (w * h)))
    if (renderer.getPixelRatio() !== ratio) renderer.setPixelRatio(ratio)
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
  const readout = document.querySelector('#measure')
  const round = (n) => Number(n.toFixed(3))
  function measure(value, unit = 'stud') {
    readout.hidden = !value
    if (value)
      readout.textContent =
        value
          .toArray()
          .slice(0, 3)
          .map((n, i) => 'XYZ'[i] + ' ' + round(n))
          .join('   ') +
        '  ' +
        unit
    render()
  }
  const pivot = new T.Object3D()
  scene.add(pivot)
  let indices = [],
    snap = { studs: 1, degrees: 15, local: false }
  const origin = vec()
  let centered = false
  let startMatrix,
    bypass = false
  const bounds = () => {
    const box = new T.Box3()
    for (const i of indices) box.expandByObject(group.children[i])
    return box
  }
  function settings(next) {
    snap = next
    gizmo.setSpace(snap.local ? 'local' : 'world')
    gizmo.setRotationSnap(bypass || !snap.degrees ? null : T.MathUtils.degToRad(snap.degrees))
    gizmo.setScaleSnap(
      bypass || indices.length > 1 || !catalog[project?.items[index]?.type]?.[2]
        ? null
        : snap.studs || null,
    )
    render()
  }
  gizmo.addEventListener('mouseDown', () => {
    autoFit = false
    origin.copy(gizmo.object.position)
    pivot.updateMatrix()
    startMatrix = pivot.matrix.clone().invert()
  })
  gizmo.addEventListener('objectChange', () => {
    const mesh = group.children[index]
    if (!mesh) return
    const target = gizmo.object
    if (mode === 'translate') {
      // Round the displacement, not the absolute center (a 1-stud block rests at Y = 0.5).
      const delta = target.position.clone().sub(origin)
      if (!bypass && snap.studs) {
        if (snap.local) delta.applyQuaternion(target.quaternion.clone().invert())
        delta.divideScalar(snap.studs).round().multiplyScalar(snap.studs)
        if (snap.local) delta.applyQuaternion(target.quaternion)
        target.position.copy(origin).add(delta)
      }
      measure(delta)
    }
    if (mode === 'rotate')
      measure(vec(...target.rotation.toArray()).multiplyScalar(180 / Math.PI), '°')
    if (indices.length > 1) {
      // Reapply from the saved transforms on every drag event to avoid cumulative drift.
      if (mode === 'scale') {
        const axis = Math.max(0, 'XYZ'.indexOf(gizmo.axis))
        pivot.scale.setScalar(Math.max(0.01, pivot.scale.getComponent(axis)))
      }
      pivot.updateMatrix()
      const delta = pivot.matrix.clone().multiply(startMatrix)
      for (const i of indices) {
        const item = project.items[i],
          m = group.children[i]
        m.position.fromArray(item.pos).applyMatrix4(delta)
        m.rotation.copy(rotation(item.rot))
        m.quaternion.premultiply(pivot.quaternion)
        m.scale.fromArray(item.size).multiply(pivot.scale)
      }
    } else if (!catalog[project.items[index].type][2]) {
      const axis = 'XYZ'.indexOf(gizmo.axis)
      mesh.scale.setScalar(T.MathUtils.clamp(mesh.scale.getComponent(Math.max(axis, 0)), 0.25, 20))
    } else {
      mesh.scale.clampScalar(0.05, 512)
      if (mode === 'scale' && /^[XYZ]$/.test(gizmo.axis)) {
        // Grow from the dragged face and keep the opposite face fixed.
        const axis = 'XYZ'.indexOf(gizmo.axis)
        const side = Math.sign(
          gizmo.pointStart
            .clone()
            .applyQuaternion(mesh.quaternion.clone().invert())
            .getComponent(axis),
        )
        const delta = mesh.scale.getComponent(axis) - project.items[index].size[axis]
        const offset = vec().setComponent(axis, centered ? 0 : (side * delta) / 2)
        mesh.position.copy(origin).add(offset.applyQuaternion(mesh.quaternion))
      }
    }
    if (mode === 'scale')
      measure(
        target.scale,
        indices.length > 1 || !catalog[project.items[index].type][2] ? '×' : 'stud',
      )
  })
  function sync() {
    if (!indices.length) return
    measure()
    const updates = indices.map((i) => {
      const m = group.children[i]
      return {
        pos: m.position.toArray().map(round),
        rot: m.rotation
          .toArray()
          .slice(0, 3)
          .map((r) => round((r * 180) / Math.PI)),
        size: m.scale.toArray().map(round),
      }
    })
    change(updates)
  }
  gizmo.addEventListener('mouseUp', sync)
  canvas.addEventListener('pointercancel', () => {
    start = null
    if (gizmo.dragging) gizmo.pointerUp(null)
  })
  function tool(selection, kind) {
    drag.cancel()
    indices = selection
    index = indices.at(-1) ?? -1
    mode = kind
    gizmo.detach()
    const mesh = group.children[index]
    outline.visible = !!mesh && !playing
    if (mesh && kind !== 'select' && !playing) {
      gizmo.setMode(kind)
      settings(snap)
      if (indices.length > 1) {
        pivot.quaternion.identity()
        pivot.scale.setScalar(1)
        bounds().getCenter(pivot.position)
        gizmo.attach(pivot)
      } else gizmo.attach(mesh)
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
      const mesh = makeMesh(pieces(o), o.type)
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
      mesh.userData.index = group.children.length
      group.add(mesh)
    }
    canvas.parentElement.classList.toggle('night', p.night)
    light.color.set(p.night ? 0x96b4ff : 0xfff5e4)
    hemi.intensity = p.night ? 0.64 : 1.84
    grid.material.uniforms.night.value = p.night
    tool(i, kind)
  }
  const ray = new T.Raycaster()
  let start
  function cast(e) {
    const r = canvas.getBoundingClientRect()
    ray.setFromCamera(
      new T.Vector2(((e.clientX - r.x) * 2) / r.width - 1, 1 - ((e.clientY - r.y) * 2) / r.height),
      camera,
    )
    return ray.ray
  }
  function pick(e) {
    cast(e)
    return ray
      .intersectObjects(group.children, false)
      .find((h) => !project.items[h.object.userData.index].locked)
  }
  const drag = surfaceDrag(canvas, orbit, {
    pick,
    cast,
    getSelection: () =>
      !playing && mode === 'select' && indices.every((i) => !project.items[i].locked)
        ? indices.map((i) => group.children[i])
        : [],
    step: () => (bypass ? 0 : snap.studs),
    draw: measure,
    commit() {
      start = null
      autoFit = false
      sync()
    },
  })
  canvas.addEventListener('pointerdown', (e) => {
    start = e.isPrimary && !gizmo.dragging && e.button === 0 ? [e.clientX, e.clientY] : null
  })
  canvas.addEventListener('pointerup', (e) => {
    if (!start || playing || Math.hypot(e.clientX - start[0], e.clientY - start[1]) > 6) return
    start = null
    const hit = pick(e)
    select(hit ? hit.object.userData.index : -1, e.shiftKey || e.ctrlKey || e.metaKey, e.altKey)
  })
  function pointCamera(direction) {
    const distance = camera.position.distanceTo(orbit.target)
    camera.position.copy(orbit.target).addScaledVector(vec(...direction).normalize(), distance)
    orbit.update()
    autoFit = false
    render()
  }
  function aim() {
    // Place in the center of the current view. Fall back to the grid when the ray misses.
    group.updateMatrixWorld()
    camera.updateMatrixWorld()
    ray.setFromCamera(new T.Vector2(), camera)
    const hit = ray.intersectObjects(group.children, false)[0]
    const point =
      hit?.point ??
      ray.ray.intersectPlane(new T.Plane(vec(0, 1, 0), 0), vec()) ??
      orbit.target.clone()
    if (!hit && point.distanceTo(camera.position) > 3000) point.copy(orbit.target)
    return point
  }
  function placement(height) {
    const point = aim()
    if (snap.studs) {
      for (const k of ['x', 'z']) point[k] = Math.round(point[k] / snap.studs) * snap.studs
    }
    // Stack new parts on top, including repeated inserts at the same screen location.
    const down = new T.Raycaster(vec(point.x, point.y + 1024, point.z), vec(0, -1, 0))
    const surface = down.intersectObjects(group.children, false)[0]
    if (surface && surface.point.y >= point.y - 0.001) point.y = surface.point.y
    point.y += height / 2
    return point.toArray().map((n) => Number(n.toFixed(3)))
  }
  function fly(dt) {
    if (
      !keys.size ||
      gizmo.dragging ||
      document.querySelector('dialog[open],input:focus,textarea:focus,select:focus')
    )
      return
    const forward = camera.getWorldDirection(vec())
    const side = vec(1, 0, 0).applyQuaternion(camera.quaternion)
    const move = forward
      .multiplyScalar(+keys.has('KeyW') - keys.has('KeyS'))
      .addScaledVector(side, +keys.has('KeyD') - keys.has('KeyA'))
    move.y += +keys.has('KeyE') - keys.has('KeyQ')
    if (!move.lengthSq()) return
    move.normalize().multiplyScalar(dt * (bypass ? 5 : 20))
    camera.position.add(move)
    orbit.target.add(move)
    autoFit = false
    orbit.update()
    render()
  }
  const axis = document.querySelector('#axis')
  const directions = [vec(1, 0, 0), vec(0, 1, 0), vec(0, 0, 1)]
  let targets = []
  axis.onclick = (e) => {
    const r = axis.getBoundingClientRect()
    const x = ((e.clientX - r.x) * 168) / r.width,
      y = ((e.clientY - r.y) * 168) / r.height
    const hit = targets.find((t) => Math.hypot(t.x - x, t.y - y) < 26)
    if (hit) pointCamera(directions[hit.i].clone().multiplyScalar(hit.sign).toArray())
    else home()
  }
  function updateAxis() {
    targets = []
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
      targets.unshift({ x, y, i, sign })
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
  let paused = false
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
      if (!mesh.visible && elapsed >= trigger.showAt) {
        mesh.visible = true
        render()
      }
      const touching = inside(box) && at.y <= box.max.y + 0.12 && at.y + 4 >= box.min.y
      if (!touching) {
        trigger.on = false
        continue
      }
      if (trigger.on || !mesh.visible) continue
      trigger.on = true
      render()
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
    if (grounded && !paused) {
      velocity = 24
      grounded = false
    }
  }
  window.addEventListener('keydown', (e) => {
    if (e.key === 'Control' || e.key === 'Meta') centered = true
    if (
      e.target.matches('input,textarea,select') ||
      document.querySelector('dialog[open]') ||
      e.ctrlKey ||
      e.metaKey ||
      e.altKey
    )
      return
    if (e.key === 'Shift' && !bypass) {
      bypass = true
      settings(snap)
    }
    if (/^Key[WASDQE]$/.test(e.code)) keys.add(e.code)
    if (playing && e.code === 'Space') {
      e.preventDefault()
      jump()
    }
  })
  function resetKeys() {
    centered = false
    keys.clear()
    stick.setScalar(0)
    bypass = false
    settings(snap)
  }
  window.addEventListener('keyup', (e) => {
    if (e.key === 'Control' || e.key === 'Meta') centered = false
    keys.delete(e.code)
    if (e.key === 'Shift') {
      bypass = false
      settings(snap)
    }
  })
  window.addEventListener('blur', resetKeys)
  function play(on, here) {
    playing = on
    paused = false
    actor.visible = on
    tool(indices, mode)
    grid.visible = on ? false : document.querySelector('#grid').classList.contains('active')
    resetKeys()
    if (on) {
      old = [camera.position.clone(), orbit.target.clone(), autoFit]
      const start = project.items.find((o) => o.type === 'spawn')
      spawn = here
        ? aim().add(vec(0, 1, 0))
        : start
          ? vec(...start.pos).add(vec(0, start.size[1] / 2 + 0.1, 0))
          : vec(0, 8, 0)
      respawn()
      orbit.target.copy(spawn)
      const behind = here ? camera.getWorldDirection(vec()).negate() : vec(0, 0, 1)
      behind.y = 0
      if (behind.lengthSq() < 1e-6) behind.z = 1
      camera.position
        .copy(spawn)
        .addScaledVector(behind.normalize(), 15)
        .add(vec(0, 10, 0))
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
    if (move.lengthSq() > 0) {
      actor.rotation.y = Math.atan2(move.x, move.z)
      render()
    }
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
    const dt = Math.min(0.04, (time - last) / 1000)
    // OrbitControls already invalidates the frame when the follow camera moves.
    // An idle actor still advances the HUD clock without redrawing the entire scene.
    if (playing && !paused) step(dt)
    else if (!playing) fly(dt)
    last = time
    if (!dirty) return
    dirty = false
    if (outline.visible) {
      const mesh = group.children[index]
      if (indices.length === 1) {
        if (!mesh.geometry.boundingBox) mesh.geometry.computeBoundingBox()
        mesh.updateMatrix()
        outline.matrixAutoUpdate = false
        outline.matrix
          .copy(mesh.matrix)
          .multiply(new T.Matrix4().makeTranslation(mesh.geometry.boundingBox.getCenter(vec())))
          .scale(mesh.geometry.boundingBox.getSize(vec()).multiplyScalar(0.504))
        outline.matrixWorldNeedsUpdate = true
        outline.box.copy(mesh.geometry.boundingBox)
      } else {
        outline.matrixAutoUpdate = true
        outline.box.copy(bounds()).expandByScalar(0.04)
      }
    }
    renderer.render(scene, camera)
    updateAxis()
  })
  return {
    preview,
    load,
    home,
    tool,
    play,
    jump,
    stick,
    settings,
    placement,
    pointCamera,
    editing: () => drag.active() || gizmo.dragging,
    pause(value) {
      paused = value
      resetKeys()
    },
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
        fit(bounds())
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
