# PROJECT REDLINE

**PROJECT REDLINE** is an interactive automotive engineering and simulation platform prototype built with React, TypeScript, Tailwind CSS, Three.js / React Three Fiber, Recharts, Zustand, and the Web Audio API.

> **Simulation Notice**: Performance curves, mechanical kinematics, synthesized engine tones, and driving physics in this initial v0.1 release are **deterministic formula-based demo simulations and procedural prototypes** — not CFD/FEA solvers, measured dyno runs, proprietary vehicle recordings, or Pacejka tire models.

---

## Implemented Modules

1. **Dashboard (`/`)** — Live interactive 3D engine preview hero, shared RPM telemetry strip, quick actions (`Hold Rev`, `Start/Stop`), recent builds loader, and module navigation.
2. **Engine Lab (`/engine-lab`)**
   - **Quick Build**: Configure cylinder count (`4/6/8/10/12`), layout (`Inline / V / Flat`), aspiration (`NA / Turbo / Supercharged`), bore, stroke, compression ratio, boost pressure, target redline, block material, and crankshaft type with live validation warnings and configuration summary.
   - **Workshop Mode**: Select components across all **11 categories** (`block`, `crankshaft`, `rods`, `pistons`, `heads`, `camshafts`, `valves`, `intake`, `exhaust`, `cooling`, `forcedInduction`) with live assembly progress, compatibility checks, part highlighting, and **exploded 3D inspection mode**.
   - Save / Save as New directly to the Virtual Garage.
3. **Mechanical Simulation (`/simulation`)** — Procedural Three.js / React Three Fiber engine rig driven by exact slider-crank kinematics (`src/engine/kinematics.ts`) and a fixed **120 Hz** timestep (`src/hooks/useSimulationLoop.ts`) independent of render FPS. Includes Start/Stop, RPM control, Hold Throttle/Rev, **Real-Time vs Slow-Motion toggle** (visual playback scaled only; underlying RPM remains truthful), 0–720° manual cycle scrubbing, cutaway toggle, exploded slider, camera presets, and live cylinder 4-stroke phase telemetry.
4. **Sound Studio (`/sound-studio`)** — Original procedural **Web Audio API** synthesizer with 6 inspired profiles (`V8 Cross-Plane`, `Flat-Plane V8`, `V10`, `V12`, `Inline-6`, `Boxer`), live time-domain oscilloscope + FFT spectrum canvas, Idle/Blip/Hold Rev/Rev Sweep interactions, and full sync with the shared RPM/throttle/load state.
5. **Performance Lab (`/performance-lab`)** — Deterministic formula-based dual-axis Horsepower & Torque curve (Recharts) with live RPM reference line, animated dyno pull, build comparison overlay, engineering diagnostics, and expandable model assumptions.
6. **Drive Simulator (`/drive-sim`)** — Playable 3D test-mule prototype on a proving oval driven by your active build's estimated torque curve and 6-speed gearbox. Supports keyboard (`WASD`/Arrows, `Space` brake, `Q/E` shift, `M` auto/manual, `C` camera, `R` reset) and mouse/touch buttons with Chase/Hood/Overview cameras.
7. **Virtual Garage (`/garage`)** — Saved builds backed by `IBuildRepository` (local storage adapter for prototype), clearly labeled starter DEMO builds, search/filter, detail modal, duplicate, JSON export, delete confirmation, and demo restoration.
8. **Learning Centre (`/learn`)** — Interactive explainers for the Four-Stroke Cycle, Displacement, Bore/Stroke Ratio, Crankshaft Throw Geometry, and Turbocharging.

---

## Architecture & Future Java Spring Boot Integration

All data persistence and backend-replaceable logic are isolated behind typed service interfaces in `src/services/interfaces.ts`:

- `IBuildRepository` (`listBuilds`, `getBuildById`, `saveBuild`, `duplicateBuild`, `deleteBuild`, `resetDemoBuilds`)
- `IComponentCatalogService`
- `IPerformanceService`

Current implementations live under `src/services/local/` using `localStorage` (`project_redline_garage_v1`).

A stub REST adapter skeleton is provided at `src/services/springBoot/SpringBootBuildRepository.ts`. **No Spring Boot backend is running in this initial prototype.** When your Java Spring Boot API is ready:

1. Implement endpoints matching:
   - `GET    /api/v1/builds`
   - `GET    /api/v1/builds/{id}`
   - `POST   /api/v1/builds`
   - `PUT    /api/v1/builds/{id}`
   - `POST   /api/v1/builds/{id}/duplicate`
   - `DELETE /api/v1/builds/{id}`
2. Fill in the `fetch()` calls in `SpringBootBuildRepository.ts` (and optionally catalog/performance REST adapters).
3. Set environment variables:
   ```env
   VITE_DATA_BACKEND=spring-boot
   VITE_API_BASE_URL=http://localhost:8080/api/v1
   ```

---

## Running Locally

```bash
npm install
npm run dev
```

To type-check and build the production bundle:

```bash
npx tsc --noEmit
npm run build
npm run preview
```

---

## Key Project Structure

```text
src/
├── audio/engineAudio.ts          # Procedural Web Audio API synthesizer
├── components/
│   ├── layout/AppLayout.tsx      # Sidebar, top status bar, breadcrumbs, toasts
│   ├── three/ProceduralEngineScene.tsx
│   ├── three/WebGLErrorBoundary.tsx
│   └── ui/Primitives.tsx         # Shared badges, metric tiles, alerts
├── data/
│   ├── catalog.ts                # 11-category workshop component catalog
│   └── starterBuilds.ts          # Clearly marked DEMO starter builds
├── engine/
│   ├── kinematics.ts             # Slider-crank & 4-stroke cycle solver
│   └── physics.ts                # Formula-based dyno estimator & validator
├── hooks/useSimulationLoop.ts    # Global fixed-timestep (120 Hz) simulation loop
├── pages/                        # All 8 application modules
├── services/                     # Typed interfaces, local & Spring Boot adapters
├── store/useRedlineStore.ts      # Shared Zustand engine/simulation/audio store
└── types/engine.ts               # Core TypeScript domain models
```

---

## Known Prototype Limitations / Future Roadmap

- **Procedural 3D Engine Rig**: Uses clean mechanical primitives (cylinders, rings, articulated rods, rotating crankthrows, dual overhead cams, valves, cutaway sleeves). Detailed CAD/glTF engine block castings, intake runners, and exhaust headers are planned future assets.
- **Physics Fidelity**: Dyno curves use parametric volumetric efficiency and friction formulas; thermal, knock, oil flow, and bearing loads are directional heuristics rather than FEA/CFD.
- **Drive Simulator**: Uses simplified longitudinal & yaw kinematics on a single oval proving ground with two lighting moods. Multi-track courses, Pacejka tire slip models, suspension travel, and additional vehicles are cleanly structured for future expansion.
- **Backend**: Local browser persistence only (`localStorage`). Spring Boot REST adapter is intentionally stubbed until the separate Java service is built.
