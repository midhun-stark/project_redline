export type CylinderCount = 4 | 6 | 8 | 10 | 12
export type EngineLayout = 'inline' | 'v' | 'flat'
export type AspirationType = 'na' | 'turbo' | 'supercharged'
export type BlockMaterial = 'cast-iron' | 'aluminum' | 'cgi' | 'billet-aluminum'
export type CrankshaftType = 'cross-plane' | 'flat-plane' | 'counterweighted-forged' | 'billet-knife-edged'

export type WorkshopCategory =
  | 'block'
  | 'crankshaft'
  | 'rods'
  | 'pistons'
  | 'heads'
  | 'camshafts'
  | 'valves'
  | 'intake'
  | 'exhaust'
  | 'cooling'
  | 'forcedInduction'

export type SoundProfileId =
  | 'v8-cross'
  | 'v8-flat'
  | 'v10'
  | 'v12'
  | 'inline-6'
  | 'boxer'

export interface EngineConfig {
  name: string
  description: string
  cylinders: CylinderCount
  layout: EngineLayout
  aspiration: AspirationType
  /** Bore diameter in millimeters */
  boreMm: number
  /** Stroke length in millimeters */
  strokeMm: number
  /** Geometric compression ratio (e.g., 10.5 means 10.5:1) */
  compressionRatio: number
  /** Boost pressure in bar (0 for NA) */
  boostBar: number
  blockMaterial: BlockMaterial
  crankshaftType: CrankshaftType
  /** Bank angle in degrees (0 for inline, 60/90 for V, 180 for flat) */
  bankAngleDeg: number
  /** User-configurable rev limiter / target redline (clamped by physics) */
  targetRedlineRpm: number
  /** Selected workshop component IDs keyed by category */
  workshopParts: Partial<Record<WorkshopCategory, string>>
}

export interface ComponentOption {
  id: string
  category: WorkshopCategory
  name: string
  code: string
  summary: string
  specs: string[]
  weightDeltaKg: number
  costEstimateUsd: number
  /** Multiplicative modifier to volumetric/power output (e.g., 1.04 = +4%) */
  powerFactor: number
  /** Additive modifier to torque peak RPM */
  peakRpmShift: number
  /** Additive modifier to safe redline RPM */
  redlineDeltaRpm: number
  /** Thermal capacity modifier (higher = better heat rejection) */
  thermalFactor: number
  /** Mechanical strength/knock margin bonus */
  strengthRating: number // 1..10
  /** Optional compatibility constraints */
  allowedLayouts?: EngineLayout[]
  allowedAspirations?: AspirationType[]
  allowedMaterials?: BlockMaterial[]
  recommendedFor?: string
}

export type IssueSeverity = 'info' | 'warning' | 'error'

export interface CompatibilityIssue {
  id: string
  severity: IssueSeverity
  code: string
  title: string
  detail: string
  category?: WorkshopCategory | 'geometry' | 'valvetrain' | 'induction' | 'block'
}

export interface DynoPoint {
  rpm: number
  torqueNm: number
  torqueLbFt: number
  horsepower: number
  powerKw: number
  vePercent: number
  meanPistonSpeedMs: number
  boostBar: number
}

export interface PerformanceEstimate {
  displacementCc: number
  displacementLiters: number
  boreStrokeRatio: number
  architectureLabel: string
  characterType: 'oversquare' | 'square' | 'undersquare'
  peakHorsepower: number
  peakHorsepowerRpm: number
  peakTorqueNm: number
  peakTorqueLbFt: number
  peakTorqueRpm: number
  specificOutputHpPerL: number
  estimatedWeightKg: number
  powerToWeightHpPerTon: number
  safeRedlineRpm: number
  effectiveRedlineRpm: number
  meanPistonSpeedAtRedlineMs: number
  estimatedBmepBar: number
  estimatedCostUsd: number
  thermalIndex: number // 0..100
  efficiencyEstimatePct: number
  curve: DynoPoint[]
  assumptions: string[]
  isEstimateOnly: true
}

export interface SavedBuild {
  id: string
  config: EngineConfig
  isDemo: boolean
  createdAt: string
  updatedAt: string
  tags: string[]
  /** Cached summary for fast garage rendering */
  summary: {
    peakHp: number
    peakTorqueNm: number
    displacementLiters: number
    weightKg: number
    redlineRpm: number
    issueCount: number
  }
}

export type PlaybackMode = 'realtime' | 'slowmo'
export type CameraPreset = 'iso' | 'front' | 'side' | 'top' | 'detail'
export type FourStrokePhase = 'intake' | 'compression' | 'power' | 'exhaust'

export interface CylinderKinematics {
  index: number
  cylinderNumber: number
  bank: 'left' | 'right' | 'center'
  bankAngleRad: number
  axialOffset: number
  crankThrowAngleRad: number
  /** Local cycle angle in [0, 4π) */
  cycleAngleRad: number
  cycleAngleDeg: number
  phase: FourStrokePhase
  /** Normalized stroke position: 0 = BDC, 1 = TDC */
  pistonNormalized: number
  /** Distance from crank center to piston pin (mm) */
  pistonPinDistanceMm: number
  /** Connecting rod angle relative to cylinder axis (radians) */
  rodAngleRad: number
  /** 0..1 intensity of spark/combustion glow during early power stroke */
  combustionIntensity: number
  /** 0..1 intake valve lift */
  intakeValveLift: number
  /** 0..1 exhaust valve lift */
  exhaustValveLift: number
}

export interface DriveTelemetry {
  speedKmh: number
  speedMph: number
  rpm: number
  gear: number // -1 reverse, 0 neutral, 1..6
  throttle: number
  brake: number
  steering: number
  lateralG: number
  distanceM: number
  lapCount: number
  autoShift: boolean
}

export interface TrackConfig {
  id: string
  name: string
  lengthM: number
  surfaceGrip: number
  description: string
  status: 'active' | 'planned'
}

export interface VehicleConfig {
  id: string
  name: string
  chassisMassKg: number
  dragCoefficient: number
  frontalAreaM2: number
  wheelRadiusM: number
  finalDriveRatio: number
  gearRatios: number[]
}

export interface WeatherConfig {
  id: string
  label: string
  ambientTempC: number
  gripMultiplier: number
  airDensityKgM3: number
  fogDensity: number
}
