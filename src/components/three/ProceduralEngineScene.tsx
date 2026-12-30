import React, { useEffect, useMemo, useRef } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { ContactShadows, Grid, OrbitControls } from '@react-three/drei'
import type { OrbitControls as OrbitControlsImpl } from 'three-stdlib'
import * as THREE from 'three'
import { CameraPreset, EngineConfig, WorkshopCategory } from '@/types/engine'
import { solveEngineKinematics } from '@/engine/kinematics'
import { useRedlineStore } from '@/store/useRedlineStore'
import { WebGLErrorBoundary } from './WebGLErrorBoundary'

const SCALE = 0.0115 // Convert mm to clean Three.js scene units

function getBlockColor(material: EngineConfig['blockMaterial']): { color: string; metalness: number; roughness: number } {
  switch (material) {
    case 'cast-iron':
      return { color: '#3b3f47', metalness: 0.72, roughness: 0.58 }
    case 'cgi':
      return { color: '#4d535f', metalness: 0.78, roughness: 0.44 }
    case 'billet-aluminum':
      return { color: '#b4bcc9', metalness: 0.92, roughness: 0.22 }
    case 'aluminum':
    default:
      return { color: '#8f98a6', metalness: 0.84, roughness: 0.34 }
  }
}

interface EngineRigProps {
  config: EngineConfig
  cutawayMode: boolean
  explodedAmount: number
  highlightedCategory?: WorkshopCategory | null
  compact?: boolean
}

interface CylinderRefs {
  crankPinGroup: THREE.Group | null
  pistonGroup: THREE.Group | null
  rodGroup: THREE.Group | null
  intakeValve: THREE.Mesh | null
  exhaustValve: THREE.Mesh | null
  combustionGlow: THREE.Mesh | null
  combustionMat: THREE.MeshBasicMaterial | null
  camIntake: THREE.Group | null
  camExhaust: THREE.Group | null
  headGroup: THREE.Group | null
  sleeveGroup: THREE.Group | null
}

