import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'
import { MathUtils } from 'three'

function Part({ at, size, color = '#e8891a' }) {
  return (
    <mesh position={at}>
      <boxGeometry args={size} />
      <meshStandardMaterial color={color} metalness={0.6} roughness={0.4} emissive={color} emissiveIntensity={0.25} />
    </mesh>
  )
}

// An original hazard-orange wrecking robot
export default function Robot({ target }) {
  const robot = useRef()
  const arm = useRef()
  const time = useRef(0)

  useFrame((_, delta) => {
    const r = robot.current
    time.current = target ? time.current + delta : 0
    r.visible = Boolean(target)
    if (!target) { r.position.set(-14, 0, 14); return }
    r.position.x = MathUtils.damp(r.position.x, target.x, 4, delta)
    r.position.z = MathUtils.damp(r.position.z, target.z + 2.4, 4, delta)
    r.position.y = Math.abs(Math.sin(time.current * 10)) * (time.current < 1 ? 0.3 : 0)
    arm.current.rotation.x = time.current < 1.1 ? 1 : MathUtils.damp(arm.current.rotation.x, -1.6, 14, delta)
  })

  return (
    <group ref={robot} scale={1.5} visible={false}>
      <Part at={[-0.5, 0.6, 0]} size={[0.5, 1.2, 0.7]} color="#2b2b33" />
      <Part at={[0.5, 0.6, 0]} size={[0.5, 1.2, 0.7]} color="#2b2b33" />
      <Part at={[0, 1.9, 0]} size={[1.8, 1.4, 1.1]} />
      <Part at={[0, 2.9, 0]} size={[0.9, 0.5, 0.8]} color="#2b2b33" />
      <mesh position={[0, 2.9, -0.42]}>
        <boxGeometry args={[0.7, 0.14, 0.05]} />
        <meshBasicMaterial color="#5ee7ff" toneMapped={false} />
      </mesh>
      <group ref={arm} position={[1.2, 2.3, 0]}>
        <Part at={[0, -0.7, 0]} size={[0.3, 1.5, 0.3]} color="#2b2b33" />
        <mesh position={[0, -1.7, 0]}>
          <dodecahedronGeometry args={[0.6]} />
          <meshStandardMaterial color="#55555f" metalness={0.9} roughness={0.3} />
        </mesh>
      </group>
    </group>
  )
}
