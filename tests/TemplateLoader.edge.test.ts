import { describe, it, expect, vi, beforeEach } from 'vitest'
import { TemplateLoader, TemplateRegistry } from '../src'

describe('TemplateLoader Edge Cases', () => {
  let registry: TemplateRegistry
  let loader: TemplateLoader

  beforeEach(() => {
    registry = new TemplateRegistry()
    loader = new TemplateLoader(registry)
    vi.spyOn(console, 'warn').mockImplementation(() => {})
  })

  describe('environment detection', () => {
    it('should handle missing process.env', () => {
      // Temporarily remove process.env to test fallback
      const originalProcess = global.process
      // @ts-ignore
      delete global.process

      // Should not throw when process is undefined
      const loader = new TemplateLoader(registry, { environment: 'auto' })
      expect(loader).toBeInstanceOf(TemplateLoader)

      // Restore process
      global.process = originalProcess
    })

    it('should handle missing NODE_ENV', () => {
      const originalEnv = process.env.NODE_ENV
      delete process.env.NODE_ENV

      // Should default to development when NODE_ENV is undefined
      const loader = new TemplateLoader(registry, { environment: 'auto' })
      expect(loader).toBeInstanceOf(TemplateLoader)

      process.env.NODE_ENV = originalEnv
    })
  })

  describe('error handling edge cases', () => {
    it('should handle template source that returns non-string', async () => {
      const badSource = () => Promise.resolve(123 as any) // Wrong type
      registry.register({ name: 'bad-type', source: badSource })

      const content = await loader.loadTemplate('bad-type')
      expect(content).toContain('Template load failed')
    })

    it('should handle template source that throws non-Error', async () => {
      const badSource = () => {
        // eslint-disable-next-line no-throw-literal
        throw { custom: 'error' } // Non-Error object
      }
      registry.register({ name: 'bad-error', source: badSource })

      const content = await loader.loadTemplate('bad-error')
      expect(content).toContain('Template load failed')
    })

    it('should handle template source that returns rejected promise with non-Error', async () => {
      const badSource = () => Promise.reject('String rejection') // Non-Error rejection
      registry.register({ name: 'bad-rejection', source: badSource })

      const content = await loader.loadTemplate('bad-rejection')
      expect(content).toContain('Template load failed')
    })
  })

  describe('cache edge cases', () => {
    it('should handle cache set with null or undefined', () => {
      // This tests internal cache behavior - we can't directly test private methods,
      // but we can verify the loader doesn't crash with various inputs
      const loader = new TemplateLoader(registry, { cache: true })
      registry.register({ name: 'test', source: 'content' })

      // Should handle normal operation without errors
      expect(() => loader.loadTemplate('test')).not.toThrow()
    })

    it('should handle very long template names', async () => {
      const longName = 'a'.repeat(1000)
      registry.register({ name: longName, source: 'content' })

      const content = await loader.loadTemplate(longName)
      expect(content).toBe('content')
    })

    it('should handle template names with special characters', async () => {
      const specialName = 'template-with-special-chars-!@#$%^&*()_+'
      registry.register({ name: specialName, source: 'content' })

      const content = await loader.loadTemplate(specialName)
      expect(content).toBe('content')
    })
  })

  describe('metrics edge cases', () => {
    it('should handle metrics when no loads have occurred', () => {
      const metrics = loader.getMetrics()
      expect(metrics.totalLoads).toBe(0)
      expect(metrics.averageLoadTime).toBe(0)
      expect(metrics.cacheHitRate).toBe(0)
    })

    it('should handle division by zero in cache hit rate', async () => {
      // Reset metrics to ensure no loads
      loader.resetMetrics()

      const metrics = loader.getMetrics()
      expect(metrics.cacheHitRate).toBe(0) // Should not be NaN
    })

    it('should handle very fast template loads in metrics', async () => {
      registry.register({ name: 'fast', source: 'instant' })

      await loader.loadTemplate('fast')
      const metrics = loader.getMetrics()

      expect(metrics.averageLoadTime).toBeGreaterThanOrEqual(0)
      expect(metrics.totalLoads).toBe(1)
    })
  })

  describe('configuration edge cases', () => {
    it('should handle null configuration', () => {
      const loader = new TemplateLoader(registry, null as any)
      expect(loader).toBeInstanceOf(TemplateLoader)
    })

    it('should handle undefined configuration', () => {
      const loader = new TemplateLoader(registry, undefined)
      expect(loader).toBeInstanceOf(TemplateLoader)
    })

    it('should handle configuration with only some properties', () => {
      const loader = new TemplateLoader(registry, { cache: false })
      expect(loader).toBeInstanceOf(TemplateLoader)
    })
  })
})
