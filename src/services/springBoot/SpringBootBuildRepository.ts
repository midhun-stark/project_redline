import { EngineConfig, SavedBuild } from '@/types/engine'
import { ApiClientConfig, IBuildRepository } from '@/services/interfaces'

/**
 * Planned Java Spring Boot REST adapter skeleton.
 * NOT connected to a live backend in this initial prototype.
 *
 * Planned Spring Boot endpoints:
 *   GET    /api/v1/builds
 *   GET    /api/v1/builds/{id}
 *   POST   /api/v1/builds
 *   PUT    /api/v1/builds/{id}
 *   POST   /api/v1/builds/{id}/duplicate
 *   DELETE /api/v1/builds/{id}
 */
export const DEFAULT_SPRING_API_CONFIG: ApiClientConfig = {
  baseUrl: import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:8080/api/v1',
  timeoutMs: 8000,
  mode: 'local',
}

export class SpringBootBuildRepository implements IBuildRepository {
  readonly backendName = 'spring-boot-rest' as const

  constructor(private readonly config: ApiClientConfig = DEFAULT_SPRING_API_CONFIG) {}

  private notImplemented(): never {
    throw new Error(
      `Spring Boot REST backend (${this.config.baseUrl}) is not running in this initial prototype. Switch service registry mode to 'local'.`
    )
  }

  async listBuilds(): Promise<SavedBuild[]> {
    // Future: fetch(`${this.config.baseUrl}/builds`).then(r => r.json())
    return this.notImplemented()
  }

  async getBuildById(_id: string): Promise<SavedBuild | null> {
    return this.notImplemented()
  }

  async saveBuild(_config: EngineConfig, _existingId?: string, _tags?: string[]): Promise<SavedBuild> {
    return this.notImplemented()
  }

  async duplicateBuild(_id: string): Promise<SavedBuild> {
    return this.notImplemented()
  }

  async deleteBuild(_id: string): Promise<void> {
    return this.notImplemented()
  }

  async resetDemoBuilds(): Promise<SavedBuild[]> {
    return this.notImplemented()
  }
}
