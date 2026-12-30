import React, { useMemo, useRef, useState } from 'react'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import * as THREE from 'three'
import {
  Camera,
  CarFront,
  CloudSun,
  Gauge,
  MapPin,
  RotateCcw,
} from 'lucide-react'
import { useRedlineStore } from '@/store/useRedlineStore'
import { estimatePerformance } from '@/engine/physics'
import { DriveTelemetry, TrackConfig, VehicleConfig, WeatherConfig } from '@/types/engine'
import { WebGLErrorBoundary } from '@/components/three/WebGLErrorBoundary'
import { DemoBadge, SectionHeader } from '@/components/ui/Primitives'
import { cn, formatNumber } from '@/lib/utils'

// Clean extensible configuration structures for future tracks / vehicles / weather
const TRACK_PRESETS: TrackConfig[] = [
  {
    id: 'redline-proving-oval',
    name: 'Redline Proving Ring',
    lengthM: 1200,
    surfaceGrip: 1.0,
    description: 'High-speed asphalt testing pad & marked oval loop.',
    status: 'active',
  },
  {
    id: 'alpine-pass',
    name: 'Alpine Switchbacks (Planned)',
    lengthM: 4200,
    surfaceGrip: 0.92,
    description: 'Future elevation-change road course.',
    status: 'planned',
  },
]

const VEHICLE_CONFIG: VehicleConfig = {
  id: 'rl-coupe-01',
  name: 'RL-GT Test Mule',
  chassisMassKg: 1280,
  dragCoefficient: 0.31,
  frontalAreaM2: 2.08,
  wheelRadiusM: 0.33,
  finalDriveRatio: 3.73,
  gearRatios: [0, 3.25, 2.15, 1.54, 1.18, 0.94, 0.76],
}

const WEATHER_PRESETS: WeatherConfig[] = [
  { id: 'clear-dusk', label: 'Clear Dusk', ambientTempC: 20, gripMultiplier: 1.0, airDensityKgM3: 1.2, fogDensity: 0.008 },
  { id: 'cool-night', label: 'Cool Night', ambientTempC: 11, gripMultiplier: 0.95, airDensityKgM3: 1.25, fogDensity: 0.012 },
]

type DriveCamMode = 'chase' | 'hood' | 'overview'

interface CarStateRef {
  x: number
  z: number
  yaw: number
  speedMs: number
  steerAngle: number
  gear: number
  rpm: number
  distanceM: number
  wheelSpin: number
  braking: boolean
  throttle: number
}

