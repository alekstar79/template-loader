import { describe, it, expect, beforeEach } from 'vitest'
import { TemplateRegistry } from '../src'
import type { TemplateConfig, TemplateSource } from '../src'

describe('TemplateRegistry', () => {
  let registry: TemplateRegistry

  beforeEach(() => {
    registry = new TemplateRegistry()
  })

  describe('register', () => {
    it('should register template with string source', () => {
      const config: TemplateConfig = {
        name: 'test-template',
        source: '<div>Test</div>'
      }

      registry.register(config)

      expect(registry.has('test-template')).toBe(true)
      expect(registry.get('test-template')).toEqual(config)
    })

    it('should register template with async function source', () => {
      const asyncSource: TemplateSource = async () => '<div>Async</div>'
      const config: TemplateConfig = {
        name: 'async-template',
        source: asyncSource
      }

      registry.register(config)

      expect(registry.has('async-template')).toBe(true)
      expect(registry.get('async-template')?.source).toBe(asyncSource)
    })

    it('should throw error when template name is empty', () => {
      const config: TemplateConfig = {
        name: '',
        source: 'content'
      }

      expect(() => registry.register(config)).toThrow('Template name cannot be empty')
    })

    it('should throw error when template name is only whitespace', () => {
      const config: TemplateConfig = {
        name: '   ',
        source: 'content'
      }

      expect(() => registry.register(config)).toThrow('Template name cannot be empty')
    })

    it('should overwrite existing template with same name', () => {
      const config1: TemplateConfig = {
        name: 'test',
        source: 'original'
      }
      const config2: TemplateConfig = {
        name: 'test',
        source: 'updated'
      }

      registry.register(config1)
      registry.register(config2)

      expect(registry.get('test')?.source).toBe('updated')
    })
  })

  describe('registerBulk', () => {
    it('should register multiple templates from record', async () => {
      const sources: Record<string, TemplateSource> = {
        'template1': 'content1',
        'template2': 'content2',
        'template3': async () => 'async-content'
      }

      await registry.registerBulk(sources)

      expect(registry.has('template1')).toBe(true)
      expect(registry.has('template2')).toBe(true)
      expect(registry.has('template3')).toBe(true)
      expect(registry.list()).toHaveLength(3)
    })

    it('should handle empty record', async () => {
      const sources: Record<string, TemplateSource> = {}

      await registry.registerBulk(sources)

      expect(registry.list()).toHaveLength(0)
    })
  })

  describe('get', () => {
    it('should return undefined for non-existent template', () => {
      expect(registry.get('non-existent')).toBeUndefined()
    })

    it('should return exact template configuration', () => {
      const config: TemplateConfig = {
        name: 'test',
        source: 'content',
        metadata: { version: '1.0', cached: true }
      }

      registry.register(config)
      const result = registry.get('test')

      expect(result).toEqual(config)
    })
  })

  describe('has', () => {
    it('should return false for non-existent template', () => {
      expect(registry.has('non-existent')).toBe(false)
    })

    it('should return true for existing template', () => {
      registry.register({ name: 'test', source: 'content' })
      expect(registry.has('test')).toBe(true)
    })
  })

  describe('remove', () => {
    it('should remove existing template', () => {
      registry.register({ name: 'test', source: 'content' })
      expect(registry.has('test')).toBe(true)

      registry.remove('test')
      expect(registry.has('test')).toBe(false)
    })

    it('should handle removing non-existent template', () => {
      expect(() => registry.remove('non-existent')).not.toThrow()
    })
  })

  describe('list', () => {
    it('should return empty array for empty registry', () => {
      expect(registry.list()).toEqual([])
    })

    it('should return all template names in insertion order', () => {
      registry.register({ name: 'z-template', source: 'content' })
      registry.register({ name: 'a-template', source: 'content' })
      registry.register({ name: 'm-template', source: 'content' })

      expect(registry.list()).toEqual(['z-template', 'a-template', 'm-template'])
    })
  })

  describe('clear', () => {
    it('should remove all templates', () => {
      registry.register({ name: 'test1', source: 'content1' })
      registry.register({ name: 'test2', source: 'content2' })

      expect(registry.list()).toHaveLength(2)

      registry.clear()

      expect(registry.list()).toHaveLength(0)
      expect(registry.has('test1')).toBe(false)
      expect(registry.has('test2')).toBe(false)
    })

    it('should handle clear on empty registry', () => {
      expect(() => registry.clear()).not.toThrow()
      expect(registry.list()).toEqual([])
    })
  })

  describe('getMetadata', () => {
    it('should return metadata for template', () => {
      const metadata = { version: '1.0', description: 'Test template', cached: true }
      registry.register({
        name: 'test',
        source: 'content',
        metadata
      })

      expect(registry.getMetadata('test')).toEqual(metadata)
    })

    it('should return undefined for template without metadata', () => {
      registry.register({ name: 'test', source: 'content' })
      expect(registry.getMetadata('test')).toBeUndefined()
    })

    it('should return undefined for non-existent template', () => {
      expect(registry.getMetadata('non-existent')).toBeUndefined()
    })
  })
})
