import { EngineConfig, SavedBuild } from '@/types/engine'
import { IBuildRepository } from '@/services/interfaces'
import { STARTER_DEMO_BUILDS } from '@/data/starterBuilds'
import { estimatePerformance, validateEngineConfig } from '@/engine/physics'

const STORAGE_KEY = 'project_redline_garage_v1'

function makeId(): string {
  return `bld-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`
}

function summarize(config: EngineConfig): SavedBuild['summary'] {
  const perf = estimatePerformance(config)
  const issues = validateEngineConfig(config)
  return {
    peakHp: perf.peakHorsepower,
    peakTorqueNm: perf.peakTorqueNm,
    displacementLiters: perf.displacementLiters,
    weightKg: perf.estimatedWeightKg,
    redlineRpm: perf.effectiveRedlineRpm,
    issueCount: issues.filter((i) => i.severity !== 'info').length,
  }
}

function readRaw(): SavedBuild[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY)
    if (!raw) {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(STARTER_DEMO_BUILDS))
      return [...STARTER_DEMO_BUILDS]
    }
    const parsed = JSON.parse(raw)
    if (!Array.isArray(parsed)) {
      return [...STARTER_DEMO_BUILDS]
    }
    return parsed as SavedBuild[]
  } catch {
    return [...STARTER_DEMO_BUILDS]
  }
}

function writeRaw(builds: SavedBuild[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(builds))
  } catch {
    // Graceful failure if quota exceeded
  }
}

export class LocalBuildRepository implements IBuildRepository {
  readonly backendName = 'local-storage' as const

  async listBuilds(): Promise<SavedBuild[]> {
    return readRaw()
  }

  async getBuildById(id: string): Promise<SavedBuild | null> {
    return readRaw().find((b) => b.id === id) ?? null
  }

  async saveBuild(config: EngineConfig, existingId?: string, tags: string[] = []): Promise<SavedBuild> {
    const builds = readRaw()
    const now = new Date().toISOString()

    if (existingId) {
      const idx = builds.findIndex((b) => b.id === existingId)
      if (idx !== -1 && !builds[idx].isDemo) {
        const updated: SavedBuild = {
          ...builds[idx],
          config: structuredClone(config),
          updatedAt: now,
          tags: tags.length ? tags : builds[idx].tags,
          summary: summarize(config),
        }
        builds[idx] = updated
        writeRaw(builds)
        return updated
      }
    }

    const layoutTag = `${config.layout === 'inline' ? 'I' : config.layout === 'v' ? 'V' : 'F'}${config.cylinders}`
    const created: SavedBuild = {
      id: makeId(),
      config: structuredClone(config),
      isDemo: false,
      createdAt: now,
      updatedAt: now,
      tags: tags.length ? tags : ['Custom', layoutTag, config.aspiration.toUpperCase()],
      summary: summarize(config),
    }
    writeRaw([created, ...builds])
    return created
  }

  async duplicateBuild(id: string): Promise<SavedBuild> {
    const builds = readRaw()
    const src = builds.find((b) => b.id === id)
    if (!src) throw new Error(`Build ${id} not found`)
    const now = new Date().toISOString()
    const copy: SavedBuild = {
      ...structuredClone(src),
      id: makeId(),
      isDemo: false,
      createdAt: now,
      updatedAt: now,
      config: {
        ...structuredClone(src.config),
        name: `${src.config.name.replace(/\s*\(DEMO\)\s*/i, '')} Copy`,
      },
      tags: src.tags.filter((t) => t !== 'DEMO').concat(['Copy']),
    }
    writeRaw([copy, ...builds])
    return copy
  }

  async deleteBuild(id: string): Promise<void> {
    const builds = readRaw().filter((b) => b.id !== id)
    writeRaw(builds)
  }

  async resetDemoBuilds(): Promise<SavedBuild[]> {
    const existingCustom = readRaw().filter((b) => !b.isDemo)
    const merged = [...STARTER_DEMO_BUILDS, ...existingCustom]
    writeRaw(merged)
    return merged
  }
}
