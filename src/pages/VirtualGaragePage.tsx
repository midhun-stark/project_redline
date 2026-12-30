import React, { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Copy,
  Download,
  Eye,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  Wrench,
  X,
} from 'lucide-react'
import { useRedlineStore } from '@/store/useRedlineStore'
import { SavedBuild } from '@/types/engine'
import { getComponentById, WORKSHOP_CATEGORIES } from '@/data/catalog'
import { DemoBadge, SectionHeader } from '@/components/ui/Primitives'
import { cn, formatNumber } from '@/lib/utils'

export const VirtualGaragePage: React.FC = () => {
  const navigate = useNavigate()
  const savedBuilds = useRedlineStore((s) => s.savedBuilds)
  const activeBuildId = useRedlineStore((s) => s.activeBuildId)
  const loadBuildAsActive = useRedlineStore((s) => s.loadBuildAsActive)
  const duplicateBuild = useRedlineStore((s) => s.duplicateBuild)
  const deleteBuild = useRedlineStore((s) => s.deleteBuild)
  const resetDemoBuilds = useRedlineStore((s) => s.resetDemoBuilds)
  const pushToast = useRedlineStore((s) => s.pushToast)

  const [query, setQuery] = useState('')
  const [filterAsp, setFilterAsp] = useState<'all' | 'na' | 'turbo' | 'supercharged'>('all')
  const [inspectBuild, setInspectBuild] = useState<SavedBuild | null>(null)
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null)

  const filtered = useMemo(() => {
    return savedBuilds.filter((b) => {
      const matchQuery =
        !query.trim() ||
        b.config.name.toLowerCase().includes(query.toLowerCase()) ||
        b.tags.some((t) => t.toLowerCase().includes(query.toLowerCase()))
      const matchAsp = filterAsp === 'all' || b.config.aspiration === filterAsp
      return matchQuery && matchAsp
    })
  }, [savedBuilds, query, filterAsp])

  const handleExportJson = (build: SavedBuild) => {
    const blob = new Blob([JSON.stringify(build, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `${build.config.name.toLowerCase().replace(/[^a-z0-9]+/g, '-')}.json`
    a.click()
    URL.revokeObjectURL(url)
    pushToast('Exported build JSON specification', 'success')
  }

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Virtual Garage"
        subtitle="Manage saved builds stored behind the typed IBuildRepository interface (local persistence ready for Spring Boot)."
        badge={<DemoBadge label="LOCAL STORAGE ADAPTER" />}
        actions={
          <>
            <button
              type="button"
              onClick={() => void resetDemoBuilds()}
              className="inline-flex items-center gap-1.5 rounded-md border border-border-subtle bg-bg-elevated px-3 py-2 text-xs font-medium text-metal-200 hover:border-border-strong hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              Restore Demos
            </button>
            <button
              type="button"
              onClick={() => navigate('/engine-lab')}
              className="inline-flex items-center gap-1.5 rounded-md bg-redline px-3.5 py-2 text-xs font-semibold text-white shadow-redglow hover:bg-redline-hover"
            >
              <Plus className="h-3.5 w-3.5" />
              New Build
            </button>
          </>
        }
      />

      {/* Search & Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-lg border border-border-subtle bg-bg-surface p-3">
        <div className="relative min-w-[220px] flex-1">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-metal-400" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search builds by name or tag..."
            className="w-full rounded-md border border-border-subtle bg-bg-elevated py-1.5 pl-9 pr-3 text-xs text-white outline-none focus:border-redline"
          />
        </div>
        <div className="flex gap-1.5">
          {(['all', 'na', 'turbo', 'supercharged'] as const).map((asp) => (
            <button
              key={asp}
              type="button"
              onClick={() => setFilterAsp(asp)}
              className={cn(
                'rounded-md border px-3 py-1.5 text-xs font-semibold uppercase transition-colors',
                filterAsp === asp
                  ? 'border-redline bg-redline/15 text-white'
                  : 'border-border-subtle bg-bg-elevated text-metal-300 hover:text-white'
              )}
            >
              {asp}
            </button>
          ))}
        </div>
      </div>

      {/* Build Cards */}
      {filtered.length === 0 ? (
        <div className="panel-card flex flex-col items-center justify-center p-12 text-center">
          <p className="text-sm font-semibold text-white">No matching builds found</p>
          <p className="mt-1 text-xs text-metal-400">Try clearing filters or save a new engine configuration in Engine Lab.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
          {filtered.map((build) => {
            const isActive = build.id === activeBuildId
            const layoutLabel =
              build.config.layout === 'inline' ? 'I' : build.config.layout === 'v' ? 'V' : 'F'
            return (
              <div
                key={build.id}
                className={cn(
                  'panel-card flex flex-col justify-between overflow-hidden transition-all',
                  isActive ? 'border-redline/60 ring-1 ring-redline/30' : 'hover:border-border-strong'
                )}
              >
                <div className="p-5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {isActive && (
                          <span className="rounded bg-redline px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-white">
                            Active
                          </span>
                        )}
                        {build.isDemo && (
                          <span className="rounded bg-amber-warn/15 px-1.5 py-0.5 font-mono text-[9px] font-bold uppercase text-amber-warn">
                            DEMO
                          </span>
                        )}
                      </div>
                      <h3 className="mt-1.5 truncate text-sm font-bold text-white">
                        {build.config.name}
                      </h3>
                    </div>
                    <div className="shrink-0 rounded-md border border-border-subtle bg-bg-elevated px-2.5 py-1.5 font-mono text-xs font-extrabold text-white">
                      {layoutLabel}
                      {build.config.cylinders}
                    </div>
                  </div>

                  <p className="mt-2 line-clamp-2 text-xs leading-relaxed text-metal-300">
                    {build.config.description || 'Custom engine configuration built in PROJECT REDLINE.'}
                  </p>

                  <div className="mt-4 grid grid-cols-3 gap-2 rounded-md border border-border-subtle bg-bg-elevated p-3 font-mono">
                    <div>
                      <p className="text-[9px] uppercase text-metal-400">Est. HP</p>
                      <p className="text-sm font-bold text-redline">{build.summary.peakHp}</p>
                    </div>
                    <div>
                      <p className="text-[9px] uppercase text-metal-400">Torque</p>
                      <p className="text-sm font-bold text-white">{build.summary.peakTorqueNm}</p>
                    </div>
                    <div>
                      <p className="text-[9px] uppercase text-metal-400">Disp.</p>
                      <p className="text-sm font-bold text-white">
                        {build.summary.displacementLiters.toFixed(2)}L
                      </p>
                    </div>
                  </div>

                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {build.tags.map((t) => (
                      <span
                        key={t}
                        className="rounded bg-bg-panel px-2 py-0.5 font-mono text-[10px] text-metal-300"
                      >
                        {t}
                      </span>
                    ))}
                  </div>
                </div>

                {/* Card Actions */}
                <div className="flex items-center justify-between gap-2 border-t border-border-subtle bg-bg-elevated px-4 py-2.5">
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => setInspectBuild(build)}
                      className="rounded p-1.5 text-metal-300 hover:bg-bg-panel hover:text-white"
                      title="Inspect specifications"
                      aria-label={`Inspect ${build.config.name}`}
                    >
                      <Eye className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void duplicateBuild(build.id)}
                      className="rounded p-1.5 text-metal-300 hover:bg-bg-panel hover:text-white"
                      title="Duplicate build"
                      aria-label={`Duplicate ${build.config.name}`}
                    >
                      <Copy className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExportJson(build)}
                      className="rounded p-1.5 text-metal-300 hover:bg-bg-panel hover:text-white"
                      title="Export JSON"
                      aria-label={`Export ${build.config.name}`}
                    >
                      <Download className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmDeleteId(build.id)}
                      className="rounded p-1.5 text-metal-400 hover:bg-redline/15 hover:text-redline"
                      title="Delete build"
                      aria-label={`Delete ${build.config.name}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => {
                        loadBuildAsActive(build)
                        navigate('/engine-lab')
                      }}
                      className="inline-flex items-center gap-1 rounded border border-border-strong bg-bg-panel px-2.5 py-1 text-[11px] font-semibold text-metal-100 hover:border-redline/60 hover:text-white"
                    >
                      <Wrench className="h-3 w-3" />
                      Edit
                    </button>
                    <button
                      type="button"
                      onClick={() => loadBuildAsActive(build)}
                      className="rounded bg-redline px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-redline-hover"
                    >
                      Load
                    </button>
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {/* Detail Inspection Modal */}
      {inspectBuild && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-xl border border-border-strong bg-bg-surface p-6 shadow-panel">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <h3 className="text-lg font-bold text-white">{inspectBuild.config.name}</h3>
                  {inspectBuild.isDemo && <DemoBadge label="DEMO" />}
                </div>
                <p className="mt-1 text-xs text-metal-300">{inspectBuild.config.description}</p>
              </div>
              <button
                type="button"
                onClick={() => setInspectBuild(null)}
                className="rounded p-1.5 text-metal-400 hover:bg-bg-elevated hover:text-white"
                aria-label="Close detail modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-5 grid grid-cols-2 gap-3 rounded-lg border border-border-subtle bg-bg-elevated p-4 font-mono text-xs sm:grid-cols-4">
              <div>
                <span className="text-[10px] text-metal-400">Bore / Stroke</span>
                <p className="font-semibold text-white">
                  {inspectBuild.config.boreMm} × {inspectBuild.config.strokeMm} mm
                </p>
              </div>
              <div>
                <span className="text-[10px] text-metal-400">Compression</span>
                <p className="font-semibold text-white">{inspectBuild.config.compressionRatio}:1</p>
              </div>
              <div>
                <span className="text-[10px] text-metal-400">Redline</span>
                <p className="font-semibold text-redline">
                  {formatNumber(inspectBuild.config.targetRedlineRpm)} RPM
                </p>
              </div>
              <div>
                <span className="text-[10px] text-metal-400">Weight (est.)</span>
                <p className="font-semibold text-white">{inspectBuild.summary.weightKg} kg</p>
              </div>
            </div>

            <h4 className="mt-5 mb-2.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-metal-400">
              Installed Workshop Components
            </h4>
            <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
              {WORKSHOP_CATEGORIES.map((cat) => {
                const part = getComponentById(inspectBuild.config.workshopParts[cat.id])
                return (
                  <div
                    key={cat.id}
                    className="rounded border border-border-subtle bg-bg-elevated px-3 py-2 text-xs"
                  >
                    <p className="font-mono text-[10px] uppercase text-metal-400">{cat.label}</p>
                    <p className="mt-0.5 font-medium text-white">{part?.name ?? 'Default baseline'}</p>
                  </div>
                )
              })}
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDeleteId && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-sm">
          <div className="w-full max-w-sm rounded-xl border border-border-strong bg-bg-surface p-5 shadow-panel">
            <h3 className="text-sm font-bold text-white">Delete build from Virtual Garage?</h3>
            <p className="mt-1.5 text-xs text-metal-300">
              This removes the saved build from local storage. Demo starter builds can be restored anytime.
            </p>
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="rounded-md border border-border-subtle bg-bg-elevated px-3 py-1.5 text-xs font-medium text-metal-200 hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  void deleteBuild(confirmDeleteId)
                  setConfirmDeleteId(null)
                }}
                className="rounded-md bg-redline px-3 py-1.5 text-xs font-semibold text-white hover:bg-redline-hover"
              >
                Delete Build
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
