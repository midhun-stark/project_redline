import { create } from 'zustand'
import {
  CameraPreset,
  EngineConfig,
  PlaybackMode,
  SavedBuild,
  SoundProfileId,
  WorkshopCategory,
} from '@/types/engine'
import { STARTER_DEMO_BUILDS } from '@/data/starterBuilds'
import { buildRepository } from '@/services'
import { getRecommendedBankAngle } from '@/engine/physics'
import { getDefaultWorkshopParts } from '@/data/catalog'

export interface SoundProfileMeta {
  id: SoundProfileId
  label: string
  shortLabel: string
  description: string
  cylinders: number
  firingCharacter: string
}

export const SOUND_PROFILES: SoundProfileMeta[] = [
  {
    id: 'v8-cross',
    label: 'V8 Cross-Plane',
    shortLabel: 'V8 CP',
    description: 'Deep uneven low-frequency rumble inspired by 90° cross-plane firing intervals.',
    cylinders: 8,
    firingCharacter: 'Irregular burble + warm midrange punch',
  },
  {
    id: 'v8-flat',
    label: 'Flat-Plane V8',
    shortLabel: 'V8 FP',
    description: 'Crisp, even-interval upper-harmonic bark designed around high-rev cadence.',
    cylinders: 8,
    firingCharacter: 'Even 90° pulses, sharp raspy overtones',
  },
  {
    id: 'v10',
    label: 'V10 Symphonic',
    shortLabel: 'V10',
    description: 'Distinctive 5-pulse-per-revolution odd-harmonic howl with urgent rising pitch.',
    cylinders: 10,
    firingCharacter: 'Odd-order harmonics, crisp high-RPM edge',
  },
  {
    id: 'v12',
    label: 'V12 Harmonic',
    shortLabel: 'V12',
    description: 'Smooth dense 6-pulse-per-revolution tone blending silky mids and singing highs.',
    cylinders: 12,
    firingCharacter: 'Smooth dense blend, rapid rev-sweep climb',
  },
  {
    id: 'inline-6',
    label: 'Inline-6 Balanced',
    shortLabel: 'I6',
    description: 'Refined third-order harmonic purr typical of naturally balanced six-cylinder layouts.',
    cylinders: 6,
    firingCharacter: 'Silky metallic resonance, smooth decay',
  },
  {
    id: 'boxer',
    label: 'Flat / Boxer',
    shortLabel: 'Boxer',
    description: 'Offset low-frequency thrum inspired by horizontally opposed runner geometry.',
    cylinders: 6,
    firingCharacter: 'Rhythmic warm throb with airy intake',
  },
]

export function suggestSoundProfile(config: EngineConfig): SoundProfileId {
  if (config.layout === 'flat') return 'boxer'
  if (config.cylinders === 12) return 'v12'
  if (config.cylinders === 10) return 'v10'
  if (config.cylinders === 8) {
    return config.crankshaftType === 'flat-plane' ? 'v8-flat' : 'v8-cross'
  }
  if (config.cylinders === 6) return 'inline-6'
  return 'inline-6'
}

interface ToastMessage {
  id: string
  title: string
  tone: 'success' | 'info' | 'warn' | 'error'
}

interface RedlineState {
  // Builds / Persistence
  savedBuilds: SavedBuild[]
  buildsLoading: boolean
  buildsError: string | null
  activeBuildId: string | null
  activeConfig: EngineConfig
  isDirty: boolean

  // Shared Simulation State (synchronized across all modules!)
  isRunning: boolean
  rpm: number
  targetRpm: number
  idleRpm: number
  throttle: number // 0..1
  load: number // 0..1
  isRevving: boolean
  isDynoPulling: boolean
  playbackMode: PlaybackMode
  slowMoFactor: number // 0.05 | 0.1 | 0.25 | 0.5
  crankAngleRad: number // continuous 0..4π (720° 4-stroke cycle)
  manualInspect: boolean
  simStepHz: number
  visualFps: number
  lastEffectivePlaybackRate: number

