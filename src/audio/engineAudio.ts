import { SoundProfileId } from '@/types/engine'

/**
 * Original procedural Web Audio API engine-tone synthesizer.
 * Generates inspired harmonic textures and firing-pulse modulation —
 * does NOT sample or claim exact replication of proprietary vehicles.
 */
class EngineAudioSynthesizer {
  private ctx: AudioContext | null = null
  private masterGain: GainNode | null = null
  private analyser: AnalyserNode | null = null
  private primaryOsc: OscillatorNode | null = null
  private subOsc: OscillatorNode | null = null
  private harmonicOsc: OscillatorNode | null = null
  private shimmerOsc: OscillatorNode | null = null
  private pulseLfo: OscillatorNode | null = null
  private pulseDepth: GainNode | null = null
  private pulseVca: GainNode | null = null
  private formantFilter: BiquadFilterNode | null = null
  private lowpassFilter: BiquadFilterNode | null = null
  private inductionGain: GainNode | null = null
  private inductionOsc: OscillatorNode | null = null
  private noiseGain: GainNode | null = null
  private noiseSource: AudioBufferSourceNode | null = null
  private noiseFilter: BiquadFilterNode | null = null
  private started = false
  private lastProfile: SoundProfileId = 'v8-cross'

  ensureStarted(): void {
    if (this.started && this.ctx) {
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume()
      }
      return
    }

    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return

    const ctx = new AudioCtx()
    this.ctx = ctx

    const masterGain = ctx.createGain()
    masterGain.gain.value = 0.0001
    this.masterGain = masterGain

    const analyser = ctx.createAnalyser()
    analyser.fftSize = 1024
    analyser.smoothingTimeConstant = 0.78
    this.analyser = analyser

    // Main tone chain
    const formantFilter = ctx.createBiquadFilter()
    formantFilter.type = 'peaking'
    formantFilter.frequency.value = 420
    formantFilter.Q.value = 2.1
    formantFilter.gain.value = 6
    this.formantFilter = formantFilter

    const lowpassFilter = ctx.createBiquadFilter()
    lowpassFilter.type = 'lowpass'
    lowpassFilter.frequency.value = 1200
    lowpassFilter.Q.value = 1.4
    this.lowpassFilter = lowpassFilter

    const pulseVca = ctx.createGain()
    pulseVca.gain.value = 0.72
    this.pulseVca = pulseVca

    const primaryOsc = ctx.createOscillator()
    primaryOsc.type = 'sawtooth'
    const primaryGain = ctx.createGain()
    primaryGain.gain.value = 0.34
    primaryOsc.connect(primaryGain).connect(pulseVca)

    const subOsc = ctx.createOscillator()
    subOsc.type = 'triangle'
    const subGain = ctx.createGain()
    subGain.gain.value = 0.42
    subOsc.connect(subGain).connect(pulseVca)

    const harmonicOsc = ctx.createOscillator()
    harmonicOsc.type = 'sawtooth'
    const harmonicGain = ctx.createGain()
    harmonicGain.gain.value = 0.16
    harmonicOsc.connect(harmonicGain).connect(pulseVca)

    const shimmerOsc = ctx.createOscillator()
    shimmerOsc.type = 'square'
    const shimmerGain = ctx.createGain()
    shimmerGain.gain.value = 0.06
    shimmerOsc.connect(shimmerGain).connect(pulseVca)

    // Amplitude-modulation LFO representing cylinder firing cadence
    const pulseLfo = ctx.createOscillator()
    pulseLfo.type = 'sine'
    const pulseDepth = ctx.createGain()
    pulseDepth.gain.value = 0.24
    pulseLfo.connect(pulseDepth).connect(pulseVca.gain)
    this.pulseLfo = pulseLfo
    this.pulseDepth = pulseDepth

    // Turbo / Supercharger whine layer
    const inductionOsc = ctx.createOscillator()
    inductionOsc.type = 'sine'
    const inductionGain = ctx.createGain()
    inductionGain.gain.value = 0
    inductionOsc.connect(inductionGain).connect(masterGain)
    this.inductionOsc = inductionOsc
    this.inductionGain = inductionGain

