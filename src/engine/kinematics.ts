import { CylinderKinematics, EngineConfig, FourStrokePhase } from '@/types/engine'

const TWO_PI = Math.PI * 2
const FOUR_PI = Math.PI * 4

/**
 * Even firing interval offsets (degrees in 0..720 cycle) per cylinder count.
 * Used to produce realistic, deterministic firing spacing in the kinematic prototype.
 */
export function getFiringOffsetsDeg(config: EngineConfig): number[] {
  const n = config.cylinders
  if (n === 4) {
    // Classic 1-3-4-2
    return [0, 540, 180, 360]
  }
  if (n === 6) {
    if (config.layout === 'inline') {
      // 1-5-3-6-2-4
      return [0, 480, 240, 600, 120, 360]
    }
    return [0, 120, 240, 360, 480, 600]
  }
  if (n === 8) {
    if (config.crankshaftType === 'cross-plane') {
      // Classic cross-plane V8 feel (1-8-4-3-6-5-7-2 style spacing)
      return [0, 630, 270, 180, 450, 360, 540, 90]
    }
    // Flat-plane V8 (even 90° pulses)
    return [0, 90, 270, 180, 540, 450, 630, 360]
  }
  if (n === 10) {
    // 72° even spacing
    return [0, 72, 288, 360, 576, 648, 144, 216, 432, 504]
  }
  // 12-cylinder (60° even spacing)
  return [0, 60, 240, 300, 480, 540, 120, 180, 360, 420, 600, 660]
}

export function getCylinderBankGeometry(config: EngineConfig, index: number): {
  bank: 'left' | 'right' | 'center'
  bankAngleRad: number
  axialOffset: number
} {
  const cylCount = config.cylinders
  const boreSpacing = Math.max(0.95, config.boreMm / 92) * 1.12

  if (config.layout === 'inline') {
    const center = (cylCount - 1) / 2
    return {
      bank: 'center',
      bankAngleRad: 0,
      axialOffset: (index - center) * boreSpacing,
    }
  }

  // V or Flat (two equal banks)
  const perBank = cylCount / 2
  const bankIdx = index % perBank
  const isRight = index >= perBank
  const halfAngleDeg = config.layout === 'flat' ? 90 : (config.bankAngleDeg || 90) / 2
  const bankAngleRad = ((isRight ? 1 : -1) * halfAngleDeg * Math.PI) / 180
  const center = (perBank - 1) / 2
  // Slight axial stagger between banks like real connecting rod pairs on shared crank pins
  const stagger = isRight ? 0.14 : -0.14

  return {
    bank: isRight ? 'right' : 'left',
    bankAngleRad,
    axialOffset: (bankIdx - center) * (boreSpacing * 1.05) + stagger,
  }
}

export function getFourStrokePhase(cycleAngleDeg: number): FourStrokePhase {
  const deg = ((cycleAngleDeg % 720) + 720) % 720
  if (deg < 180) return 'power' // Expansion starting right after TDC firing (0°)
  if (deg < 360) return 'exhaust'
  if (deg < 540) return 'intake'
  return 'compression'
}

/**
 * Exact slider-crank kinematic solver for all cylinders at a given master crank angle.
 * Guarantees crankshaft rotation, rod articulation, piston motion, valves, and combustion
 * flashes remain 100% synchronized independent of render FPS.
 */
export function solveEngineKinematics(config: EngineConfig, crankAngleRad: number): CylinderKinematics[] {
  const r = config.strokeMm / 2 // crank radius (mm)
  const rodRatio = 1.72
  const l = r * rodRatio // connecting rod length (mm)
  const offsets = getFiringOffsetsDeg(config)

  const results: CylinderKinematics[] = []

  for (let i = 0; i < config.cylinders; i++) {
    const geom = getCylinderBankGeometry(config, i)
    const offsetRad = ((offsets[i] ?? (i * 720) / config.cylinders) * Math.PI) / 180

    // Cycle angle in [0, 4π) where 0° = TDC ignition start of power stroke
    const rawCycle = crankAngleRad - offsetRad
    const cycleAngleRad = ((rawCycle % FOUR_PI) + FOUR_PI) % FOUR_PI
    const cycleAngleDeg = (cycleAngleRad * 180) / Math.PI

    // Effective crank throw angle relative to this cylinder's bank axis
    const localCrankAngle = cycleAngleRad % TWO_PI
    const sinA = Math.sin(localCrankAngle)
    const cosA = Math.cos(localCrankAngle)

    // Slider-crank equation: s(θ) = r*cos(θ) + sqrt(l^2 - (r*sin(θ))^2)
    const pinDistance = r * cosA + Math.sqrt(Math.max(1e-4, l * l - (r * sinA) * (r * sinA)))
    const minDist = l - r
    const maxDist = l + r
    const pistonNormalized = (pinDistance - minDist) / Math.max(1e-4, maxDist - minDist)

    // Connecting rod angle β relative to cylinder axis
    const rodAngleRad = Math.asin(Math.max(-1, Math.min(1, (r * sinA) / l)))

    // Phase & combustion flash (peak right after TDC at 0..70°)
    const phase = getFourStrokePhase(cycleAngleDeg)
    let combustionIntensity = 0
    if (cycleAngleDeg >= 0 && cycleAngleDeg <= 95) {
      combustionIntensity = Math.pow(1 - cycleAngleDeg / 95, 1.8)
    } else if (cycleAngleDeg >= 712) {
      // Spark ignition flash just before TDC
      combustionIntensity = (cycleAngleDeg - 712) / 8
    }

    // Simplified smooth valve lift curves
    // Exhaust valve open ~180°..360°
    let exhaustValveLift = 0
    if (cycleAngleDeg >= 165 && cycleAngleDeg <= 375) {
      exhaustValveLift = Math.sin(((cycleAngleDeg - 165) / 210) * Math.PI)
    }
    // Intake valve open ~360°..540°
    let intakeValveLift = 0
    if (cycleAngleDeg >= 345 && cycleAngleDeg <= 555) {
      intakeValveLift = Math.sin(((cycleAngleDeg - 345) / 210) * Math.PI)
    }

    results.push({
      index: i,
      cylinderNumber: i + 1,
      bank: geom.bank,
      bankAngleRad: geom.bankAngleRad,
      axialOffset: geom.axialOffset,
      crankThrowAngleRad: localCrankAngle + geom.bankAngleRad,
      cycleAngleRad,
      cycleAngleDeg,
      phase,
      pistonNormalized,
      pistonPinDistanceMm: pinDistance,
      rodAngleRad,
      combustionIntensity,
      intakeValveLift: Math.max(0, intakeValveLift),
      exhaustValveLift: Math.max(0, exhaustValveLift),
    })
  }

  return results
}
