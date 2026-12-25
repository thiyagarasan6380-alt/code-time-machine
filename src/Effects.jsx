import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import { useFrame, useThree } from '@react-three/fiber'
import { MathUtils } from 'three'
import gsap from 'gsap'
import Robot from './Robot'
import { height } from './City'

const hues = ['#ffffff', '#ff5d8f', '#7cf5ff', '#ffe66d', '#a0ff8f', '#c9a7ff']

// Swoop down from the sky when a city loads
export function Flight() {
  const camera = useThree((s) => s.camera)
  useLayoutEffect(() => {
    camera.position.set(2, 50, 30)
    const tween = gsap.to(camera.position, { x: 18, y: 16, z: 22, duration: 3.5, ease: 'power2.inOut' })
    return () => tween.kill()
  }, [camera])
  return null
}

function Burst({ plot }) {
  const points = useRef()
  const age = useRef(0)
  const [start, speed] = useMemo(() => {
    const p = new Float32Array(180), v = new Float32Array(180)
    for (let i = 0; i < 180; i += 3) {
      p.set([plot.x, 0.5, plot.z], i)
      v.set([(Math.random() - 0.5) * 5, Math.random() * 6, (Math.random() - 0.5) * 5], i)
    }
    return [p, v]
  }, [plot])

  useFrame((_, delta) => {
    age.current += delta
    points.current.visible = age.current > 1.4
    if (age.current < 1.4) return
    const attr = points.current.geometry.attributes.position
    for (let i = 0; i < attr.count; i++) {
      attr.setXYZ(i,
        attr.getX(i) + speed[i * 3] * delta,
        attr.getY(i) + (speed[i * 3 + 1] - 9 * (age.current - 1.4)) * delta,
        attr.getZ(i) + speed[i * 3 + 2] * delta)
    }
    attr.needsUpdate = true
    points.current.material.opacity = Math.max(1 - (age.current - 1.4) / 1.5, 0)
  })

  return (
    <points ref={points} frustumCulled={false}>
      <bufferGeometry><bufferAttribute attach="attributes-position" args={[start, 3]} /></bufferGeometry>
      <pointsMaterial color={plot.color} size={0.25} transparent />
    </points>
  )
}

function Drone({ index, target }) {
  const drone = useRef()
  useFrame(({ clock }, delta) => {
    const p = drone.current.position
    const t = clock.elapsedTime
    const goal = target || [index * 1.5, 11, -2]
    p.x = MathUtils.damp(p.x, goal[0] + Math.sin(t * 2 + index) * 0.6, 3, delta)
    p.y = MathUtils.damp(p.y, goal[1] + Math.sin(t * 3 + index) * 0.3, 3, delta)
    p.z = MathUtils.damp(p.z, goal[2] + Math.cos(t * 2 + index) * 0.6, 3, delta)
  })
  return (
    <mesh ref={drone} position={[0, 15, 0]}>
      <octahedronGeometry args={[0.5]} />
      <meshBasicMaterial color={hues[index % hues.length]} toneMapped={false} />
    </mesh>
  )
}

export function Actors({ city, step }) {
  const authors = useMemo(() => [...new Set(city.commits.map((c) => c.author || 'You'))].slice(0, 12), [city])
  const commit = city.commits[step]
  const now = city.snapshots[step]
  const before = city.snapshots[step - 1] || {}
  const changed = city.plots.find((p) => p.path in commit.changes)
  const target = changed && [changed.x, height(now[changed.path] || 0) + 2, changed.z]
  const gone = city.plots.filter((p) => before[p.path] > 0 && !now[p.path]).slice(0, 10)

  return (
    <>
      {authors.map((a, i) => <Drone key={a} index={i} target={a === (commit.author || 'You') ? target : null} />)}
      <Robot target={gone[0]} />
      {gone.map((p) => <Burst key={`${step}-${p.path}`} plot={p} />)}
    </>
  )
}

export function Sound({ step, destroying }) {
  const [on, setOn] = useState(false)
  const audio = useRef()

  useEffect(() => {
    const ctx = audio.current
    if (!on || !ctx) return
    if (destroying) {
      // Original demolition beat: low metallic hits
      for (let i = 0; i < 8; i++) {
        const at = ctx.currentTime + i * 0.35
        const o = ctx.createOscillator(), g = ctx.createGain()
        o.type = 'sawtooth'
        o.frequency.setValueAtTime(i % 4 === 3 ? 130 : 90, at)
        o.frequency.exponentialRampToValueAtTime(40, at + 0.3)
        g.gain.setValueAtTime(0.25, at)
        g.gain.exponentialRampToValueAtTime(0.001, at + 0.3)
        o.connect(g).connect(ctx.destination)
        o.start(at)
        o.stop(at + 0.3)
      }
      return
    }
    const osc = ctx.createOscillator(), gain = ctx.createGain()
    osc.frequency.value = [262, 294, 330, 392, 440][step % 5]
    gain.gain.setValueAtTime(0.08, ctx.currentTime)
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.5)
    osc.connect(gain).connect(ctx.destination)
    osc.start()
    osc.stop(ctx.currentTime + 0.5)
  }, [step, on, destroying])

  const toggle = () => {
    audio.current ||= new AudioContext()
    audio.current.resume()
    setOn(!on)
  }

  return <button onClick={toggle}>{on ? 'Mute' : 'Sound'}</button>
}
