import { describe, it, expect } from 'vitest'
import {
  TemplateLoader,
  TemplateRegistry,
  TemplateCache,
  createTemplateLoader
} from '../src'

describe('Library Exports', () => {
  it('should export TemplateLoader class', () => {
    expect(TemplateLoader).toBeDefined()
    expect(typeof TemplateLoader).toBe('function')
  })

  it('should export TemplateRegistry class', () => {
    expect(TemplateRegistry).toBeDefined()
    expect(typeof TemplateRegistry).toBe('function')
  })

  it('should export TemplateCache class', () => {
    expect(TemplateCache).toBeDefined()
    expect(typeof TemplateCache).toBe('function')
  })

  it('should export createLibraryLoader function', () => {
    expect(createTemplateLoader).toBeDefined()
    expect(typeof createTemplateLoader).toBe('function')
  })

  it('should create working instances from exports', () => {
    const registry = new TemplateRegistry()
    const cache = new TemplateCache()
    const loader = new TemplateLoader(registry)

    expect(registry).toBeInstanceOf(TemplateRegistry)
    expect(cache).toBeInstanceOf(TemplateCache)
    expect(loader).toBeInstanceOf(TemplateLoader)
  })

  it('should create library loader that works', async () => {
    const loader = createTemplateLoader()

    // Should be able to use the loader without errors
    const content = await loader.loadTemplate('nonexistent')
    expect(typeof content).toBe('string')
    expect(content).toContain('Template load failed')
  })
})