  // 3D Inspection State
  cutawayMode: boolean
  explodedAmount: number // 0..1
  cameraPreset: CameraPreset
  selectedCategory: WorkshopCategory
  highlightedCategory: WorkshopCategory | null

  // Audio State
  soundProfile: SoundProfileId
  audioEnabled: boolean
  audioMuted: boolean
  audioVolume: number // 0..1

  // UI Notifications
  toasts: ToastMessage[]

  // Actions
  loadBuilds: () => Promise<void>
  updateConfig: (partial: Partial<EngineConfig>) => void
  setWorkshopPart: (category: WorkshopCategory, partId: string) => void
  loadBuildAsActive: (build: SavedBuild) => void
  saveActiveBuild: (asNew?: boolean) => Promise<SavedBuild | null>
  duplicateBuild: (id: string) => Promise<SavedBuild | null>
  deleteBuild: (id: string) => Promise<void>
  resetDemoBuilds: () => Promise<void>

  // Simulation controls
  toggleRunning: () => void
  setRunning: (running: boolean) => void
  setTargetRpm: (rpm: number) => void
  setRpmDirect: (rpm: number) => void
  setThrottle: (t: number) => void
  setLoad: (l: number) => void
  setRevving: (revving: boolean) => void
  startDynoPull: () => void
  stopDynoPull: () => void
  setPlaybackMode: (mode: PlaybackMode) => void
  setSlowMoFactor: (factor: number) => void
  setManualInspect: (enabled: boolean) => void
  setCrankAngleDeg: (deg: number) => void
  setCutawayMode: (enabled: boolean) => void
  setExplodedAmount: (val: number) => void
  setCameraPreset: (preset: CameraPreset) => void
  setSelectedCategory: (cat: WorkshopCategory) => void
  setHighlightedCategory: (cat: WorkshopCategory | null) => void
  advanceSimulation: (crankAngleRad: number, rpm: number, visualFps: number, playbackRate: number) => void

  // Audio controls
  setSoundProfile: (profile: SoundProfileId) => void
  setAudioEnabled: (enabled: boolean) => void
  setAudioMuted: (muted: boolean) => void
  setAudioVolume: (vol: number) => void

  // Toasts
  pushToast: (title: string, tone?: ToastMessage['tone']) => void
  dismissToast: (id: string) => void
}

const initialBuild = STARTER_DEMO_BUILDS[0]

