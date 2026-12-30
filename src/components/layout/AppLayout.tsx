import React from 'react'
import { NavLink, useLocation } from 'react-router-dom'
import {
  Activity,
  BookOpen,
  CarFront,
  ChevronRight,
  Cpu,
  Gauge,
  LayoutDashboard,
  Play,
  Sliders,
  Square,
  Volume2,
  VolumeX,
  Warehouse,
  Wrench,
  X,
} from 'lucide-react'
import { useRedlineStore } from '@/store/useRedlineStore'
import { cn, formatNumber } from '@/lib/utils'

const NAV_ITEMS = [
  { to: '/', label: 'Dashboard', icon: LayoutDashboard, group: 'Platform' },
  { to: '/engine-lab', label: 'Engine Lab', icon: Wrench, group: 'Engineering' },
  { to: '/simulation', label: 'Mechanical Sim', icon: Cpu, group: 'Engineering' },
  { to: '/sound-studio', label: 'Sound Studio', icon: Volume2, group: 'Analysis' },
  { to: '/performance-lab', label: 'Performance Lab', icon: Activity, group: 'Analysis' },
  { to: '/drive-sim', label: 'Drive Simulator', icon: CarFront, group: 'Experience' },
  { to: '/garage', label: 'Virtual Garage', icon: Warehouse, group: 'Workspace' },
  { to: '/learn', label: 'Learning Centre', icon: BookOpen, group: 'Reference' },
]

const ROUTE_TITLES: Record<string, { title: string; section: string }> = {
  '/': { title: 'Command Dashboard', section: 'Overview' },
  '/engine-lab': { title: 'Engine Lab', section: 'Engineering' },
  '/simulation': { title: 'Mechanical Simulation', section: 'Engineering' },
  '/sound-studio': { title: 'Sound Studio', section: 'Analysis' },
  '/performance-lab': { title: 'Performance Lab', section: 'Analysis' },
  '/drive-sim': { title: 'Drive Simulator', section: 'Experience' },
  '/garage': { title: 'Virtual Garage', section: 'Workspace' },
  '/learn': { title: 'Learning Centre', section: 'Reference' },
}

