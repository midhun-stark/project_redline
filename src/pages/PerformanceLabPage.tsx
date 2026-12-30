import React, { useMemo, useState } from 'react'
import {
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { Activity, ChevronDown, ChevronUp, Gauge, Play, Square } from 'lucide-react'
import { useRedlineStore } from '@/store/useRedlineStore'
import { estimatePerformance, validateEngineConfig } from '@/engine/physics'
import { DemoBadge, IssueBadgeRow, MetricTile, SectionHeader } from '@/components/ui/Primitives'
import { cn, formatNumber } from '@/lib/utils'

export const PerformanceLabPage: React.FC = () => {
  const activeConfig = useRedlineStore((s) => s.activeConfig)
  const savedBuilds = useRedlineStore((s) => s.savedBuilds)
  const rpm = useRedlineStore((s) => s.rpm)
  const isDynoPulling = useRedlineStore((s) => s.isDynoPulling)
  const startDynoPull = useRedlineStore((s) => s.startDynoPull)
  const stopDynoPull = useRedlineStore((s) => s.stopDynoPull)

  const [compareBuildId, setCompareBuildId] = useState<string>('')
  const [unitMode, setUnitMode] = useState<'metric' | 'imperial'>('metric')
  const [showAssumptions, setShowAssumptions] = useState(true)

  const perf = useMemo(() => estimatePerformance(activeConfig), [activeConfig])
  const issues = useMemo(() => validateEngineConfig(activeConfig), [activeConfig])

  const compareBuild = savedBuilds.find((b) => b.id === compareBuildId) ?? null
  const comparePerf = useMemo(
    () => (compareBuild ? estimatePerformance(compareBuild.config) : null),
    [compareBuild]
  )

  const chartData = useMemo(() => {
    const compareMap = new Map(comparePerf?.curve.map((pt) => [pt.rpm, pt]) ?? [])
    return perf.curve.map((pt) => {
      const cpt = compareMap.get(pt.rpm)
      return {
        rpm: pt.rpm,
        hp: unitMode === 'metric' ? pt.horsepower : pt.horsepower,
        kw: pt.powerKw,
        torque: unitMode === 'metric' ? pt.torqueNm : pt.torqueLbFt,
        cmpHp: cpt ? cpt.horsepower : undefined,
        cmpTorque: cpt ? (unitMode === 'metric' ? cpt.torqueNm : cpt.torqueLbFt) : undefined,
        boostBar: pt.boostBar,
        ve: pt.vePercent,
      }
    })
  }, [perf, comparePerf, unitMode])

  const torqueUnit = unitMode === 'metric' ? 'Nm' : 'lb-ft'
  const currentRpmSnapped = Math.round(rpm / 250) * 250

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Performance Lab"
        subtitle="Deterministic formula-based dyno curve estimates, build comparison, and mechanical diagnostics."
        badge={<DemoBadge label="DEMO SIMULATION — NOT MEASURED DATA" />}
        actions={
          <>
            <div className="flex rounded-md border border-border-subtle bg-bg-elevated p-0.5 text-[11px] font-semibold">
              <button
                type="button"
                onClick={() => setUnitMode('metric')}
                className={cn(
                  'rounded px-2.5 py-1',
                  unitMode === 'metric' ? 'bg-bg-panel text-white' : 'text-metal-400 hover:text-white'
                )}
              >
                HP / Nm
              </button>
              <button
                type="button"
                onClick={() => setUnitMode('imperial')}
                className={cn(
                  'rounded px-2.5 py-1',
                  unitMode === 'imperial' ? 'bg-bg-panel text-white' : 'text-metal-400 hover:text-white'
                )}
              >
                HP / lb-ft
              </button>
            </div>
            <button
              type="button"
              onClick={() => (isDynoPulling ? stopDynoPull() : startDynoPull())}
              className="inline-flex items-center gap-1.5 rounded-md bg-redline px-4 py-2 text-xs font-semibold text-white shadow-redglow hover:bg-redline-hover"
            >
              {isDynoPulling ? <Square className="h-3.5 w-3.5 fill-current" /> : <Play className="h-3.5 w-3.5 fill-current" />}
              {isDynoPulling ? 'Stop Dyno Pull' : 'Run Dyno Pull'}
            </button>
          </>
        }
      />

      {/* Top Metrics */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-5">
        <MetricTile
          label="Peak Power (Est.)"
          value={perf.peakHorsepower}
          unit="hp"
          sub={`@ ${formatNumber(perf.peakHorsepowerRpm)} RPM`}
          accent="red"
        />
        <MetricTile
          label="Peak Torque (Est.)"
          value={unitMode === 'metric' ? perf.peakTorqueNm : perf.peakTorqueLbFt}
          unit={torqueUnit}
          sub={`@ ${formatNumber(perf.peakTorqueRpm)} RPM`}
        />
        <MetricTile
          label="Specific Output"
          value={perf.specificOutputHpPerL}
          unit="hp/L"
          sub={`${perf.displacementLiters.toFixed(2)} L ${perf.characterType}`}
        />
        <MetricTile
          label="Est. BMEP"
          value={perf.estimatedBmepBar}
          unit="bar"
          sub="Formula brake mean eff. pressure"
        />
        <MetricTile
          label="Thermal Margin"
          value={perf.thermalIndex}
          unit="/100"
          sub={`Piston spd ${perf.meanPistonSpeedAtRedlineMs} m/s`}
          accent={perf.thermalIndex >= 65 ? 'emerald' : 'amber'}
        />
      </div>

      {/* Main Dyno Chart */}
      <div className="panel-card p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
          <div>
            <h3 className="flex items-center gap-2 text-sm font-bold text-white">
              <Activity className="h-4 w-4 text-redline" />
              Estimated Power &amp; Torque Curve
            </h3>
            <p className="text-xs text-metal-400">
              Active build: <strong className="text-metal-200">{activeConfig.name}</strong> ({perf.architectureLabel})
              {isDynoPulling && (
                <span className="ml-2 font-mono text-redline">• PULLING @ {formatNumber(Math.round(rpm))} RPM</span>
              )}
            </p>
          </div>

          {/* Compare Build Selector */}
          <div className="flex items-center gap-2">
            <label htmlFor="compare-select" className="font-mono text-[10px] uppercase tracking-wider text-metal-400">
              Compare vs
            </label>
            <select
              id="compare-select"
              value={compareBuildId}
              onChange={(e) => setCompareBuildId(e.target.value)}
              className="rounded-md border border-border-subtle bg-bg-elevated px-3 py-1.5 text-xs text-white outline-none focus:border-redline"
            >
              <option value="">None (Active only)</option>
              {savedBuilds.map((b) => (
                <option key={b.id} value={b.id}>
                  {b.config.name} ({b.summary.peakHp} hp)
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="h-[380px] w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 10, right: 20, left: 4, bottom: 8 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="#1f2430" />
              <XAxis
                dataKey="rpm"
                stroke="#6d7587"
                tick={{ fill: '#9ba3b4', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                tickFormatter={(v) => `${v}`}
              />
              <YAxis
                yAxisId="left"
                stroke="#6d7587"
                tick={{ fill: '#e11d2e', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                label={{ value: 'HP', angle: -90, position: 'insideLeft', fill: '#e11d2e', fontSize: 11 }}
              />
              <YAxis
                yAxisId="right"
                orientation="right"
                stroke="#6d7587"
                tick={{ fill: '#c9cfd9', fontSize: 11, fontFamily: 'JetBrains Mono' }}
                label={{ value: torqueUnit, angle: 90, position: 'insideRight', fill: '#c9cfd9', fontSize: 11 }}
              />
              <Tooltip
                contentStyle={{
                  backgroundColor: '#11141c',
                  border: '1px solid #333a4d',
                  borderRadius: '8px',
                  fontFamily: 'JetBrains Mono',
                  fontSize: '12px',
                  color: '#edf0f5',
                }}
                labelFormatter={(l) => `${l} RPM (est.)`}
              />
              <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />

              <ReferenceLine
                x={perf.effectiveRedlineRpm}
                yAxisId="left"
                stroke="#e11d2e"
                strokeDasharray="4 4"
                label={{ value: 'Redline', position: 'top', fill: '#e11d2e', fontSize: 10 }}
              />
              {currentRpmSnapped >= 1000 && (
                <ReferenceLine
                  x={currentRpmSnapped}
                  yAxisId="left"
                  stroke="#10b981"
                  strokeWidth={1.5}
                />
              )}

              <Line
                yAxisId="left"
                type="monotone"
                dataKey="hp"
                name="Active Power (hp)"
                stroke="#e11d2e"
                strokeWidth={2.6}
                dot={false}
                activeDot={{ r: 5 }}
              />
              <Line
                yAxisId="right"
                type="monotone"
                dataKey="torque"
                name={`Active Torque (${torqueUnit})`}
                stroke="#dce1eb"
                strokeWidth={2.4}
                dot={false}
                activeDot={{ r: 5 }}
              />
              {comparePerf && (
                <>
                  <Line
                    yAxisId="left"
                    type="monotone"
                    dataKey="cmpHp"
                    name={`Cmp Power (hp)`}
                    stroke="#f59e0b"
                    strokeWidth={1.8}
                    strokeDasharray="5 4"
                    dot={false}
                  />
                  <Line
                    yAxisId="right"
                    type="monotone"
                    dataKey="cmpTorque"
                    name={`Cmp Torque (${torqueUnit})`}
                    stroke="#60a5fa"
                    strokeWidth={1.8}
                    strokeDasharray="5 4"
                    dot={false}
                  />
                </>
              )}
            </LineChart>
          </ResponsiveContainer>
        </div>

        {/* Comparison Delta Bar */}
        {comparePerf && compareBuild && (
          <div className="mt-4 grid grid-cols-2 gap-3 rounded-lg border border-border-subtle bg-bg-elevated p-3.5 sm:grid-cols-4">
            <div>
              <p className="font-mono text-[10px] uppercase text-metal-400">Power Delta</p>
              <p
                className={cn(
                  'font-mono text-sm font-bold',
                  perf.peakHorsepower >= comparePerf.peakHorsepower ? 'text-emerald-ok' : 'text-redline'
                )}
              >
                {perf.peakHorsepower >= comparePerf.peakHorsepower ? '+' : ''}
                {perf.peakHorsepower - comparePerf.peakHorsepower} hp
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-metal-400">Torque Delta</p>
              <p
                className={cn(
                  'font-mono text-sm font-bold',
                  perf.peakTorqueNm >= comparePerf.peakTorqueNm ? 'text-emerald-ok' : 'text-redline'
                )}
              >
                {perf.peakTorqueNm >= comparePerf.peakTorqueNm ? '+' : ''}
                {perf.peakTorqueNm - comparePerf.peakTorqueNm} Nm
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-metal-400">Weight Delta</p>
              <p
                className={cn(
                  'font-mono text-sm font-bold',
                  perf.estimatedWeightKg <= comparePerf.estimatedWeightKg ? 'text-emerald-ok' : 'text-amber-warn'
                )}
              >
                {perf.estimatedWeightKg >= comparePerf.estimatedWeightKg ? '+' : ''}
                {perf.estimatedWeightKg - comparePerf.estimatedWeightKg} kg
              </p>
            </div>
            <div>
              <p className="font-mono text-[10px] uppercase text-metal-400">Redline Delta</p>
              <p className="font-mono text-sm font-bold text-white">
                {perf.effectiveRedlineRpm >= comparePerf.effectiveRedlineRpm ? '+' : ''}
                {perf.effectiveRedlineRpm - comparePerf.effectiveRedlineRpm} RPM
              </p>
            </div>
          </div>
        )}
      </div>

      {/* Diagnostics + Formula Assumptions */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        <div className="panel-card p-5 xl:col-span-7">
          <h3 className="mb-3 flex items-center gap-2 text-sm font-bold text-white">
            <Gauge className="h-4 w-4 text-redline" />
            Engineering Diagnostics
          </h3>
          <div className="space-y-2">
            {issues.length === 0 ? (
              <p className="rounded-md border border-emerald-ok/30 bg-emerald-ok/10 p-3 text-xs text-emerald-ok">
                No heuristic risks flagged at current bore/stroke, boost, compression, and redline settings.
              </p>
            ) : (
              issues.map((iss) => (
                <IssueBadgeRow
                  key={iss.id}
                  severity={iss.severity}
                  code={iss.code}
                  title={iss.title}
                  detail={iss.detail}
                />
              ))
            )}
          </div>
        </div>

        <div className="panel-card p-5 xl:col-span-5">
          <button
            type="button"
            onClick={() => setShowAssumptions(!showAssumptions)}
            className="flex w-full items-center justify-between text-left"
          >
            <h3 className="text-sm font-bold text-white">Model Assumptions &amp; Scope</h3>
            {showAssumptions ? <ChevronUp className="h-4 w-4 text-metal-400" /> : <ChevronDown className="h-4 w-4 text-metal-400" />}
          </button>
          {showAssumptions && (
            <ul className="mt-3 space-y-2 text-xs leading-relaxed text-metal-300">
              {perf.assumptions.map((a) => (
                <li key={a} className="flex items-start gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-redline" />
                  <span>{a}</span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  )
}