const ProceduralEngineRig: React.FC<EngineRigProps> = ({
  config,
  cutawayMode,
  explodedAmount,
  highlightedCategory,
}) => {
  const rootRef = useRef<THREE.Group>(null)
  const crankMainRef = useRef<THREE.Group>(null)
  const pulleyRef = useRef<THREE.Mesh>(null)
  const cylRefs = useRef<CylinderRefs[]>([])

  const r = (config.strokeMm / 2) * SCALE
  const l = r * 1.72
  const boreR = (config.boreMm / 2) * SCALE
  const deckDist = l + r + boreR * 0.42
  const blockStyle = useMemo(() => getBlockColor(config.blockMaterial), [config.blockMaterial])

  // Static per-cylinder bank geometry
  const cylinderMeta = useMemo(() => {
    return solveEngineKinematics(config, 0).map((c) => ({
      index: c.index,
      bank: c.bank,
      bankAngleRad: c.bankAngleRad,
      axialOffset: c.axialOffset,
    }))
  }, [config.cylinders, config.layout, config.bankAngleDeg, config.boreMm])

  const totalLength = useMemo(() => {
    if (cylinderMeta.length === 0) return 4
    const xs = cylinderMeta.map((c) => c.axialOffset)
    return Math.max(2.2, Math.max(...xs) - Math.min(...xs) + boreR * 2.9)
  }, [cylinderMeta, boreR])

  // Update exact slider-crank kinematics every animation frame from the shared store
  useFrame(() => {
    const state = useRedlineStore.getState()
    const crankAngle = state.crankAngleRad
    const kinList = solveEngineKinematics(config, crankAngle)
    const exp = state.explodedAmount ?? explodedAmount

    // Spin front harmonic pulley / flywheel
    if (pulleyRef.current) {
      pulleyRef.current.rotation.z = -crankAngle
    }

    for (let i = 0; i < kinList.length; i++) {
      const k = kinList[i]
      const refs = cylRefs.current[i]
      if (!refs) continue

      const localTheta = k.cycleAngleRad % (Math.PI * 2)
      const pinDist = k.pistonPinDistanceMm * SCALE
      const crankPinX = r * Math.sin(localTheta)
      const crankPinY = r * Math.cos(localTheta)

      // Exploded separation along cylinder bank axis
      const explodeShift = exp * 1.35

      // Crank throw & counterweight (stays near center, shifts slightly down when exploded)
      if (refs.crankPinGroup) {
        refs.crankPinGroup.rotation.z = -localTheta
        refs.crankPinGroup.position.y = -exp * 0.45
      }

      // Piston moves purely along local +Y axis of its bank
      if (refs.pistonGroup) {
        refs.pistonGroup.position.y = pinDist + explodeShift * 0.48
      }

      // Connecting rod anchored at crank pin, pointing exactly to piston pin
      if (refs.rodGroup) {
        const startX = crankPinX
        const startY = crankPinY - exp * 0.12
        const endX = 0
        const endY = pinDist + explodeShift * 0.25
        const midX = (startX + endX) / 2
        const midY = (startY + endY) / 2
        const dx = endX - startX
        const dy = endY - startY
        const len = Math.sqrt(dx * dx + dy * dy)
        const angle = Math.atan2(dx, dy)

        refs.rodGroup.position.set(midX, midY, 0)
        refs.rodGroup.rotation.z = -angle
        refs.rodGroup.scale.set(1, Math.max(0.1, len / Math.max(0.01, l)), 1)
      }

      // Cylinder sleeve & head explode cleanly outward
      if (refs.sleeveGroup) {
        refs.sleeveGroup.position.y = explodeShift * 0.22
      }
      if (refs.headGroup) {
        refs.headGroup.position.y = deckDist + explodeShift * 0.92
      }

      // Dual overhead cams rotate at HALF crank speed (exact 4-stroke 2:1 ratio)
      if (refs.camIntake) {
        refs.camIntake.rotation.z = -k.cycleAngleRad * 0.5
      }
      if (refs.camExhaust) {
        refs.camExhaust.rotation.z = -k.cycleAngleRad * 0.5
      }

      // Poppet valves translate downward into combustion chamber on lift
      const maxValveTravel = boreR * 0.28
      if (refs.intakeValve) {
        refs.intakeValve.position.y = 0.08 - k.intakeValveLift * maxValveTravel
      }
      if (refs.exhaustValve) {
        refs.exhaustValve.position.y = 0.08 - k.exhaustValveLift * maxValveTravel
      }

      // Combustion glow intensity during power stroke
      if (refs.combustionGlow && refs.combustionMat) {
        const glow = k.combustionIntensity
        refs.combustionGlow.visible = glow > 0.02
        refs.combustionMat.opacity = Math.min(0.88, glow * 0.9)
        const flashColor = glow > 0.65 ? '#ffd485' : glow > 0.3 ? '#ff6a2b' : '#e11d2e'
        refs.combustionMat.color.set(flashColor)
      }
    }
  })

  const isHighlighted = (cat: WorkshopCategory) => highlightedCategory === cat
  const hiEmissive = '#e11d2e'

  const centerY = config.layout === 'flat' ? 1.55 : config.layout === 'v' ? 1.25 : 0.95
  const pistonHeight = Math.max(0.32, boreR * 0.85)
  const sleeveHeight = r * 2.2 + pistonHeight * 0.85
  const sleeveCenterY = deckDist - sleeveHeight / 2 + 0.08

  return (
    <group ref={rootRef} position={[0, centerY, 0]}>
      {/* Main crankshaft centerline axis along X */}
      <group ref={crankMainRef} rotation={[0, Math.PI / 2, 0]}>
        <mesh
          rotation={[Math.PI / 2, 0, 0]}
          position={[0, -explodedAmount * 0.45, 0]}
          castShadow
        >
          <cylinderGeometry args={[0.13, 0.13, totalLength + 0.8, 24]} />
          <meshStandardMaterial
            color={isHighlighted('crankshaft') ? '#ff4a59' : '#cfd5e0'}
            emissive={isHighlighted('crankshaft') ? hiEmissive : '#000000'}
            emissiveIntensity={isHighlighted('crankshaft') ? 0.45 : 0}
            metalness={0.94}
            roughness={0.22}
          />
        </mesh>

        {/* Harmonic balancer / front crank pulley */}
        <group position={[0, -explodedAmount * 0.45, totalLength / 2 + 0.42]}>
          <mesh ref={pulleyRef} rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.52, 0.52, 0.18, 28]} />
            <meshStandardMaterial color="#1f242e" metalness={0.85} roughness={0.35} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.1]}>
            <torusGeometry args={[0.36, 0.03, 12, 28]} />
            <meshStandardMaterial color="#e11d2e" metalness={0.4} roughness={0.35} />
          </mesh>
        </group>

        {/* Rear flywheel ring */}
        <group position={[0, -explodedAmount * 0.45, -(totalLength / 2 + 0.44)]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
            <cylinderGeometry args={[0.78, 0.78, 0.16, 36]} />
            <meshStandardMaterial color="#2b313d" metalness={0.88} roughness={0.3} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, -0.02]}>
            <torusGeometry args={[0.79, 0.04, 10, 40]} />
            <meshStandardMaterial color="#8f97a8" metalness={0.9} roughness={0.28} />
          </mesh>
        </group>

        {/* Individual Cylinder Assemblies aligned along Z in this rotated group */}
        {cylinderMeta.map((c, idx) => (
          <group
            key={`${config.layout}-${config.cylinders}-${idx}`}
            position={[0, 0, c.axialOffset]}
            rotation={[0, 0, -c.bankAngleRad]}
          >
            {/* Crank throw + counterweights */}
            <group
              ref={(el) => {
                cylRefs.current[idx] = { ...(cylRefs.current[idx] ?? {}), crankPinGroup: el } as CylinderRefs
              }}
            >
              {/* Counterweight web */}
              <mesh position={[0, -r * 0.35, -0.13]} castShadow>
                <boxGeometry args={[0.34, r * 1.3 + 0.24, 0.08]} />
                <meshStandardMaterial
                  color={isHighlighted('crankshaft') ? '#ff4a59' : '#6f7785'}
                  metalness={0.9}
                  roughness={0.3}
                />
              </mesh>
              <mesh position={[0, -r * 0.35, 0.13]} castShadow>
                <boxGeometry args={[0.34, r * 1.3 + 0.24, 0.08]} />
                <meshStandardMaterial
                  color={isHighlighted('crankshaft') ? '#ff4a59' : '#6f7785'}
                  metalness={0.9}
                  roughness={0.3}
                />
              </mesh>
              {/* Crankpin journal */}
              <mesh position={[0, r, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.095, 0.095, 0.3, 18]} />
                <meshStandardMaterial color="#e5e9f0" metalness={0.96} roughness={0.18} />
              </mesh>
            </group>

            {/* Connecting Rod (scaled and oriented every frame from crank pin to wrist pin) */}
            <group
              ref={(el) => {
                cylRefs.current[idx] = { ...(cylRefs.current[idx] ?? {}), rodGroup: el } as CylinderRefs
              }}
            >
              <mesh castShadow>
                <boxGeometry args={[0.11, l, 0.13]} />
                <meshStandardMaterial
                  color={isHighlighted('rods') ? '#ff4a59' : '#adb5c4'}
                  emissive={isHighlighted('rods') ? hiEmissive : '#000000'}
                  emissiveIntensity={isHighlighted('rods') ? 0.5 : 0}
                  metalness={0.92}
                  roughness={0.25}
                />
              </mesh>
              {/* Red stripe accent on machined rod beam */}
              <mesh>
                <boxGeometry args={[0.04, l * 0.72, 0.145]} />
                <meshStandardMaterial color="#2a2f3a" metalness={0.6} roughness={0.5} />
              </mesh>
            </group>

            {/* Piston Assembly */}
            <group
              ref={(el) => {
                cylRefs.current[idx] = { ...(cylRefs.current[idx] ?? {}), pistonGroup: el } as CylinderRefs
              }}
            >
              <mesh castShadow>
                <cylinderGeometry args={[boreR * 0.91, boreR * 0.89, pistonHeight, 26]} />
                <meshStandardMaterial
                  color={isHighlighted('pistons') ? '#ff5563' : '#d8dde6'}
                  emissive={isHighlighted('pistons') ? hiEmissive : '#000000'}
                  emissiveIntensity={isHighlighted('pistons') ? 0.45 : 0}
                  metalness={0.92}
                  roughness={0.22}
                />
              </mesh>
              {/* Compression rings */}
              <mesh position={[0, pistonHeight * 0.28, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[boreR * 0.91, 0.018, 8, 28]} />
                <meshStandardMaterial color="#1f232c" metalness={0.85} roughness={0.3} />
              </mesh>
              <mesh position={[0, pistonHeight * 0.12, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <torusGeometry args={[boreR * 0.91, 0.018, 8, 28]} />
                <meshStandardMaterial color="#1f232c" metalness={0.85} roughness={0.3} />
              </mesh>
              {/* Wrist pin */}
              <mesh position={[0, -pistonHeight * 0.05, 0]} rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[boreR * 0.19, boreR * 0.19, boreR * 1.45, 16]} />
                <meshStandardMaterial color="#707887" metalness={0.94} roughness={0.2} />
              </mesh>
            </group>

            {/* Cylinder Sleeve / Block Jacket */}
            <group
              ref={(el) => {
                cylRefs.current[idx] = { ...(cylRefs.current[idx] ?? {}), sleeveGroup: el } as CylinderRefs
              }}
            >
              <mesh position={[0, sleeveCenterY, 0]}>
                <cylinderGeometry args={[boreR * 1.04, boreR * 1.04, sleeveHeight, 26, 1, true]} />
                <meshStandardMaterial
                  color={isHighlighted('block') ? '#e11d2e' : blockStyle.color}
                  metalness={blockStyle.metalness}
                  roughness={blockStyle.roughness}
                  transparent
                  opacity={cutawayMode ? 0.22 : 0.72}
                  side={THREE.DoubleSide}
                  depthWrite={!cutawayMode}
                />
              </mesh>
            </group>

            {/* Cylinder Head, Combustion Flash, Camshafts & Valves */}
            <group
              position={[0, deckDist, 0]}
              ref={(el) => {
                cylRefs.current[idx] = { ...(cylRefs.current[idx] ?? {}), headGroup: el } as CylinderRefs
              }}
            >
              {/* Combustion chamber glow flash */}
              <mesh
                position={[0, -0.02, 0]}
                ref={(el) => {
                  cylRefs.current[idx] = { ...(cylRefs.current[idx] ?? {}), combustionGlow: el } as CylinderRefs
                }}
              >
                <cylinderGeometry args={[boreR * 0.85, boreR * 0.88, 0.26, 20]} />
                <meshBasicMaterial
                  ref={(el) => {
                    cylRefs.current[idx] = { ...(cylRefs.current[idx] ?? {}), combustionMat: el } as CylinderRefs
                  }}
                  color="#ff7a2b"
                  transparent
                  opacity={0.0}
                  depthWrite={false}
                />
              </mesh>

              {/* Head deck plate */}
              <mesh position={[0, 0.2, 0]}>
                <boxGeometry args={[boreR * 2.25, 0.26, boreR * 2.08]} />
                <meshStandardMaterial
                  color={isHighlighted('heads') ? '#e11d2e' : '#323846'}
                  metalness={0.78}
                  roughness={0.42}
                  transparent={cutawayMode}
                  opacity={cutawayMode ? 0.34 : 0.92}
                />
              </mesh>

              {/* Intake Valve (left side, steel-blue accent) */}
              <group position={[-boreR * 0.36, 0.04, 0]}>
                <mesh
                  ref={(el) => {
                    cylRefs.current[idx] = { ...(cylRefs.current[idx] ?? {}), intakeValve: el } as CylinderRefs
                  }}
                >
                  <cylinderGeometry args={[0.03, 0.03, 0.42, 10]} />
                  <meshStandardMaterial
                    color={isHighlighted('valves') ? '#ff4a59' : '#7ea8e8'}
                    metalness={0.9}
                    roughness={0.22}
                  />
                </mesh>
              </group>

              {/* Exhaust Valve (right side, bronze/red accent) */}
              <group position={[boreR * 0.36, 0.04, 0]}>
                <mesh
                  ref={(el) => {
                    cylRefs.current[idx] = { ...(cylRefs.current[idx] ?? {}), exhaustValve: el } as CylinderRefs
                  }}
                >
                  <cylinderGeometry args={[0.03, 0.03, 0.42, 10]} />
                  <meshStandardMaterial
                    color={isHighlighted('valves') ? '#ff4a59' : '#e08b63'}
                    metalness={0.9}
                    roughness={0.22}
                  />
                </mesh>
              </group>

              {/* Spark Plug / Coil pack center */}
              <mesh position={[0, 0.34, 0]}>
                <cylinderGeometry args={[0.05, 0.04, 0.42, 10]} />
                <meshStandardMaterial color="#e11d2e" metalness={0.35} roughness={0.4} />
              </mesh>

              {/* Dual Overhead Cam lobes */}
              <group
                position={[-boreR * 0.38, 0.48, 0]}
                ref={(el) => {
                  cylRefs.current[idx] = { ...(cylRefs.current[idx] ?? {}), camIntake: el } as CylinderRefs
                }}
              >
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.08, 0.08, boreR * 1.9, 14]} />
                  <meshStandardMaterial
                    color={isHighlighted('camshafts') ? '#ff4a59' : '#9ca5b4'}
                    metalness={0.92}
                    roughness={0.22}
                  />
                </mesh>
                <mesh position={[0, 0.075, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.055, 0.055, 0.14, 12]} />
                  <meshStandardMaterial color="#dce1eb" metalness={0.92} roughness={0.2} />
                </mesh>
              </group>
              <group
                position={[boreR * 0.38, 0.48, 0]}
                ref={(el) => {
                  cylRefs.current[idx] = { ...(cylRefs.current[idx] ?? {}), camExhaust: el } as CylinderRefs
                }}
              >
                <mesh rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.08, 0.08, boreR * 1.9, 14]} />
                  <meshStandardMaterial
                    color={isHighlighted('camshafts') ? '#ff4a59' : '#9ca5b4'}
                    metalness={0.92}
                    roughness={0.22}
                  />
                </mesh>
                <mesh position={[0, -0.075, 0]} rotation={[Math.PI / 2, 0, 0]}>
                  <cylinderGeometry args={[0.055, 0.055, 0.14, 12]} />
                  <meshStandardMaterial color="#dce1eb" metalness={0.92} roughness={0.2} />
                </mesh>
              </group>

              {/* Exhaust stub manifold */}
              <mesh position={[boreR * 1.18, 0.16, 0]} rotation={[0, 0, Math.PI / 2.2]}>
                <cylinderGeometry args={[0.11, 0.13, 0.5, 14]} />
                <meshStandardMaterial
                  color={isHighlighted('exhaust') ? '#ff4a59' : '#7b6a61'}
                  metalness={0.86}
                  roughness={0.38}
                />
              </mesh>
            </group>
          </group>
        ))}

        {/* Forced Induction Hardware Visual Cue */}
        {config.aspiration === 'turbo' && (
          <group position={[1.75, 1.35 + explodedAmount * 0.7, totalLength * 0.25]}>
            <mesh rotation={[0, Math.PI / 2, 0]} castShadow>
              <torusGeometry args={[0.38, 0.14, 14, 28]} />
              <meshStandardMaterial
                color={isHighlighted('forcedInduction') ? '#ff4a59' : '#c6ccd6'}
                metalness={0.92}
                roughness={0.22}
              />
            </mesh>
            <mesh position={[0, 0, -0.24]} rotation={[0, Math.PI / 2, 0]}>
              <torusGeometry args={[0.34, 0.13, 14, 28]} />
              <meshStandardMaterial color="#6e5a4d" metalness={0.84} roughness={0.44} />
            </mesh>
            {/* Accent compressor ring */}
            <mesh position={[0.15, 0, 0]} rotation={[0, Math.PI / 2, 0]}>
              <cylinderGeometry args={[0.24, 0.24, 0.12, 20]} />
              <meshStandardMaterial color="#e11d2e" metalness={0.5} roughness={0.35} />
            </mesh>
          </group>
        )}

        {config.aspiration === 'supercharged' && (
          <group position={[0, deckDist + 0.92 + explodedAmount * 1.15, 0]}>
            <mesh castShadow>
              <boxGeometry args={[0.92, 0.52, totalLength * 0.72]} />
              <meshStandardMaterial
                color={isHighlighted('forcedInduction') ? '#ff4a59' : '#3a414f'}
                metalness={0.88}
                roughness={0.28}
              />
            </mesh>
            <mesh position={[0, 0.28, 0]}>
              <boxGeometry args={[0.7, 0.08, totalLength * 0.65]} />
              <meshStandardMaterial color="#e11d2e" metalness={0.45} roughness={0.35} />
            </mesh>
            <mesh position={[0, 0, totalLength * 0.42]} rotation={[Math.PI / 2, 0, 0]}>
              <cylinderGeometry args={[0.2, 0.2, 0.16, 20]} />
              <meshStandardMaterial color="#d2d7e0" metalness={0.94} roughness={0.2} />
            </mesh>
          </group>
        )}

        {/* Base oil sump frame (shifts downward on explode) */}
        <mesh position={[0, -r * 1.35 - 0.55 - explodedAmount * 0.95, 0]} castShadow>
          <boxGeometry args={[config.layout === 'flat' ? 2.1 : 1.45, 0.34, totalLength + 0.3]} />
          <meshStandardMaterial
            color="#1b202a"
            metalness={0.75}
            roughness={0.48}
            transparent={cutawayMode}
            opacity={cutawayMode ? 0.55 : 0.96}
          />
        </mesh>
      </group>
    </group>
  )
}

