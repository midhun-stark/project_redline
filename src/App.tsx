import React, { useEffect } from 'react'
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom'
import { AppLayout } from '@/components/layout/AppLayout'
import { useSimulationLoop } from '@/hooks/useSimulationLoop'
import { useRedlineStore } from '@/store/useRedlineStore'
import { DashboardPage } from '@/pages/DashboardPage'
import { EngineLabPage } from '@/pages/EngineLabPage'
import { MechanicalSimPage } from '@/pages/MechanicalSimPage'
import { SoundStudioPage } from '@/pages/SoundStudioPage'
import { PerformanceLabPage } from '@/pages/PerformanceLabPage'
import { DriveSimulatorPage } from '@/pages/DriveSimulatorPage'
import { VirtualGaragePage } from '@/pages/VirtualGaragePage'
import { LearningCentrePage } from '@/pages/LearningCentrePage'

const RedlineRuntime: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  useSimulationLoop()
  const loadBuilds = useRedlineStore((s) => s.loadBuilds)

  useEffect(() => {
    void loadBuilds()
  }, [loadBuilds])

  return <>{children}</>
}

export function App() {
  return (
    <BrowserRouter>
      <RedlineRuntime>
        <AppLayout>
          <Routes>
            <Route path="/" element={<DashboardPage />} />
            <Route path="/engine-lab" element={<EngineLabPage />} />
            <Route path="/simulation" element={<MechanicalSimPage />} />
            <Route path="/sound-studio" element={<SoundStudioPage />} />
            <Route path="/performance-lab" element={<PerformanceLabPage />} />
            <Route path="/drive-sim" element={<DriveSimulatorPage />} />
            <Route path="/garage" element={<VirtualGaragePage />} />
            <Route path="/learn" element={<LearningCentrePage />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>
        </AppLayout>
      </RedlineRuntime>
    </BrowserRouter>
  )
}

export default App
