import { Plane, Vector3 } from 'three'

// Only grab a selected object. Empty space and a second finger stay available for the camera.
export function surfaceDrag(canvas, orbit, { pick, getSelection, cast, step, draw, commit }) {
  let drag
  function cancel() {
    if (!drag) return
    for (const [mesh, pos] of drag.origins) mesh.position.copy(pos)
    drag = null
    orbit.enableRotate = true
    draw()
  }
  canvas.addEventListener(
    'pointerdown',
    (e) => {
      if (drag) cancel()
      if (!e.isPrimary || e.button !== 0 || e.shiftKey || e.ctrlKey || e.metaKey) return
      const selection = getSelection()
      if (!selection?.length) return
      const hit = pick(e)
      if (!hit || !selection.includes(hit.object)) return
      const plane = new Plane().setFromNormalAndCoplanarPoint(new Vector3(0, 1, 0), hit.point)
      if (Math.abs(cast(e).direction.y) < 0.015) return
      drag = {
        id: e.pointerId,
        x: e.clientX,
        y: e.clientY,
        plane,
        at: hit.point,
        origins: selection.map((mesh) => [mesh, mesh.position.clone()]),
      }
      orbit.enableRotate = false
    },
    true,
  )
  canvas.addEventListener('pointermove', (e) => {
    if (drag?.id !== e.pointerId) return
    if (!drag.moved && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) <= 6) return
    const point = cast(e).intersectPlane(drag.plane, new Vector3())
    if (!point) return
    const delta = point.sub(drag.at)
    const unit = step()
    if (unit) delta.divideScalar(unit).round().multiplyScalar(unit)
    for (const [mesh, pos] of drag.origins) mesh.position.copy(pos).add(delta)
    drag.moved = true
    draw(delta)
  })
  canvas.addEventListener('pointerup', (e) => {
    if (drag?.id !== e.pointerId) return
    const { moved } = drag
    drag = null
    orbit.enableRotate = true
    draw()
    if (moved) commit()
  })
  canvas.addEventListener('pointercancel', cancel)
  window.addEventListener('blur', cancel)
  return { cancel, active: () => !!drag }
}
