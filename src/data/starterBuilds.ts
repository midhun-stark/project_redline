import { EngineConfig, SavedBuild } from '@/types/engine'
import { getDefaultWorkshopParts } from '@/data/catalog'
import { estimatePerformance, validateEngineConfig } from '@/engine/physics'

function makeSavedBuild(
  id: string,
  config: EngineConfig,
  tags: string[],
  createdAt: string
): SavedBuild {
  const perf = estimatePerformance(config)
  const issues = validateEngineConfig(config)
  return {
    id,
    config,
    isDemo: true,
    createdAt,
    updatedAt: createdAt,
    tags,
    summary: {
      peakHp: perf.peakHorsepower,
      peakTorqueNm: perf.peakTorqueNm,
      displacementLiters: perf.displacementLiters,
      weightKg: perf.estimatedWeightKg,
      redlineRpm: perf.effectiveRedlineRpm,
      issueCount: issues.filter((i) => i.severity !== 'info').length,
    },
  }
}

export const STARTER_DEMO_BUILDS: SavedBuild[] = [
  makeSavedBuild(
    'demo-v8-cp',
    {
      name: 'RL-4000 Cross-Plane GT (DEMO)',
      description: 'Reference naturally aspirated 90° cross-plane V8 calibrated for smooth midrange muscle and iconic uneven pulse acoustics.',
      cylinders: 8,
      layout: 'v',
      aspiration: 'na',
      boreMm: 92,
      strokeMm: 75,
      compressionRatio: 11.6,
      boostBar: 0,
      blockMaterial: 'aluminum',
      crankshaftType: 'cross-plane',
      bankAngleDeg: 90,
      targetRedlineRpm: 7600,
      workshopParts: {
        ...getDefaultWorkshopParts('na'),
        heads: 'hed-cnc-port',
        intake: 'int-itb-carbon',
        exhaust: 'exh-eq-ss',
      },
    },
    ['DEMO', 'V8', 'NA', 'GT'],
    '2026-01-12T10:00:00.000Z'
  ),
  makeSavedBuild(
    'demo-i6-turbo',
    {
      name: 'RL-3000 Track Spec I6 Turbo (DEMO)',
      description: 'Forged inline-6 boosted architecture emphasizing silky balance, strong midrange torque, and sustained track thermal headroom.',
      cylinders: 6,
      layout: 'inline',
      aspiration: 'turbo',
      boreMm: 84,
      strokeMm: 90,
      compressionRatio: 9.8,
      boostBar: 1.2,
      blockMaterial: 'cgi',
      crankshaftType: 'counterweighted-forged',
      bankAngleDeg: 0,
      targetRedlineRpm: 7000,
      workshopParts: {
        ...getDefaultWorkshopParts('turbo'),
        block: 'blk-cgi-race',
        forcedInduction: 'fi-turbo-twin',
        cooling: 'col-endurance-w2a',
        exhaust: 'exh-ti-race',
      },
    },
    ['DEMO', 'I6', 'Turbo', 'Track'],
    '2026-02-04T14:30:00.000Z'
  ),
  makeSavedBuild(
    'demo-f6-na',
    {
      name: 'RL-3800 Boxer High-Rev (DEMO)',
      description: 'Oversquare 180° opposed flat-6 engineered for low center of gravity and razor-sharp naturally aspirated throttle response.',
      cylinders: 6,
      layout: 'flat',
      aspiration: 'na',
      boreMm: 102,
      strokeMm: 77.5,
      compressionRatio: 12.2,
      boostBar: 0,
      blockMaterial: 'billet-aluminum',
      crankshaftType: 'billet-knife-edged',
      bankAngleDeg: 180,
      targetRedlineRpm: 8400,
      workshopParts: {
        ...getDefaultWorkshopParts('na'),
        block: 'blk-billet-closed',
        crankshaft: 'crk-billet-ke',
        rods: 'rod-ti',
        pistons: 'pst-coated-race',
        heads: 'hed-race-billet',
        camshafts: 'cam-track-high',
        valves: 'vlv-ti-solid',
        intake: 'int-itb-carbon',
        exhaust: 'exh-ti-race',
      },
    },
    ['DEMO', 'Flat-6', 'NA', 'High-Rev'],
    '2026-03-19T09:15:00.000Z'
  ),
]
