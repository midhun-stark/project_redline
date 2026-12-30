import React, { useState } from 'react'
import { BookOpen, Flame, Gauge, RotateCw, Wind } from 'lucide-react'
import { SectionHeader } from '@/components/ui/Primitives'
import { computeDisplacementCc } from '@/engine/physics'
import { cn, formatNumber } from '@/lib/utils'

type TopicId = 'four-stroke' | 'displacement' | 'bore-stroke' | 'crankshaft' | 'turbocharging'

const TOPICS: { id: TopicId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'four-stroke', label: 'Four-Stroke Cycle', icon: RotateCw },
  { id: 'displacement', label: 'Displacement', icon: Gauge },
  { id: 'bore-stroke', label: 'Bore / Stroke Ratio', icon: BookOpen },
  { id: 'crankshaft', label: 'Crankshaft Geometry', icon: Flame },
  { id: 'turbocharging', label: 'Turbocharging', icon: Wind },
]

export const LearningCentrePage: React.FC = () => {
  const [topic, setTopic] = useState<TopicId>('four-stroke')

  // Interactive states for each explainer
  const [cycleDeg, setCycleDeg] = useState(110)
  const [dispCyl, setDispCyl] = useState(8)
  const [dispBore, setDispBore] = useState(92)
  const [dispStroke, setDispStroke] = useState(75)
  const [bsBore, setBsBore] = useState(94)
  const [bsStroke, setBsStroke] = useState(78)
  const [crankKind, setCrankKind] = useState<'flat-v8' | 'cross-v8' | 'i6' | 'boxer'>('cross-v8')
  const [boostBar, setBoostBar] = useState(1.0)
  const [intercoolerEff, setIntercoolerEff] = useState(75)

  // Four-stroke helper
  const phase =
    cycleDeg < 180
      ? { name: 'Intake', color: '#38bdf8', desc: 'Piston drops from TDC to BDC. Intake valve opens to draw in the air/fuel charge.' }
      : cycleDeg < 360
        ? { name: 'Compression', color: '#f59e0b', desc: 'Both valves seal shut. Piston rises, compressing the charge to peak density before spark.' }
        : cycleDeg < 540
          ? { name: 'Power (Combustion)', color: '#e11d2e', desc: 'Spark ignites the compressed mixture. Expanding gas forces the piston down, creating torque.' }
          : { name: 'Exhaust', color: '#fb923c', desc: 'Exhaust valve opens. Rising piston sweeps spent combustion gases out to the header.' }

  const pistonY = 60 + (1 - (Math.cos((cycleDeg * Math.PI) / 180) * 0.5 + 0.5)) * 90

  const dispCc = computeDisplacementCc(dispCyl, dispBore, dispStroke)
  const bsRatio = bsBore / Math.max(1, bsStroke)
  const airDensityMult = 1 + boostBar * (0.55 + (intercoolerEff / 100) * 0.32)

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Learning Centre"
        subtitle="Concise interactive engineering explainers covering core internal-combustion principles."
      />

      {/* Topic Selector */}
      <div className="flex flex-wrap gap-2">
        {TOPICS.map((t) => {
          const Icon = t.icon
          const active = topic === t.id
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setTopic(t.id)}
              className={cn(
                'inline-flex items-center gap-2 rounded-lg border px-4 py-2.5 text-xs font-semibold transition-all',
                active
                  ? 'border-redline bg-redline/15 text-white'
                  : 'border-border-subtle bg-bg-surface text-metal-300 hover:border-border-strong hover:text-white'
              )}
            >
              <Icon className={cn('h-4 w-4', active ? 'text-redline' : 'text-metal-400')} />
              {t.label}
            </button>
          )
        })}
      </div>

      {/* Topic Content */}
      <div className="panel-card p-6">
        {topic === 'four-stroke' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <h3 className="text-lg font-bold text-white">The Four-Stroke Otto Cycle (720°)</h3>
              <p className="text-sm leading-relaxed text-metal-300">
                A four-stroke engine completes one full power cycle every <strong className="text-white">two crankshaft revolutions (720°)</strong>.
                Because camshafts must open valves once per cycle, they rotate at exactly <strong className="text-white">half crankshaft speed (2:1)</strong>.
              </p>

              <div>
                <div className="mb-2 flex justify-between text-xs">
                  <span className="font-medium text-metal-200">Scrub Cycle Angle</span>
                  <span className="font-mono font-bold text-white">{cycleDeg}° / 720°</span>
                </div>
                <input
                  type="range"
                  min={0}
                  max={720}
                  step={1}
                  value={cycleDeg}
                  onChange={(e) => setCycleDeg(Number(e.target.value))}
                  className="redline-slider"
                />
                <div className="mt-2 grid grid-cols-4 gap-1.5 text-[10px] font-mono">
                  <button type="button" onClick={() => setCycleDeg(90)} className="rounded border border-sky-400/30 bg-sky-400/10 py-1 text-sky-400">Intake</button>
                  <button type="button" onClick={() => setCycleDeg(270)} className="rounded border border-amber-warn/30 bg-amber-warn/10 py-1 text-amber-warn">Compress</button>
                  <button type="button" onClick={() => setCycleDeg(420)} className="rounded border border-redline/40 bg-redline/15 py-1 text-redline">Power</button>
                  <button type="button" onClick={() => setCycleDeg(630)} className="rounded border border-orange-400/30 bg-orange-400/10 py-1 text-orange-400">Exhaust</button>
                </div>
              </div>

              <div className="rounded-lg border border-border-subtle bg-bg-elevated p-4">
                <p className="font-mono text-xs font-bold uppercase" style={{ color: phase.color }}>
                  {phase.name}
                </p>
                <p className="mt-1 text-xs leading-relaxed text-metal-300">{phase.desc}</p>
              </div>
            </div>

            {/* Interactive SVG Cylinder */}
            <div className="flex items-center justify-center rounded-lg border border-border-subtle bg-bg-base p-4 lg:col-span-5">
              <svg viewBox="0 0 220 260" className="h-64 w-56">
                {/* Cylinder wall */}
                <rect x="65" y="45" width="90" height="165" rx="4" fill="#11141c" stroke="#333a4d" strokeWidth="3" />
                {/* Chamber fill */}
                <rect
                  x="68"
                  y="48"
                  width="84"
                  height={Math.max(4, pistonY - 48)}
                  fill={phase.color}
                  opacity={0.22}
                />
                {/* Intake valve */}
                <line x1="90" y1="22" x2="90" y2={cycleDeg < 180 ? 58 : 44} stroke="#38bdf8" strokeWidth="4" />
                <line x1="78" y1={cycleDeg < 180 ? 58 : 44} x2="102" y2={cycleDeg < 180 ? 58 : 44} stroke="#38bdf8" strokeWidth="4" />
                {/* Exhaust valve */}
                <line x1="130" y1="22" x2="130" y2={cycleDeg >= 540 ? 58 : 44} stroke="#fb923c" strokeWidth="4" />
                <line x1="118" y1={cycleDeg >= 540 ? 58 : 44} x2="142" y2={cycleDeg >= 540 ? 58 : 44} stroke="#fb923c" strokeWidth="4" />
                {/* Spark plug */}
                <rect x="106" y="18" width="8" height="28" rx="2" fill="#e11d2e" />
                {cycleDeg >= 355 && cycleDeg <= 405 && (
                  <circle cx="110" cy="52" r="10" fill="#ffd485" opacity={0.85} />
                )}
                {/* Piston crown */}
                <rect x="70" y={pistonY} width="80" height="30" rx="3" fill="#c9cfd9" stroke="#6d7587" strokeWidth="2" />
                <line x1="72" y1={pistonY + 7} x2="148" y2={pistonY + 7} stroke="#1f2430" strokeWidth="2" />
                {/* Rod */}
                <line x1="110" y1={pistonY + 18} x2="110" y2="228" stroke="#9ba3b4" strokeWidth="7" strokeLinecap="round" />
                <circle cx="110" cy="228" r="12" fill="none" stroke="#6d7587" strokeWidth="4" />
                <circle cx="110" cy={pistonY + 18} r="4" fill="#1f2430" />
              </svg>
            </div>
          </div>
        )}

        {topic === 'displacement' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <h3 className="text-lg font-bold text-white">Engine Displacement Calculator</h3>
              <p className="text-sm text-metal-300">
                Total swept volume equals the volume of one cylinder multiplied by the cylinder count:
                <code className="ml-2 rounded bg-bg-elevated px-2 py-0.5 font-mono text-xs text-white">
                  V = (π / 4) × bore² × stroke × cylinders
                </code>
              </p>

              <div className="space-y-4 pt-2">
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-metal-200">Cylinders</span>
                    <span className="font-mono font-bold text-white">{dispCyl}</span>
                  </div>
                  <input type="range" min={3} max={12} step={1} value={dispCyl} onChange={(e) => setDispCyl(Number(e.target.value))} className="redline-slider" />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-metal-200">Bore</span>
                    <span className="font-mono font-bold text-white">{dispBore} mm</span>
                  </div>
                  <input type="range" min={68} max={110} step={1} value={dispBore} onChange={(e) => setDispBore(Number(e.target.value))} className="redline-slider metal" />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-metal-200">Stroke</span>
                    <span className="font-mono font-bold text-white">{dispStroke} mm</span>
                  </div>
                  <input type="range" min={58} max={108} step={1} value={dispStroke} onChange={(e) => setDispStroke(Number(e.target.value))} className="redline-slider metal" />
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center rounded-lg border border-border-subtle bg-bg-elevated p-6 lg:col-span-5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-metal-400">Calculated Swept Volume</p>
              <p className="mt-2 font-mono text-5xl font-extrabold text-redline">{(dispCc / 1000).toFixed(2)} L</p>
              <p className="mt-1 font-mono text-sm text-metal-200">{formatNumber(Math.round(dispCc))} cc</p>
              <p className="mt-3 text-xs text-metal-400">{formatNumber(Math.round(dispCc / dispCyl))} cc per cylinder</p>
            </div>
          </div>
        )}

        {topic === 'bore-stroke' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <h3 className="text-lg font-bold text-white">Bore / Stroke Ratio &amp; Character</h3>
              <p className="text-sm text-metal-300">
                <strong className="text-white">Oversquare</strong> (bore &gt; stroke) reduces piston speed at high RPM and creates room for larger valves — favoring screaming peak power.
                <strong className="ml-1 text-white">Undersquare</strong> (stroke &gt; bore) increases crank leverage for strong midrange torque and compact packaging.
              </p>

              <div className="space-y-4 pt-2">
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-metal-200">Bore</span>
                    <span className="font-mono font-bold text-white">{bsBore} mm</span>
                  </div>
                  <input type="range" min={70} max={108} value={bsBore} onChange={(e) => setBsBore(Number(e.target.value))} className="redline-slider" />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-metal-200">Stroke</span>
                    <span className="font-mono font-bold text-white">{bsStroke} mm</span>
                  </div>
                  <input type="range" min={60} max={105} value={bsStroke} onChange={(e) => setBsStroke(Number(e.target.value))} className="redline-slider metal" />
                </div>
              </div>
            </div>

            <div className="flex flex-col items-center justify-center rounded-lg border border-border-subtle bg-bg-elevated p-6 lg:col-span-5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-metal-400">Ratio (Bore ÷ Stroke)</p>
              <p className="mt-2 font-mono text-4xl font-extrabold text-white">{bsRatio.toFixed(2)}</p>
              <span
                className={cn(
                  'mt-2 rounded px-3 py-1 font-mono text-xs font-bold uppercase',
                  bsRatio > 1.05 ? 'bg-redline/15 text-redline' : bsRatio < 0.95 ? 'bg-amber-warn/15 text-amber-warn' : 'bg-emerald-ok/15 text-emerald-ok'
                )}
              >
                {bsRatio > 1.05 ? 'Oversquare (High-Rev Bias)' : bsRatio < 0.95 ? 'Undersquare (Torque Bias)' : 'Square (Balanced)'}
              </span>
            </div>
          </div>
        )}

        {topic === 'crankshaft' && (
          <div className="space-y-5">
            <h3 className="text-lg font-bold text-white">Crankshaft Throw Geometry</h3>
            <p className="max-w-3xl text-sm text-metal-300">
              Crankpin phase spacing determines both inherent mechanical balance and acoustic firing character.
            </p>
            <div className="flex flex-wrap gap-2">
              {[
                { id: 'cross-v8', label: 'Cross-Plane V8 (90°)' },
                { id: 'flat-v8', label: 'Flat-Plane V8 (180°)' },
                { id: 'i6', label: 'Inline-6 (120°)' },
                { id: 'boxer', label: 'Boxer / Flat (180° opposed)' },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCrankKind(item.id as typeof crankKind)}
                  className={cn(
                    'rounded-md border px-3.5 py-2 text-xs font-semibold',
                    crankKind === item.id ? 'border-redline bg-redline/15 text-white' : 'border-border-subtle bg-bg-elevated text-metal-300'
                  )}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="grid grid-cols-1 gap-5 rounded-lg border border-border-subtle bg-bg-elevated p-5 md:grid-cols-2">
              <div className="flex items-center justify-center">
                <svg viewBox="-100 -100 200 200" className="h-48 w-48">
                  <circle cx="0" cy="0" r="72" fill="none" stroke="#262c3a" strokeWidth="2" strokeDasharray="4 4" />
                  <circle cx="0" cy="0" r="10" fill="#9ba3b4" />
                  {(crankKind === 'cross-v8'
                    ? [0, 90, 180, 270]
                    : crankKind === 'flat-v8'
                      ? [0, 180]
                      : crankKind === 'i6'
                        ? [0, 120, 240]
                        : [0, 180]
                  ).map((deg, idx) => {
                    const rad = (deg * Math.PI) / 180
                    const x = Math.sin(rad) * 72
                    const y = -Math.cos(rad) * 72
                    return (
                      <g key={idx}>
                        <line x1="0" y1="0" x2={x} y2={y} stroke="#dce1eb" strokeWidth="6" strokeLinecap="round" />
                        <circle cx={x} cy={y} r="9" fill="#e11d2e" />
                      </g>
                    )
                  })}
                </svg>
              </div>
              <div className="flex flex-col justify-center space-y-2 text-xs text-metal-300">
                <p className="text-sm font-bold text-white">
                  {crankKind === 'cross-v8'
                    ? '90° Cross-Plane V8'
                    : crankKind === 'flat-v8'
                      ? '180° Flat-Plane V8'
                      : crankKind === 'i6'
                        ? '120° Inline-6'
                        : 'Horizontally Opposed Boxer'}
                </p>
                <p className="leading-relaxed">
                  {crankKind === 'cross-v8'
                    ? 'Four throws spaced 90° apart allow heavy counterweights to cancel primary and secondary shaking forces, producing the classic uneven burble.'
                    : crankKind === 'flat-v8'
                      ? 'Lighter, low-inertia crank with throws in a single 180° plane yields even bank-alternating exhaust scavenging and rapid high-RPM climb.'
                      : crankKind === 'i6'
                        ? 'Mirror-symmetric 120° throw layout gives an inline-6 inherent primary and secondary balance without balance shafts.'
                        : 'Opposed pistons mirror one another outward and inward simultaneously, yielding very low center of gravity and strong primary cancellation.'}
                </p>
              </div>
            </div>
          </div>
        )}

        {topic === 'turbocharging' && (
          <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="space-y-4 lg:col-span-7">
              <h3 className="text-lg font-bold text-white">Turbocharging &amp; Air Density</h3>
              <p className="text-sm text-metal-300">
                A turbocharger harvests exhaust enthalpy to compress intake air, packing more oxygen per cylinder stroke. Intercooling cools the compressed air to recover density and resist knock.
              </p>
              <div className="space-y-4 pt-2">
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-metal-200">Boost Pressure</span>
                    <span className="font-mono font-bold text-redline">{boostBar.toFixed(2)} bar</span>
                  </div>
                  <input type="range" min={0} max={2.2} step={0.05} value={boostBar} onChange={(e) => setBoostBar(Number(e.target.value))} className="redline-slider" />
                </div>
                <div>
                  <div className="mb-1 flex justify-between text-xs">
                    <span className="text-metal-200">Intercooler Thermal Efficiency</span>
                    <span className="font-mono font-bold text-white">{intercoolerEff}%</span>
                  </div>
                  <input type="range" min={35} max={95} step={1} value={intercoolerEff} onChange={(e) => setIntercoolerEff(Number(e.target.value))} className="redline-slider metal" />
                </div>
              </div>
            </div>
            <div className="flex flex-col items-center justify-center rounded-lg border border-border-subtle bg-bg-elevated p-6 lg:col-span-5">
              <p className="font-mono text-[10px] uppercase tracking-wider text-metal-400">Est. Air Density Multiplier</p>
              <p className="mt-2 font-mono text-5xl font-extrabold text-redline">{airDensityMult.toFixed(2)}×</p>
              <p className="mt-2 text-center text-xs text-metal-300">
                Approximate relative cylinder charge mass vs naturally aspirated baseline (simplified educational estimate).
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  )
}
