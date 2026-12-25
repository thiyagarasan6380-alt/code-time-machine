import { useEffect, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { MathUtils } from 'three'
import { commits } from './data'

const colors = ['#4cc9f0', '#f72585', '#ffd166', '#80ed99', '#b794f6', '#ff9f68']

// State of every file after each commit
const snapshots = commits.reduce((all, c) => [...all, { ...all.at(-1), ...c.changes }], [])

// Every file keeps one fixed plot, grouped by folder
const paths = Object.keys(snapshots.at(-1))
const folders = [...new Set(paths.map((p) => p.split('/')[0]))]
const plots = paths.map((path) => {
  const folder = path.split('/')[0]
  const d = folders.indexOf(folder)
  const i = paths.filter((p) => p.startsWith(folder + '/')).indexOf(path)
  return {
    path,
    color: colors[d % colors.length],
    x: ((d % 3) - 1) * 7 + (i % 3) * 1.8 - 1.8,
    z: Math.floor(d / 3) * 7 - 3.5 + Math.floor(i / 3) * 1.8,
  }
})

function Building({ plot, lines, onHover }) {
  const mesh = useRef()
  const flash = useRef(0)

  useEffect(() => { if (lines) flash.current = 1.2 }, [lines])

  useFrame((_, delta) => {
    const m = mesh.current
    m.scale.y = MathUtils.damp(m.scale.y, Math.max(lines / 40, 0.001), 4, delta)
    m.position.y = m.scale.y / 2
    m.visible = m.scale.y > 0.02
    flash.current = MathUtils.damp(flash.current, 0, 2, delta)
    m.material.emissiveIntensity = 0.15 + flash.current
  })

  return (
    <mesh
      ref={mesh}
      position={[plot.x, 0, plot.z]}
      scale={[1, 0.001, 1]}
      onPointerOver={(e) => { if (lines) { e.stopPropagation(); onHover(plot.path) } }}
      onPointerOut={() => onHover(null)}
    >
      <boxGeometry args={[1.3, 1, 1.3]} />
      <meshStandardMaterial color={plot.color} emissive={plot.color} />
    </mesh>
  )
}

export default function App() {
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [hovered, setHovered] = useState(null)
  const last = commits.length - 1
  const running = playing && step < last

  useEffect(() => {
    if (!running) return
    const timer = setTimeout(() => setStep((s) => s + 1), 1800)
    return () => clearTimeout(timer)
  }, [running, step])

  const toggle = () => {
    if (step === last) { setStep(0); setPlaying(true) } else setPlaying(!playing)
  }

  return (
    <>
      <Canvas camera={{ position: [16, 14, 18], fov: 45 }}>
        <color attach="background" args={['#14203a']} />
        <fog attach="fog" args={['#14203a', 30, 65]} />
        <ambientLight intensity={0.7} />
        <directionalLight position={[8, 15, 5]} intensity={2} />
        {plots.map((p) => (
          <Building key={p.path} plot={p} lines={snapshots[step][p.path] || 0} onHover={setHovered} />
        ))}
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
          <planeGeometry args={[80, 80]} />
          <meshStandardMaterial color="#22304f" />
        </mesh>
        <OrbitControls autoRotate autoRotateSpeed={0.5} maxPolarAngle={1.45} minDistance={8} maxDistance={45} />
      </Canvas>
      <div className="panel">
        <h1>Code Time Machine</h1>
        <p>{hovered ? `${hovered}: ${snapshots[step][hovered] || 0} lines` : 'Hover a building to inspect it'}</p>
      </div>
      <div className="timeline">
        <button onClick={toggle}>{running ? 'Pause' : 'Play'}</button>
        <input
          type="range" aria-label="Commit" min="0" max={last} value={step}
          onChange={(e) => { setPlaying(false); setStep(Number(e.target.value)) }}
        />
        <span>{step + 1}/{commits.length}: {commits[step].message}</span>
      </div>
    </>
  )
}
