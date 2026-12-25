import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame } from '@react-three/fiber'
import { CanvasTexture, ConeGeometry, MathUtils, Object3D } from 'three'
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js'
import { kind } from './layout'

const BITE = 1.6

const clump = mergeGeometries(Array.from({ length: 11 }, (_, i) => {
  const a = i * 2.4, r = 0.12 + (i % 4) * 0.13
  const blade = new ConeGeometry(0.06, 0.5 + (i % 3) * 0.15, 4)
  blade.translate(0, 0.3, 0)
  blade.rotateZ(Math.sin(a) * 0.3)
  blade.translate(Math.cos(a) * r, 0, Math.sin(a) * r)
  return blade
}))

const canvas = document.createElement('canvas')
canvas.width = canvas.height = 128
const g = canvas.getContext('2d')
for (let y = 0; y < 128; y += 16) {
  g.fillStyle = y % 32 ? '#a86a38' : '#bb7b45'
  g.fillRect(0, y, 128, 15)
  g.fillStyle = '#5c3418'
  g.fillRect(0, y + 15, 128, 1)
}
const planks = new CanvasTexture(canvas)
planks.colorSpace = 'srgb'

const Mat = ({ color }) => <meshStandardMaterial color={color} roughness={0.85} />

function Grass({ lines }) {
  return (
    <mesh geometry={clump} scale={[1, 0.6 + lines / 50, 1]} castShadow><Mat color="#3f9b2f" /></mesh>
  )
}

function Tree({ lines }) {
  return (
    <group scale={0.8 + (lines - 50) / 160}>
      <mesh position={[0, 0.5, 0]} castShadow><cylinderGeometry args={[0.12, 0.2, 1, 8]} /><Mat color="#7a4a25" /></mesh>
      {[[0, 1.35, 0, 0.65], [0.35, 1.1, 0.15, 0.42], [-0.3, 1.15, -0.2, 0.45], [0, 1.85, 0, 0.4]].map(([x, y, z, r]) => (
        <mesh key={y} position={[x, y, z]} castShadow><icosahedronGeometry args={[r, 1]} /><Mat color={y > 1.5 ? '#5cb83c' : '#3d9438'} /></mesh>
      ))}
    </group>
  )
}

function House({ lines }) {
  const h = Math.min(1 + (Math.sqrt(lines) - 12) / 6, 4.5)
  return (
    <group>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.4, h, 1.4]} /><meshStandardMaterial map={planks} />
      </mesh>
      <mesh position={[0, h + 0.45, 0]} rotation={[0, Math.PI / 4, 0]} castShadow>
        <coneGeometry args={[1.2, 0.9, 4]} /><Mat color="#8e3b2c" />
      </mesh>
      <mesh position={[0, 0.33, 0.71]}><boxGeometry args={[0.36, 0.66, 0.04]} /><Mat color="#4a2a14" /></mesh>
      {Array.from({ length: Math.floor(h - 0.4) }, (_, i) => [-0.38, 0.38].map((x) => (
        <mesh key={`${i}${x}`} position={[x, 1.1 + i * 0.8, 0.71]}>
          <boxGeometry args={[0.3, 0.34, 0.04]} /><meshStandardMaterial color="#bfe6ff" metalness={0.3} roughness={0.2} />
        </mesh>
      )))}
    </group>
  )
}

export function Item({ plot, lines, onHover }) {
  const ref = useRef()
  const dead = useRef(0)
  const [shown, setShown] = useState(lines)
  if (lines && lines !== shown) setShown(lines)

  useFrame((_, delta) => {
    const m = ref.current
    dead.current = lines ? 0 : dead.current + delta
    const struck = dead.current > BITE
    m.rotation.z = !lines && !struck && dead.current > 1.2 ? Math.sin(dead.current * 60) * 0.08 : 0
    const s = lines || (!struck && m.visible) ? 1 : 0.001
    m.scale.setScalar(MathUtils.damp(m.scale.x, s, 6, delta))
    m.visible = m.scale.x > 0.03
  })

  const Shape = { grass: Grass, tree: Tree, house: House }[kind(shown || 1)]
  return (
    <group
      ref={ref} position={[plot.x, 0, plot.z]} scale={0.001} visible={Boolean(lines)}
      onPointerOver={(e) => { if (lines) { e.stopPropagation(); onHover(plot.path) } }}
      onPointerOut={() => onHover(null)}
    >
      <Shape lines={shown || 1} />
    </group>
  )
}