const DriveScene: React.FC<{
  cameraMode: DriveCamMode
  carRef: React.MutableRefObject<CarStateRef>
  weather: WeatherConfig
}> = ({ cameraMode, carRef, weather }) => {
  const carGroupRef = useRef<THREE.Group>(null)
  const flWheelRef = useRef<THREE.Group>(null)
  const frWheelRef = useRef<THREE.Group>(null)
  const rlWheelRef = useRef<THREE.Mesh>(null)
  const rrWheelRef = useRef<THREE.Mesh>(null)
  const brakeMatRef = useRef<THREE.MeshBasicMaterial>(null)
  const { camera } = useThree()

  useFrame((_, rawDelta) => {
    const dt = Math.min(0.05, rawDelta)
    const c = carRef.current

    if (carGroupRef.current) {
      carGroupRef.current.position.set(c.x, 0.36, c.z)
      carGroupRef.current.rotation.y = c.yaw
    }

    if (flWheelRef.current && frWheelRef.current) {
      flWheelRef.current.rotation.y = c.steerAngle * 0.65
      frWheelRef.current.rotation.y = c.steerAngle * 0.65
      flWheelRef.current.children[0].rotation.x = c.wheelSpin
      frWheelRef.current.children[0].rotation.x = c.wheelSpin
    }
    if (rlWheelRef.current && rrWheelRef.current) {
      rlWheelRef.current.rotation.x = c.wheelSpin
      rrWheelRef.current.rotation.x = c.wheelSpin
    }
    if (brakeMatRef.current) {
      brakeMatRef.current.color.set(c.braking ? '#ff2436' : '#4a1016')
    }

    // Smooth camera tracking
    const forwardX = Math.sin(c.yaw)
    const forwardZ = Math.cos(c.yaw)
    const targetCamPos = new THREE.Vector3()
    const targetLook = new THREE.Vector3(c.x, 1.0, c.z)

    if (cameraMode === 'chase') {
      targetCamPos.set(c.x - forwardX * 8.2, 3.3, c.z - forwardZ * 8.2)
      targetLook.set(c.x + forwardX * 4, 1.0, c.z + forwardZ * 4)
    } else if (cameraMode === 'hood') {
      targetCamPos.set(c.x + forwardX * 1.1, 1.48, c.z + forwardZ * 1.1)
      targetLook.set(c.x + forwardX * 22, 1.05, c.z + forwardZ * 22)
    } else {
      targetCamPos.set(c.x - forwardX * 14, 24, c.z - forwardZ * 18)
      targetLook.set(c.x, 0.5, c.z)
    }

    camera.position.lerp(targetCamPos, Math.min(1, dt * 6.5))
    camera.lookAt(targetLook)
  })

  // Procedural oval ring kerb markers
  const markers = useMemo(() => {
    const arr: { x: number; z: number; rot: number; red: boolean }[] = []
    const segments = 64
    for (let i = 0; i < segments; i++) {
      const a = (i / segments) * Math.PI * 2
      const rx = 56
      const rz = 38
      arr.push({
        x: Math.cos(a) * rx,
        z: Math.sin(a) * rz,
        rot: -a,
        red: i % 2 === 0,
      })
      arr.push({
        x: Math.cos(a) * (rx + 14),
        z: Math.sin(a) * (rz + 14),
        rot: -a,
        red: i % 2 === 0,
      })
    }
    return arr
  }, [])

  return (
    <>
      <color attach="background" args={[weather.id === 'cool-night' ? '#07090e' : '#0c1018']} />
      <fogExp2 attach="fog" args={[weather.id === 'cool-night' ? '#07090e' : '#0c1018', weather.fogDensity]} />

      <ambientLight intensity={0.5} />
      <directionalLight position={[40, 60, 25]} intensity={1.8} color="#dce7ff" castShadow />
      <directionalLight position={[-30, 20, -25]} intensity={0.65} color="#e11d2e" />

      {/* Ground Asphalt */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]} receiveShadow>
        <planeGeometry args={[420, 420]} />
        <meshStandardMaterial color="#141820" roughness={0.92} metalness={0.08} />
      </mesh>

      {/* Track grid reference lines */}
      <gridHelper args={[320, 64, '#262c3a', '#1b202b']} position={[0, 0.01, 0]} />

      {/* Inner & Outer Oval Kerb Blocks */}
      {markers.map((m, idx) => (
        <mesh key={idx} position={[m.x, 0.14, m.z]} rotation={[0, m.rot, 0]}>
          <boxGeometry args={[1.1, 0.28, 3.4]} />
          <meshStandardMaterial color={m.red ? '#d61f2e' : '#d8dde6'} roughness={0.6} />
        </mesh>
      ))}

      {/* Start/Finish Arch */}
      <group position={[63, 0, 0]}>
        <mesh position={[-7.5, 3, 0]}>
          <boxGeometry args={[0.6, 6, 0.6]} />
          <meshStandardMaterial color="#2c3342" metalness={0.7} roughness={0.4} />
        </mesh>
        <mesh position={[7.5, 3, 0]}>
          <boxGeometry args={[0.6, 6, 0.6]} />
          <meshStandardMaterial color="#2c3342" metalness={0.7} roughness={0.4} />
        </mesh>
        <mesh position={[0, 5.8, 0]}>
          <boxGeometry args={[15.8, 0.8, 0.8]} />
          <meshStandardMaterial color="#e11d2e" roughness={0.4} />
        </mesh>
      </group>

      {/* Player Stylized Coupe Chassis */}
      <group ref={carGroupRef} position={[63, 0.36, -6]}>
        {/* Lower body */}
        <mesh position={[0, 0.38, 0]} castShadow>
          <boxGeometry args={[1.9, 0.56, 4.35]} />
          <meshStandardMaterial color="#1f2430" metalness={0.86} roughness={0.28} />
        </mesh>
        {/* Racing red aero splitter & accent stripe */}
        <mesh position={[0, 0.14, 2.22]}>
          <boxGeometry args={[1.98, 0.08, 0.28]} />
          <meshStandardMaterial color="#e11d2e" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.68, 0.4]}>
          <boxGeometry args={[0.24, 0.03, 3.6]} />
          <meshStandardMaterial color="#e11d2e" roughness={0.35} />
        </mesh>
        {/* Cabin glasshouse */}
        <mesh position={[0, 0.88, -0.25]} castShadow>
          <boxGeometry args={[1.55, 0.48, 2.0]} />
          <meshStandardMaterial color="#0b0e14" metalness={0.95} roughness={0.12} />
        </mesh>
        {/* Rear GT wing */}
        <mesh position={[0, 1.02, -1.96]}>
          <boxGeometry args={[1.88, 0.06, 0.34]} />
          <meshStandardMaterial color="#181b22" metalness={0.6} roughness={0.4} />
        </mesh>
        {/* Headlights */}
        <mesh position={[-0.65, 0.45, 2.19]}>
          <boxGeometry args={[0.42, 0.12, 0.05]} />
          <meshBasicMaterial color="#eef4ff" />
        </mesh>
        <mesh position={[0.65, 0.45, 2.19]}>
          <boxGeometry args={[0.42, 0.12, 0.05]} />
          <meshBasicMaterial color="#eef4ff" />
        </mesh>
        {/* Brake lights */}
        <mesh position={[0, 0.48, -2.19]}>
          <boxGeometry args={[1.58, 0.12, 0.05]} />
          <meshBasicMaterial ref={brakeMatRef} color="#4a1016" />
        </mesh>

        {/* Wheels */}
        <group ref={flWheelRef} position={[0.96, 0.0, 1.32]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.35, 0.35, 0.28, 20]} />
            <meshStandardMaterial color="#15171c" roughness={0.85} />
          </mesh>
        </group>
        <group ref={frWheelRef} position={[-0.96, 0.0, 1.32]}>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.35, 0.35, 0.28, 20]} />
            <meshStandardMaterial color="#15171c" roughness={0.85} />
          </mesh>
        </group>
        <mesh ref={rlWheelRef} position={[0.96, 0.0, -1.32]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.36, 0.36, 0.32, 20]} />
          <meshStandardMaterial color="#15171c" roughness={0.85} />
        </mesh>
        <mesh ref={rrWheelRef} position={[-0.96, 0.0, -1.32]} rotation={[0, 0, Math.PI / 2]}>
          <cylinderGeometry args={[0.36, 0.36, 0.32, 20]} />
          <meshStandardMaterial color="#15171c" roughness={0.85} />
        </mesh>
      </group>
    </>
  )
}

