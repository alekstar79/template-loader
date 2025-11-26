import { describe, it, expect, vi, afterEach, beforeEach } from 'vitest'
import { TemplateCache } from '../src'

describe('TemplateCache Comprehensive Coverage', () => {
  let cache: TemplateCache

  beforeEach(() => {
    vi.useFakeTimers()
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('TTL edge cases', () => {
    it('should handle zero TTL - immediate expiration', () => {
      cache = new TemplateCache(0)
      cache.set('test', 'content')
      expect(cache.get('test')).toBeNull()
    })

    it('should handle negative TTL - immediate expiration', () => {
      cache = new TemplateCache(-1000)
      cache.set('test', 'content')
      expect(cache.get('test')).toBeNull()
    })

    it('should handle very large TTL', () => {
      cache = new TemplateCache(Number.MAX_SAFE_INTEGER)
      cache.set('test', 'content')
      expect(cache.get('test')).toBe('content')
    })

    it('should handle TTL as Infinity', () => {
      cache = new TemplateCache(Infinity)
      cache.set('test', 'content')

      // Advance time significantly
      vi.advanceTimersByTime(1000 * 60 * 60 * 24 * 365) // 1 year

      expect(cache.get('test')).toBe('content') // Should never expire
    })
  })

  describe('cache access patterns', () => {
    it('should handle repeated gets on same key', () => {
      cache = new TemplateCache(1000)
      cache.set('test', 'content')

      expect(cache.get('test')).toBe('content')
      expect(cache.get('test')).toBe('content') // Second get
      expect(cache.get('test')).toBe('content') // Third get
    })

    it('should handle has then get pattern', () => {
      cache = new TemplateCache(1000)
      cache.set('test', 'content')

      expect(cache.has('test')).toBe(true)
      expect(cache.get('test')).toBe('content')
    })

    it('should handle get then has pattern', () => {
      cache = new TemplateCache(1000)
      cache.set('test', 'content')

      expect(cache.get('test')).toBe('content')
      expect(cache.has('test')).toBe(true)
    })

    it('should handle size after multiple operations', () => {
      cache = new TemplateCache(1000)

      expect(cache.size()).toBe(0)

      cache.set('key1', 'content1')
      expect(cache.size()).toBe(1)

      cache.set('key2', 'content2')
      expect(cache.size()).toBe(2)

      cache.get('key1') // Access doesn't change size
      expect(cache.size()).toBe(2)

      cache.get('nonexistent') // Doesn't change size
      expect(cache.size()).toBe(2)
    })
  })

  describe('expiration cleanup', () => {
    it('should clean up expired entries on subsequent access', () => {
      cache = new TemplateCache(500)

      cache.set('key1', 'content1')
      cache.set('key2', 'content2')

      vi.advanceTimersByTime(600) // Both expire

      // First access cleans up that entry
      expect(cache.get('key1')).toBeNull()
      expect(cache.size()).toBe(1) // key2 still in map but expired

      expect(cache.get('key2')).toBeNull() // Cleans up key2
      expect(cache.size()).toBe(0)
    })

    it('should handle mixed expiration times', () => {
      cache = new TemplateCache(1000)

      cache.set('key1', 'content1')
      vi.advanceTimersByTime(500)
      cache.set('key2', 'content2')

      // key1: 500ms old, key2: 0ms old
      vi.advanceTimersByTime(600)

      // key1: 1100ms (expired), key2: 600ms (valid)
      expect(cache.get('key1')).toBeNull()
      expect(cache.get('key2')).toBe('content2')
    })
  })
})
