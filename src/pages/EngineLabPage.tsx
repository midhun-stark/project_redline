import React, { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import {
  CheckCircle2,
  Cpu,
  Layers,
  Save,
  Sliders,
  Sparkles,
  Wrench,
} from 'lucide-react'
import { useRedlineStore } from '@/store/useRedlineStore'
import {
  AspirationType,
  BlockMaterial,
  CrankshaftType,
  CylinderCount,
  EngineLayout,
} from '@/types/engine'
import {
  getComponentsByCategory,
  getDefaultWorkshopParts,
  WORKSHOP_CATEGORIES,
} from '@/data/catalog'
import { estimatePerformance, validateEngineConfig } from '@/engine/physics'
import { ProceduralEngineScene } from '@/components/three/ProceduralEngineScene'
import { DemoBadge, IssueBadgeRow, MetricTile, SectionHeader } from '@/components/ui/Primitives'
import { cn, formatNumber } from '@/lib/utils'

const CYLINDER_OPTIONS: CylinderCount[] = [4, 6, 8, 10, 12]
const LAYOUT_OPTIONS: { id: EngineLayout; label: string; desc: string }[] = [
  { id: 'inline', label: 'Inline', desc: '0° single bank' },
  { id: 'v', label: 'V-Engine', desc: '60°–90° two banks' },
  { id: 'flat', label: 'Flat / Boxer', desc: '180° opposed' },
]
const ASPIRATION_OPTIONS: { id: AspirationType; label: string }[] = [
  { id: 'na', label: 'Naturally Aspirated' },
  { id: 'turbo', label: 'Turbocharged' },
  { id: 'supercharged', label: 'Supercharged' },
]
const MATERIAL_OPTIONS: { id: BlockMaterial; label: string; desc: string }[] = [
  { id: 'cast-iron', label: 'Cast Iron', desc: 'Rigid, heavy' },
  { id: 'aluminum', label: 'Aluminum Alloy', desc: 'Light, street-spec' },
  { id: 'cgi', label: 'CGI Alloy', desc: 'High fatigue strength' },
  { id: 'billet-aluminum', label: 'Billet Aluminum', desc: 'CNC motorsport' },
]
const CRANK_OPTIONS: { id: CrankshaftType; label: string; desc: string }[] = [
  { id: 'cross-plane', label: 'Cross-Plane', desc: 'Smooth torque rumble' },
  { id: 'flat-plane', label: 'Flat-Plane', desc: 'High-RPM response' },
  { id: 'counterweighted-forged', label: 'Counterweighted Forged', desc: 'Boost-ready strength' },
  { id: 'billet-knife-edged', label: 'Billet Knife-Edged', desc: 'Lowest inertia' },
]

export const EngineLabPage: React.FC = () => {
  const [mode, setMode] = useState<'quick' | 'workshop'>('quick')
  const activeConfig = useRedlineStore((s) => s.activeConfig)
  const updateConfig = useRedlineStore((s) => s.updateConfig)
  const setWorkshopPart = useRedlineStore((s) => s.setWorkshopPart)
  const saveActiveBuild = useRedlineStore((s) => s.saveActiveBuild)
  const selectedCategory = useRedlineStore((s) => s.selectedCategory)
  const setSelectedCategory = useRedlineStore((s) => s.setSelectedCategory)
  const highlightedCategory = useRedlineStore((s) => s.highlightedCategory)
  const setHighlightedCategory = useRedlineStore((s) => s.setHighlightedCategory)
  const explodedAmount = useRedlineStore((s) => s.explodedAmount)
  const setExplodedAmount = useRedlineStore((s) => s.setExplodedAmount)
  const cutawayMode = useRedlineStore((s) => s.cutawayMode)
  const setCutawayMode = useRedlineStore((s) => s.setCutawayMode)
  const pushToast = useRedlineStore((s) => s.pushToast)

  const perf = useMemo(() => estimatePerformance(activeConfig), [activeConfig])
  const issues = useMemo(() => validateEngineConfig(activeConfig), [activeConfig])
  const categoryOptions = useMemo(() => getComponentsByCategory(selectedCategory), [selectedCategory])

  const installedCount = WORKSHOP_CATEGORIES.filter((c) => Boolean(activeConfig.workshopParts[c.id])).length
  const assemblyPct = Math.round((installedCount / WORKSHOP_CATEGORIES.length) * 100)

  const handleSave = async (asNew = false) => {
    await saveActiveBuild(asNew)
  }

  const handleAutoCompleteWorkshop = () => {
    const defaults = getDefaultWorkshopParts(activeConfig.aspiration)
    updateConfig({
      workshopParts: { ...defaults, ...activeConfig.workshopParts },
    })
    pushToast('Completed missing workshop slots with compatible baseline parts', 'info')
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Engine Lab"
        subtitle="Configure architecture in Quick Build or assemble individual subsystems in Workshop Mode."
        badge={<DemoBadge label="FORMULA ESTIMATES" />}
        actions={
          <>
            <button
              type="button"
              onClick={() => handleSave(true)}
              className="inline-flex items-center gap-1.5 rounded-md border border-border-strong bg-bg-elevated px-3 py-2 text-xs font-semibold text-metal-100 hover:border-metal-300 hover:text-white"
            >
              <Sparkles className="h-3.5 w-3.5" />
              Save as New
            </button>
            <button
              type="button"
              onClick={() => handleSave(false)}
              className="inline-flex items-center gap-1.5 rounded-md bg-redline px-3.5 py-2 text-xs font-semibold text-white shadow-redglow hover:bg-redline-hover"
            >
              <Save className="h-3.5 w-3.5" />
              Save Build
            </button>
            <Link
              to="/simulation"
              className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-bg-surface px-3 py-2 text-xs font-medium text-metal-200 hover:border-border-strong hover:text-white"
            >
              <Cpu className="h-3.5 w-3.5" />
              Simulate
            </Link>
          </>
        }
      />

      {/* Mode Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border-subtle bg-bg-surface p-2">
        <div className="flex gap-1.5">
          <button
            type="button"
            onClick={() => {
              setMode('quick')
              setHighlightedCategory(null)
            }}
            className={cn(
              'inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-all',
              mode === 'quick'
                ? 'bg-redline text-white shadow-redglow'
                : 'text-metal-300 hover:bg-bg-elevated hover:text-white'
            )}
          >
            <Sliders className="h-3.5 w-3.5" />
            Quick Build
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('workshop')
              setHighlightedCategory(selectedCategory)
            }}
            className={cn(
              'inline-flex items-center gap-2 rounded-md px-4 py-2 text-xs font-semibold transition-all',
              mode === 'workshop'
                ? 'bg-redline text-white shadow-redglow'
                : 'text-metal-300 hover:bg-bg-elevated hover:text-white'
            )}
          >
            <Wrench className="h-3.5 w-3.5" />
            Workshop Mode
            <span className="rounded bg-black/25 px-1.5 py-0.5 font-mono text-[10px]">
              {installedCount}/{WORKSHOP_CATEGORIES.length}
            </span>
          </button>
        </div>

        {/* Build Name Input */}
        <div className="flex flex-1 items-center justify-end gap-2">
          <label htmlFor="build-name" className="hidden font-mono text-[10px] uppercase tracking-wider text-metal-400 sm:inline">
            Build Name
          </label>
          <input
            id="build-name"
            type="text"
            value={activeConfig.name}
            onChange={(e) => updateConfig({ name: e.target.value })}
            className="w-full max-w-xs rounded-md border border-border-subtle bg-bg-elevated px-3 py-1.5 text-xs font-medium text-white outline-none focus:border-redline"
            placeholder="Name your engine build"
          />
        </div>
      </div>

      {/* Main Content Split */}
      <div className="grid grid-cols-1 gap-5 xl:grid-cols-12">
        {/* Left Controls */}
        <div className="space-y-5 xl:col-span-7">
          {mode === 'quick' ? (
            <>
              {/* Architecture Card */}
              <div className="panel-card space-y-5 p-5">
                <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
                  {/* Cylinder Count */}
                  <div>
                    <label className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-wider text-metal-400">
                      Cylinder Count
                    </label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {CYLINDER_OPTIONS.map((c) => (
                        <button
                          key={c}
                          type="button"
                          onClick={() => updateConfig({ cylinders: c })}
                          className={cn(
                            'rounded-md border py-2.5 font-mono text-sm font-bold transition-colors',
                            activeConfig.cylinders === c
                              ? 'border-redline bg-redline/15 text-white'
                              : 'border-border-subtle bg-bg-elevated text-metal-300 hover:border-border-strong hover:text-white'
                          )}
                        >
                          {c}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* Layout */}
                  <div>
                    <label className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-wider text-metal-400">
                      Engine Layout
                    </label>
                    <div className="grid grid-cols-3 gap-1.5">
                      {LAYOUT_OPTIONS.map((l) => (
                        <button
                          key={l.id}
                          type="button"
                          onClick={() => updateConfig({ layout: l.id })}
                          className={cn(
                            'rounded-md border px-2 py-2 text-center transition-colors',
                            activeConfig.layout === l.id
                              ? 'border-redline bg-redline/15 text-white'
                              : 'border-border-subtle bg-bg-elevated text-metal-300 hover:border-border-strong hover:text-white'
                          )}
                        >
                          <div className="text-xs font-semibold">{l.label}</div>
                          <div className="text-[10px] text-metal-400">{l.desc}</div>
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {/* Aspiration */}
                <div>
                  <label className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-wider text-metal-400">
                    Aspiration System
                  </label>
                  <div className="grid grid-cols-3 gap-2">
                    {ASPIRATION_OPTIONS.map((a) => (
                      <button
                        key={a.id}
                        type="button"
                        onClick={() => updateConfig({ aspiration: a.id })}
                        className={cn(
                          'rounded-md border py-2.5 text-xs font-semibold transition-colors',
                          activeConfig.aspiration === a.id
                            ? 'border-redline bg-redline/15 text-white'
                            : 'border-border-subtle bg-bg-elevated text-metal-300 hover:border-border-strong hover:text-white'
                        )}
                      >
                        {a.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Bore / Stroke / CR / Boost / Redline sliders */}
                <div className="grid grid-cols-1 gap-5 border-t border-border-subtle pt-5 md:grid-cols-2">
                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-medium text-metal-200">Cylinder Bore</span>
                      <span className="font-mono font-bold tabular text-white">
                        {activeConfig.boreMm.toFixed(1)} mm
                      </span>
                    </div>
                    <input
                      type="range"
                      min={68}
                      max={110}
                      step={0.5}
                      value={activeConfig.boreMm}
                      onChange={(e) => updateConfig({ boreMm: Number(e.target.value) })}
                      className="redline-slider"
                      aria-label="Cylinder bore diameter in millimeters"
                    />
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-medium text-metal-200">Piston Stroke</span>
                      <span className="font-mono font-bold tabular text-white">
                        {activeConfig.strokeMm.toFixed(1)} mm
                      </span>
                    </div>
                    <input
                      type="range"
                      min={58}
                      max={108}
                      step={0.5}
                      value={activeConfig.strokeMm}
                      onChange={(e) => updateConfig({ strokeMm: Number(e.target.value) })}
                      className="redline-slider"
                      aria-label="Piston stroke length in millimeters"
                    />
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-medium text-metal-200">Compression Ratio</span>
                      <span className="font-mono font-bold tabular text-white">
                        {activeConfig.compressionRatio.toFixed(1)}:1
                      </span>
                    </div>
                    <input
                      type="range"
                      min={7.5}
                      max={14.5}
                      step={0.1}
                      value={activeConfig.compressionRatio}
                      onChange={(e) => updateConfig({ compressionRatio: Number(e.target.value) })}
                      className="redline-slider metal"
                      aria-label="Compression ratio"
                    />
                  </div>

                  <div>
                    <div className="mb-2 flex items-center justify-between text-xs">
                      <span className="font-medium text-metal-200">Target Redline</span>
                      <span className="font-mono font-bold tabular text-redline">
                        {formatNumber(activeConfig.targetRedlineRpm)} RPM
                      </span>
                    </div>
                    <input
                      type="range"
                      min={5000}
                      max={9800}
                      step={100}
                      value={activeConfig.targetRedlineRpm}
                      onChange={(e) => updateConfig({ targetRedlineRpm: Number(e.target.value) })}
                      className="redline-slider"
                      aria-label="Target redline RPM"
                    />
                  </div>

                  {activeConfig.aspiration !== 'na' && (
                    <div className="md:col-span-2">
                      <div className="mb-2 flex items-center justify-between text-xs">
                        <span className="font-medium text-metal-200">
                          {activeConfig.aspiration === 'turbo' ? 'Target Boost Pressure' : 'Supercharger Pulley Boost'}
                        </span>
                        <span className="font-mono font-bold tabular text-redline">
                          {activeConfig.boostBar.toFixed(2)} bar ({(activeConfig.boostBar * 14.5038).toFixed(1)} psi)
                        </span>
                      </div>
                      <input
                        type="range"
                        min={0.2}
                        max={2.4}
                        step={0.05}
                        value={activeConfig.boostBar}
                        onChange={(e) => updateConfig({ boostBar: Number(e.target.value) })}
                        className="redline-slider"
                        aria-label="Boost pressure in bar"
                      />
                    </div>
                  )}
                </div>
              </div>

              {/* Block Material & Crankshaft Type */}
              <div className="panel-card grid grid-cols-1 gap-5 p-5 md:grid-cols-2">
                <div>
                  <label className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-wider text-metal-400">
                    Block Material
                  </label>
                  <div className="space-y-1.5">
                    {MATERIAL_OPTIONS.map((m) => (
                      <button
                        key={m.id}
                        type="button"
                        onClick={() => updateConfig({ blockMaterial: m.id })}
                        className={cn(
                          'flex w-full items-center justify-between rounded-md border px-3 py-2 text-left text-xs transition-colors',
                          activeConfig.blockMaterial === m.id
                            ? 'border-redline bg-redline/12 text-white'
                            : 'border-border-subtle bg-bg-elevated text-metal-300 hover:border-border-strong'
                        )}
                      >
                        <span className="font-semibold">{m.label}</span>
                        <span className="text-[11px] text-metal-400">{m.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div>
                  <label className="mb-2 block font-mono text-[10px] font-semibold uppercase tracking-wider text-metal-400">
                    Crankshaft Type
                  </label>
                  <div className="space-y-1.5">
                    {CRANK_OPTIONS.map((c) => (
                      <button
                        key={c.id}
                        type="button"
                        onClick={() => updateConfig({ crankshaftType: c.id })}
                        className={cn(
                          'flex w-full items-center justify-between rounded-md border px-3 py-2 text-left text-xs transition-colors',
                          activeConfig.crankshaftType === c.id
                            ? 'border-redline bg-redline/12 text-white'
                            : 'border-border-subtle bg-bg-elevated text-metal-300 hover:border-border-strong'
                        )}
                      >
                        <span className="font-semibold">{c.label}</span>
                        <span className="text-[11px] text-metal-400">{c.desc}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </>
          ) : (
            /* WORKSHOP MODE */
            <div className="panel-card overflow-hidden">
              {/* Assembly Progress Header */}
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border-subtle bg-bg-elevated px-5 py-3.5">
                <div className="flex-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-white">Assembly Progress</span>
                    <span className="font-mono text-metal-300">
                      {installedCount} / {WORKSHOP_CATEGORIES.length} subsystems ({assemblyPct}%)
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-bg-base">
                    <div
                      className="h-full bg-redline transition-all duration-300"
                      style={{ width: `${assemblyPct}%` }}
                    />
                  </div>
                </div>
                {installedCount < WORKSHOP_CATEGORIES.length && (
                  <button
                    type="button"
                    onClick={handleAutoCompleteWorkshop}
                    className="rounded-md border border-border-strong bg-bg-panel px-3 py-1.5 text-xs font-medium text-metal-100 hover:border-redline/60"
                  >
                    Fill Missing
                  </button>
                )}
              </div>

              {/* 11 Category Tabs + Component Grid */}
              <div className="grid grid-cols-1 md:grid-cols-12">
                <div className="border-b border-border-subtle p-2 md:col-span-4 md:border-b-0 md:border-r">
                  <div className="flex gap-1 overflow-x-auto md:flex-col">
                    {WORKSHOP_CATEGORIES.map((cat) => {
                      const active = selectedCategory === cat.id
                      const hasPart = Boolean(activeConfig.workshopParts[cat.id])
                      return (
                        <button
                          key={cat.id}
                          type="button"
                          onClick={() => {
                            setSelectedCategory(cat.id)
                            setHighlightedCategory(cat.id)
                          }}
                          className={cn(
                            'flex shrink-0 items-center justify-between rounded-md px-3 py-2 text-left text-xs transition-colors',
                            active
                              ? 'bg-redline/15 font-semibold text-white ring-1 ring-inset ring-redline/40'
                              : 'text-metal-300 hover:bg-bg-elevated hover:text-white'
                          )}
                        >
                          <span>{cat.label}</span>
                          {hasPart ? (
                            <CheckCircle2 className="ml-2 h-3.5 w-3.5 shrink-0 text-emerald-ok" />
                          ) : (
                            <span className="ml-2 h-2 w-2 shrink-0 rounded-full bg-amber-warn" />
                          )}
                        </button>
                      )
                    })}
                  </div>
                </div>

                <div className="p-4 md:col-span-8">
                  <div className="mb-3">
                    <h3 className="text-sm font-bold text-white">
                      {WORKSHOP_CATEGORIES.find((c) => c.id === selectedCategory)?.label}
                    </h3>
                    <p className="text-xs text-metal-400">
                      {WORKSHOP_CATEGORIES.find((c) => c.id === selectedCategory)?.description}
                    </p>
                  </div>

                  <div className="space-y-2.5">
                    {categoryOptions.map((part) => {
                      const isSelected = activeConfig.workshopParts[selectedCategory] === part.id
                      const aspMismatch =
                        part.allowedAspirations && !part.allowedAspirations.includes(activeConfig.aspiration)
                      return (
                        <button
                          key={part.id}
                          type="button"
                          onClick={() => setWorkshopPart(selectedCategory, part.id)}
                          className={cn(
                            'w-full rounded-lg border p-3.5 text-left transition-all',
                            isSelected
                              ? 'border-redline bg-redline/10 shadow-[inset_0_0_0_1px_rgba(225,29,46,0.25)]'
                              : 'border-border-subtle bg-bg-elevated hover:border-border-strong'
                          )}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="font-mono text-[10px] text-metal-400">{part.code}</span>
                              <span className="text-xs font-bold text-white">{part.name}</span>
                            </div>
                            <span className="font-mono text-[11px] text-metal-300">
                              ${formatNumber(part.costEstimateUsd)}
                            </span>
                          </div>
                          <p className="mt-1 text-xs text-metal-300">{part.summary}</p>
                          <div className="mt-2.5 flex flex-wrap items-center gap-1.5">
                            {part.specs.map((sp) => (
                              <span
                                key={sp}
                                className="rounded bg-bg-base px-2 py-0.5 font-mono text-[10px] text-metal-300"
                              >
                                {sp}
                              </span>
                            ))}
                            <span className="rounded bg-bg-base px-2 py-0.5 font-mono text-[10px] text-emerald-ok">
                              {part.weightDeltaKg >= 0 ? `+${part.weightDeltaKg}` : part.weightDeltaKg} kg
                            </span>
                            {aspMismatch && (
                              <span className="rounded bg-redline/20 px-2 py-0.5 font-mono text-[10px] font-semibold text-redline">
                                Requires {part.allowedAspirations?.join('/').toUpperCase()}
                              </span>
                            )}
                          </div>
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Compatibility Warnings Panel */}
          <div className="panel-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Validation &amp; Compatibility Checks</h3>
              <span className="font-mono text-[11px] text-metal-400">{issues.length} notice(s)</span>
            </div>
            {issues.length === 0 ? (
              <div className="flex items-center gap-2 rounded-md border border-emerald-ok/30 bg-emerald-ok/10 p-3 text-xs text-emerald-ok">
                <CheckCircle2 className="h-4 w-4 shrink-0" />
                Configuration passed all heuristic geometry, knock, piston-speed, and workshop checks.
              </div>
            ) : (
              <div className="space-y-2">
                {issues.map((iss) => (
                  <IssueBadgeRow
                    key={iss.id}
                    severity={iss.severity}
                    code={iss.code}
                    title={iss.title}
                    detail={iss.detail}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Right Sticky 3D Preview + Summary */}
        <div className="space-y-5 xl:col-span-5">
          <div className="panel-card overflow-hidden">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-subtle bg-bg-elevated px-4 py-2.5">
              <div className="flex items-center gap-2">
                <Layers className="h-4 w-4 text-redline" />
                <span className="text-xs font-semibold text-white">
                  {mode === 'workshop' ? 'Exploded Inspection View' : 'Live 3D Architecture'}
                </span>
              </div>
              <button
                type="button"
                onClick={() => setCutawayMode(!cutawayMode)}
                className={cn(
                  'rounded border px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-wider',
                  cutawayMode
                    ? 'border-redline/50 bg-redline/15 text-redline'
                    : 'border-border-subtle bg-bg-panel text-metal-300'
                )}
              >
                {cutawayMode ? 'Cutaway On' : 'Solid View'}
              </button>
            </div>

            <div className="relative h-[320px] bg-[#090b10]">
              <ProceduralEngineScene
                config={activeConfig}
                cutawayMode={cutawayMode}
                explodedAmount={explodedAmount}
                highlightedCategory={mode === 'workshop' ? highlightedCategory : null}
                cameraPreset="iso"
              />
            </div>

            {/* Exploded slider */}
            <div className="border-t border-border-subtle bg-bg-elevated px-4 py-3">
              <div className="mb-1.5 flex items-center justify-between text-xs">
                <span className="font-medium text-metal-200">Exploded Assembly Separation</span>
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
                aria-label="Exploded view separation amount"
              />
            </div>
          </div>

          {/* Real-time Configuration Summary */}
          <div className="panel-card p-5">
            <div className="mb-3 flex items-center justify-between">
              <h3 className="text-sm font-bold text-white">Configuration Summary</h3>
              <span className="font-mono text-xs text-metal-300">{perf.architectureLabel}</span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <MetricTile
                label="Displacement"
                value={perf.displacementLiters.toFixed(2)}
                unit="L"
                sub={`${formatNumber(perf.displacementCc)} cc`}
              />
              <MetricTile
                label="Bore / Stroke"
                value={perf.boreStrokeRatio.toFixed(2)}
                sub={perf.characterType.toUpperCase()}
              />
              <MetricTile
                label="Est. Peak Power"
                value={perf.peakHorsepower}
                unit="hp"
                sub={`@ ${formatNumber(perf.peakHorsepowerRpm)} RPM`}
                accent="red"
              />
              <MetricTile
                label="Est. Peak Torque"
                value={perf.peakTorqueNm}
                unit="Nm"
                sub={`@ ${formatNumber(perf.peakTorqueRpm)} RPM`}
              />
            </div>

            <div className="mt-4 space-y-2 border-t border-border-subtle pt-4 text-xs">
              <div className="flex justify-between">
                <span className="text-metal-400">Mean Piston Speed @ Redline</span>
                <span
                  className={cn(
                    'font-mono font-semibold tabular',
                    perf.meanPistonSpeedAtRedlineMs > 26.5
                      ? 'text-redline'
                      : perf.meanPistonSpeedAtRedlineMs > 23
                        ? 'text-amber-warn'
                        : 'text-emerald-ok'
                  )}
                >
                  {perf.meanPistonSpeedAtRedlineMs} m/s
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-metal-400">Est. Safe Redline Heuristic</span>
                <span className="font-mono font-semibold text-white">
                  {formatNumber(perf.safeRedlineRpm)} RPM
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-metal-400">Specific Output</span>
                <span className="font-mono font-semibold text-white">
                  {perf.specificOutputHpPerL} hp/L
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-metal-400">Est. Dry Engine Mass</span>
                <span className="font-mono font-semibold text-white">{perf.estimatedWeightKg} kg</span>
              </div>
              <div className="flex justify-between">
                <span className="text-metal-400">Thermal Margin Index</span>
                <span className="font-mono font-semibold text-white">{perf.thermalIndex} / 100</span>
              </div>
              <div className="flex justify-between">
                <span className="text-metal-400">Directional Build Cost</span>
                <span className="font-mono font-semibold text-white">
                  ${formatNumber(perf.estimatedCostUsd)}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
