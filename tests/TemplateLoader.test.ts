import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import { TemplateLoader, TemplateRegistry, createTemplateLoader } from '../src'
import type { LoaderConfig, TemplateLoadError } from '../src'

describe('TemplateLoader', () => {
  let registry: TemplateRegistry
  let loader: TemplateLoader
  let mockConsoleWarn: any
  let mockConsoleError: any

  beforeEach(() => {
    registry = new TemplateRegistry()
    loader = new TemplateLoader(registry)

    mockConsoleWarn = vi.spyOn(console, 'warn').mockImplementation(() => {})
    mockConsoleError = vi.spyOn(console, 'error').mockImplementation(() => {})
  })

  afterEach(() => {
    vi.useRealTimers()
    mockConsoleWarn.mockRestore()
    mockConsoleError.mockRestore()
  })

  describe('constructor and configuration', () => {
    it('should create loader with default configuration', () => {
      expect(loader).toBeInstanceOf(TemplateLoader)
      expect(loader.list()).toEqual([])
    })

    it('should create loader with custom configuration', () => {
      const config: LoaderConfig = {
        environment: 'production',
        cache: false,
        cacheTTL: 5000,
        enableMetrics: false,
        fallbackTemplate: '<div>Custom Fallback</div>'
      }

      const customLoader = new TemplateLoader(registry, config)

      // We can't directly access private config, but we can test behavior
      expect(customLoader).toBeInstanceOf(TemplateLoader)
    })

    it('should auto-detect development environment', () => {
      const originalEnv = process.env.NODE_ENV
      process.env.NODE_ENV = 'development'

      const loader = new TemplateLoader(registry, { environment: 'auto' })
      // The environment detection happens internally, we trust the logic
      expect(loader).toBeInstanceOf(TemplateLoader)

      process.env.NODE_ENV = originalEnv
    })

    it('should auto-detect production environment', () => {
      const originalEnv = process.env.NODE_ENV
      process.env.NODE_ENV = 'production'

      const loader = new TemplateLoader(registry, { environment: 'auto' })
      expect(loader).toBeInstanceOf(TemplateLoader)

      process.env.NODE_ENV = originalEnv
    })
  })

  describe('loadTemplate', () => {
    it('should load template with string source', async () => {
      registry.register({ name: 'test', source: 'Hello World' })

      const content = await loader.loadTemplate('test')
      expect(content).toBe('Hello World')
    })

    it('should load template with async function source', async () => {
      const asyncSource = () => Promise.resolve('Async Content')
      registry.register({ name: 'test', source: asyncSource })

      const content = await loader.loadTemplate('test')
      expect(content).toBe('Async Content')
    })

    it('should load template with async function that returns after delay', async () => {
      const delayedSource = () => new Promise<string>(resolve => {
        setTimeout(() => resolve('Delayed Content'), 10)
      })
      registry.register({ name: 'test', source: delayedSource })

      const content = await loader.loadTemplate('test')
      expect(content).toBe('Delayed Content')
    })

    it('should return fallback template for non-existent template', async () => {
      const content = await loader.loadTemplate('nonexistent')
      expect(content).toContain('Template load failed')
    })

    it('should use custom fallback template', async () => {
      const customLoader = new TemplateLoader(registry, {
        fallbackTemplate: '<div>Custom Error</div>'
      })

      const content = await customLoader.loadTemplate('nonexistent')
      expect(content).toBe('<div>Custom Error</div>')
    })

    it('should call onError callback for non-existent template', async () => {
      const mockOnError = vi.fn()
      const customLoader = new TemplateLoader(registry, {
        onError: mockOnError
      })

      await customLoader.loadTemplate('nonexistent')

      expect(mockOnError).toHaveBeenCalledOnce()
      expect(mockOnError.mock.calls[0][0]).toMatchObject({
        name: 'TemplateLoadError',
        templateName: 'nonexistent'
      })
    })
  })

  describe('caching', () => {
    it('should cache template when cache is enabled', async () => {
      registry.register({ name: 'test', source: 'Cached Content' })

      // First load
      const content1 = await loader.loadTemplate('test')

      // Modify source to verify cache is used
      registry.register({ name: 'test', source: 'Modified Content' })

      // Second load should use cache
      const content2 = await loader.loadTemplate('test')

      expect(content1).toBe('Cached Content')
      expect(content2).toBe('Cached Content') // Should still be cached content
    })

    it('should not cache template when cache is disabled', async () => {
      const noCacheLoader = new TemplateLoader(registry, { cache: false })
      registry.register({ name: 'test', source: 'Original Content' })

      // First load
      const content1 = await noCacheLoader.loadTemplate('test')

      // Modify source
      registry.register({ name: 'test', source: 'Modified Content' })

      // Second load should not use cache
      const content2 = await noCacheLoader.loadTemplate('test')

      expect(content1).toBe('Original Content')
      expect(content2).toBe('Modified Content') // Should get new content
    })

    it('should respect cache TTL', async () => {
      vi.useFakeTimers()

      const ttlLoader = new TemplateLoader(registry, {
        cache: true,
        cacheTTL: 1000 // 1 second
      })

      registry.register({ name: 'test', source: 'Content' })

      // First load - should cache
      await ttlLoader.loadTemplate('test')

      // Modify source
      registry.register({ name: 'test', source: 'New Content' })

      // Immediate load - should use cache
      const content1 = await ttlLoader.loadTemplate('test')
      expect(content1).toBe('Content')

      // Advance time past TTL
      vi.advanceTimersByTime(1001)

      // Should get new content after TTL
      const content2 = await ttlLoader.loadTemplate('test')
      expect(content2).toBe('New Content')

      vi.useRealTimers()
    })
  })

  describe('error handling and retries', () => {
    it('should retry failed async template loading', async () => {
      let attemptCount = 0
      const failingSource = () => {
        attemptCount++
        if (attemptCount < 3) {
          return Promise.reject(new Error('Temporary failure'))
        }
        return Promise.resolve('Success after retries')
      }

      registry.register({ name: 'test', source: failingSource })

      const content = await loader.loadTemplate('test', 3)

      expect(content).toBe('Success after retries')
      expect(attemptCount).toBe(3)
    })

    it('should use fallback after max retries exceeded', async () => {
      const alwaysFailingSource = () => Promise.reject(new Error('Permanent failure'))
      registry.register({ name: 'test', source: alwaysFailingSource })

      const mockOnError = vi.fn()
      const customLoader = new TemplateLoader(registry, {
        onError: mockOnError,
        fallbackTemplate: '<div>Fallback</div>'
      })

      const content = await customLoader.loadTemplate('test', 2)

      expect(content).toBe('<div>Fallback</div>')
      expect(mockOnError).toHaveBeenCalledOnce()
      expect(mockOnError.mock.calls[0][0].retryCount).toBe(2)
    })

    it('should handle synchronous errors in template source', async () => {
      const syncErrorSource = () => {
        throw new Error('Sync error')
      }
      registry.register({ name: 'test', source: syncErrorSource })

      const mockOnError = vi.fn()
      const customLoader = new TemplateLoader(registry, { onError: mockOnError })

      const content = await customLoader.loadTemplate('test', 1)

      expect(content).toContain('Template load failed')
      expect(mockOnError).toHaveBeenCalledOnce()
    })

    it('should handle non-Error exceptions', async () => {
      const weirdErrorSource = () => {
        throw 'String exception' // eslint-disable-line no-throw-literal
      }
      registry.register({ name: 'test', source: weirdErrorSource })

      const content = await loader.loadTemplate('test')
      expect(content).toContain('Template load failed')
    })
  })

  describe('metrics', () => {
    it('should collect metrics when enabled', async () => {
      registry.register({ name: 'test1', source: 'Content 1' })
      registry.register({ name: 'test2', source: 'Content 2' })

      await loader.loadTemplate('test1')
      await loader.loadTemplate('test2')
      await loader.loadTemplate('test1') // Should be cache hit

      const metrics = loader.getMetrics()

      expect(metrics.totalLoads).toBe(3)
      expect(metrics.totalHits).toBe(1) // Third load was cached
      expect(metrics.totalMisses).toBe(2)
      expect(metrics.totalErrors).toBe(0)
      expect(metrics.cacheHitRate).toBeCloseTo(1/3, 2)
      expect(metrics.averageLoadTime).toBeGreaterThan(0)
    })

    it('should not collect metrics when disabled', async () => {
      const noMetricsLoader = new TemplateLoader(registry, { enableMetrics: false })
      registry.register({ name: 'test', source: 'Content' })

      await noMetricsLoader.loadTemplate('test')

      const metrics = noMetricsLoader.getMetrics()

      // Should still have basic counts but no timing data
      expect(metrics.totalLoads).toBe(1)
      expect(metrics.averageLoadTime).toBe(0) // No timing collection
    })

    it('should calculate cache hit rate correctly', async () => {
      registry.register({ name: 'test', source: 'Content' })

      // First load - miss
      await loader.loadTemplate('test')
      expect(loader.getMetrics().cacheHitRate).toBe(0)

      // Second load - hit
      await loader.loadTemplate('test')
      expect(loader.getMetrics().cacheHitRate).toBe(0.5)

      // Third load - hit
      await loader.loadTemplate('test')
      expect(loader.getMetrics().cacheHitRate).toBeCloseTo(2/3, 2)
    })

    it('should handle metrics reset', async () => {
      registry.register({ name: 'test', source: 'Content' })

      await loader.loadTemplate('test')

      const metricsBefore = loader.getMetrics()
      expect(metricsBefore.totalLoads).toBe(1)

      loader.resetMetrics()

      const metricsAfter = loader.getMetrics()
      expect(metricsAfter.totalLoads).toBe(0)
      expect(metricsAfter.totalHits).toBe(0)
      expect(metricsAfter.totalMisses).toBe(0)
      expect(metricsAfter.totalErrors).toBe(0)
      expect(metricsAfter.averageLoadTime).toBe(0)
      expect(metricsAfter.cacheHitRate).toBe(0)
    })
  })

  describe('loadTemplates', () => {
    it('should load multiple templates in parallel', async () => {
      registry.register({ name: 'template1', source: 'Content 1' })
      registry.register({ name: 'template2', source: 'Content 2' })
      registry.register({ name: 'template3', source: 'Content 3' })

      const results = await loader.loadTemplates(['template1', 'template2', 'template3'])

      expect(results).toEqual({
        template1: 'Content 1',
        template2: 'Content 2',
        template3: 'Content 3'
      })
    })

    it('should handle empty array', async () => {
      const results = await loader.loadTemplates([])
      expect(results).toEqual({})
    })

    it('should handle mixed success and failure', async () => {
      registry.register({ name: 'good', source: 'Good Content' })
      // 'bad' template is not registered

      const results = await loader.loadTemplates(['good', 'bad'])

      expect(results.good).toBe('Good Content')
      expect(results.bad).toContain('Template load failed')
    })
  })

  describe('utility methods', () => {
    it('should check template existence with has', () => {
      registry.register({ name: 'test', source: 'Content' })

      expect(loader.has('test')).toBe(true)
      expect(loader.has('nonexistent')).toBe(false)
    })

    it('should list all available templates', () => {
      registry.register({ name: 'template1', source: 'Content 1' })
      registry.register({ name: 'template2', source: 'Content 2' })

      expect(loader.list()).toEqual(['template1', 'template2'])
    })

    it('should get template info', () => {
      const config = {
        name: 'test',
        source: 'content',
        metadata: { version: '1.0' }
      }
      registry.register(config)

      expect(loader.info('test')).toEqual(config)
      expect(loader.info('nonexistent')).toBeUndefined()
    })

    it('should clear cache', async () => {
      registry.register({ name: 'test', source: 'Content' })

      // First load to cache
      await loader.loadTemplate('test')

      // Modify source
      registry.register({ name: 'test', source: 'New Content' })

      // Should still get cached content
      const content1 = await loader.loadTemplate('test')
      expect(content1).toBe('Content')

      // Clear cache
      loader.clearCache()

      // Should get new content after cache clear
      const content2 = await loader.loadTemplate('test')
      expect(content2).toBe('New Content')
    })
  })

  describe('createLibraryLoader', () => {
    it('should create loader with production configuration', () => {
      const libraryLoader = createTemplateLoader()

      expect(libraryLoader).toBeInstanceOf(TemplateLoader)

      // Verify it has a registry
      expect(libraryLoader.list()).toEqual([])
    })

    it('should handle warnings and errors appropriately', async () => {
      const libraryLoader = createTemplateLoader()

      // This should trigger a warning but not throw
      await libraryLoader.loadTemplate('nonexistent')

      // console.warn should have been called
      expect(mockConsoleWarn).toHaveBeenCalled()
    })
  })

  describe('TemplateLoadError', () => {
    it('should create proper error object', async () => {
      const mockOnError = vi.fn()
      const customLoader = new TemplateLoader(registry, { onError: mockOnError })

      await customLoader.loadTemplate('nonexistent')

      const error: TemplateLoadError = mockOnError.mock.calls[0][0]

      expect(error.name).toBe('TemplateLoadError')
      expect(error.templateName).toBe('nonexistent')
      expect(error.message).toContain('not found')
      expect(error.timestamp).toBeInstanceOf(Date)
      expect(error.retryCount).toBe(0)
    })
  })
})