export const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation()
  const activeConfig = useRedlineStore((s) => s.activeConfig)
  const isDirty = useRedlineStore((s) => s.isDirty)
  const isRunning = useRedlineStore((s) => s.isRunning)
  const rpm = useRedlineStore((s) => s.rpm)
  const playbackMode = useRedlineStore((s) => s.playbackMode)
  const slowMoFactor = useRedlineStore((s) => s.slowMoFactor)
  const manualInspect = useRedlineStore((s) => s.manualInspect)
  const audioEnabled = useRedlineStore((s) => s.audioEnabled)
  const audioMuted = useRedlineStore((s) => s.audioMuted)
  const toggleRunning = useRedlineStore((s) => s.toggleRunning)
  const setAudioEnabled = useRedlineStore((s) => s.setAudioEnabled)
  const setAudioMuted = useRedlineStore((s) => s.setAudioMuted)
  const toasts = useRedlineStore((s) => s.toasts)
  const dismissToast = useRedlineStore((s) => s.dismissToast)

  const routeMeta = ROUTE_TITLES[location.pathname] ?? { title: 'PROJECT REDLINE', section: 'Platform' }
  const rpmRatio = Math.min(1, rpm / Math.max(1000, activeConfig.targetRedlineRpm))
  const nearRedline = rpmRatio > 0.86

  return (
    <div className="flex h-screen w-full overflow-hidden bg-bg-base text-metal-100">
      {/* Desktop Sidebar */}
      <aside className="hidden w-60 shrink-0 flex-col border-r border-border-subtle bg-bg-surface lg:flex">
        <div className="flex h-16 items-center gap-3 border-b border-border-subtle px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-md bg-redline shadow-redglow">
            <Gauge className="h-5 w-5 text-white" />
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <span className="text-sm font-extrabold tracking-wider text-white">REDLINE</span>
              <span className="rounded bg-bg-panel px-1.5 py-0.5 font-mono text-[9px] font-semibold uppercase tracking-widest text-metal-300">
                V0.1
              </span>
            </div>
            <p className="truncate font-mono text-[10px] uppercase tracking-widest text-metal-400">
              Powertrain Lab
            </p>
          </div>
        </div>

        <nav className="flex-1 space-y-0.5 overflow-y-auto px-3 py-4" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'group flex items-center gap-3 rounded-md px-3 py-2.5 text-sm font-medium transition-colors',
                    isActive
                      ? 'bg-redline/12 text-white ring-1 ring-inset ring-redline/40'
                      : 'text-metal-300 hover:bg-bg-elevated hover:text-white'
                  )
                }
              >
                {({ isActive }) => (
                  <>
                    <Icon
                      className={cn(
                        'h-4 w-4 shrink-0 transition-colors',
                        isActive ? 'text-redline' : 'text-metal-400 group-hover:text-metal-200'
                      )}
                    />
                    <span className="truncate">{item.label}</span>
                  </>
                )}
              </NavLink>
            )
          })}
        </nav>

        {/* Active Build Quick Summary */}
        <div className="border-t border-border-subtle p-4">
          <div className="rounded-md border border-border-subtle bg-bg-elevated p-3">
            <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-metal-400">
              <span>Active Build</span>
              {isDirty && (
                <span className="rounded bg-amber-warn/15 px-1.5 py-0.5 font-mono text-[9px] text-amber-warn">
                  Unsaved
                </span>
              )}
            </div>
            <p className="mt-1 truncate text-xs font-semibold text-metal-100">{activeConfig.name}</p>
            <p className="mt-0.5 font-mono text-[11px] text-metal-300">
              {activeConfig.layout === 'inline' ? 'I' : activeConfig.layout === 'v' ? 'V' : 'F'}
              {activeConfig.cylinders} • {activeConfig.aspiration.toUpperCase()} • {activeConfig.targetRedlineRpm} RPM
            </p>
          </div>
          <div className="mt-2.5 flex items-center gap-2 text-[10px] text-metal-400">
            <Sliders className="h-3 w-3 text-metal-400" />
            <span>Local storage (Spring-ready API)</span>
          </div>
        </div>
      </aside>

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Top Status Bar */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border-subtle bg-bg-surface/95 px-4 backdrop-blur lg:px-6">
          {/* Breadcrumbs */}
          <div className="flex min-w-0 items-center gap-2">
            <span className="hidden text-xs font-medium text-metal-400 sm:inline">PROJECT REDLINE</span>
            <ChevronRight className="hidden h-3.5 w-3.5 text-metal-500 sm:inline" />
            <span className="hidden text-xs text-metal-400 md:inline">{routeMeta.section}</span>
            <ChevronRight className="hidden h-3.5 w-3.5 text-metal-500 md:inline" />
            <h1 className="truncate text-sm font-semibold text-white">{routeMeta.title}</h1>
          </div>

          {/* Shared Live Engine Telemetry Strip */}
          <div className="flex items-center gap-2 sm:gap-3">
            <div className="hidden items-center gap-3 rounded-md border border-border-subtle bg-bg-elevated px-3 py-1.5 sm:flex">
              <div className="flex items-center gap-1.5">
                <span
                  className={cn(
                    'h-2 w-2 rounded-full',
                    manualInspect
                      ? 'bg-amber-warn'
                      : isRunning
                        ? 'bg-emerald-ok shadow-[0_0_8px_rgba(16,185,129,0.75)]'
                        : 'bg-metal-500'
                  )}
                />
                <span className="font-mono text-[10px] uppercase tracking-wider text-metal-300">
                  {manualInspect ? 'Inspect' : isRunning ? (playbackMode === 'slowmo' ? `Slow ${slowMoFactor}x` : 'Live') : 'Idle Off'}
                </span>
              </div>
              <div className="h-3.5 w-px bg-border-subtle" />
              <div className="flex items-baseline gap-1.5">
                <span
                  className={cn(
                    'font-mono text-sm font-bold tabular',
                    nearRedline ? 'text-redline' : 'text-white'
                  )}
                >
                  {formatNumber(Math.round(rpm))}
                </span>
                <span className="font-mono text-[10px] uppercase text-metal-400">RPM</span>
              </div>
              <div className="hidden h-1.5 w-16 overflow-hidden rounded-full bg-bg-base md:block">
                <div
                  className={cn(
                    'h-full transition-all duration-75',
                    nearRedline ? 'bg-redline' : 'bg-metal-200'
                  )}
                  style={{ width: `${Math.round(rpmRatio * 100)}%` }}
                />
              </div>
            </div>

            {/* Audio toggle */}
            <button
              type="button"
              onClick={() => {
                if (!audioEnabled) {
                  setAudioEnabled(true)
                  setAudioMuted(false)
                } else {
                  setAudioMuted(!audioMuted)
                }
              }}
              aria-label={audioEnabled && !audioMuted ? 'Mute synthesized engine audio' : 'Enable synthesized engine audio'}
              className={cn(
                'flex h-9 w-9 items-center justify-center rounded-md border transition-colors',
                audioEnabled && !audioMuted
                  ? 'border-redline/50 bg-redline/15 text-redline'
                  : 'border-border-subtle bg-bg-elevated text-metal-300 hover:border-border-strong hover:text-white'
              )}
              title="Toggle Web Audio Synth"
            >
              {audioEnabled && !audioMuted ? <Volume2 className="h-4 w-4" /> : <VolumeX className="h-4 w-4" />}
            </button>

            {/* Start / Stop Engine */}
            <button
              type="button"
              onClick={toggleRunning}
              className={cn(
                'inline-flex h-9 items-center gap-1.5 rounded-md px-3 text-xs font-semibold transition-all',
                isRunning
                  ? 'border border-border-strong bg-bg-elevated text-metal-100 hover:border-redline/60 hover:text-white'
                  : 'bg-redline text-white shadow-redglow hover:bg-redline-hover'
              )}
            >
              {isRunning ? (
                <>
                  <Square className="h-3.5 w-3.5 fill-current" />
                  <span className="hidden sm:inline">Stop</span>
                </>
              ) : (
                <>
                  <Play className="h-3.5 w-3.5 fill-current" />
                  <span className="hidden sm:inline">Start</span>
                </>
              )}
            </button>
          </div>
        </header>

        {/* Mobile Nav Bar */}
        <nav
          aria-label="Mobile navigation"
          className="flex gap-1 overflow-x-auto border-b border-border-subtle bg-bg-surface px-3 py-2 lg:hidden"
        >
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  cn(
                    'flex shrink-0 items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-medium transition-colors',
                    isActive
                      ? 'bg-redline/15 text-white ring-1 ring-inset ring-redline/40'
                      : 'text-metal-300 hover:bg-bg-elevated'
                  )
                }
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{item.label}</span>
              </NavLink>
            )
          })}
        </nav>

        {/* Main Scrollable Workspace */}
        <main className="flex-1 overflow-y-auto engineering-grid">
          <div className="mx-auto max-w-[1600px] p-4 lg:p-6">{children}</div>
        </main>
      </div>

      {/* Toast Notifications */}
      {toasts.length > 0 && (
        <div className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col gap-2">
          {toasts.map((t) => (
            <div
              key={t.id}
              className={cn(
                'pointer-events-auto flex items-center gap-3 rounded-md border px-4 py-2.5 text-xs font-medium shadow-panel backdrop-blur',
                t.tone === 'success' && 'border-emerald-ok/40 bg-bg-elevated/95 text-emerald-ok',
                t.tone === 'warn' && 'border-amber-warn/40 bg-bg-elevated/95 text-amber-warn',
                t.tone === 'error' && 'border-redline/50 bg-bg-elevated/95 text-redline',
                t.tone === 'info' && 'border-border-strong bg-bg-elevated/95 text-metal-100'
              )}
            >
              <span>{t.title}</span>
              <button
                type="button"
                onClick={() => dismissToast(t.id)}
                className="text-metal-400 hover:text-white"
                aria-label="Dismiss notification"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
