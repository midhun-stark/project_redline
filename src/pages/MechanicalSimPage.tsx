import React, { useMemo, useState } from 'react'
import {
  Camera,
  Eye,
  Flame,
  Gauge,
  Pause,
  Play,
  RotateCcw,
  Square,
  Timer,
} from 'lucide-react'
import { useRedlineStore } from '@/store/useRedlineStore'
import { solveEngineKinematics } from '@/engine/kinematics'
import { CameraPreset, FourStrokePhase } from '@/types/engine'
import { ProceduralEngineScene } from '@/components/three/ProceduralEngineScene'
import { DemoBadge, SectionHeader } from '@/components/ui/Primitives'
import { cn, formatNumber } from '@/lib/utils'

const CAMERA_PRESETS: { id: CameraPreset; label: string }[] = [
  { id: 'iso', label: 'Isometric' },
  { id: 'front', label: 'Front' },
  { id: 'side', label: 'Side' },
  { id: 'top', label: 'Top' },
  { id: 'detail', label: 'Close-Up' },
]

const SLOWMO_OPTIONS = [0.5, 0.25, 0.1, 0.05]

const PHASE_STYLES: Record<FourStrokePhase, { label: string; color: string; desc: string }> = {
  intake: { label: 'Intake', color: 'text-sky-400 border-sky-400/40 bg-sky-400/10', desc: 'Intake valve open, fresh charge drawn down' },
  compression: { label: 'Compression', color: 'text-amber-warn border-amber-warn/40 bg-amber-warn/10', desc: 'Both valves closed, charge compressed to TDC' },
  power: { label: 'Power', color: 'text-redline border-redline/50 bg-redline/15', desc: 'Ignition expansion drives piston downward' },
  exhaust: { label: 'Exhaust', color: 'text-orange-400 border-orange-400/40 bg-orange-400/10', desc: 'Exhaust valve open, spent gases pushed out' },
}

