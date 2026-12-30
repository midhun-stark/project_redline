import {
  CompatibilityIssue,
  DynoPoint,
  EngineConfig,
  PerformanceEstimate,
  WorkshopCategory,
} from '@/types/engine'
import { getComponentById, WORKSHOP_CATEGORIES } from '@/data/catalog'

const BLOCK_MATERIAL_PROPS = {
  'cast-iron': { label: 'Cast Iron', massFactor: 1.24, thermalFactor: 0.95, strength: 8.5, cost: 0 },
  aluminum: { label: 'Aluminum Alloy', massFactor: 1.0, thermalFactor: 1.06, strength: 7.0, cost: 1600 },
  cgi: { label: 'Compacted Graphite Iron', massFactor: 1.13, thermalFactor: 1.01, strength: 9.2, cost: 3400 },
  'billet-aluminum': { label: 'Billet Aluminum', massFactor: 0.91, thermalFactor: 1.12, strength: 9.8, cost: 8500 },
} as const

const CRANK_PROPS = {
  'cross-plane': { label: 'Cross-Plane', rpmShift: -200, redlineShift: -150, torqueLowBonus: 1.04, powerHighBonus: 0.985, cost: 400 },
  'flat-plane': { label: 'Flat-Plane', rpmShift: 450, redlineShift: 450, torqueLowBonus: 0.96, powerHighBonus: 1.035, cost: 2400 },
  'counterweighted-forged': { label: 'Counterweighted Forged', rpmShift: 0, redlineShift: 150, torqueLowBonus: 1.02, powerHighBonus: 1.0, cost: 1400 },
  'billet-knife-edged': { label: 'Billet Knife-Edged', rpmShift: 350, redlineShift: 550, torqueLowBonus: 0.98, powerHighBonus: 1.03, cost: 4200 },
} as const

export function computeDisplacementCc(cylinders: number, boreMm: number, strokeMm: number): number {
  const boreCm = boreMm / 10
  const strokeCm = strokeMm / 10
  const singleCyl = (Math.PI / 4) * boreCm * boreCm * strokeCm
  return singleCyl * cylinders
}

export function computeMeanPistonSpeedMs(strokeMm: number, rpm: number): number {
  // v_mean = 2 * stroke(m) * RPM / 60
  return (2 * (strokeMm / 1000) * rpm) / 60
}

export function getRecommendedBankAngle(layout: EngineConfig['layout'], cylinders: EngineConfig['cylinders']): number {
  if (layout === 'inline') return 0
  if (layout === 'flat') return 180
  if (cylinders === 6 || cylinders === 12) return 60
  if (cylinders === 10) return 72
  return 90
}

export function getArchitectureLabel(config: EngineConfig): string {
  const layoutPrefix = config.layout === 'inline' ? 'I' : config.layout === 'v' ? 'V' : 'F'
  const aspSuffix = config.aspiration === 'na' ? 'NA' : config.aspiration === 'turbo' ? 'Turbo' : 'SC'
  return `${layoutPrefix}${config.cylinders} ${aspSuffix}`
}