export const DriveSimulatorPage: React.FC = () => {
  const activeConfig = useRedlineStore((s) => s.activeConfig)
  const setRpmDirect = useRedlineStore((s) => s.setRpmDirect)
  const setThrottle = useRedlineStore((s) => s.setThrottle)
  const setLoad = useRedlineStore((s) => s.setLoad)
  const setRunning = useRedlineStore((s) => s.setRunning)

  const perf = useMemo(() => estimatePerformance(activeConfig), [activeConfig])

  const [cameraMode, setCameraMode] = useState<DriveCamMode>('chase')
  const [weatherId, setWeatherId] = useState<string>(WEATHER_PRESETS[0].id)
  const [autoShift, setAutoShift] = useState(true)
  const [telemetry, setTelemetry] = useState<DriveTelemetry>({
    speedKmh: 0,
    speedMph: 0,
    rpm: 950,
    gear: 1,
    throttle: 0,
    brake: 0,
    steering: 0,
    lateralG: 0,
    distanceM: 0,
    lapCount: 1,
    autoShift: true,
  })

  const weather = WEATHER_PRESETS.find((w) => w.id === weatherId) ?? WEATHER_PRESETS[0]

  const carRef = useRef<CarStateRef>({
    x: 63,
    z: -6,
    yaw: 0,
    speedMs: 0,
    steerAngle: 0,
    gear: 1,
    rpm: 950,
    distanceM: 0,
    wheelSpin: 0,
    braking: false,
    throttle: 0,
  })
  const keysRef = useRef<Record<string, boolean>>({})
  const touchRef = useRef({ gas: false, brake: false, left: false, right: false })

  const resetCar = () => {
    carRef.current = {
      x: 63,
      z: -6,
      yaw: 0,
      speedMs: 0,
      steerAngle: 0,
      gear: 1,
      rpm: 950,
      distanceM: 0,
      wheelSpin: 0,
      braking: false,
      throttle: 0,
    }
  }

  const shiftGear = (dir: 1 | -1) => {
    const c = carRef.current
    c.gear = Math.max(1, Math.min(6, c.gear + dir))
  }

  // Simplified longitudinal/bicycle-model physics loop coupled to active build torque curve
  React.useEffect(() => {
    setRunning(true)

    const onKeyDown = (e: KeyboardEvent) => {
      if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(e.code)) {
        e.preventDefault()
      }
      keysRef.current[e.code] = true
      if (e.code === 'KeyC') {
        setCameraMode((prev) => (prev === 'chase' ? 'hood' : prev === 'hood' ? 'overview' : 'chase'))
      } else if (e.code === 'KeyR') {
        resetCar()
      } else if (e.code === 'KeyM') {
        setAutoShift((prev) => !prev)
      } else if (e.code === 'KeyE' || e.code === 'KeyX') {
        shiftGear(1)
      } else if (e.code === 'KeyQ' || e.code === 'KeyZ') {
        shiftGear(-1)
      }
    }
    const onKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.code] = false
    }
    window.addEventListener('keydown', onKeyDown)
    window.addEventListener('keyup', onKeyUp)

    let raf = 0
    let last = performance.now()
    let uiTimer = 0

    const getTorqueAtRpm = (rpmVal: number): number => {
      const pts = perf.curve
      if (!pts.length) return 280
      for (let i = 0; i < pts.length - 1; i++) {
        if (rpmVal >= pts[i].rpm && rpmVal <= pts[i + 1].rpm) {
          const t = (rpmVal - pts[i].rpm) / Math.max(1, pts[i + 1].rpm - pts[i].rpm)
          return pts[i].torqueNm + (pts[i + 1].torqueNm - pts[i].torqueNm) * t
        }
      }
      return rpmVal < pts[0].rpm ? pts[0].torqueNm : pts[pts.length - 1].torqueNm
    }

    const totalMass = VEHICLE_CONFIG.chassisMassKg + perf.estimatedWeightKg

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now

      const k = keysRef.current
      const t = touchRef.current
      const gas = k.KeyW || k.ArrowUp || t.gas ? 1 : 0
      const brake = k.KeyS || k.ArrowDown || k.Space || t.brake ? 1 : 0
      const steerInput = (k.KeyA || k.ArrowLeft || t.left ? 1 : 0) - (k.KeyD || k.ArrowRight || t.right ? 1 : 0)

      const c = carRef.current
      c.steerAngle += (steerInput - c.steerAngle) * Math.min(1, dt * 8)
      c.throttle = gas
      c.braking = brake > 0

      // Current gear wheel-to-engine coupling
      const gearRatio = VEHICLE_CONFIG.gearRatios[c.gear] ?? 1
      const totalRatio = gearRatio * VEHICLE_CONFIG.finalDriveRatio
      const wheelOmega = c.speedMs / VEHICLE_CONFIG.wheelRadiusM
      const coupledRpm = (wheelOmega * totalRatio * 60) / (Math.PI * 2)
      c.rpm = Math.max(950, Math.min(perf.effectiveRedlineRpm, coupledRpm))

      // Automatic shifting helper
      if (autoShift) {
        if (c.rpm >= perf.effectiveRedlineRpm * 0.92 && c.gear < 6 && gas > 0) {
          c.gear += 1
        } else if (c.rpm < perf.effectiveRedlineRpm * 0.36 && c.gear > 1) {
          c.gear -= 1
        }
      }

      // Drive force from active engine build torque curve
      const engineTorque = getTorqueAtRpm(c.rpm) * gas
      const wheelTorque = engineTorque * totalRatio * 0.86 // drivetrain efficiency
      const driveForce = c.rpm >= perf.effectiveRedlineRpm * 0.99 ? 0 : wheelTorque / VEHICLE_CONFIG.wheelRadiusM

      // Aerodynamic drag + rolling resistance + brake force
      const dragForce = 0.5 * weather.airDensityKgM3 * VEHICLE_CONFIG.dragCoefficient * VEHICLE_CONFIG.frontalAreaM2 * c.speedMs * Math.abs(c.speedMs)
      const rollingForce = c.speedMs * 18
      const brakeForce = brake * (k.Space ? 17500 : 12500) * weather.gripMultiplier

      const netForce = driveForce - dragForce - rollingForce - (c.speedMs > 0.2 ? brakeForce : 0)
      c.speedMs += (netForce / totalMass) * dt
      if (c.speedMs < 0 && !brake) c.speedMs = 0
      if (c.speedMs < 0) c.speedMs = Math.max(0, c.speedMs)
      c.speedMs = Math.min(92, c.speedMs)

      // Steering yaw (simplified kinematic rate scaled with speed)
      const turnRate = c.steerAngle * Math.min(1, c.speedMs / 6) * (1.85 / (1 + c.speedMs * 0.032))
      c.yaw += turnRate * dt

      const vx = Math.sin(c.yaw) * c.speedMs
      const vz = Math.cos(c.yaw) * c.speedMs
      c.x = Math.max(-145, Math.min(145, c.x + vx * dt))
      c.z = Math.max(-145, Math.min(145, c.z + vz * dt))
      c.distanceM += c.speedMs * dt
      c.wheelSpin += (c.speedMs / VEHICLE_CONFIG.wheelRadiusM) * dt

      const lateralG = (c.speedMs * Math.abs(turnRate)) / 9.81

      // Keep shared global RPM & Web Audio synced with the car!
      uiTimer += dt
      if (uiTimer >= 0.05) {
        uiTimer = 0
        setRpmDirect(c.rpm)
        setThrottle(gas ? 0.95 : 0.08)
        setLoad(gas ? 0.85 : 0.2)
        setTelemetry({
          speedKmh: Math.round(c.speedMs * 3.6),
          speedMph: Math.round(c.speedMs * 2.237),
          rpm: Math.round(c.rpm),
          gear: c.gear,
          throttle: gas,
          brake,
          steering: c.steerAngle,
          lateralG: Number(lateralG.toFixed(2)),
          distanceM: Math.round(c.distanceM),
          lapCount: Math.max(1, Math.floor(c.distanceM / 340) + 1),
          autoShift,
        })
      }

      raf = requestAnimationFrame(step)
    }

    raf = requestAnimationFrame(step)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener('keydown', onKeyDown)
      window.removeEventListener('keyup', onKeyUp)
    }
  }, [perf, autoShift, weather, setRpmDirect, setThrottle, setLoad, setRunning])

  const rpmRatio = Math.min(1, telemetry.rpm / Math.max(1000, perf.effectiveRedlineRpm))

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Drive Simulator"
        subtitle="Playable 3D test-mule prototype driven by your active engine's estimated torque curve and gears."
        badge={<DemoBadge label="SIMPLIFIED PHYSICS PROTOTYPE" />}
        actions={
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setAutoShift(!autoShift)}
              className={cn(
                'rounded-md border px-3 py-1.5 text-xs font-semibold',
                autoShift
                  ? 'border-redline/50 bg-redline/15 text-white'
                  : 'border-border-subtle bg-bg-elevated text-metal-300'
              )}
            >
              {autoShift ? 'Auto Shift' : 'Manual Shift'}
            </button>
            <button
              type="button"
              onClick={resetCar}
              className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-bg-elevated px-3 py-1.5 text-xs font-semibold text-metal-200 hover:border-border-strong hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Reset
            </button>
          </div>
        }
      />

      {/* Interactive 3D Track Canvas */}
      <div className="panel-card overflow-hidden">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-elevated px-4 py-2.5">
          <div className="flex items-center gap-3 text-xs">
            <span className="inline-flex items-center gap-1.5 text-metal-200">
              <MapPin className="h-3.5 w-3.5 text-redline" />
              {TRACK_PRESETS[0].name}
            </span>
            <span className="hidden text-metal-400 sm:inline">•</span>
            <span className="hidden font-mono text-[11px] text-metal-400 sm:inline">
              Powertrain: {activeConfig.name} ({perf.peakHorsepower} hp est.)
            </span>
          </div>

          <div className="flex items-center gap-1.5">
            <Camera className="h-3.5 w-3.5 text-metal-400" />
            {(['chase', 'hood', 'overview'] as DriveCamMode[]).map((cam) => (
              <button
                key={cam}
                type="button"
                onClick={() => setCameraMode(cam)}
                className={cn(
                  'rounded px-2.5 py-1 text-[11px] font-semibold capitalize',
                  cameraMode === cam
                    ? 'bg-redline/20 text-white ring-1 ring-inset ring-redline/40'
                    : 'text-metal-300 hover:bg-bg-panel hover:text-white'
                )}
              >
                {cam}
              </button>
            ))}
          </div>
        </div>

        <div className="relative h-[460px] bg-[#090b10] lg:h-[520px]">
          <WebGLErrorBoundary fallbackTitle="3D Drive Viewport Unavailable">
            <Canvas shadows dpr={[1, 2]} camera={{ position: [63, 4, -15], fov: 56 }}>
              <DriveScene cameraMode={cameraMode} carRef={carRef} weather={weather} />
            </Canvas>
          </WebGLErrorBoundary>

          {/* Bottom Telemetry HUD */}
          <div className="pointer-events-none absolute bottom-4 left-4 right-4 flex flex-wrap items-end justify-between gap-3">
            {/* Speed + Gear + RPM Cluster */}
            <div className="flex items-center gap-4 rounded-xl border border-border-strong bg-bg-base/85 px-5 py-3 backdrop-blur">
              <div>
                <p className="font-mono text-[10px] uppercase text-metal-400">Speed</p>
                <div className="flex items-baseline gap-1.5">
                  <span className="font-mono text-3xl font-extrabold tabular text-white leading-none">
                    {telemetry.speedKmh}
                  </span>
                  <span className="font-mono text-[11px] text-metal-400">km/h</span>
                </div>
                <p className="font-mono text-[10px] text-metal-400">{telemetry.speedMph} mph</p>
              </div>
              <div className="h-12 w-px bg-border-subtle" />
              <div className="text-center">
                <p className="font-mono text-[10px] uppercase text-metal-400">Gear</p>
                <p className="font-mono text-3xl font-extrabold text-redline leading-none">
                  {telemetry.gear}
                </p>
              </div>
              <div className="h-12 w-px bg-border-subtle" />
              <div className="w-36">
                <div className="flex items-baseline justify-between">
                  <span className="font-mono text-[10px] uppercase text-metal-400">RPM</span>
                  <span className={cn('font-mono text-sm font-bold tabular', rpmRatio > 0.86 ? 'text-redline' : 'text-white')}>
                    {formatNumber(telemetry.rpm)}
                  </span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-bg-panel">
                  <div
                    className={cn('h-full transition-all duration-75', rpmRatio > 0.86 ? 'bg-redline' : 'bg-metal-100')}
                    style={{ width: `${Math.round(rpmRatio * 100)}%` }}
                  />
                </div>
                <div className="mt-1 flex justify-between font-mono text-[10px] text-metal-400">
                  <span>Lat G: {telemetry.lateralG}</span>
                  <span>Dist: {telemetry.distanceM}m</span>
                </div>
              </div>
            </div>

            {/* Key Controls Cheat Sheet */}
            <div className="hidden rounded-lg border border-border-subtle bg-bg-base/80 px-3.5 py-2 font-mono text-[10px] text-metal-300 backdrop-blur md:block">
              <strong className="text-white">WASD / Arrows</strong> Drive •{' '}
              <strong className="text-white">Space</strong> Brake •{' '}
              <strong className="text-white">Q/E</strong> Shift •{' '}
              <strong className="text-white">C</strong> Cam •{' '}
              <strong className="text-white">R</strong> Reset
            </div>
          </div>
        </div>

        {/* Touch / Mouse Controls Row */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-border-subtle bg-bg-elevated px-4 py-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onMouseDown={() => (touchRef.current.left = true)}
              onMouseUp={() => (touchRef.current.left = false)}
              onMouseLeave={() => (touchRef.current.left = false)}
              onTouchStart={() => (touchRef.current.left = true)}
              onTouchEnd={() => (touchRef.current.left = false)}
              className="rounded-md border border-border-strong bg-bg-panel px-4 py-2 text-xs font-bold text-white active:bg-metal-500"
            >
              ◀ Steer L
            </button>
            <button
              type="button"
              onMouseDown={() => (touchRef.current.right = true)}
              onMouseUp={() => (touchRef.current.right = false)}
              onMouseLeave={() => (touchRef.current.right = false)}
              onTouchStart={() => (touchRef.current.right = true)}
              onTouchEnd={() => (touchRef.current.right = false)}
              className="rounded-md border border-border-strong bg-bg-panel px-4 py-2 text-xs font-bold text-white active:bg-metal-500"
            >
              Steer R ▶
            </button>
          </div>

          <div className="flex items-center gap-2">
            {!autoShift && (
              <>
                <button
                  type="button"
                  onClick={() => shiftGear(-1)}
                  className="rounded-md border border-border-subtle bg-bg-panel px-3 py-2 font-mono text-xs text-metal-200"
                >
                  Gear -
                </button>
                <button
                  type="button"
                  onClick={() => shiftGear(1)}
                  className="rounded-md border border-border-subtle bg-bg-panel px-3 py-2 font-mono text-xs text-metal-200"
                >
                  Gear +
                </button>
              </>
            )}
            <button
              type="button"
              onMouseDown={() => (touchRef.current.brake = true)}
              onMouseUp={() => (touchRef.current.brake = false)}
              onMouseLeave={() => (touchRef.current.brake = false)}
              onTouchStart={() => (touchRef.current.brake = true)}
              onTouchEnd={() => (touchRef.current.brake = false)}
              className="rounded-md border border-amber-warn/50 bg-amber-warn/15 px-4 py-2 text-xs font-bold text-amber-warn active:bg-amber-warn active:text-black"
            >
              Brake
            </button>
            <button
              type="button"
              onMouseDown={() => (touchRef.current.gas = true)}
              onMouseUp={() => (touchRef.current.gas = false)}
              onMouseLeave={() => (touchRef.current.gas = false)}
              onTouchStart={() => (touchRef.current.gas = true)}
              onTouchEnd={() => (touchRef.current.gas = false)}
              className="rounded-md bg-redline px-5 py-2 text-xs font-bold text-white shadow-redglow active:bg-redline-hover"
            >
              Throttle
            </button>
          </div>
        </div>
      </div>

      {/* Environment & Future Architecture Cards */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        <div className="panel-card p-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-bold text-white">
            <CloudSun className="h-4 w-4 text-redline" />
            Atmosphere / Weather
          </div>
          <div className="flex gap-2">
            {WEATHER_PRESETS.map((w) => (
              <button
                key={w.id}
                type="button"
                onClick={() => setWeatherId(w.id)}
                className={cn(
                  'flex-1 rounded border py-1.5 text-xs font-medium',
                  weatherId === w.id
                    ? 'border-redline bg-redline/15 text-white'
                    : 'border-border-subtle bg-bg-elevated text-metal-300'
                )}
              >
                {w.label}
              </button>
            ))}
          </div>
        </div>

        <div className="panel-card p-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-bold text-white">
            <CarFront className="h-4 w-4 text-redline" />
            Active Vehicle Spec
          </div>
          <p className="text-xs text-metal-200">{VEHICLE_CONFIG.name}</p>
          <p className="mt-0.5 font-mono text-[11px] text-metal-400">
            Total Mass: {VEHICLE_CONFIG.chassisMassKg + perf.estimatedWeightKg} kg • 6-Speed • Cd {VEHICLE_CONFIG.dragCoefficient}
          </p>
        </div>

        <div className="panel-card p-4">
          <div className="mb-2 flex items-center gap-2 text-xs font-bold text-white">
            <Gauge className="h-4 w-4 text-redline" />
            Physics Scope
          </div>
          <p className="text-xs text-metal-300">
            Simplified longitudinal &amp; steering kinematics coupled to your active torque curve. No tire slip-angle Pacejka or suspension telemetry yet.
          </p>
        </div>
      </div>
    </div>
  )
}
