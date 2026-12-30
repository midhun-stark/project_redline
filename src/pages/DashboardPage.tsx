import React, { useMemo } from 'react'
import { Link } from 'react-router-dom'
import {
  Activity,
  ArrowRight,
  BookOpen,
  CarFront,
  Cpu,
  Flame,
  Gauge,
  Play,
  Square,
  Volume2,
  Warehouse,
  Wrench,
} from 'lucide-react'
import { useRedlineStore } from '@/store/useRedlineStore'
import { estimatePerformance, validateEngineConfig } from '@/engine/physics'
import { ProceduralEngineScene } from '@/components/three/ProceduralEngineScene'
import { DemoBadge, MetricTile } from '@/components/ui/Primitives'
import { formatNumber } from '@/lib/utils'

const MODULES = [
  {
    to: '/engine-lab',
    title: 'Engine Lab',
    desc: 'Quick Build parametric configurator + 11-category Workshop Mode with exploded 3D inspection.',
    icon: Wrench,
    tag: 'BUILD',
  },
  {
    to: '/simulation',
    title: 'Mechanical Sim',
    desc: 'Synchronized slider-crank 3D assembly, real-time vs slow-motion playback, 0–720° inspection.',
    icon: Cpu,
    tag: '3D KINEMATICS',
  },
  {
    to: '/sound-studio',
    title: 'Sound Studio',
    desc: 'Procedural Web Audio synthesizer with 6 harmonic engine profiles & live FFT spectrum.',
    icon: Volume2,
    tag: 'WEB AUDIO',
  },
  {
    to: '/performance-lab',
    title: 'Performance Lab',
    desc: 'Formula-based torque & horsepower dyno curves, build comparisons, and diagnostics.',
    icon: Activity,
    tag: 'ESTIMATES',
  },
  {
    to: '/drive-sim',
    title: 'Drive Simulator',
    desc: 'Interactive 3D test track prototype driven by your active engine curve and gears.',
    icon: CarFront,
    tag: 'PROTOTYPE',
  },
  {
    to: '/garage',
    title: 'Virtual Garage',
    desc: 'Manage saved custom & demo builds with detail inspection, duplicate, export, and delete.',
    icon: Warehouse,
    tag: 'STORAGE',
  },
  {
    to: '/learn',
    title: 'Learning Centre',
    desc: 'Interactive visual explainers for 4-stroke cycles, displacement, crank geometry & boost.',
    icon: BookOpen,
    tag: 'REFERENCE',
  },
]