const CameraRig: React.FC<{ preset: CameraPreset; autoOrbit?: boolean }> = ({ preset, autoOrbit }) => {
  const { camera } = useThree()
  const controlsRef = useRef<OrbitControlsImpl | null>(null)
  const targetPos = useMemo(() => {
    switch (preset) {
      case 'front':
        return new THREE.Vector3(7.4, 2.2, 0.01)
      case 'side':
        return new THREE.Vector3(0.01, 2.2, 8.2)
      case 'top':
        return new THREE.Vector3(0.01, 9.2, 1.8)
      case 'detail':
        return new THREE.Vector3(2.8, 2.8, 3.3)
      case 'iso':
      default:
        return new THREE.Vector3(5.6, 3.9, 6.2)
    }
  }, [preset])

  const isLerping = useRef(true)
  useEffect(() => {
    isLerping.current = true
  }, [preset])

  useFrame((_, delta) => {
    if (isLerping.current && !autoOrbit) {
      camera.position.lerp(targetPos, Math.min(1, delta * 5))
      if (camera.position.distanceTo(targetPos) < 0.08) {
        isLerping.current = false
      }
    }
    if (controlsRef.current) {
      controlsRef.current.target.lerp(new THREE.Vector3(0, 1.5, 0), Math.min(1, delta * 5))
      controlsRef.current.update()
    }
  })

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={2.8}
      maxDistance={18}
      maxPolarAngle={Math.PI * 0.49}
      autoRotate={Boolean(autoOrbit)}
      autoRotateSpeed={0.9}
      onStart={() => {
        isLerping.current = false
      }}
    />
  )
}

