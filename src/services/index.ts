import { LocalBuildRepository } from '@/services/local/localBuildRepository'
import { SpringBootBuildRepository } from '@/services/springBoot/SpringBootBuildRepository'
import { IBuildRepository, IComponentCatalogService, IPerformanceService } from '@/services/interfaces'
import { COMPONENT_CATALOG, getComponentById, getComponentsByCategory } from '@/data/catalog'
import { estimatePerformance, validateEngineConfig } from '@/engine/physics'

const USE_SPRING_BOOT = import.meta.env.VITE_DATA_BACKEND === 'spring-boot'

export const buildRepository: IBuildRepository = USE_SPRING_BOOT
  ? new SpringBootBuildRepository()
  : new LocalBuildRepository()

export const catalogService: IComponentCatalogService = {
  async listAllComponents() {
    return COMPONENT_CATALOG
  },
  async listByCategory(category) {
    return getComponentsByCategory(category)
  },
  async getComponentById(id) {
    return getComponentById(id) ?? null
  },
}

export const performanceService: IPerformanceService = {
  async estimate(config) {
    return estimatePerformance(config)
  },
  async validate(config) {
    return validateEngineConfig(config)
  },
}