    // Filtered exhaust air / crackle noise bed
    const bufferSize = ctx.sampleRate * 2
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate)
    const data = noiseBuffer.getChannelData(0)
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1
    }
    const noiseSource = ctx.createBufferSource()
    noiseSource.buffer = noiseBuffer
    noiseSource.loop = true

    const noiseFilter = ctx.createBiquadFilter()
    noiseFilter.type = 'bandpass'
    noiseFilter.frequency.value = 600
    noiseFilter.Q.value = 1.1

    const noiseGain = ctx.createGain()
    noiseGain.gain.value = 0.02
    noiseSource.connect(noiseFilter).connect(noiseGain).connect(masterGain)
    this.noiseSource = noiseSource
    this.noiseFilter = noiseFilter
    this.noiseGain = noiseGain

    pulseVca.connect(formantFilter).connect(lowpassFilter).connect(masterGain)
    masterGain.connect(analyser).connect(ctx.destination)

    primaryOsc.start()
    subOsc.start()
    harmonicOsc.start()
    shimmerOsc.start()
    pulseLfo.start()
    inductionOsc.start()
    noiseSource.start()

    this.primaryOsc = primaryOsc
    this.subOsc = subOsc
    this.harmonicOsc = harmonicOsc
    this.shimmerOsc = shimmerOsc
    this.started = true
  }

  getAnalyser(): AnalyserNode | null {
    return this.analyser
  }

  private getProfileParams(profile: SoundProfileId) {
    switch (profile) {
      case 'v8-cross':
        return { pulsesPerRev: 4, primaryMult: 1.0, subMult: 0.5, harmMult: 1.48, shimMult: 2.02, formantHz: 290, depth: 0.34, primaryWave: 'sawtooth' as OscillatorType }
      case 'v8-flat':
        return { pulsesPerRev: 4, primaryMult: 1.18, subMult: 0.59, harmMult: 1.88, shimMult: 2.95, formantHz: 620, depth: 0.22, primaryWave: 'sawtooth' as OscillatorType }
      case 'v10':
        return { pulsesPerRev: 5, primaryMult: 1.05, subMult: 0.5, harmMult: 1.5, shimMult: 2.5, formantHz: 780, depth: 0.2, primaryWave: 'sawtooth' as OscillatorType }
      case 'v12':
        return { pulsesPerRev: 6, primaryMult: 1.0, subMult: 0.5, harmMult: 1.5, shimMult: 3.0, formantHz: 880, depth: 0.14, primaryWave: 'triangle' as OscillatorType }
      case 'inline-6':
        return { pulsesPerRev: 3, primaryMult: 1.0, subMult: 0.5, harmMult: 1.5, shimMult: 2.0, formantHz: 520, depth: 0.19, primaryWave: 'sawtooth' as OscillatorType }
      case 'boxer':
        return { pulsesPerRev: 3, primaryMult: 0.94, subMult: 0.47, harmMult: 1.38, shimMult: 2.15, formantHz: 340, depth: 0.31, primaryWave: 'sawtooth' as OscillatorType }
    }
  }

  update(params: {
    enabled: boolean
    muted: boolean
    volume: number
    running: boolean
    rpm: number
    throttle: number
    load: number
    profile: SoundProfileId
    aspiration: 'na' | 'turbo' | 'supercharged'
    boostBar: number
  }): void {
    if (!params.enabled) {
      if (this.ctx && this.masterGain) {
        this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.06)
      }
      return
    }

    this.ensureStarted()
    if (!this.ctx || !this.masterGain || !this.primaryOsc || !this.subOsc || !this.harmonicOsc || !this.shimmerOsc || !this.pulseLfo || !this.pulseDepth || !this.lowpassFilter || !this.formantFilter || !this.inductionOsc || !this.inductionGain || !this.noiseGain || !this.noiseFilter) {
      return
    }

    const now = this.ctx.currentTime
    const p = this.getProfileParams(params.profile)
    if (this.lastProfile !== params.profile) {
      this.primaryOsc.type = p.primaryWave
      this.lastProfile = params.profile
    }

    const rpm = Math.max(0, params.rpm)
    const active = params.running && rpm > 120 && !params.muted
    const targetVol = active ? Math.max(0.001, params.volume * (0.28 + params.throttle * 0.42 + params.load * 0.25)) * 0.55 : 0.0001

    // Firing frequency (Hz) = (RPM / 60) * pulsesPerRev
    const firingHz = Math.max(18, (rpm / 60) * p.pulsesPerRev)
    const baseHz = Math.max(24, firingHz * 0.52)

    this.primaryOsc.frequency.setTargetAtTime(baseHz * p.primaryMult, now, 0.035)
    this.subOsc.frequency.setTargetAtTime(baseHz * p.subMult, now, 0.035)
    this.harmonicOsc.frequency.setTargetAtTime(baseHz * p.harmMult, now, 0.035)
    this.shimmerOsc.frequency.setTargetAtTime(baseHz * p.shimMult, now, 0.035)

    // Cross-plane/boxer feel has slightly irregular low-freq modulation wobble
    const lfoRate = Math.min(260, firingHz * 0.5)
    this.pulseLfo.frequency.setTargetAtTime(lfoRate, now, 0.03)
    this.pulseDepth.gain.setTargetAtTime(p.depth * (1.1 - params.throttle * 0.35), now, 0.04)

    // Filter opens wide with RPM & throttle
    const cutoff = 320 + rpm * 0.34 + params.throttle * 1850 + params.load * 550
    this.lowpassFilter.frequency.setTargetAtTime(Math.min(5400, cutoff), now, 0.05)
    this.formantFilter.frequency.setTargetAtTime(p.formantHz + rpm * 0.06, now, 0.06)

    // Exhaust noise rush
    this.noiseFilter.frequency.setTargetAtTime(420 + rpm * 0.25, now, 0.05)
    this.noiseGain.gain.setTargetAtTime(active ? 0.02 + params.throttle * 0.08 : 0.0001, now, 0.05)

    // Forced induction whine
    if (active && params.aspiration === 'turbo' && rpm > 2200) {
      const turboSpool = Math.min(1, (rpm - 2200) / 3600) * Math.min(1.4, params.boostBar + 0.2)
      this.inductionOsc.frequency.setTargetAtTime(1600 + turboSpool * 2600, now, 0.08)
      this.inductionGain.gain.setTargetAtTime(turboSpool * params.throttle * params.volume * 0.045, now, 0.06)
    } else if (active && params.aspiration === 'supercharged') {
      const scFactor = Math.min(1, rpm / 7500)
      this.inductionOsc.frequency.setTargetAtTime(650 + scFactor * 2400, now, 0.04)
      this.inductionGain.gain.setTargetAtTime(scFactor * (0.25 + params.throttle * 0.75) * params.volume * 0.042, now, 0.04)
    } else {
      this.inductionGain.gain.setTargetAtTime(0.0001, now, 0.06)
    }

    this.masterGain.gain.setTargetAtTime(targetVol, now, 0.05)
  }

  stop(): void {
    if (this.ctx && this.masterGain) {
      this.masterGain.gain.setTargetAtTime(0.0001, this.ctx.currentTime, 0.04)
    }
  }
}

export const engineAudio = new EngineAudioSynthesizer()
