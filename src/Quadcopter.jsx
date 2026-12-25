import { useRef } from 'react'
import { useFrame } from '@react-three/fiber'

const Metal = ({ color = '#3b3f55' }) => <meshStandardMaterial color={color} metalness={0.8} roughness={0.35} />
const Light = ({ color }) => <meshBasicMaterial color={color} toneMapped={false} />

export default function Quadcopter({ color }) {
  const props = useRef([])
  useFrame((_, delta) => {
    props.current.forEach((p, i) => { if (p) p.rotation.y += delta * (i % 2 ? 40 : -40) })
  })

  return (
    <group scale={1.3}>
      <mesh scale={[1, 0.45, 1.3]}><sphereGeometry args={[0.32, 20, 14]} /><Metal color="#c9ced9" /></mesh>
      <mesh position={[0, 0.14, 0]}><boxGeometry args={[0.24, 0.06, 0.42]} /><Light color={color} /></mesh>

      {[Math.PI / 4, -Math.PI / 4].map((angle) => (
        <mesh key={angle} rotation={[0, angle, 0]}><boxGeometry args={[1.5, 0.06, 0.09]} /><Metal /></mesh>
      ))}

      {[[1, 1], [-1, 1], [-1, -1], [1, -1]].map(([x, z], i) => (
        <group key={i} position={[x * 0.53, 0.07, z * 0.53]}>
          <mesh><cylinderGeometry args={[0.09, 0.09, 0.14, 12]} /><Metal /></mesh>
          <group ref={(el) => { props.current[i] = el }} position={[0, 0.1, 0]}>
            <mesh><boxGeometry args={[0.66, 0.012, 0.06]} /><Metal color="#e8ecf5" /></mesh>
          </group>
          <mesh position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
            <ringGeometry args={[0.31, 0.35, 28]} />
            <meshBasicMaterial color={color} transparent opacity={0.45} side={2} toneMapped={false} />
          </mesh>
          <mesh position={[0, -0.1, 0]}><sphereGeometry args={[0.045]} /><Light color={z < 0 ? '#ff3b5c' : '#4dff9a'} /></mesh>
        </group>
      ))}

      <mesh position={[0, -0.18, -0.26]}><sphereGeometry args={[0.11, 14, 10]} /><Metal color="#15151d" /></mesh>
      <mesh position={[0, -0.18, -0.37]}><sphereGeometry args={[0.045]} /><Light color="#5ee7ff" /></mesh>

      {[-0.22, 0.22].map((x) => (
        <group key={x} position={[x, -0.2, 0]}>
          <mesh position={[0, -0.13, 0]}><boxGeometry args={[0.04, 0.04, 0.6]} /><Metal /></mesh>
          <mesh><boxGeometry args={[0.035, 0.26, 0.035]} /><Metal /></mesh>
        </group>
      ))}
    </group>
  )
}
