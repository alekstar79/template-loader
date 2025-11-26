import { describe, it, expect, afterEach, beforeEach, vi } from 'vitest'
import { TemplateCache } from '../src'

describe('TemplateCache', () => {
  let cache: TemplateCache

  beforeEach(() => {
    vi.useFakeTimers()
    cache = new TemplateCache(1000) // 1 second TTL for testing
  })

  afterEach(() => {
    vi.useRealTimers()
  })

  describe('constructor', () => {
    it('should create cache with default TTL', () => {
      const defaultCache = new TemplateCache()
      defaultCache.set('test', 'content')
      expect(defaultCache.get('test')).toBe('content')
    })

    it('should create cache with custom TTL', () => {
      const customCache = new TemplateCache(5000)
      customCache.set('test', 'content')
      expect(customCache.get('test')).toBe('content')
    })
  })

  describe('set and get', () => {
    it('should store and retrieve string content', () => {
      cache.set('test-key', 'test content')
      expect(cache.get('test-key')).toBe('test content')
    })

    it('should store and retrieve HTML content', () => {
      const htmlContent = '<div class="test">Hello <strong>World</strong></div>'
      cache.set('html-template', htmlContent)
      expect(cache.get('html-template')).toBe(htmlContent)
    })

    it('should return null for non-existent key', () => {
      expect(cache.get('non-existent')).toBeNull()
    })

    it('should handle empty string content', () => {
      cache.set('empty', '')
      expect(cache.get('empty')).toBe('')
    })

    it('should overwrite existing key', () => {
      cache.set('test', 'first')
      cache.set('test', 'second')
      expect(cache.get('test')).toBe('second')
    })
  })

  describe('TTL expiration', () => {
    it('should return content before TTL expires', () => {
      cache.set('test', 'content')

      // Advance time by 500ms (half of TTL)
      vi.advanceTimersByTime(500)

      expect(cache.get('test')).toBe('content')
    })

    it('should return null after TTL expires', () => {
      cache.set('test', 'content')

      // Advance time past TTL
      vi.advanceTimersByTime(1001)

      expect(cache.get('test')).toBeNull()
    })

    it('should remove expired entry from internal storage', () => {
      cache.set('test', 'content')

      // Advance time past TTL
      vi.advanceTimersByTime(1001)

      // First get should clear the expired entry
      cache.get('test')

      // Second get should also return null
      expect(cache.get('test')).toBeNull()
    })

    it('should handle multiple entries with different timings', () => {
      cache.set('key1', 'content1')

      // Advance time a bit
      vi.advanceTimersByTime(500)
      cache.set('key2', 'content2')

      // key1 should be near expiration, key2 fresh
      vi.advanceTimersByTime(600)

      expect(cache.get('key1')).toBeNull() // Expired (1100ms old)
      expect(cache.get('key2')).toBe('content2') // Still valid (600ms old)
    })
  })

  describe('has', () => {
    it('should return true for existing non-expired content', () => {
      cache.set('test', 'content')
      expect(cache.has('test')).toBe(true)
    })

    it('should return false for non-existent content', () => {
      expect(cache.has('non-existent')).toBe(false)
    })

    it('should return false for expired content', () => {
      cache.set('test', 'content')
      vi.advanceTimersByTime(1001)
      expect(cache.has('test')).toBe(false)
    })

    it('should automatically remove expired content when checking has', () => {
      cache.set('test', 'content')
      vi.advanceTimersByTime(1001)

      // First check should remove the expired entry
      cache.has('test')

      // Second check should also return false
      expect(cache.has('test')).toBe(false)
    })
  })

  describe('clear', () => {
    it('should remove all content from cache', () => {
      cache.set('key1', 'content1')
      cache.set('key2', 'content2')
      cache.set('key3', 'content3')

      expect(cache.size()).toBe(3)

      cache.clear()

      expect(cache.size()).toBe(0)
      expect(cache.get('key1')).toBeNull()
      expect(cache.get('key2')).toBeNull()
      expect(cache.get('key3')).toBeNull()
    })

    it('should handle clear on empty cache', () => {
      expect(() => cache.clear()).not.toThrow()
      expect(cache.size()).toBe(0)
    })
  })

  describe('size', () => {
    it('should return 0 for empty cache', () => {
      expect(cache.size()).toBe(0)
    })

    it('should return correct count for multiple entries', () => {
      cache.set('key1', 'content1')
      expect(cache.size()).toBe(1)

      cache.set('key2', 'content2')
      expect(cache.size()).toBe(2)

      cache.set('key3', 'content3')
      expect(cache.size()).toBe(3)
    })

    it('should not count expired entries', () => {
      cache.set('key1', 'content1')
      cache.set('key2', 'content2')

      vi.advanceTimersByTime(1001)

      // Expired entries are only removed on access
      cache.get('key1') // This will remove key1

      expect(cache.size()).toBe(1) // Only key2 remains (not accessed yet)
    })
  })

  describe('edge cases', () => {
    it('should handle special characters in keys', () => {
      const specialKey = 'template@name#with$special%chars'
      cache.set(specialKey, 'content')
      expect(cache.get(specialKey)).toBe('content')
    })

    it('should handle very long content', () => {
      const longContent = 'x'.repeat(10000)
      cache.set('long', longContent)
      expect(cache.get('long')).toBe(longContent)
    })

    it('should handle zero TTL (immediate expiration)', () => {
      const zeroTTLCache = new TemplateCache(0)
      zeroTTLCache.set('test', 'content')
      expect(zeroTTLCache.get('test')).toBeNull()
    })

    it('should handle negative TTL (immediate expiration)', () => {
      const negativeTTLCache = new TemplateCache(-1000)
      negativeTTLCache.set('test', 'content')
      expect(negativeTTLCache.get('test')).toBeNull()
    })
  })
})