interface Props {
  config: EngineConfig
  cutawayMode?: boolean
  explodedAmount?: number
  cameraPreset?: CameraPreset
  highlightedCategory?: WorkshopCategory | null
  autoOrbit?: boolean
  className?: string
  showGrid?: boolean
}

export const ProceduralEngineScene: React.FC<Props> = ({
  config,
  cutawayMode = true,
  explodedAmount = 0,
  cameraPreset = 'iso',
  highlightedCategory = null,
  autoOrbit = false,
  className = 'h-full w-full',
  showGrid = true,
}) => {
  return (
    <WebGLErrorBoundary fallbackTitle="3D Engine Viewport Unavailable">
      <div className={className}>
        <Canvas
          shadows
          dpr={[1, 2]}
          camera={{ position: [5.6, 3.9, 6.2], fov: 38, near: 0.1, far: 100 }}
          gl={{ antialias: true, powerPreference: 'high-performance' }}
        >
          <color attach="background" args={['#090b10']} />
          <fog attach="fog" args={['#090b10', 14, 34]} />

          {/* Studio automotive lighting rig */}
          <ambientLight intensity={0.45} />
          <directionalLight
            position={[7, 11, 8]}
            intensity={2.1}
            color="#f1f5ff"
            castShadow
            shadow-mapSize={[1024, 1024]}
          />
          <directionalLight position={[-8, 5, -6]} intensity={0.95} color="#7ea3d8" />
          <pointLight position={[0, 3.5, -5.5]} intensity={2.2} distance={14} color="#e11d2e" />
          <pointLight position={[4, 1.2, 4]} intensity={1.1} distance={12} color="#dce3ee" />

          <ProceduralEngineRig
            config={config}
            cutawayMode={cutawayMode}
            explodedAmount={explodedAmount}
            highlightedCategory={highlightedCategory}
          />

          {showGrid && (
            <>
              <Grid
                position={[0, -0.02, 0]}
                args={[28, 28]}
                cellSize={0.8}
                cellThickness={0.5}
                cellColor="#1c212c"
                sectionSize={3.2}
                sectionThickness={1}
                sectionColor="#2d3445"
                fadeDistance={24}
                infiniteGrid
              />
              <ContactShadows
                position={[0, 0, 0]}
                opacity={0.55}
                scale={14}
                blur={2.2}
                far={6}
                color="#000000"
              />
            </>
          )}

          <CameraRig preset={cameraPreset} autoOrbit={autoOrbit} />
        </Canvas>
      </div>
    </WebGLErrorBoundary>
  )
}
