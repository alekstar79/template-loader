/**
 * TTL-enabled cache for template content
 * Provides time-based expiration for cached templates
 */
export class TemplateCache {
  private cache: Map<string, { content: string; timestamp: number }> = new Map()
  private readonly ttl: number

  /**
   * @param ttl - Time to live in milliseconds (default: 1 hour)
   */
  constructor(ttl: number = 3600000) {
    this.ttl = ttl
  }

  /**
   * Store content in cache with current timestamp
   */
  set(key: string, content: string): void {
    this.cache.set(key, { content, timestamp: Date.now() })
  }

  /**
   * Retrieve content from cache if not expired
   * @returns Cached content or null if expired/not found
   */
  get(key: string): string | null {
    const entry = this.cache.get(key)

    if (!entry) return null

    // Handle zero or negative TTL as immediate expiration
    if (this.ttl <= 0) {
      this.cache.delete(key)
      return null
    }

    // Check TTL expiration
    if (Date.now() - entry.timestamp > this.ttl) {
      this.cache.delete(key)
      return null
    }

    return entry.content
  }

  /**
   * Check if content exists in cache and is not expired
   */
  has(key: string): boolean {
    return this.get(key) !== null
  }

  /**
   * Clear all cached content
   */
  clear(): void {
    this.cache.clear()
  }

  /**
   * Get number of items in cache
   */
  size(): number {
    return this.cache.size
  }
}