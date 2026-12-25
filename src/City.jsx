import { useMemo, useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { CanvasTexture, MathUtils } from 'three'

function paint(w, h, draw) {
  const c = document.createElement('canvas')
  c.width = w
  c.height = h
  draw(c.getContext('2d'))
  const t = new CanvasTexture(c)
  t.colorSpace = 'srgb'
  return t
}

const windows = ['#5ee7ff', '#ff4fd8', '#8f7bff', '#ffb86b'].map((color) =>
  paint(64, 256, (g) => {
    g.fillStyle = '#000'
    g.fillRect(0, 0, 64, 256)
    g.fillStyle = color
    for (let y = 6; y < 250; y += 8)
      for (let x = 5; x < 60; x += 9) {
        g.globalAlpha = Math.random() < 0.3 ? 0.4 + Math.random() * 0.6 : 0.05
        g.fillRect(x, y, 5, 3)
      }
  }),
)

const sky = paint(4, 256, (g) => {
  const grad = g.createLinearGradient(0, 0, 0, 256)
  grad.addColorStop(0, '#05060f')
  grad.addColorStop(0.45, '#2b0f4a')
  grad.addColorStop(0.7, '#c22a8c')
  grad.addColorStop(1, '#2a0b33')
  g.fillStyle = grad
  g.fillRect(0, 0, 4, 256)
})

export function Sky() {
  return (
    <>
      <primitive object={sky} attach="background" />
      <fog attach="fog" args={['#3a1250', 30, 90]} />
    </>
  )
}

export const height = (lines) => Math.min(Math.sqrt(lines) / 2, 14)

export function Tower({ plot, lines, onHover }) {
  const body = useRef()
  const top = useRef()
  const wait = useRef(0)
  const seed = useMemo(() => [...plot.path].reduce((s, c) => s + c.charCodeAt(0), 0), [plot.path])
  const width = 1 + (seed % 4) * 0.12

  useFrame((_, delta) => {
    wait.current = lines ? 0 : wait.current + delta
    const g = body.current
    // Stay standing until the robot strikes
    if (!lines && wait.current < 1.4) return
    g.scale.y = MathUtils.damp(g.scale.y, lines ? height(lines) : 0.001, lines ? 4 : 7, delta)
    g.visible = g.scale.y > 0.02
    top.current.position.y = g.scale.y
    top.current.visible = g.visible
  })

  return (
    <group
      position={[plot.x, 0, plot.z]}
      onPointerOver={(e) => { if (lines) { e.stopPropagation(); onHover(plot.path) } }}
      onPointerOut={() => onHover(null)}
    >
      <group ref={body} scale={[1, 0.001, 1]}>
        <mesh position={[0, 0.5, 0]}>
          <boxGeometry args={[width, 1, width]} />
          <meshStandardMaterial color="#141428" metalness={0.7} roughness={0.3}
            emissive="#ffffff" emissiveMap={windows[seed % 4]} emissiveIntensity={1.4} />
        </mesh>
        <mesh position={[width / 2, 0.5, width / 2]}>
          <boxGeometry args={[0.07, 1, 0.07]} />
          <meshBasicMaterial color={plot.color} toneMapped={false} />
        </mesh>
      </group>
      <group ref={top}>
        <mesh>
          <boxGeometry args={[width * 0.7, 0.18, width * 0.7]} />
          <meshBasicMaterial color={plot.color} toneMapped={false} />
        </mesh>
        {seed % 3 === 0 && (
          <mesh position={[0, 0.8, 0]}>
            <cylinderGeometry args={[0.02, 0.06, 1.6]} />
            <meshBasicMaterial color={plot.color} toneMapped={false} />
          </mesh>
        )}
      </group>
    </group>
  )
}
