import {
  AmbientLight, CanvasTexture, CircleGeometry, Color, CurvePath, DirectionalLight, ExtrudeGeometry,
  Group, HemisphereLight, LatheGeometry, LineCurve3, Mesh, MeshStandardMaterial, OrthographicCamera,
  QuadraticBezierCurve3, Scene, Shape, SRGBColorSpace, TorusGeometry, TubeGeometry,
  Vector2, Vector3, WebGLRenderer,
} from 'three'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'

const material = (color: number, roughness = .48) =>
  new MeshStandardMaterial({ color, roughness })

function roundedShape(points: number[][], radius: number) {
  const shape = new Shape()
  points.forEach(([x, y], i) => {
    const corner = new Vector2(x, y)
    const edge = (offset: number) => {
      const point = points[(i + points.length + offset) % points.length]
      return new Vector2(...point).sub(corner).setLength(radius).add(corner)
    }
    const prev = edge(-1), next = edge(1)
    if (i === 0) shape.moveTo(prev.x, prev.y)
    else shape.lineTo(prev.x, prev.y)
    shape.quadraticCurveTo(x, y, next.x, next.y)
  })
  shape.closePath()
  return shape
}

function code() {
  const group = new Group()
  const enamel = material(0xff500c, .29)
  const options = { depth: .23, bevelEnabled: true, bevelSegments: 5, bevelSize: .05, bevelThickness: .055 }
  const angle = [[-.56,.51],[-1.26,.08],[-1.26,-.08],[-.56,-.51],[-.44,-.34],[-1,0],[-.44,.34]]
  const slash = [[.16,.74],[.37,.74],[-.16,-.74],[-.37,-.74]]
  for (const points of [angle, slash, angle.map(([x, y]) => [-x, y])]) {
    const symbol = new Mesh(new ExtrudeGeometry(roundedShape(points, .068), options), enamel)
    symbol.position.z = -.12
    group.add(symbol)
  }
  return group
}

function key() {
  const group = new Group()
  const cap = new RoundedBoxGeometry(1.95, 1.95, .82, 8, .23)
  const pos = cap.attributes.position
  // The base of a sculpted key is wider than its top.
  for (let i = 0; i < pos.count; i++) {
    const scale = 1 - .22 * pos.getZ(i)
    pos.setXY(i, pos.getX(i) * scale, pos.getY(i) * scale)
  }
  cap.computeVertexNormals()
  const body = new Mesh(cap, material(0xf2eee5, .58))
  const base = new Mesh(new RoundedBoxGeometry(2.08, 2.08, .17, 6, .084), material(0xb8b4ae))
  base.position.z = -.36
  group.add(base,body)
  // A continuous loop for the engraved Command symbol.
  const path = new CurvePath<Vector3>()
  const corner = (x: number, y: number) => new Vector3(x,y,.398)
  let last = corner(-.26,.26)
  for (let i=0; i<4; i++) {
    const v = (x: number,y: number) => corner(x,y).applyAxisAngle(new Vector3(0,0,1),-i*Math.PI/2)
    const line = (to: Vector3) => { path.add(new LineCurve3(last,to)); last = to }
    const arc = (control: Vector3, to: Vector3) => {
      path.add(new QuadraticBezierCurve3(last,control,to))
      last = to
    }
    line(v(.42,.26))
    arc(v(.59,.26),v(.59,.425))
    arc(v(.59,.59),v(.425,.59))
    arc(v(.26,.59),v(.26,.425))
    line(v(.26,.26))
  }
  group.add(new Mesh(new TubeGeometry(path,192,.065,10,true),material(0x242322)))
  return group
}

