import {
  CompatibilityIssue,
  ComponentOption,
  EngineConfig,
  PerformanceEstimate,
  SavedBuild,
  WorkshopCategory,
} from '@/types/engine'

/**
 * Typed service interfaces isolating data access and computation.
 * A future Java Spring Boot backend can implement these exact contracts
 * over REST/JSON without rewriting UI components.
 */
export interface IBuildRepository {
  readonly backendName: 'local-storage' | 'spring-boot-rest'
  listBuilds(): Promise<SavedBuild[]>
  getBuildById(id: string): Promise<SavedBuild | null>
  saveBuild(config: EngineConfig, existingId?: string, tags?: string[]): Promise<SavedBuild>
  duplicateBuild(id: string): Promise<SavedBuild>
  deleteBuild(id: string): Promise<void>
  resetDemoBuilds(): Promise<SavedBuild[]>
}

export interface IComponentCatalogService {
  listAllComponents(): Promise<ComponentOption[]>
  listByCategory(category: WorkshopCategory): Promise<ComponentOption[]>
  getComponentById(id: string): Promise<ComponentOption | null>
}

export interface IPerformanceService {
  estimate(config: EngineConfig): Promise<PerformanceEstimate>
  validate(config: EngineConfig): Promise<CompatibilityIssue[]>
}

export interface ApiClientConfig {
  baseUrl: string
  timeoutMs: number
  mode: 'local' | 'spring-boot'
}