export const useRedlineStore = create<RedlineState>((set, get) => ({
  savedBuilds: STARTER_DEMO_BUILDS,
  buildsLoading: false,
  buildsError: null,
  activeBuildId: initialBuild.id,
  activeConfig: structuredClone(initialBuild.config),
  isDirty: false,

  isRunning: true,
  rpm: 950,
  targetRpm: 950,
  idleRpm: 900,
  throttle: 0.08,
  load: 0.15,
  isRevving: false,
  isDynoPulling: false,
  playbackMode: 'realtime',
  slowMoFactor: 0.1,
  crankAngleRad: 0.25,
  manualInspect: false,
  simStepHz: 120,
  visualFps: 60,
  lastEffectivePlaybackRate: 1,

  cutawayMode: true,
  explodedAmount: 0,
  cameraPreset: 'iso',
  selectedCategory: 'block',
  highlightedCategory: null,

  soundProfile: suggestSoundProfile(initialBuild.config),
  audioEnabled: false,
  audioMuted: false,
  audioVolume: 0.45,

  toasts: [],

  loadBuilds: async () => {
    set({ buildsLoading: true, buildsError: null })
    try {
      const list = await buildRepository.listBuilds()
      set({ savedBuilds: list, buildsLoading: false })
    } catch (err) {
      set({
        buildsLoading: false,
        buildsError: err instanceof Error ? err.message : 'Failed to load saved builds',
      })
    }
  },

  updateConfig: (partial) => {
    set((state) => {
      const next: EngineConfig = { ...state.activeConfig, ...partial }

      // Keep geometry consistent when switching layout/cylinders
      if (partial.layout && partial.layout !== state.activeConfig.layout) {
        next.bankAngleDeg = getRecommendedBankAngle(next.layout, next.cylinders)
      } else if (partial.cylinders && partial.cylinders !== state.activeConfig.cylinders) {
        next.bankAngleDeg = getRecommendedBankAngle(next.layout, next.cylinders)
      }

      // Sync default boost & induction part when switching aspiration
      if (partial.aspiration && partial.aspiration !== state.activeConfig.aspiration) {
        if (partial.aspiration === 'na') {
          next.boostBar = 0
          next.workshopParts = { ...next.workshopParts, forcedInduction: 'fi-na-stack' }
        } else if (partial.aspiration === 'turbo') {
          next.boostBar = state.activeConfig.boostBar > 0 ? state.activeConfig.boostBar : 1.0
          next.workshopParts = { ...next.workshopParts, forcedInduction: 'fi-turbo-single' }
        } else {
          next.boostBar = state.activeConfig.boostBar > 0 ? state.activeConfig.boostBar : 0.7
          next.workshopParts = { ...next.workshopParts, forcedInduction: 'fi-sc-tvs' }
        }
        // Keep workshop parts sensible if missing
        const defaults = getDefaultWorkshopParts(next.aspiration)
        if (!next.workshopParts.intake) next.workshopParts.intake = defaults.intake
      }

      // Clamp target RPM inside redline
      const clampedRpm = Math.min(state.rpm, next.targetRedlineRpm)
      const clampedTarget = Math.min(state.targetRpm, next.targetRedlineRpm)

      return {
        activeConfig: next,
        isDirty: true,
        soundProfile:
          partial.cylinders || partial.layout || partial.crankshaftType
            ? suggestSoundProfile(next)
            : state.soundProfile,
        rpm: clampedRpm,
        targetRpm: clampedTarget,
      }
    })
  },

  setWorkshopPart: (category, partId) => {
    set((state) => ({
      activeConfig: {
        ...state.activeConfig,
        workshopParts: {
          ...state.activeConfig.workshopParts,
          [category]: partId,
        },
      },
      isDirty: true,
    }))
  },

  loadBuildAsActive: (build) => {
    const cloned = structuredClone(build.config)
    set({
      activeBuildId: build.id,
      activeConfig: cloned,
      isDirty: false,
      soundProfile: suggestSoundProfile(cloned),
      targetRpm: Math.min(get().targetRpm, cloned.targetRedlineRpm),
      rpm: Math.min(get().rpm, cloned.targetRedlineRpm),
    })
    get().pushToast(`Loaded "${cloned.name}"`, 'info')
  },

  saveActiveBuild: async (asNew = false) => {
    const state = get()
    try {
      const existing = asNew ? undefined : (state.activeBuildId ?? undefined)
      const saved = await buildRepository.saveBuild(state.activeConfig, existing)
      const list = await buildRepository.listBuilds()
      set({
        savedBuilds: list,
        activeBuildId: saved.id,
        isDirty: false,
      })
      state.pushToast(`Saved "${saved.config.name}" to Virtual Garage`, 'success')
      return saved
    } catch (err) {
      state.pushToast(err instanceof Error ? err.message : 'Save failed', 'error')
      return null
    }
  },

  duplicateBuild: async (id) => {
    try {
      const copy = await buildRepository.duplicateBuild(id)
      const list = await buildRepository.listBuilds()
      set({ savedBuilds: list })
      get().pushToast(`Duplicated as "${copy.config.name}"`, 'success')
      return copy
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Duplicate failed', 'error')
      return null
    }
  },

  deleteBuild: async (id) => {
    try {
      await buildRepository.deleteBuild(id)
      const list = await buildRepository.listBuilds()
      set((state) => ({
        savedBuilds: list,
        activeBuildId: state.activeBuildId === id ? (list[0]?.id ?? null) : state.activeBuildId,
      }))
      get().pushToast('Build removed from Virtual Garage', 'info')
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Delete failed', 'error')
    }
  },

  resetDemoBuilds: async () => {
    try {
      const list = await buildRepository.resetDemoBuilds()
      set({ savedBuilds: list })
      get().pushToast('Demo starter builds restored', 'info')
    } catch (err) {
      get().pushToast(err instanceof Error ? err.message : 'Reset failed', 'error')
    }
  },

  toggleRunning: () =>
    set((state) => {
      const nextRunning = !state.isRunning
      return {
        isRunning: nextRunning,
        manualInspect: nextRunning ? false : state.manualInspect,
        isDynoPulling: false,
        isRevving: false,
        targetRpm: nextRunning ? Math.max(state.idleRpm, state.targetRpm) : 0,
      }
    }),

  setRunning: (running) =>
    set((state) => ({
      isRunning: running,
      manualInspect: running ? false : state.manualInspect,
      isDynoPulling: running ? state.isDynoPulling : false,
      targetRpm: running ? Math.max(state.idleRpm, state.targetRpm) : 0,
    })),

  setTargetRpm: (rpm) =>
    set((state) => ({
      targetRpm: Math.max(0, Math.min(state.activeConfig.targetRedlineRpm, rpm)),
      isDynoPulling: false,
    })),

  setRpmDirect: (rpm) =>
    set((state) => {
      const clamped = Math.max(0, Math.min(state.activeConfig.targetRedlineRpm, rpm))
      return { rpm: clamped, targetRpm: clamped }
    }),

  setThrottle: (throttle) =>
    set({ throttle: Math.max(0, Math.min(1, throttle)) }),

  setLoad: (load) =>
    set({ load: Math.max(0, Math.min(1, load)) }),

  setRevving: (revving) =>
    set((state) => ({
      isRevving: revving,
      isRunning: revving ? true : state.isRunning,
      manualInspect: revving ? false : state.manualInspect,
      throttle: revving ? 0.92 : 0.08,
    })),

  startDynoPull: () =>
    set((state) => ({
      isRunning: true,
      manualInspect: false,
      isDynoPulling: true,
      isRevving: false,
      rpm: Math.max(1200, state.idleRpm + 200),
      targetRpm: state.activeConfig.targetRedlineRpm,
      throttle: 1.0,
      load: 0.95,
    })),

  stopDynoPull: () =>
    set((state) => ({
      isDynoPulling: false,
      throttle: 0.08,
      load: 0.15,
      targetRpm: state.idleRpm,
    })),

  setPlaybackMode: (playbackMode) => set({ playbackMode }),
  setSlowMoFactor: (slowMoFactor) => set({ slowMoFactor }),

  setManualInspect: (manualInspect) =>
    set((state) => ({
      manualInspect,
      isRunning: manualInspect ? false : state.isRunning,
      isDynoPulling: false,
      isRevving: false,
    })),

  setCrankAngleDeg: (deg) => {
    const wrapped = (((deg % 720) + 720) % 720) * (Math.PI / 180)
    set({ crankAngleRad: wrapped, manualInspect: true, isRunning: false })
  },

  setCutawayMode: (cutawayMode) => set({ cutawayMode }),
  setExplodedAmount: (explodedAmount) => set({ explodedAmount: Math.max(0, Math.min(1, explodedAmount)) }),
  setCameraPreset: (cameraPreset) => set({ cameraPreset }),
  setSelectedCategory: (selectedCategory) => set({ selectedCategory }),
  setHighlightedCategory: (highlightedCategory) => set({ highlightedCategory }),

  advanceSimulation: (crankAngleRad, rpm, visualFps, lastEffectivePlaybackRate) =>
    set({ crankAngleRad, rpm, visualFps, lastEffectivePlaybackRate }),

  setSoundProfile: (soundProfile) => set({ soundProfile }),
  setAudioEnabled: (audioEnabled) => set({ audioEnabled }),
  setAudioMuted: (audioMuted) => set({ audioMuted }),
  setAudioVolume: (audioVolume) => set({ audioVolume: Math.max(0, Math.min(1, audioVolume)) }),

  pushToast: (title, tone = 'info') => {
    const id = `t-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`
    set((state) => ({ toasts: [...state.toasts.slice(-3), { id, title, tone }] }))
    setTimeout(() => {
      get().dismissToast(id)
    }, 3400)
  },

  dismissToast: (id) => set((state) => ({ toasts: state.toasts.filter((t) => t.id !== id) })),
}))