export function validateEngineConfig(config: EngineConfig): CompatibilityIssue[] {
  const issues: CompatibilityIssue[] = []
  const boreStrokeRatio = config.boreMm / Math.max(config.strokeMm, 1)

  // Geometry / layout checks
  if (config.layout === 'inline' && config.cylinders >= 10) {
    issues.push({
      id: 'inline-length',
      severity: 'warning',
      code: 'GEO-LEN',
      title: `Inline-${config.cylinders} packaging length`,
      detail: 'Extremely long inline blocks suffer torsional crank whip and tight engine bay packaging. Consider a V layout.',
      category: 'geometry',
    })
  }

  if (config.layout === 'flat' && config.cylinders === 10) {
    issues.push({
      id: 'flat-10-uncommon',
      severity: 'warning',
      code: 'GEO-F10',
      title: 'Unconventional Flat-10 architecture',
      detail: 'Rare layout with wide chassis clearance requirements and complex exhaust routing.',
      category: 'geometry',
    })
  }

  if (config.layout === 'flat' && config.cylinders === 12 && config.boreMm > 92) {
    issues.push({
      id: 'flat-width',
      severity: 'warning',
      code: 'GEO-WID',
      title: 'Wide Boxer/Flat-12 envelope',
      detail: 'Large bore in a 180° opposed block yields very wide cylinder head clearance.',
      category: 'geometry',
    })
  }

  if (config.crankshaftType === 'flat-plane' && config.cylinders !== 8 && config.cylinders !== 4) {
    issues.push({
      id: 'flat-plane-cyl',
      severity: 'info',
      code: 'CRK-FP',
      title: 'Flat-plane crank atypical for this cylinder count',
      detail: 'Flat-plane geometry is classically associated with 4- and 8-cylinder engines; secondary vibration modeling is simplified here.',
      category: 'crankshaft',
    })
  }

  if (boreStrokeRatio > 1.32) {
    issues.push({
      id: 'extreme-oversquare',
      severity: 'info',
      code: 'GEO-OSQ',
      title: 'Strongly oversquare bore/stroke ratio',
      detail: `Ratio ${boreStrokeRatio.toFixed(2)} favors high RPM breathing over low-end torque and may challenge chamber quench.`,
      category: 'geometry',
    })
  } else if (boreStrokeRatio < 0.8) {
    issues.push({
      id: 'extreme-undersquare',
      severity: 'warning',
      code: 'GEO-USQ',
      title: 'Long-stroke mean piston speed risk',
      detail: `Ratio ${boreStrokeRatio.toFixed(2)} raises mean piston speed quickly, capping safe redline.`,
      category: 'geometry',
    })
  }

  // Compression vs boost knock heuristic
  if (config.aspiration !== 'na' && config.boostBar > 0.2) {
    const effectiveCR = config.compressionRatio * (1 + config.boostBar * 0.52)
    if (effectiveCR > 16.5) {
      issues.push({
        id: 'knock-critical',
        severity: 'error',
        code: 'IND-KNK',
        title: 'High knock/detonation risk',
        detail: `Geometric CR ${config.compressionRatio.toFixed(1)}:1 with ${config.boostBar.toFixed(1)} bar boost creates very high effective compression (est. ${effectiveCR.toFixed(1)}:1). Lower CR, reduce boost, or assume race/E85 fuel.`,
        category: 'induction',
      })
    } else if (effectiveCR > 14.0) {
      issues.push({
        id: 'knock-warn',
        severity: 'warning',
        code: 'IND-OCT',
        title: 'High-octane fuel / intercooling required',
        detail: `Elevated effective compression (${effectiveCR.toFixed(1)}:1 est.) demands robust intercooling and knock control.`,
        category: 'induction',
      })
    }
  } else if (config.aspiration === 'na' && config.compressionRatio > 13.0) {
    issues.push({
      id: 'na-high-cr',
      severity: 'warning',
      code: 'COM-CR',
      title: 'Motorsport-grade compression ratio',
      detail: `${config.compressionRatio.toFixed(1)}:1 NA compression typically requires high-octane fuel and tight quench control.`,
      category: 'geometry',
    })
  }

  // Block material vs boost / RPM
  if (config.blockMaterial === 'aluminum' && config.boostBar >= 1.6) {
    issues.push({
      id: 'alu-boost-limit',
      severity: 'warning',
      code: 'BLK-STR',
      title: 'High boost on open-deck aluminum estimate',
      detail: 'Consider CGI or Billet closed-deck block architecture for sustained boost above 1.5 bar.',
      category: 'block',
    })
  }

  const meanSpeed = computeMeanPistonSpeedMs(config.strokeMm, config.targetRedlineRpm)
  if (meanSpeed > 26.5) {
    issues.push({
      id: 'piston-speed-high',
      severity: 'error',
      code: 'VT-MPS',
      title: 'Excessive mean piston speed',
      detail: `At ${config.targetRedlineRpm} RPM, mean piston speed reaches ${meanSpeed.toFixed(1)} m/s (>26.5 m/s street/race limit heuristic).`,
      category: 'valvetrain',
    })
  } else if (meanSpeed > 23.0) {
    issues.push({
      id: 'piston-speed-warn',
      severity: 'warning',
      code: 'VT-MPSW',
      title: 'High motorsport piston velocity',
      detail: `Mean piston speed of ${meanSpeed.toFixed(1)} m/s requires forged/titanium reciprocating hardware.`,
      category: 'valvetrain',
    })
  }

  // Workshop part compatibility checks
  const missingCats: WorkshopCategory[] = []
  for (const cat of WORKSHOP_CATEGORIES) {
    const partId = config.workshopParts[cat.id]
    if (!partId) {
      missingCats.push(cat.id)
      continue
    }
    const part = getComponentById(partId)
    if (!part) continue

    if (part.allowedAspirations && !part.allowedAspirations.includes(config.aspiration)) {
      issues.push({
        id: `part-asp-${cat.id}`,
        severity: 'error',
        code: 'CMP-ASP',
        title: `${part.name} incompatible with ${config.aspiration.toUpperCase()}`,
        detail: `Selected ${cat.label.toLowerCase()} requires ${part.allowedAspirations.join(' / ').toUpperCase()} aspiration.`,
        category: cat.id,
      })
    }

    if (config.boostBar >= 1.3 && part.strengthRating <= 5) {
      issues.push({
        id: `part-str-${cat.id}`,
        severity: 'warning',
        code: 'CMP-STR',
        title: `${part.name} near strength limit`,
        detail: `Upgrade ${cat.label.toLowerCase()} to forged/reinforced hardware for ${config.boostBar.toFixed(1)} bar boost.`,
        category: cat.id,
      })
    }
  }

  if (missingCats.length > 0) {
    issues.push({
      id: 'missing-parts',
      severity: 'warning',
      code: 'WS-INC',
      title: `Assembly incomplete (${WORKSHOP_CATEGORIES.length - missingCats.length}/${WORKSHOP_CATEGORIES.length})`,
      detail: `Missing workshop selections: ${missingCats.join(', ')}. Default baseline assumptions are applied for estimates.`,
    })
  }

  const intakePart = getComponentById(config.workshopParts.intake)
  if (intakePart?.id === 'int-itb-carbon' && config.aspiration !== 'na') {
    issues.push({
      id: 'itb-boost',
      severity: 'warning',
      code: 'INT-ITB',
      title: 'ITBs paired with forced induction',
      detail: 'Individual throttle bodies require a sealed plenum box for pressurized boost applications.',
      category: 'intake',
    })
  }

  const headPart = getComponentById(config.workshopParts.heads)
  const valvePart = getComponentById(config.workshopParts.valves)
  if (headPart?.id === 'hed-race-billet' && valvePart?.id === 'vlv-steel-std') {
    issues.push({
      id: 'valve-mismatch',
      severity: 'warning',
      code: 'VLV-FLT',
      title: 'Valvetrain bottleneck detected',
      detail: 'Motorsport cylinder heads paired with standard single-spring valves risk valve float above 7,200 RPM.',
      category: 'valvetrain',
    })
  }

  return issues
}

