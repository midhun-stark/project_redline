import React from 'react'
import { AlertCircle, AlertTriangle, Info } from 'lucide-react'
import { cn } from '@/lib/utils'

export const DemoBadge: React.FC<{ label?: string; className?: string }> = ({
  label = 'DEMO ESTIMATE',
  className,
}) => (
  <span
    className={cn(
      'inline-flex items-center gap-1 rounded border border-amber-warn/30 bg-amber-warn/10 px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-amber-warn',
      className
    )}
  >
    <Info className="h-2.5 w-2.5" />
    {label}
  </span>
)

export const SectionHeader: React.FC<{
  title: string
  subtitle?: string
  badge?: React.ReactNode
  actions?: React.ReactNode
}> = ({ title, subtitle, badge, actions }) => (
  <div className="mb-5 flex flex-wrap items-end justify-between gap-3">
    <div>
      <div className="flex flex-wrap items-center gap-2.5">
        <h2 className="text-xl font-bold tracking-tight text-white">{title}</h2>
        {badge}
      </div>
      {subtitle && <p className="mt-1 text-sm text-metal-300">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
  </div>
)

export const MetricTile: React.FC<{
  label: string
  value: string | number
  unit?: string
  sub?: string
  accent?: 'default' | 'red' | 'emerald' | 'amber'
  className?: string
}> = ({ label, value, unit, sub, accent = 'default', className }) => (
  <div className={cn('rounded-lg border border-border-subtle bg-bg-elevated p-3.5', className)}>
    <p className="font-mono text-[10px] uppercase tracking-wider text-metal-400">{label}</p>
    <div className="mt-1.5 flex items-baseline gap-1.5">
      <span
        className={cn(
          'font-mono text-2xl font-bold tabular leading-none',
          accent === 'red' && 'text-redline',
          accent === 'emerald' && 'text-emerald-ok',
          accent === 'amber' && 'text-amber-warn',
          accent === 'default' && 'text-white'
        )}
      >
        {value}
      </span>
      {unit && <span className="font-mono text-xs text-metal-400">{unit}</span>}
    </div>
    {sub && <p className="mt-1 text-[11px] text-metal-400">{sub}</p>}
  </div>
)

export const IssueBadgeRow: React.FC<{
  severity: 'info' | 'warning' | 'error'
  code: string
  title: string
  detail: string
}> = ({ severity, code, title, detail }) => (
  <div
    className={cn(
      'flex items-start gap-2.5 rounded-md border p-3 text-xs',
      severity === 'error' && 'border-redline/40 bg-redline/10 text-metal-100',
      severity === 'warning' && 'border-amber-warn/35 bg-amber-warn/10 text-metal-100',
      severity === 'info' && 'border-border-subtle bg-bg-elevated text-metal-200'
    )}
  >
    {severity === 'error' ? (
      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-redline" />
    ) : severity === 'warning' ? (
      <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-warn" />
    ) : (
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-metal-300" />
    )}
    <div className="min-w-0">
      <div className="flex flex-wrap items-center gap-1.5">
        <span className="font-mono text-[10px] font-semibold uppercase tracking-wider text-metal-400">
          {code}
        </span>
        <span className="font-semibold text-white">{title}</span>
      </div>
      <p className="mt-0.5 leading-relaxed text-metal-300">{detail}</p>
    </div>
  </div>
)