export const DashboardPage: React.FC = () => {
  const activeConfig = useRedlineStore((s) => s.activeConfig)
  const savedBuilds = useRedlineStore((s) => s.savedBuilds)
  const isRunning = useRedlineStore((s) => s.isRunning)
  const rpm = useRedlineStore((s) => s.rpm)
  const toggleRunning = useRedlineStore((s) => s.toggleRunning)
  const setRevving = useRedlineStore((s) => s.setRevving)
  const loadBuildAsActive = useRedlineStore((s) => s.loadBuildAsActive)

  const perf = useMemo(() => estimatePerformance(activeConfig), [activeConfig])
  const issues = useMemo(() => validateEngineConfig(activeConfig), [activeConfig])
  const warnCount = issues.filter((i) => i.severity !== 'info').length

  return (
    <div className="space-y-6">
      {/* Cinematic Engine Hero */}
      <section className="relative overflow-hidden rounded-xl border border-border-subtle bg-bg-surface shadow-panel">
        <div className="grid grid-cols-1 lg:grid-cols-12">
          {/* Left Identity & Actions */}
          <div className="relative z-10 flex flex-col justify-between p-6 lg:col-span-5 lg:p-8">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded bg-redline/15 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-widest text-redline ring-1 ring-inset ring-redline/35">
                  <span className="h-1.5 w-1.5 rounded-full bg-redline" />
                  PROJECT REDLINE
                </span>
                <DemoBadge label="INITIAL PROTOTYPE" />
              </div>

              <h1 className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl">
                Precision Engine
                <br />
                <span className="text-metal-300">Simulation &amp; Lab</span>
              </h1>
              <p className="mt-3 max-w-md text-sm leading-relaxed text-metal-300">
                Configure internal-combustion architectures, inspect synchronized procedural 3D
                kinematics, synthesize responsive acoustics, estimate dyno curves, and test-drive
                builds on a live track prototype.
              </p>

              {/* Active Build Strip */}
              <div className="mt-5 rounded-lg border border-border-subtle bg-bg-elevated/90 p-3.5">
                <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-metal-400">
                  <span>Active Powertrain</span>
                  <span className="font-mono text-metal-200">{perf.architectureLabel}</span>
                </div>
                <p className="mt-1 truncate text-sm font-semibold text-white">{activeConfig.name}</p>
                <div className="mt-2.5 grid grid-cols-3 gap-2 font-mono text-xs">
                  <div>
                    <p className="text-[10px] text-metal-400">Est. Peak</p>
                    <p className="font-semibold text-white">{perf.peakHorsepower} hp</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-metal-400">Displacement</p>
                    <p className="font-semibold text-white">{perf.displacementLiters.toFixed(2)} L</p>
                  </div>
                  <div>
                    <p className="text-[10px] text-metal-400">Redline</p>
                    <p className="font-semibold text-redline">{formatNumber(perf.effectiveRedlineRpm)}</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-2.5">
              <Link
                to="/engine-lab"
                className="inline-flex items-center gap-2 rounded-md bg-redline px-4 py-2.5 text-xs font-semibold text-white shadow-redglow transition-colors hover:bg-redline-hover"
              >
                <Wrench className="h-3.5 w-3.5" />
                Open Engine Lab
              </Link>
              <Link
                to="/simulation"
                className="inline-flex items-center gap-2 rounded-md border border-border-strong bg-bg-elevated px-4 py-2.5 text-xs font-semibold text-metal-100 transition-colors hover:border-metal-300 hover:text-white"
              >
                <Cpu className="h-3.5 w-3.5" />
                3D Simulation
              </Link>
              <button
                type="button"
                onClick={toggleRunning}
                className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-bg-base px-3 py-2.5 text-xs font-medium text-metal-200 transition-colors hover:border-border-strong hover:text-white"
              >
                {isRunning ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
                {isRunning ? 'Stop' : 'Start'}
              </button>
              <button
                type="button"
                onMouseDown={() => setRevving(true)}
                onMouseUp={() => setRevving(false)}
                onMouseLeave={() => setRevving(false)}
                onTouchStart={() => setRevving(true)}
                onTouchEnd={() => setRevving(false)}
                className="inline-flex items-center gap-1.5 rounded-md border border-redline/40 bg-redline/10 px-3 py-2.5 text-xs font-semibold text-redline transition-colors hover:bg-redline/20 active:bg-redline active:text-white"
                title="Hold to rev engine"
              >
                <Flame className="h-3.5 w-3.5" />
                Hold Rev
              </button>
            </div>
          </div>

          {/* Right Live Interactive 3D Hero */}
          <div className="relative h-[340px] border-t border-border-subtle bg-[#090b10] lg:col-span-7 lg:h-[440px] lg:border-l lg:border-t-0">
            <ProceduralEngineScene
              config={activeConfig}
              cutawayMode={true}
              explodedAmount={0}
              cameraPreset="iso"
              autoOrbit={true}
            />

            {/* Floating HUD Telemetry Overlay */}
            <div className="pointer-events-none absolute left-4 top-4 flex items-center gap-2 rounded-md border border-border-subtle bg-bg-base/80 px-3 py-1.5 backdrop-blur">
              <Gauge className="h-3.5 w-3.5 text-redline" />
              <span className="font-mono text-xs font-bold tabular text-white">
                {formatNumber(Math.round(rpm))} RPM
              </span>
              <span className="font-mono text-[10px] uppercase text-metal-400">Live 3D Rig</span>
            </div>
            <div className="pointer-events-none absolute bottom-3 right-4 rounded bg-bg-base/75 px-2.5 py-1 font-mono text-[10px] text-metal-400 backdrop-blur">
              Drag to orbit • Scroll to zoom • Procedural kinematic prototype
            </div>
          </div>
        </div>
      </section>

      {/* Core Live Metrics Row */}
      <section className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <MetricTile
          label="Estimated Peak Power"
          value={perf.peakHorsepower}
          unit="hp"
          sub={`@ ${formatNumber(perf.peakHorsepowerRpm)} RPM (demo formula)`}
          accent="red"
        />
        <MetricTile
          label="Estimated Peak Torque"
          value={perf.peakTorqueNm}
          unit="Nm"
          sub={`${perf.peakTorqueLbFt} lb-ft @ ${formatNumber(perf.peakTorqueRpm)} RPM`}
        />
        <MetricTile
          label="Power / Weight"
          value={perf.powerToWeightHpPerTon}
          unit="hp/t"
          sub={`Est. dry engine mass ${perf.estimatedWeightKg} kg`}
        />
        <MetricTile
          label="Configuration Checks"
          value={warnCount === 0 ? 'CLEAR' : `${warnCount} WARN`}
          sub={warnCount === 0 ? 'No compatibility flags' : 'Review warnings in Engine Lab'}
          accent={warnCount === 0 ? 'emerald' : 'amber'}
        />
      </section>

      {/* Recent Builds + Quick Module Navigation */}
      <section className="grid grid-cols-1 gap-6 xl:grid-cols-12">
        {/* Recent Builds */}
        <div className="panel-card p-5 xl:col-span-5">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-white">Recent Builds</h2>
              <p className="text-xs text-metal-400">Saved in Virtual Garage (local persistence)</p>
            </div>
            <Link
              to="/garage"
              className="inline-flex items-center gap-1 text-xs font-medium text-redline hover:underline"
            >
              View all <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="space-y-2.5">
            {savedBuilds.slice(0, 4).map((b) => (
              <div
                key={b.id}
                className="group flex items-center justify-between gap-3 rounded-lg border border-border-subtle bg-bg-elevated p-3 transition-colors hover:border-border-strong"
              >
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-xs font-semibold text-white">{b.config.name}</p>
                    {b.isDemo && (
                      <span className="shrink-0 rounded bg-amber-warn/15 px-1.5 py-0.5 font-mono text-[9px] font-semibold text-amber-warn">
                        DEMO
                      </span>
                    )}
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-metal-400">
                    {b.summary.displacementLiters.toFixed(2)}L • {b.summary.peakHp} hp • {b.summary.peakTorqueNm} Nm
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => loadBuildAsActive(b)}
                  className="shrink-0 rounded-md border border-border-strong bg-bg-panel px-2.5 py-1.5 text-[11px] font-semibold text-metal-100 transition-colors hover:border-redline/60 hover:bg-redline/15 hover:text-white"
                >
                  Load
                </button>
              </div>
            ))}
          </div>
        </div>

        {/* Platform Modules */}
        <div className="panel-card p-5 xl:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div>
              <h2 className="text-sm font-bold text-white">Engineering Modules</h2>
              <p className="text-xs text-metal-400">All modules share the synchronized engine state</p>
            </div>
          </div>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {MODULES.map((mod) => {
              const Icon = mod.icon
              return (
                <Link
                  key={mod.to}
                  to={mod.to}
                  className="group flex flex-col justify-between rounded-lg border border-border-subtle bg-bg-elevated p-4 transition-all hover:border-redline/45 hover:bg-bg-panel"
                >
                  <div>
                    <div className="flex items-center justify-between">
                      <div className="flex h-8 w-8 items-center justify-center rounded-md bg-bg-base text-metal-200 ring-1 ring-border-subtle transition-colors group-hover:text-redline group-hover:ring-redline/40">
                        <Icon className="h-4 w-4" />
                      </div>
                      <span className="font-mono text-[9px] font-semibold uppercase tracking-widest text-metal-400">
                        {mod.tag}
                      </span>
                    </div>
                    <h3 className="mt-3 text-sm font-bold text-white">{mod.title}</h3>
                    <p className="mt-1 text-xs leading-relaxed text-metal-300">{mod.desc}</p>
                  </div>
                  <div className="mt-3 inline-flex items-center gap-1 text-[11px] font-semibold text-metal-400 transition-colors group-hover:text-redline">
                    Open module <ArrowRight className="h-3 w-3" />
                  </div>
                </Link>
              )
            })}
          </div>
        </div>
      </section>
    </div>
  )
}
