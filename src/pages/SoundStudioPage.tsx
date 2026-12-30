import React, { useEffect, useRef } from 'react'
import {
  Activity,
  Flame,
  Info,
  Play,
  Square,
  Volume2,
  VolumeX,
  Waves,
} from 'lucide-react'
import { SOUND_PROFILES, useRedlineStore } from '@/store/useRedlineStore'
import { engineAudio } from '@/audio/engineAudio'
import { DemoBadge, SectionHeader } from '@/components/ui/Primitives'
import { cn, formatNumber } from '@/lib/utils'

export const SoundStudioPage: React.FC = () => {
  const activeConfig = useRedlineStore((s) => s.activeConfig)
  const isRunning = useRedlineStore((s) => s.isRunning)
  const rpm = useRedlineStore((s) => s.rpm)
  const targetRpm = useRedlineStore((s) => s.targetRpm)
  const throttle = useRedlineStore((s) => s.throttle)
  const load = useRedlineStore((s) => s.load)
  const soundProfile = useRedlineStore((s) => s.soundProfile)
  const audioEnabled = useRedlineStore((s) => s.audioEnabled)
  const audioMuted = useRedlineStore((s) => s.audioMuted)
  const audioVolume = useRedlineStore((s) => s.audioVolume)

  const toggleRunning = useRedlineStore((s) => s.toggleRunning)
  const setSoundProfile = useRedlineStore((s) => s.setSoundProfile)
  const setAudioEnabled = useRedlineStore((s) => s.setAudioEnabled)
  const setAudioMuted = useRedlineStore((s) => s.setAudioMuted)
  const setAudioVolume = useRedlineStore((s) => s.setAudioVolume)
  const setTargetRpm = useRedlineStore((s) => s.setTargetRpm)
  const setThrottle = useRedlineStore((s) => s.setThrottle)
  const setLoad = useRedlineStore((s) => s.setLoad)
  const setRevving = useRedlineStore((s) => s.setRevving)
  const startDynoPull = useRedlineStore((s) => s.startDynoPull)

  const waveCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const fftCanvasRef = useRef<HTMLCanvasElement | null>(null)
  const redline = activeConfig.targetRedlineRpm

  useEffect(() => {
    let raf = 0
    const draw = () => {
      const analyser = engineAudio.getAnalyser()
      const waveCanvas = waveCanvasRef.current
      const fftCanvas = fftCanvasRef.current

      if (waveCanvas) {
        const ctx = waveCanvas.getContext('2d')
        if (ctx) {
          const w = waveCanvas.width
          const h = waveCanvas.height
          ctx.fillStyle = '#090b10'
          ctx.fillRect(0, 0, w, h)

          // Grid lines
          ctx.strokeStyle = 'rgba(255,255,255,0.06)'
          ctx.lineWidth = 1
          ctx.beginPath()
          ctx.moveTo(0, h / 2)
          ctx.lineTo(w, h / 2)
          ctx.stroke()

          ctx.strokeStyle = '#e11d2e'
          ctx.lineWidth = 2
          ctx.beginPath()
          if (analyser && useRedlineStore.getState().audioEnabled && !useRedlineStore.getState().audioMuted) {
            const buf = new Uint8Array(analyser.fftSize)
            analyser.getByteTimeDomainData(buf)
            const slice = w / buf.length
            for (let i = 0; i < buf.length; i++) {
              const v = buf[i] / 128.0
              const y = (v * h) / 2
              if (i === 0) ctx.moveTo(0, y)
              else ctx.lineTo(i * slice, y)
            }
          } else {
            // Subtle idle preview curve synchronized to RPM when Web Audio is muted/off
            const t = performance.now() / 1000
            const curRpm = useRedlineStore.getState().rpm
            const freq = Math.max(1.5, curRpm / 550)
            const amp = useRedlineStore.getState().isRunning ? 18 + (curRpm / 9000) * 26 : 2
            for (let x = 0; x < w; x++) {
              const y =
                h / 2 +
                Math.sin((x / w) * Math.PI * 2 * freq + t * 14) * amp * 0.65 +
                Math.sin((x / w) * Math.PI * 4 * freq + t * 21) * amp * 0.25
              if (x === 0) ctx.moveTo(x, y)
              else ctx.lineTo(x, y)
            }
            ctx.strokeStyle = '#6d7587'
          }
          ctx.stroke()
        }
      }

      if (fftCanvas) {
        const ctx = fftCanvas.getContext('2d')
        if (ctx) {
          const w = fftCanvas.width
          const h = fftCanvas.height
          ctx.fillStyle = '#090b10'
          ctx.fillRect(0, 0, w, h)

          const bars = 48
          const barW = w / bars - 2
          if (analyser && useRedlineStore.getState().audioEnabled && !useRedlineStore.getState().audioMuted) {
            const buf = new Uint8Array(analyser.frequencyBinCount)
            analyser.getByteFrequencyData(buf)
            for (let i = 0; i < bars; i++) {
              const val = buf[Math.floor((i / bars) * (buf.length * 0.45))] / 255
              const bh = Math.max(3, val * (h - 14))
              ctx.fillStyle = val > 0.65 ? '#e11d2e' : val > 0.3 ? '#d4d8e0' : '#495062'
              ctx.fillRect(i * (barW + 2), h - bh, barW, bh)
            }
          } else {
            for (let i = 0; i < bars; i++) {
              ctx.fillStyle = '#1f2430'
              ctx.fillRect(i * (barW + 2), h - 4, barW, 4)
            }
          }
        }
      }

      raf = requestAnimationFrame(draw)
    }
    raf = requestAnimationFrame(draw)
    return () => cancelAnimationFrame(raf)
  }, [])

  const handleEnableAudio = () => {
    engineAudio.ensureStarted()
    setAudioEnabled(true)
    setAudioMuted(false)
  }

  const handleThrottleBlip = () => {
    if (!isRunning) toggleRunning()
    setThrottle(0.95)
    setLoad(0.6)
    setTargetRpm(Math.min(redline, Math.max(3800, rpm + 2600)))
    setTimeout(() => {
      setTargetRpm(950)
      setThrottle(0.08)
      setLoad(0.15)
    }, 650)
  }

  const activeMeta = SOUND_PROFILES.find((p) => p.id === soundProfile) ?? SOUND_PROFILES[0]
  const firingFreqHz = Math.round(((rpm / 60) * activeMeta.cylinders) / 2)

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Sound Studio"
        subtitle="Original Web Audio API synthesized acoustics synchronized live to the shared RPM state."
        badge={<DemoBadge label="PROCEDURAL SYNTH" />}
        actions={
          <button
            type="button"
            onClick={() => (audioEnabled ? setAudioMuted(!audioMuted) : handleEnableAudio())}
            className={cn(
              'inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-all',
              audioEnabled && !audioMuted
                ? 'bg-redline text-white shadow-redglow hover:bg-redline-hover'
                : 'border border-border-strong bg-bg-elevated text-metal-100 hover:border-redline/60'
            )}
          >
            {audioEnabled && !audioMuted ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            {!audioEnabled ? 'Enable Audio Synth' : audioMuted ? 'Unmute Audio' : 'Audio Live'}
          </button>
        }
      />

      {/* Honest Audio Disclaimer */}
      <div className="flex items-start gap-2.5 rounded-lg border border-border-subtle bg-bg-surface p-3.5 text-xs text-metal-300">
        <Info className="mt-0.5 h-4 w-4 shrink-0 text-amber-warn" />
        <p>
          All tones are generated in real time with original <strong className="text-white">Web Audio API</strong> oscillators,
          firing-pulse amplitude modulation, formant filtering, and induction layers. Profiles are inspired by engine architectures — they are <strong className="text-white">not recordings or exact replicas</strong> of proprietary vehicles.
        </p>
      </div>

      {/* Sound Profiles Grid */}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {SOUND_PROFILES.map((profile) => {
          const active = soundProfile === profile.id
          return (
            <button
              key={profile.id}
              type="button"
              onClick={() => {
                setSoundProfile(profile.id)
                if (!audioEnabled) handleEnableAudio()
              }}
              className={cn(
                'rounded-lg border p-4 text-left transition-all',
                active
                  ? 'border-redline bg-redline/12 shadow-[inset_0_0_0_1px_rgba(225,29,46,0.3)]'
                  : 'border-border-subtle bg-bg-surface hover:border-border-strong'
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-bold text-white">{profile.label}</span>
                <span
                  className={cn(
                    'rounded px-2 py-0.5 font-mono text-[10px] font-semibold',
                    active ? 'bg-redline text-white' : 'bg-bg-elevated text-metal-300'
                  )}
                >
                  {profile.shortLabel}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-metal-300">{profile.description}</p>
              <p className="mt-2 font-mono text-[10px] text-metal-400">{profile.firingCharacter}</p>
            </button>
          )
        })}
      </div>

      {/* Visualizers + Controls */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="space-y-4 xl:col-span-8">
          <div className="panel-card overflow-hidden p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-metal-400">
                <Waves className="h-3.5 w-3.5 text-redline" />
                Live Time-Domain Waveform
              </span>
              <span className="font-mono text-[11px] text-metal-300">
                Est. Firing Frequency: <strong className="text-white">{firingFreqHz} Hz</strong>
              </span>
            </div>
            <canvas ref={waveCanvasRef} width={760} height={170} className="h-44 w-full rounded border border-border-subtle" />
          </div>

          <div className="panel-card overflow-hidden p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-metal-400">
                <Activity className="h-3.5 w-3.5 text-metal-200" />
                FFT Harmonic Spectrum
              </span>
              <span className="font-mono text-[10px] text-metal-400">
                {audioEnabled && !audioMuted ? 'AnalyserNode Active' : 'Enable audio to stream live FFT'}
              </span>
            </div>
            <canvas ref={fftCanvasRef} width={760} height={150} className="h-36 w-full rounded border border-border-subtle" />
          </div>
        </div>

        {/* Audio & RPM Controls */}
        <div className="panel-card space-y-5 p-5 xl:col-span-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-wider text-metal-400">Shared RPM</p>
              <p className="font-mono text-3xl font-extrabold tabular text-white">
                {formatNumber(Math.round(rpm))}
              </p>
            </div>
            <button
              type="button"
              onClick={toggleRunning}
              className={cn(
                'inline-flex items-center gap-1.5 rounded-md px-3.5 py-2 text-xs font-semibold',
                isRunning
                  ? 'border border-border-strong bg-bg-elevated text-white'
                  : 'bg-redline text-white'
              )}
            >
              {isRunning ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
              {isRunning ? 'Stop' : 'Start'}
            </button>
          </div>

          {/* Interactive Actions */}
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                setTargetRpm(950)
                setThrottle(0.08)
                setLoad(0.15)
              }}
              className="rounded-md border border-border-subtle bg-bg-elevated py-2 text-xs font-semibold text-metal-200 hover:border-border-strong hover:text-white"
            >
              Idle Coast
            </button>
            <button
              type="button"
              onClick={handleThrottleBlip}
              className="rounded-md border border-border-strong bg-bg-elevated py-2 text-xs font-semibold text-white hover:border-redline/60"
            >
              Throttle Blip
            </button>
            <button
              type="button"
              onMouseDown={() => setRevving(true)}
              onMouseUp={() => setRevving(false)}
              onMouseLeave={() => setRevving(false)}
              onTouchStart={() => setRevving(true)}
              onTouchEnd={() => setRevving(false)}
              className="inline-flex items-center justify-center gap-1.5 rounded-md border border-redline/50 bg-redline/15 py-2 text-xs font-bold text-redline hover:bg-redline/25 active:bg-redline active:text-white"
            >
              <Flame className="h-3.5 w-3.5" />
              Hold Rev
            </button>
            <button
              type="button"
              onClick={() => {
                if (!audioEnabled) handleEnableAudio()
                startDynoPull()
              }}
              className="rounded-md bg-redline py-2 text-xs font-bold text-white shadow-redglow hover:bg-redline-hover"
            >
              Rev Sweep
            </button>
          </div>

          {/* Sliders */}
          <div className="space-y-4 border-t border-border-subtle pt-4">
            <div>
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="text-metal-200">Target RPM</span>
                <span className="font-mono text-white">{formatNumber(Math.round(targetRpm))}</span>
              </div>
              <input
                type="range"
                min={0}
                max={redline}
                step={50}
                value={targetRpm}
                onChange={(e) => setTargetRpm(Number(e.target.value))}
                className="redline-slider"
                aria-label="Target RPM"
              />
            </div>

            <div>
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="text-metal-200">Throttle Position</span>
                <span className="font-mono text-white">{Math.round(throttle * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={throttle}
                onChange={(e) => setThrottle(Number(e.target.value))}
                className="redline-slider metal"
                aria-label="Throttle position"
              />
            </div>

            <div>
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="text-metal-200">Engine Load</span>
                <span className="font-mono text-white">{Math.round(load * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={load}
                onChange={(e) => setLoad(Number(e.target.value))}
                className="redline-slider metal"
                aria-label="Engine load"
              />
            </div>

            <div>
              <div className="mb-1.5 flex justify-between text-xs">
                <span className="text-metal-200">Master Volume</span>
                <span className="font-mono text-white">{Math.round(audioVolume * 100)}%</span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.02}
                value={audioVolume}
                onChange={(e) => setAudioVolume(Number(e.target.value))}
                className="redline-slider"
                aria-label="Master audio volume"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
