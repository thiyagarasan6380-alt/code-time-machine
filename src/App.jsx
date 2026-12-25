import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { OrbitControls } from '@react-three/drei'
import { MathUtils } from 'three'
import gsap from 'gsap'
import { commits as sample } from './data'
import { buildCity, kind } from './layout'
import { Item, Scenery, Snake } from './World'
import Quadcopter from './Quadcopter'

const API = import.meta.env.VITE_API_URL || 'http://localhost:3001'
const hues = ['#ff5d8f', '#2bb8ff', '#ffb000', '#8b5cf6']

function Flight() {
  const camera = useThree((s) => s.camera)
  useLayoutEffect(() => {
    camera.position.set(4, 40, 40)
    const tween = gsap.to(camera.position, { x: 18, y: 11, z: 22, duration: 3, ease: 'power2.inOut' })
    return () => tween.kill()
  }, [camera])
  return null
}

function Drone({ index, target }) {
  const ref = useRef()
  useFrame(({ clock }, delta) => {
    const p = ref.current.position, t = clock.elapsedTime + index * 2
    const [x, y, z] = target ? [target.x, 6, target.z] : [index * 2 - 3, 8, -3]
    p.x = MathUtils.damp(p.x, x + Math.sin(t) * 0.8, 2, delta)
    p.y = MathUtils.damp(p.y, y + Math.sin(t * 3) * 0.2, 2, delta)
    p.z = MathUtils.damp(p.z, z + Math.cos(t) * 0.8, 2, delta)
  })
  return <group ref={ref} position={[0, 12, 0]}><Quadcopter color={hues[index % 4]} /></group>
}

function useSound(on, audio, step, destroying) {
  useEffect(() => {
    const ctx = audio.current
    if (!on || !ctx) return
    const notes = destroying ? [110, 104, 98, 73] : [[523, 659, 587, 784, 880][step % 5]]
    notes.forEach((f, i) => {
      const at = ctx.currentTime + i * 0.4
      const o = ctx.createOscillator(), g = ctx.createGain()
      o.type = destroying ? 'sawtooth' : 'sine'
      o.frequency.value = f
      g.gain.setValueAtTime(destroying ? 0.15 : 0.07, at)
      g.gain.exponentialRampToValueAtTime(0.001, at + 0.5)
      o.connect(g).connect(ctx.destination)
      o.start(at)
      o.stop(at + 0.5)
    })
  }, [on, audio, step, destroying])
}

export default function App() {
  const [data, setData] = useState({ commits: sample, id: 0 })
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(true)
  const [sound, setSound] = useState(false)
  const [hovered, setHovered] = useState(null)
  const [repo, setRepo] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const audio = useRef()
  const city = useMemo(() => buildCity(data.commits), [data])
  const last = city.commits.length - 1
  const running = playing && step < last
  const commit = city.commits[step]
  const now = city.snapshots[step]
  const before = city.snapshots[step - 1] || {}
  const victim = city.plots.find((p) => before[p.path] > 0 && !now[p.path])
  const changed = city.plots.find((p) => p.path in commit.changes)
  const destroying = Boolean(victim)
  const authors = [...new Set(city.commits.map((c) => c.author || 'You'))].slice(0, 6)
  const counts = { grass: 0, tree: 0, house: 0 }
  city.plots.forEach((p) => { if (now[p.path]) counts[kind(now[p.path])]++ })
  useSound(sound, audio, step, destroying)

  useEffect(() => {
    if (!running) return
    const wait = destroying ? 3600 : Math.max(500, Math.min(1800, 30000 / last))
    const timer = setTimeout(() => setStep((s) => s + 1), wait)
    return () => clearTimeout(timer)
  }, [running, step, last, destroying])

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
    } catch (err) {
      setError(err instanceof TypeError ? 'Cannot reach the server. Try again in a minute.' : err.message)
    } finally {
      setLoading(false)
    }
  }

  const toggle = () => {
    if (step === last) { setStep(0); setPlaying(true) } else setPlaying(!playing)
  }
  const toggleSound = () => {
    audio.current ||= new AudioContext()
    audio.current.resume()
    setSound(!sound)
  }

  return (
    <>
      <Canvas shadows camera={{ position: [18, 11, 22], fov: 48 }}>
        <Scenery />
        <group key={data.id} scale={city.scale}>
          <group position={[city.center[0], 0, city.center[1]]}>
            {city.plots.map((p) => <Item key={p.path} plot={p} lines={now[p.path] || 0} onHover={setHovered} />)}
            {victim && <Snake key={step} target={victim} />}
            {authors.map((a, i) => <Drone key={a} index={i} target={a === (commit.author || 'You') ? changed : null} />)}
          </group>
        </group>
        <Flight key={data.id} />
        <OrbitControls makeDefault target={[0, 3, 0]} maxPolarAngle={1.5} minDistance={8} maxDistance={60} />
      </Canvas>

      <div className="card top">
        <h1>Code Time Machine</h1>
        <form onSubmit={load}>
          <input aria-label="GitHub repository link" placeholder="Paste a GitHub repo link"
            value={repo} onChange={(e) => setRepo(e.target.value)} required />
          <button disabled={loading}>{loading ? 'Planting...' : 'Grow it'}</button>
        </form>
        {error && <p role="alert">{error}</p>}
        <ul>
          <li>🌱 {counts.grass} small</li><li>🌳 {counts.tree} medium</li><li>🏠 {counts.house} large</li>
        </ul>
        <p>{hovered ? `${hovered}: ${now[hovered] || 0} lines` : data.id ? 'Hover to inspect a file' : 'Showing a sample project'}</p>
      </div>

      <div className="card bottom">
        <p><strong>{commit.message}</strong> {commit.author} · {step + 1} of {last + 1}</p>
        <button onClick={toggle}>{running ? 'Pause' : 'Play'}</button>
        <input type="range" aria-label="Commit" min="0" max={last} value={step}
          onChange={(e) => { setPlaying(false); setStep(Number(e.target.value)) }} />
        <button onClick={toggleSound}>{sound ? 'Mute' : 'Sound'}</button>
      </div>
    </>
  )
}