export const MechanicalSimPage: React.FC = () => {
  const activeConfig = useRedlineStore((s) => s.activeConfig)
  const isRunning = useRedlineStore((s) => s.isRunning)
  const rpm = useRedlineStore((s) => s.rpm)
  const targetRpm = useRedlineStore((s) => s.targetRpm)
  const crankAngleRad = useRedlineStore((s) => s.crankAngleRad)
  const playbackMode = useRedlineStore((s) => s.playbackMode)
  const slowMoFactor = useRedlineStore((s) => s.slowMoFactor)
  const manualInspect = useRedlineStore((s) => s.manualInspect)
  const simStepHz = useRedlineStore((s) => s.simStepHz)
  const visualFps = useRedlineStore((s) => s.visualFps)
  const cutawayMode = useRedlineStore((s) => s.cutawayMode)
  const explodedAmount = useRedlineStore((s) => s.explodedAmount)
  const cameraPreset = useRedlineStore((s) => s.cameraPreset)

  const toggleRunning = useRedlineStore((s) => s.toggleRunning)
  const setTargetRpm = useRedlineStore((s) => s.setTargetRpm)
  const setRevving = useRedlineStore((s) => s.setRevving)
  const setPlaybackMode = useRedlineStore((s) => s.setPlaybackMode)
  const setSlowMoFactor = useRedlineStore((s) => s.setSlowMoFactor)
  const setManualInspect = useRedlineStore((s) => s.setManualInspect)
  const setCrankAngleDeg = useRedlineStore((s) => s.setCrankAngleDeg)
  const setCutawayMode = useRedlineStore((s) => s.setCutawayMode)
  const setExplodedAmount = useRedlineStore((s) => s.setExplodedAmount)
  const setCameraPreset = useRedlineStore((s) => s.setCameraPreset)

  const [inspectedCyl, setInspectedCyl] = useState(0)

  const kinematics = useMemo(
    () => solveEngineKinematics(activeConfig, crankAngleRad),
    [activeConfig, crankAngleRad]
  )
  const cyl = kinematics[Math.min(inspectedCyl, kinematics.length - 1)] ?? kinematics[0]
  const masterDeg = Math.round((((crankAngleRad * 180) / Math.PI) % 720 + 720) % 720)
  const redline = activeConfig.targetRedlineRpm
  const rpmRatio = Math.min(1, rpm / Math.max(1000, redline))

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Mechanical Simulation"
        subtitle="Real-time slider-crank 3D prototype synchronized to RPM with fixed 120 Hz kinematic stepping."
        badge={<DemoBadge label="PROCEDURAL 3D PROTOTYPE" />}
        actions={
          <div className="flex items-center gap-2 font-mono text-[11px] text-metal-300">
            <span className="rounded border border-border-subtle bg-bg-elevated px-2.5 py-1">
              Sim Step: <strong className="text-white">{simStepHz} Hz</strong>
            </span>
            <span className="rounded border border-border-subtle bg-bg-elevated px-2.5 py-1">
              Render: <strong className="text-white">{visualFps} FPS</strong>
            </span>
          </div>
        }
      />

      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Main 3D Viewport */}
        <div className="panel-card overflow-hidden xl:col-span-8">
          {/* Viewport Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-elevated px-4 py-2.5">
            <div className="flex flex-wrap items-center gap-1.5">
              <Camera className="mr-1 h-3.5 w-3.5 text-metal-400" />
              {CAMERA_PRESETS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setCameraPreset(p.id)}
                  className={cn(
                    'rounded px-2.5 py-1 text-[11px] font-medium transition-colors',
                    cameraPreset === p.id
                      ? 'bg-redline/20 text-white ring-1 ring-inset ring-redline/50'
                      : 'text-metal-300 hover:bg-bg-panel hover:text-white'
                  )}
                >
                  {p.label}
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={() => setCutawayMode(!cutawayMode)}
              className={cn(
                'inline-flex items-center gap-1.5 rounded border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider',
                cutawayMode
                  ? 'border-redline/50 bg-redline/15 text-redline'
                  : 'border-border-subtle bg-bg-panel text-metal-300'
              )}
            >
              <Eye className="h-3 w-3" />
              {cutawayMode ? 'Cutaway' : 'Solid'}
            </button>
          </div>

          <div className="relative h-[440px] bg-[#090b10] lg:h-[520px]">
            <ProceduralEngineScene
              config={activeConfig}
              cutawayMode={cutawayMode}
              explodedAmount={explodedAmount}
              cameraPreset={cameraPreset}
            />

            {/* Top-left RPM & Playback HUD */}
            <div className="pointer-events-none absolute left-4 top-4 space-y-2">
              <div className="rounded-lg border border-border-subtle bg-bg-base/85 px-3.5 py-2.5 backdrop-blur">
                <div className="flex items-baseline gap-2">
                  <span
                    className={cn(
                      'font-mono text-3xl font-extrabold tabular leading-none',
                      rpmRatio > 0.86 ? 'text-redline' : 'text-white'
                    )}
                  >
                    {formatNumber(Math.round(rpm))}
                  </span>
                  <span className="font-mono text-xs text-metal-400">RPM</span>
                </div>
                <div className="mt-2 h-1.5 w-44 overflow-hidden rounded-full bg-bg-panel">
                  <div
                    className={cn('h-full transition-all duration-75', rpmRatio > 0.86 ? 'bg-redline' : 'bg-metal-200')}
                    style={{ width: `${Math.round(rpmRatio * 100)}%` }}
                  />
                </div>
                <div className="mt-1.5 flex items-center justify-between font-mono text-[10px] text-metal-400">
                  <span>{manualInspect ? 'MANUAL SCRUB' : isRunning ? 'ENGINE RUNNING' : 'STOPPED'}</span>
                  <span className="text-metal-200">
                    {playbackMode === 'slowmo' ? `VISUAL ${slowMoFactor}x` : 'REAL-TIME 1.0x'}
                  </span>
                </div>
              </div>
            </div>

            {/* Bottom Crank Angle HUD */}
            <div className="pointer-events-none absolute bottom-3 left-4 right-4 flex flex-wrap items-center justify-between gap-2">
              <div className="rounded bg-bg-base/80 px-2.5 py-1 font-mono text-[11px] text-metal-200 backdrop-blur">
                Master Crank Angle: <strong className="text-white">{masterDeg}°</strong> / 720°
              </div>
              <div className="rounded bg-bg-base/75 px-2.5 py-1 font-mono text-[10px] text-metal-400 backdrop-blur">
                Simplified kinematics prototype • TODO: CAD mesh lofting &amp; oil/bearing wear physics
              </div>
            </div>
          </div>

          {/* Cylinder-by-Cylinder Live Phase Strip */}
          <div className="border-t border-border-subtle bg-bg-elevated p-4">
            <div className="mb-2 flex items-center justify-between">
              <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-metal-400">
                Synchronized Cylinder Phase Map (Click to inspect)
              </span>
              <span className="font-mono text-[10px] text-metal-400">
                2:1 Cam-to-Crank Ratio Active
              </span>
            </div>
            <div className="grid grid-cols-4 gap-2 sm:grid-cols-6 lg:grid-cols-8">
              {kinematics.map((k, idx) => (
                <button
                  key={k.cylinderNumber}
                  type="button"
                  onClick={() => setInspectedCyl(idx)}
                  className={cn(
                    'rounded-md border p-2 text-left transition-all',
                    PHASE_STYLES[k.phase].color,
                    inspectedCyl === idx && 'ring-1 ring-white'
                  )}
                >
                  <div className="flex items-center justify-between font-mono text-[10px] font-bold">
                    <span>C{k.cylinderNumber}</span>
                    <span>{Math.round(k.pistonNormalized * 100)}%</span>
                  </div>
                  <div className="mt-1 truncate text-[10px] font-semibold uppercase">
                    {k.phase}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Controls Column */}
        <div className="space-y-4 xl:col-span-4">
          {/* Primary Engine Controls */}
          <div className="panel-card space-y-4 p-5">
            <h3 className="flex items-center gap-2 text-sm font-bold text-white">
              <Gauge className="h-4 w-4 text-redline" />
              Engine Controls
            </h3>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={toggleRunning}
                className={cn(
                  'inline-flex items-center justify-center gap-2 rounded-md py-2.5 text-xs font-bold transition-all',
                  isRunning
                    ? 'border border-border-strong bg-bg-elevated text-white hover:border-redline/60'
                    : 'bg-redline text-white shadow-redglow hover:bg-redline-hover'
                )}
              >
                {isRunning ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                {isRunning ? 'Stop Engine' : 'Start Engine'}
              </button>

              <button
                type="button"
                onMouseDown={() => setRevving(true)}
                onMouseUp={() => setRevving(false)}
                onMouseLeave={() => setRevving(false)}
                onTouchStart={() => setRevving(true)}
                onTouchEnd={() => setRevving(false)}
                className="inline-flex items-center justify-center gap-1.5 rounded-md border border-redline/50 bg-redline/15 py-2.5 text-xs font-bold text-redline transition-colors hover:bg-redline/25 active:bg-redline active:text-white"
              >
                <Flame className="h-3.5 w-3.5" />
                Hold Throttle / Rev
              </button>
            </div>

            {/* Target RPM Slider */}
            <div>
              <div className="mb-2 flex items-center justify-between text-xs">
                <span className="font-medium text-metal-200">Target RPM</span>
                <span className="font-mono font-bold tabular text-white">
                  {formatNumber(Math.round(targetRpm))} RPM
                </span>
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
              <div className="mt-2.5 grid grid-cols-4 gap-1.5">
                {[950, 3000, 5500, redline].map((preset) => (
                  <button
                    key={preset}
                    type="button"
                    onClick={() => setTargetRpm(preset)}
                    className="rounded border border-border-subtle bg-bg-elevated py-1 font-mono text-[10px] text-metal-300 hover:border-border-strong hover:text-white"
                  >
                    {preset === 950 ? 'IDLE' : preset === redline ? 'REDLINE' : formatNumber(preset)}
                  </button>
                ))}
              </div>
            </div>

            {/* Real-Time vs Slow-Motion */}
            <div className="border-t border-border-subtle pt-4">
              <div className="mb-2 flex items-center justify-between">
                <span className="flex items-center gap-1.5 text-xs font-semibold text-white">
                  <Timer className="h-3.5 w-3.5 text-metal-300" />
                  Playback Speed
                </span>
                <span className="font-mono text-[10px] text-metal-400">Visual only</span>
              </div>
              <div className="grid grid-cols-2 gap-1.5">
                <button
                  type="button"
                  onClick={() => setPlaybackMode('realtime')}
                  className={cn(
                    'rounded-md border py-2 text-xs font-semibold transition-colors',
                    playbackMode === 'realtime'
                      ? 'border-redline bg-redline/15 text-white'
                      : 'border-border-subtle bg-bg-elevated text-metal-300 hover:text-white'
                  )}
                >
                  Real-Time (1.0x)
                </button>
                <button
                  type="button"
                  onClick={() => setPlaybackMode('slowmo')}
                  className={cn(
                    'rounded-md border py-2 text-xs font-semibold transition-colors',
                    playbackMode === 'slowmo'
                      ? 'border-redline bg-redline/15 text-white'
                      : 'border-border-subtle bg-bg-elevated text-metal-300 hover:text-white'
                  )}
                >
                  Slow Motion
                </button>
              </div>
              {playbackMode === 'slowmo' && (
                <div className="mt-2 grid grid-cols-4 gap-1.5">
                  {SLOWMO_OPTIONS.map((f) => (
                    <button
                      key={f}
                      type="button"
                      onClick={() => setSlowMoFactor(f)}
                      className={cn(
                        'rounded border py-1 font-mono text-[11px] font-semibold',
                        slowMoFactor === f
                          ? 'border-redline bg-redline/20 text-white'
                          : 'border-border-subtle bg-bg-elevated text-metal-300'
                      )}
                    >
                      {f}x
                    </button>
                  ))}
                </div>
              )}
              <p className="mt-2 text-[11px] leading-relaxed text-metal-400">
                Slow motion scales visual playback only — underlying engine RPM ({formatNumber(Math.round(rpm))} RPM) remains truthful and unchanged.
              </p>
            </div>
          </div>

          {/* Manual Cycle Inspection */}
          <div className="panel-card space-y-3 p-5">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Manual Cycle Inspection</h3>
              <button
                type="button"
                onClick={() => setManualInspect(!manualInspect)}
                className={cn(
                  'inline-flex items-center gap-1 rounded border px-2.5 py-1 text-[11px] font-semibold',
                  manualInspect
                    ? 'border-amber-warn/50 bg-amber-warn/15 text-amber-warn'
                    : 'border-border-subtle bg-bg-elevated text-metal-300'
                )}
              >
                {manualInspect ? <Pause className="h-3 w-3" /> : <RotateCcw className="h-3 w-3" />}
                {manualInspect ? 'Inspecting' : 'Pause & Scrub'}
              </button>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="text-metal-300">Crank Rotation (0°–720° 4-Stroke)</span>
                <span className="font-mono font-bold tabular text-white">{masterDeg}°</span>
              </div>
              <input
                type="range"
                min={0}
                max={720}
                step={1}
                value={masterDeg}
                onChange={(e) => setCrankAngleDeg(Number(e.target.value))}
                className="redline-slider metal"
                aria-label="Manual crankshaft angle in degrees"
              />
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="text-metal-300">Exploded View Separation</span>
                <span className="font-mono font-bold tabular text-white">
                  {Math.round(explodedAmount * 100)}%
                </span>
              </div>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={explodedAmount}
                onChange={(e) => setExplodedAmount(Number(e.target.value))}
                className="redline-slider"
                aria-label="Exploded view separation"
              />
            </div>
          </div>

          {/* Selected Cylinder Telemetry */}
          {cyl && (
            <div className="panel-card p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="text-sm font-bold text-white">Cylinder #{cyl.cylinderNumber} Telemetry</h3>
                <span
                  className={cn(
                    'rounded border px-2 py-0.5 font-mono text-[10px] font-bold uppercase',
                    PHASE_STYLES[cyl.phase].color
                  )}
                >
                  {PHASE_STYLES[cyl.phase].label}
                </span>
              </div>
              <p className="mb-3 text-xs text-metal-300">{PHASE_STYLES[cyl.phase].desc}</p>
              <div className="space-y-2 font-mono text-xs">
                <div className="flex justify-between">
                  <span className="text-metal-400">Local Cycle Angle</span>
                  <span className="text-white">{cyl.cycleAngleDeg.toFixed(1)}°</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-metal-400">Piston Position (BDC→TDC)</span>
                  <span className="text-white">{Math.round(cyl.pistonNormalized * 100)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-metal-400">Rod Articulation Angle</span>
                  <span className="text-white">{((cyl.rodAngleRad * 180) / Math.PI).toFixed(1)}°</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-metal-400">Intake Valve Lift</span>
                  <span className="text-sky-400">{Math.round(cyl.intakeValveLift * 100)}%</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-metal-400">Exhaust Valve Lift</span>
                  <span className="text-orange-400">{Math.round(cyl.exhaustValveLift * 100)}%</span>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