export function Snake({ target }) {
  const parts = useRef([])
  const time = useRef(0)

  useFrame((_, delta) => {
    time.current += delta
    const t = time.current
    parts.current.forEach((p, i) => {
      const at = t - i * 0.045
      const k = MathUtils.smoothstep(at, 0, 1.4)
      const wave = Math.sin(at * 9) * 0.8 * (1 - k)
      const lunge = Math.max(Math.sin(MathUtils.clamp((at - 1.2) / 0.8, 0, 1) * Math.PI), 0)
      p.position.set(
        target.x - 9 * (1 - k) + wave * 0.6 + 0.9 * (1 - lunge),
        0.28 + lunge * 1.3,
        target.z + 7 * (1 - k) + wave * 0.8 + 0.9 * (1 - lunge))
      p.visible = at > 0 && t < 3.3
    })
    parts.current[0].lookAt(target.x, parts.current[0].position.y, target.z)
  })

  return Array.from({ length: 26 }, (_, i) => (
    <group key={i} ref={(el) => { if (el) parts.current[i] = el }} visible={false}>
      <mesh castShadow scale={i ? 1 - i / 34 : [1.2, 0.8, 1.5]}>
        <sphereGeometry args={[0.3, 14, 10]} /><Mat color={i % 3 ? '#4f7d1f' : '#e3c53a'} />
      </mesh>
      {!i && (
        <>
          {[-0.18, 0.18].map((x) => (
            <mesh key={x} position={[x, 0.17, 0.27]}><sphereGeometry args={[0.07]} /><Mat color="#111" /></mesh>
          ))}
          <mesh position={[0, -0.06, 0.6]}><boxGeometry args={[0.07, 0.02, 0.4]} /><Mat color="#d8263c" /></mesh>
        </>
      )}
    </group>
  ))
}

function Meadow() {
  const ref = useRef()
  useLayoutEffect(() => {
    const o = new Object3D()
    for (let i = 0; i < 900; i++) {
      o.position.set((Math.random() - 0.5) * 70, 0, (Math.random() - 0.5) * 70)
      o.scale.setScalar(0.25 + Math.random() * 0.3)
      o.updateMatrix()
      ref.current.setMatrixAt(i, o.matrix)
    }
    ref.current.instanceMatrix.needsUpdate = true
  }, [])
  return <instancedMesh ref={ref} args={[clump, null, 900]}><Mat color="#5aa836" /></instancedMesh>
}

export function Scenery() {
  const clouds = useMemo(() => [[-32, 17, -12], [-8, 19, -38], [18, 18, -34], [-36, 16, 14]], [])
  return (
    <>
      <color attach="background" args={['#8fd0f5']} />
      <fog attach="fog" args={['#cbeafa', 45, 110]} />
      <hemisphereLight args={['#dff2ff', '#5b7f3a', 1.1]} />
      <directionalLight position={[-14, 22, 8]} intensity={2.4} color="#fff2cf" castShadow
        shadow-mapSize={[2048, 2048]} shadow-camera-left={-25} shadow-camera-right={25}
        shadow-camera-top={25} shadow-camera-bottom={-25} />
      <mesh position={[-28, 15, -34]}>
        <sphereGeometry args={[3, 24, 24]} /><meshBasicMaterial color="#ffe566" fog={false} />
      </mesh>
      {clouds.map((p) => (
        <group key={p[0]} position={p}>
          {[-2, 0, 2].map((x) => (
            <mesh key={x} position={[x, x ? 0 : 0.7, 0]}><sphereGeometry args={[x ? 1.4 : 2, 14, 10]} /><meshBasicMaterial color="#fff" fog={false} /></mesh>
          ))}
        </group>
      ))}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <circleGeometry args={[90, 48]} /><Mat color="#76bd4a" />
      </mesh>
      <Meadow />
    </>
  )
}
