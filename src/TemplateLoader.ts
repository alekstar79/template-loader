import type { TemplateConfig, LoaderConfig, TemplateLoadError, LoaderMetrics } from './types'
import { TemplateRegistry } from './TemplateRegistry'
import { TemplateCache } from './TemplateCache'

/**
 * Main Template Loader class with multi-strategy support
 * Features: automatic strategy selection, caching, metrics, retry mechanism
 *
 * Features:
 * - Automatic strategy selection based on the environment
 * - Built-in support for dev and prod modes
 * - Failover mechanism (if the main strategy fails)
 * - Built-in ServiceWorker support for caching
 * - Telemetry and logging
 */
export class TemplateLoader {
  private cache: TemplateCache
  private config: Required<LoaderConfig>
  private metrics: LoaderMetrics
  private retryQueue: Map<string, number> = new Map()
  public registry: TemplateRegistry

  constructor(registry: TemplateRegistry, config: LoaderConfig | null = {}) {
    this.registry = registry ?? new TemplateRegistry()
    this.cache = new TemplateCache(config?.cacheTTL)
    this.config = this.normalizeConfig(config)
    this.metrics = {
      totalLoads: 0,
      totalHits: 0,
      totalMisses: 0,
      totalErrors: 0,
      averageLoadTime: 0,
      cacheHitRate: 0
    }
  }

  private normalizeConfig(config: LoaderConfig | null = {}): Required<LoaderConfig> {
    const safeConfig = config || {}

    const env = safeConfig.environment === 'auto'
      ? (typeof process !== 'undefined' && process.env?.NODE_ENV === 'production' ? 'production' : 'development')
      : (safeConfig.environment ?? 'development')

    return {
      environment: env,
      cache: safeConfig.cache ?? true,
      cacheTTL: safeConfig.cacheTTL ?? 3600000,
      enableMetrics: safeConfig.enableMetrics ?? true,
      onError: safeConfig.onError ?? (() => {}),
      onWarn: safeConfig.onWarn ?? (() => {}),
      fallbackTemplate: safeConfig.fallbackTemplate
        ?? '<div class="template-error">Template load failed</div>'
    }
  }

  /**
   * Load template with retry and fallback support
   * @param name - Template name to load
   * @param maxRetries - Maximum number of retry attempts
   * @returns Template content as string
   */
  async loadTemplate(name: string, maxRetries: number = 2): Promise<string> {
    const startTime = performance.now()
    const retryCount = this.retryQueue.get(name) ?? 0

    this.metrics.totalLoads++

    // Check cache first if enabled
    if (this.config.cache) {
      const cached = this.cache.get(name)

      if (cached) {
        this.metrics.totalHits++
        this.updateCacheHitRate()
        return cached
      }
    }

    this.metrics.totalMisses++

    // Get template configuration
    const templateConfig = this.registry.get(name)

    if (!templateConfig) {
      const error = this.createError(
        `Template "${name}" not found. Available: ${this.registry.list().join(', ')}`,
        name,
        retryCount
      )

      this.metrics.totalErrors++
      this.config.onError(error)

      return this.config.fallbackTemplate
    }

    try {
      // Load content from source
      let content = typeof templateConfig.source === 'function'
        ? await templateConfig.source()
        : templateConfig.source

      // Validate content is a string
      if (typeof content !== 'string') {
        // Instead of throwing, handle as error and return fallback
        const error = this.createError(
          `Template source must return a string, got ${typeof content}`,
          name,
          retryCount
        )
        this.metrics.totalErrors++
        this.config.onError(error)
        return this.config.fallbackTemplate
      }

      // Cache result if enabled
      if (this.config.cache) {
        this.cache.set(name, content)
      }

      this.retryQueue.delete(name)
      this.recordLoadTime(startTime)

      return content
    } catch (error) {
      const err = error instanceof Error ? error : new Error(String(error))

      // Retry logic with exponential backoff
      if (retryCount < maxRetries) {
        this.retryQueue.set(name, retryCount + 1)
        this.config.onWarn(`Retrying template "${name}" (attempt ${retryCount + 1}/${maxRetries})`)

        // Exponential backoff delay
        await new Promise(resolve => setTimeout(resolve, Math.pow(2, retryCount) * 100))

        return this.loadTemplate(name, maxRetries)
      }

      // All retries exhausted
      const templateError = this.createError(
        `Failed to load template "${name}": ${err.message}`,
        name,
        retryCount
      )

      this.metrics.totalErrors++
      this.config.onError(templateError)
      this.retryQueue.delete(name)

      return this.config.fallbackTemplate
    }
  }

  /**
   * Load multiple templates in parallel
   * @param names - Array of template names to load
   * @returns Record of template names to their content
   */
  async loadTemplates(names: string[]): Promise<Record<string, string>> {
    const results: Record<string, string> = {}

    await Promise.all(
      names.map(async (name) => {
        results[name] = await this.loadTemplate(name)
      })
    )

    return results
  }

  /**
   * Get current loader metrics
   */
  getMetrics(): LoaderMetrics {
    return { ...this.metrics }
  }

  /**
   * Clear the template cache
   */
  clearCache(): void {
    this.cache.clear()
  }

  /**
   * Reset all metrics counters
   */
  resetMetrics(): void {
    this.metrics = {
      totalLoads: 0,
      totalHits: 0,
      totalMisses: 0,
      totalErrors: 0,
      averageLoadTime: 0,
      cacheHitRate: 0
    }
  }

  /**
   * Check if template exists in registry
   */
  has(name: string): boolean {
    return this.registry.has(name)
  }

  /**
   * Get list of all available templates
   */
  list(): string[] {
    return this.registry.list()
  }

  /**
   * Get template configuration information
   */
  info(name: string): TemplateConfig | undefined {
    return this.registry.get(name)
  }

  private createError(message: string, name: string, retryCount: number): TemplateLoadError {
    return Object.assign(new Error(message), {
      name: 'TemplateLoadError',
      templateName: name,
      timestamp: new Date(),
      retryCount
    })
  }

  private recordLoadTime(startTime: number): void {
    if (this.config.enableMetrics) {
      const duration = performance.now() - startTime

      // Calculate new running average
      const totalTime = this.metrics.averageLoadTime * (this.metrics.totalLoads - 1) + duration

      this.metrics.averageLoadTime = totalTime / this.metrics.totalLoads
    }
  }

  private updateCacheHitRate(): void {
    if (this.config.enableMetrics) {
      this.metrics.cacheHitRate = this.metrics.totalHits / this.metrics.totalLoads
    }
  }
}

/**
 * Utility function to create a loader with common configuration for library use
 */
export function createTemplateLoader(): TemplateLoader {
  const registry = new TemplateRegistry()

  return new TemplateLoader(registry, {
    environment: 'production',
    cache: true,
    cacheTTL: 3600000,
    enableMetrics: false,
    onWarn: (message) => console.warn(`[TemplateLoader] ${message}`),
    onError: (error) => {
      console.warn(`Template load failed: ${error.templateName}`)
    }
  })
}
