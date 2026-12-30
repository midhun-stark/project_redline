import React, { Component, ReactNode } from 'react'
import { AlertTriangle } from 'lucide-react'

interface Props {
  children: ReactNode
  fallbackTitle?: string
}

interface State {
  hasError: boolean
  message: string
}

export class WebGLErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, message: '' }

  static getDerivedStateFromError(err: Error): State {
    return { hasError: true, message: err.message }
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full min-h-[260px] w-full flex-col items-center justify-center rounded-lg border border-border-subtle bg-bg-elevated p-6 text-center">
          <AlertTriangle className="mb-3 h-8 w-8 text-amber-warn" />
          <p className="text-sm font-semibold text-metal-100">
            {this.props.fallbackTitle ?? 'Interactive 3D viewport unavailable'}
          </p>
          <p className="mt-1 max-w-md text-xs text-metal-300">
            WebGL context could not initialize on this device ({this.state.message || 'renderer error'}). All simulation calculations and controls remain active.
          </p>
        </div>
      )
    }
    return this.props.children
  }
}