/**
 * Deterministic formula-based performance estimator.
 * Explicitly NOT a CFD/FEA or measured dyno simulation.
 */
export function estimatePerformance(config: EngineConfig): PerformanceEstimate {
  const displacementCc = computeDisplacementCc(config.cylinders, config.boreMm, config.strokeMm)
  const displacementLiters = displacementCc / 1000
  const boreStrokeRatio = config.boreMm / Math.max(config.strokeMm, 1)
  const characterType: PerformanceEstimate['characterType'] =
    boreStrokeRatio > 1.05 ? 'oversquare' : boreStrokeRatio < 0.95 ? 'undersquare' : 'square'

  const mat = BLOCK_MATERIAL_PROPS[config.blockMaterial]
  const crank = CRANK_PROPS[config.crankshaftType]

  // Aggregate workshop modifiers
  let partPowerFactor = 1
  let partWeightDelta = 0
  let partPeakRpmShift = 0
  let partRedlineDelta = 0
  let partThermalFactor = 1
  let partCost = 0

  for (const cat of WORKSHOP_CATEGORIES) {
    const part = getComponentById(config.workshopParts[cat.id])
    if (!part) continue
    partPowerFactor *= part.powerFactor
    partWeightDelta += part.weightDeltaKg
    partPeakRpmShift += part.peakRpmShift
    partRedlineDelta += part.redlineDeltaRpm
    partThermalFactor *= part.thermalFactor
    partCost += part.costEstimateUsd
  }

  // Theoretical safe redline constrained by stroke (mean piston speed ~24.5 m/s baseline + part allowance)
  const maxSafePistonSpeed = 23.0 + Math.max(-1.0, Math.min(3.5, partRedlineDelta / 400))
  const strokeRedline = Math.round((maxSafePistonSpeed * 60) / (2 * (config.strokeMm / 1000)) / 50) * 50
  const layoutRpmBonus = config.layout === 'flat' ? 250 : config.layout === 'v' ? 150 : 0
  const safeRedlineRpm = Math.max(
    4500,
    Math.min(10500, strokeRedline + crank.redlineShift + layoutRpmBonus)
  )
  const effectiveRedlineRpm = Math.max(4500, Math.min(10500, config.targetRedlineRpm))

  // Base specific torque factor (Nm per Liter) before boost & parts
  // Idealized modern 4-valve gasoline engine ~105-122 Nm/L NA
  const crEfficiency = 1 + (config.compressionRatio - 10.0) * 0.022
  const baseTorquePerLiter = 112 * Math.max(0.84, Math.min(1.18, crEfficiency))

  // Peak torque RPM shaped by bore/stroke, cylinders, crank, and cams
  const cylRpmBias = config.cylinders >= 10 ? 550 : config.cylinders === 8 ? 200 : config.cylinders === 4 ? -100 : 0
  const bsRpmBias = (boreStrokeRatio - 1.0) * 1400
  const aspRpmBias = config.aspiration === 'supercharged' ? -700 : config.aspiration === 'turbo' ? -300 : 250
  const rawPeakTorqueRpm = 4400 + cylRpmBias + bsRpmBias + aspRpmBias + crank.rpmShift + partPeakRpmShift * 0.65
  const peakTorqueRpm = Math.max(2400, Math.min(effectiveRedlineRpm - 900, rawPeakTorqueRpm))

  const boostEffective = config.aspiration === 'na' ? 0 : Math.max(0, config.boostBar)
  const curve: DynoPoint[] = []
  const maxChartRpm = Math.ceil((effectiveRedlineRpm + 300) / 250) * 250

  let peakHorsepower = 0
  let peakHorsepowerRpm = 1000
  let peakTorqueNm = 0
  let peakTorqueRpmActual = 1000
  let peakBoostSeen = 0

  for (let rpm = 1000; rpm <= maxChartRpm; rpm += 250) {
    const normRpm = rpm / peakTorqueRpm

    // Smooth asymmetric bell curve for volumetric efficiency
    let ve =
      rpm <= peakTorqueRpm
        ? 0.72 + 0.28 * Math.exp(-Math.pow((rpm - peakTorqueRpm) / (peakTorqueRpm * 0.85), 2))
        : 0.68 + 0.32 * Math.exp(-Math.pow((rpm - peakTorqueRpm) / (effectiveRedlineRpm * 0.68), 2))

    // Bore/stroke + crank tilt across RPM range
    const lowEndBias = Math.max(0, 1 - normRpm)
    const highEndBias = Math.max(0, normRpm - 1)
    ve *= 1 + (crank.torqueLowBonus - 1) * lowEndBias + (crank.powerHighBonus - 1) * Math.min(1, highEndBias)

    // Forced induction pressure build profile
    let boostAtRpm = 0
    if (config.aspiration === 'turbo') {
      const spoolStart = 1800
      const fullSpool = 3200 + displacementLiters * 140
      const spoolProgress = Math.max(0, Math.min(1, (rpm - spoolStart) / Math.max(800, fullSpool - spoolStart)))
      const smoothSpool = spoolProgress * spoolProgress * (3 - 2 * spoolProgress)
      const topTaper = rpm > effectiveRedlineRpm - 800 ? 1 - ((rpm - (effectiveRedlineRpm - 800)) / 2400) : 1
      boostAtRpm = boostEffective * smoothSpool * Math.max(0.82, topTaper)
    } else if (config.aspiration === 'supercharged') {
      // Positive displacement delivers near-instant boost scaling gently with RPM
      const pdFactor = 0.72 + 0.28 * Math.min(1, rpm / Math.max(2000, effectiveRedlineRpm * 0.8))
      boostAtRpm = boostEffective * pdFactor
    }
    peakBoostSeen = Math.max(peakBoostSeen, boostAtRpm)

    // Air density boost multiplier (intercooling efficiency ~0.78)
    const densityMult = 1 + boostAtRpm * 0.78

    // Friction & pumping losses rise nonlinearly with RPM; supercharger adds parasitic drag
    const frictionLossPct = 0.06 + 0.1 * Math.pow(rpm / Math.max(4500, effectiveRedlineRpm), 1.9)
    const scParasitic = config.aspiration === 'supercharged' ? 0.045 + boostAtRpm * 0.035 : 0

    // Soft rev-limiter roll-off past redline
    const overRevPenalty = rpm > effectiveRedlineRpm ? Math.max(0.55, 1 - (rpm - effectiveRedlineRpm) / 700) : 1

    const grossTorque =
      displacementLiters *
      baseTorquePerLiter *
      ve *
      densityMult *
      partPowerFactor

    const netTorqueNm = Math.max(0, grossTorque * (1 - frictionLossPct - scParasitic) * overRevPenalty)
    const powerKw = (netTorqueNm * rpm) / 9549.3
    const horsepower = powerKw * 1.341022
    const torqueLbFt = netTorqueNm * 0.737562
    const meanPistonSpeedMs = computeMeanPistonSpeedMs(config.strokeMm, rpm)

    curve.push({
      rpm,
      torqueNm: Number(netTorqueNm.toFixed(1)),
      torqueLbFt: Number(torqueLbFt.toFixed(1)),
      horsepower: Number(horsepower.toFixed(1)),
      powerKw: Number(powerKw.toFixed(1)),
      vePercent: Number((ve * 100).toFixed(1)),
      meanPistonSpeedMs: Number(meanPistonSpeedMs.toFixed(1)),
      boostBar: Number(boostAtRpm.toFixed(2)),
    })

    if (rpm <= effectiveRedlineRpm) {
      if (horsepower > peakHorsepower) {
        peakHorsepower = horsepower
        peakHorsepowerRpm = rpm
      }
      if (netTorqueNm > peakTorqueNm) {
        peakTorqueNm = netTorqueNm
        peakTorqueRpmActual = rpm
      }
    }
  }

  // Estimated dry engine weight
  const layoutMass = config.layout === 'inline' ? 1.0 : config.layout === 'v' ? 1.08 : 1.05
  const baseWeightKg = (78 + displacementLiters * 24 + config.cylinders * 6.5) * mat.massFactor * layoutMass
  const estimatedWeightKg = Math.max(75, Math.round(baseWeightKg + partWeightDelta))

  // Thermal index (higher is safer thermal margin)
  const thermalLoad = 1 + boostEffective * 0.35 + (config.compressionRatio - 10) * 0.04
  const thermalIndex = Math.round(Math.max(25, Math.min(100, (82 * mat.thermalFactor * partThermalFactor) / thermalLoad)))

  // Estimated Brake Mean Effective Pressure (4-stroke): BMEP(bar) = 4π * T(Nm) / Vd(L) / 100
  const estimatedBmepBar = (4 * Math.PI * peakTorqueNm) / Math.max(0.1, displacementLiters) / 100

  // Efficiency heuristic (demo)
  const efficiencyEstimatePct = Math.round(
    Math.max(22, Math.min(41, 29 + (config.compressionRatio - 9.5) * 1.4 - (config.aspiration === 'supercharged' ? 2.1 : 0) + (config.aspiration === 'turbo' ? 1.2 : 0)))
  )

  const estimatedCostUsd = Math.round(
    6500 + config.cylinders * 1450 + mat.cost + crank.cost + partCost
  )

  return {
    displacementCc: Math.round(displacementCc),
    displacementLiters: Number(displacementLiters.toFixed(2)),
    boreStrokeRatio: Number(boreStrokeRatio.toFixed(2)),
    architectureLabel: getArchitectureLabel(config),
    characterType,
    peakHorsepower: Math.round(peakHorsepower),
    peakHorsepowerRpm,
    peakTorqueNm: Math.round(peakTorqueNm),
    peakTorqueLbFt: Math.round(peakTorqueNm * 0.737562),
    peakTorqueRpm: peakTorqueRpmActual,
    specificOutputHpPerL: Math.round(peakHorsepower / Math.max(0.1, displacementLiters)),
    estimatedWeightKg,
    powerToWeightHpPerTon: Math.round((peakHorsepower / Math.max(1, estimatedWeightKg)) * 1000),
    safeRedlineRpm,
    effectiveRedlineRpm,
    meanPistonSpeedAtRedlineMs: Number(computeMeanPistonSpeedMs(config.strokeMm, effectiveRedlineRpm).toFixed(1)),
    estimatedBmepBar: Number(estimatedBmepBar.toFixed(1)),
    estimatedCostUsd,
    thermalIndex,
    efficiencyEstimatePct,
    curve,
    assumptions: [
      'Deterministic formula-based estimate (DEMO SIMULATION) — not CFD, FEA, or measured dyno data.',
      'Assumes 98 RON / 93 AKI pump fuel baseline with idealized 78% intercooler thermal efficiency for forced induction.',
      'Uses smooth parametric volumetric efficiency and quadratic mechanical friction curves independent of ambient altitude.',
      'Mean piston speed heuristic flags >23 m/s as motorsport-grade and >26.5 m/s as critical risk.',
      'Engine weight and cost estimates are directional workshop approximations in USD.',
    ],
    isEstimateOnly: true,
  }
}
