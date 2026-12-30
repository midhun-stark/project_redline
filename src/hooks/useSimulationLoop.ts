import { useEffect, useRef } from 'react'
import { useRedlineStore } from '@/store/useRedlineStore'
import { engineAudio } from '@/audio/engineAudio'

const FIXED_DT = 1 / 120 // Controlled physics/kinematics timestep (120 Hz)
const FOUR_PI = Math.PI * 4

/**
 * Global simulation loop synchronized across all pages.
 * Guarantees:
 * - Crank angle advances from underlying RPM independent of render FPS
 * - Slow-motion scales ONLY visual playback rate, leaving RPM truthful
 * - Audio synthesizer stays locked to the shared RPM / throttle / load state
 */
export function useSimulationLoop() {
  const rafRef = useRef<number | null>(null)
  const lastTimeRef = useRef<number>(0)
  const accumulatorRef = useRef<number>(0)
  const angleRef = useRef<number>(useRedlineStore.getState().crankAngleRad)
  const rpmRef = useRef<number>(useRedlineStore.getState().rpm)
  const fpsSmoothRef = useRef<number>(60)

  useEffect(() => {
    lastTimeRef.current = performance.now()

    const tick = (now: number) => {
      const rawDt = Math.min(0.08, Math.max(0.001, (now - lastTimeRef.current) / 1000))
      lastTimeRef.current = now

      const instantFps = 1 / rawDt
      fpsSmoothRef.current = fpsSmoothRef.current * 0.9 + instantFps * 0.1

      const state = useRedlineStore.getState()
      // Sync external manual angle scrub into ref when paused/manual
      if (state.manualInspect || !state.isRunning) {
        angleRef.current = state.crankAngleRad
      }

      const redline = state.activeConfig.targetRedlineRpm
      const idle = state.idleRpm
      let rpm = state.rpm
      const playbackRate = state.playbackMode === 'slowmo' ? state.slowMoFactor : 1.0

      accumulatorRef.current += rawDt
      let stepped = false

      while (accumulatorRef.current >= FIXED_DT) {
        accumulatorRef.current -= FIXED_DT
        stepped = true

        if (state.isRunning && !state.manualInspect) {
          // Update RPM dynamics (inertia / revving / dyno pull)
          if (state.isDynoPulling) {
            // Steady controlled sweep up to redline
            const sweepRate = Math.max(650, redline * 0.18)
            rpm = Math.min(redline, rpm + sweepRate * FIXED_DT)
            if (rpm >= redline - 15) {
              state.stopDynoPull()
            }
          } else if (state.isRevving) {
            // Aggressive throttle response climb toward redline
            const climbRate = 2900 * (0.55 + 0.45 * (1 - rpm / Math.max(1000, redline)))
            rpm = Math.min(redline, rpm + climbRate * FIXED_DT)
          } else {
            // Smoothly seek targetRpm (when coasting down or following RPM slider)
            const goal = Math.max(idle * 0.92, Math.min(redline, state.targetRpm))
            const diff = goal - rpm
            const response = diff > 0 ? 4.2 : 2.1 // Faster accel than engine braking decel
            rpm += diff * Math.min(1, response * FIXED_DT)
          }

          // Advance crank angle from REAL RPM, scaled ONLY visually by slowMo playbackRate
          // radians/sec = (RPM / 60) * 2π
          const omega = (rpm / 60) * Math.PI * 2
          // Cap visual phase speed above ultra-high real-time RPM only if strictly needed?
          // NO — keep true mathematical RPM step so slider-crank stays faithfully RPM-driven!
          angleRef.current = (angleRef.current + omega * FIXED_DT * playbackRate) % FOUR_PI
        } else {
          // Coast down quickly to 0 if stopped (unless in manual inspect where rpm is informational)
          if (!state.manualInspect && rpm > 0) {
            rpm = Math.max(0, rpm - Math.max(400, rpm * 3.5) * FIXED_DT)
            const omega = (rpm / 60) * Math.PI * 2
            angleRef.current = (angleRef.current + omega * FIXED_DT * playbackRate) % FOUR_PI
          }
        }
      }

      rpmRef.current = rpm

      if (stepped) {
        const rpmChanged = Math.abs(rpm - state.rpm) > 0.4
        const angleChanged = Math.abs(angleRef.current - state.crankAngleRad) > 1e-4
        if (rpmChanged || angleChanged || state.playbackMode === 'slowmo') {
          state.advanceSimulation(
            angleRef.current,
            rpm,
            Math.round(fpsSmoothRef.current),
            playbackRate
          )
        }
      }

      // Sync procedural Web Audio API engine synth
      engineAudio.update({
        enabled: state.audioEnabled,
        muted: state.audioMuted,
        volume: state.audioVolume,
        running: state.isRunning,
        rpm: rpmRef.current,
        throttle: state.isRevving ? 0.95 : state.throttle,
        load: state.load,
        profile: state.soundProfile,
        aspiration: state.activeConfig.aspiration,
        boostBar: state.activeConfig.boostBar,
      })

      rafRef.current = requestAnimationFrame(tick)
    }

    rafRef.current = requestAnimationFrame(tick)
    return () => {
      if (rafRef.current !== null) cancelAnimationFrame(rafRef.current)
      engineAudio.stop()
    }
  }, [])
}