function cupTexture() {
  const canvas = document.createElement('canvas')
  canvas.width = 1024
  canvas.height = 352
  const ctx = canvas.getContext('2d')!
  ctx.fillStyle = '#fff9eb'
  ctx.fillRect(0,0,1024,352)
  ctx.fillStyle = ctx.strokeStyle = '#242322'
  ctx.lineCap = 'round'
  ctx.lineWidth = 12
  ctx.translate(512,175)
  ctx.scale(1,-1)
  ctx.rotate(.11)
  ;[-32,32].forEach(x => {
    ctx.beginPath()
    ctx.ellipse(x,24,8,17,0,0,2*Math.PI)
    ctx.fill()
  })
  ctx.beginPath()
  ctx.moveTo(-60,-8)
  ctx.bezierCurveTo(-36,-73,36,-73,60,-8)
  ctx.stroke()
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

function coffee() {
  const mug = new Group()
  const profile = [
    [0,-.92],[.64,-.92],[.72,-.91],[.79,-.85],[.84,-.74],[.87,-.52],
    [.89,-.26],[.9,0],[.91,.26],[.92,.52],[.93,.8],[.927,.85],[.9,.88],[.86,.885],
    [.82,.875],[.8,.84],[.8,.75],[.77,-.6],[0,-.6],
  ]
  const glaze = material(0xffffff,.28)
  glaze.map = cupTexture()
  const body = new LatheGeometry(profile.map(([x,y]) => new Vector2(x,y)),80)
  const {uv,position} = body.attributes
  for (let i=0; i<uv.count; i++) {
    uv.setY(i, i % profile.length <= 10 ? (position.getY(i)+.87)/1.8 : 1)
  }
  const cup = new Mesh(body,glaze)
  cup.rotation.y = Math.PI
  const handle = new Mesh(new TorusGeometry(.48,.145,18,52),material(0xfff9eb,.24))
  handle.position.set(-.88,.01,0)
  const brew = new Mesh(new CircleGeometry(.792,80),material(0x34160a,.21))
  brew.rotation.x = -Math.PI/2
  brew.position.y = .7
  const rim = new Mesh(new TorusGeometry(.76,.037,12,80),material(0xad642f,.38))
  rim.rotation.x = -Math.PI/2
  rim.position.y = .69
  mug.add(cup,handle,brew,rim)
  mug.position.x = .21
  const group = new Group()
  group.add(mug)
  return group
}

const objects = {
  code: { build: code, pose: [.20, -.33, .17] },
  key: { build: key, pose: [.38, -.4, -.3] },
  coffee: { build: coffee, pose: [.34, -.18, 0] },
}

export function createStage(host: HTMLElement, models: string[]) {
  const canvas = document.createElement('canvas')
  if (!canvas.getContext('webgl2', {alpha:true, antialias:true, premultipliedAlpha:true})) return null
  const renderer = new WebGLRenderer({ canvas, alpha: true, antialias: true })
  const camera = new OrthographicCamera(-1.55,1.55,1.55,-1.55,.1,50)
  camera.position.z = 8
  const scene = new Scene()
  scene.add(new HemisphereLight(0xfffcf8,0xdac7ba,1.22), new AmbientLight(0xffffff,.24))
  function softbox(x: number, y: number, z: number, power: number, color: number) {
    const light = new DirectionalLight(new Color(color),power)
    light.position.set(x,y,z)
    scene.add(light)
  }
  softbox(-4,6,4,2.34,0xfff9f4)
  softbox(2,1,4,.62,0xf0f4ff)
  softbox(3,4,-4,2.6,0xfff5df)
  const toys = models.map(id => {
    const {build,pose} = objects[id as keyof typeof objects]
    return {group:build(),pose}
  })
  canvas.className = 'stage'
  canvas.setAttribute('aria-hidden','true')
  host.append(canvas)
  renderer.setClearColor(0,0)
  renderer.autoClear = false
  let height = 0
  function resize() {
    height = canvas.clientHeight
    renderer.setPixelRatio(Math.min(devicePixelRatio,2))
    renderer.setSize(canvas.clientWidth,height,false)
  }
  resize()
  return {
    resize, canvas,
    draw(positions: {x:number; y:number; size:number; yaw:number; pitch:number; roll:number}[]) {
      renderer.clear()
      for (const [i,p] of positions.entries()) {
        if (!p.size) continue
        const {group,pose} = toys[i]
        group.rotation.set(pose[0]+p.pitch,pose[1]+p.yaw,pose[2]+p.roll,'YXZ')
        scene.add(group)
        renderer.setViewport(p.x,height-p.y-p.size,p.size,p.size)
        renderer.render(scene,camera)
        scene.remove(group)
      }
    },
    dispose() {
      for (const {group} of toys) {
        group.traverse(object => {
          if (!(object instanceof Mesh)) return
          object.geometry.dispose()
          object.material.map?.dispose()
          object.material.dispose()
        })
      }
      renderer.dispose()
      canvas.remove()
    },
  }
}
