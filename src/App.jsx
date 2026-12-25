import { useEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { MathUtils } from 'three'
import { commits as sample } from './data'
import { Bloom, EffectComposer } from '@react-three/postprocessing'
import { Actors, Flight, Sound } from './Effects'

const API = import.meta.env.VITE_API_URL || 'http://localhost:3001'
const colors = ['#4cc9f0', '#f72585', '#ffd166', '#80ed99', '#b794f6', '#ff9f68']
const MAX_FILES = 300

function buildCity(commits) {
  const snapshots = []
  const peak = {}
  let state = {}
  for (const c of commits) {
    state = { ...state, ...c.changes }
    snapshots.push(state)
    for (const [p, n] of Object.entries(c.changes)) peak[p] = Math.max(peak[p] || 0, n)
  }

  // Keep the biggest files, grouped by folder
  const districts = {}
  Object.keys(peak).filter((p) => peak[p] > 0).sort((a, b) => peak[b] - peak[a]).slice(0, MAX_FILES)
    .forEach((p) => { (districts[p.slice(0, p.lastIndexOf('/'))] ||= []).push(p) })

  const groups = Object.values(districts)
  const widthOf = (files) => Math.ceil(Math.sqrt(files.length)) * 1.7
  const rowLimit = Math.max(Math.sqrt(groups.reduce((s, f) => s + (widthOf(f) + 2) ** 2, 0)), 12)
  const plots = []
  let x = 0, z = 0, depth = 0, width = 0
  groups.forEach((files, d) => {
    const w = widthOf(files)
    const cols = Math.ceil(Math.sqrt(files.length))
    if (x && x + w > rowLimit) { x = 0; z += depth + 2; depth = 0 }
    files.forEach((path, i) => plots.push({
      path,
      color: colors[d % colors.length],
      x: x + (i % cols) * 1.7,
      z: z + Math.floor(i / cols) * 1.7,
    }))
    x += w + 2
    width = Math.max(width, x)
    depth = Math.max(depth, w)
  })

  const size = Math.max(width, z + depth, 1)
  return { commits, snapshots, plots, scale: Math.min(24 / size, 1.4), center: [-width / 2, -(z + depth) / 2] }
}

function Building({ plot, lines, onHover }) {
  const mesh = useRef()
  const flash = useRef(0)

  useEffect(() => { if (lines) flash.current = 1.2 }, [lines])

  useFrame((_, delta) => {
    const m = mesh.current
    const target = lines ? Math.min(Math.sqrt(lines) / 3, 10) : 0.001
    m.scale.y = MathUtils.damp(m.scale.y, target, 4, delta)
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
  const [data, setData] = useState({ commits: sample, id: 0 })
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [hovered, setHovered] = useState(null)
  const [repo, setRepo] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const city = useMemo(() => buildCity(data.commits), [data])
  const last = city.commits.length - 1
  const running = playing && step < last
  const commit = city.commits[step]

  useEffect(() => {
    if (!running) return
    const wait = Math.max(250, Math.min(1800, 30000 / last))
    const timer = setTimeout(() => setStep((s) => s + 1), wait)
    return () => clearTimeout(timer)
  }, [running, step, last])

  const load = async (e) => {
    e.preventDefault()
    setLoading(true)
    setError('')
    try {
      const res = await fetch(`${API}/api/history?repo=${encodeURIComponent(repo.trim())}`)
      const body = await res.json()
      if (!res.ok) throw new Error(body.error)
      if (!body.commits.length) throw new Error('That repository has no commits')
      setData((d) => ({ commits: body.commits, id: d.id + 1 }))
      setStep(0)
      setPlaying(true)
      setHovered(null)
    } catch (err) {
      setError(err instanceof TypeError ? 'Cannot reach the server. Run: npm run server' : err.message)
    } finally {
      setLoading(false)
    }
  }

  const toggle = () => {
    if (step === last) { setStep(0); setPlaying(true) } else setPlaying(!playing)
  }

  return (
    <>
      <Canvas camera={{ position: [18, 16, 22], fov: 45 }}>
        <color attach="background" args={['#14203a']} />
        <ambientLight intensity={0.7} />
        <directionalLight position={[8, 15, 5]} intensity={2} />
        <group key={data.id} scale={city.scale}>
          <group position={[city.center[0], 0, city.center[1]]}>
            {city.plots.map((p) => (
              <Building key={p.path} plot={p} lines={city.snapshots[step][p.path] || 0} onHover={setHovered} />
            ))}
            <Actors city={city} step={step} />
          </group>
        </group>
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]}>
          <planeGeometry args={[80, 80]} />
          <meshStandardMaterial color="#22304f" />
        </mesh>
        <Flight key={data.id} />
        <EffectComposer>
          <Bloom intensity={0.9} luminanceThreshold={0.5} mipmapBlur />
        </EffectComposer>
        <OrbitControls makeDefault autoRotate autoRotateSpeed={0.5} maxPolarAngle={1.45} minDistance={8} maxDistance={60} />
      </Canvas>
      <div className="panel">
        <h1>Code Time Machine</h1>
        <form onSubmit={load}>
          <input
            aria-label="GitHub repository link" placeholder="https://github.com/user/repo"
            value={repo} onChange={(e) => setRepo(e.target.value)} required
          />
          <button disabled={loading}>{loading ? 'Loading...' : 'Build city'}</button>
        </form>
        {error && <p role="alert">{error}</p>}
        <p>{hovered ? `${hovered}: ${city.snapshots[step][hovered] || 0} lines` : data.id ? 'Hover a building to inspect it' : 'Showing a sample city'}</p>
      </div>
      <div className="timeline">
        <button onClick={toggle}>{running ? 'Pause' : 'Play'}</button>
        <Sound step={step} />
        <input
          type="range" aria-label="Commit" min="0" max={last} value={step}
          onChange={(e) => { setPlaying(false); setStep(Number(e.target.value)) }}
        />
        <span>{step + 1}/{last + 1}: {commit.message}{commit.author && ` (${commit.author})`}</span>
      </div>
    </>
  )
}
