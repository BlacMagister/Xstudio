import * as T from 'three'

// Unit shapes before applying Part.Size. Roblox cylinders run along their local X axis.
function ramp(corner) {
  const vertices = [
    [-1, -1, -1],
    [1, -1, -1],
    [1, -1, 1],
    [-1, -1, 1],
    [1, 1, 1],
    [-1, 1, 1],
  ]
  const faces = [0, 1, 2, 0, 2, 3, 1, 4, 2, 3, 2, 4]
  if (corner) faces.push(0, 4, 1, 0, 3, 4)
  else faces.push(0, 4, 1, 0, 5, 4, 0, 3, 5, 3, 4, 5)
  const geometry = new T.BufferGeometry()
  geometry.setAttribute(
    'position',
    new T.Float32BufferAttribute(
      faces.flatMap((i) => vertices[i]),
      3,
    ),
  )
  geometry.scale(0.5, 0.5, 0.5)
  geometry.computeVertexNormals()
  return geometry
}
const sphere = new T.SphereGeometry(0.5, 24, 16)
export const primitives = {
  block: new T.BoxGeometry(),
  cylinder: new T.CylinderGeometry(0.5, 0.5, 1, 32).rotateZ(Math.PI / 2),
  ball: sphere,
  coin: sphere,
  wedge: ramp(false),
  corner: ramp(true),
}

// Viewport-only construction lines. Fade fine divisions before they alias on small screens.
export function constructionGrid() {
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: { night: { value: false } },
    vertexShader: `
      varying vec3 world;
      void main() {
        world = (modelMatrix * vec4(position,1.)).xyz;
        gl_Position = projectionMatrix * viewMatrix * vec4(world,1.);
      }
    `,
    fragmentShader: `
      varying vec3 world;
      uniform bool night;
      float lines(vec2 uv) {
        vec2 d = max(fwidth(uv), vec2(0.00001));
        vec2 a = abs(fract(uv-0.5)-0.5)/d;
        vec2 v = (1.-smoothstep(vec2(0.),vec2(1.),a))*(1.-smoothstep(vec2(.15),vec2(.5),d));
        return max(v.x,v.y);
      }
      void main() {
        vec2 uv = world.xz;
        float distanceXZ = length(cameraPosition.xz-uv);
        float radius = max(32., abs(cameraPosition.y)*4.5);
        float fade = 1.-smoothstep(.28,1.,distanceXZ/radius);
        float grid = max(lines(uv)*.21,max(lines(uv/5.)*.35,lines(uv/25.)*.36));
        vec2 axis = 1.-smoothstep(vec2(.2),vec2(1.7),abs(uv)/max(fwidth(uv),vec2(.0001)));
        vec3 ink = night ? vec3(.67,.79,1.) : vec3(.20,.38,.56);
        ink = mix(ink,vec3(.88,.32,.36),axis.y);
        ink = mix(ink,vec3(.15,.46,.95),axis.x);
        gl_FragColor=vec4(ink,fade*max(grid,max(axis.x,axis.y)*.83));
      }
    `,
  })
  return new T.Mesh(new T.PlaneGeometry(30000, 30000).rotateX(-Math.PI / 2), material)
}
