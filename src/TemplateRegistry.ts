import type { TemplateConfig, TemplateSource } from './types'

/**
 * Template registry with metadata support
 * Manages template configurations and provides lookup capabilities
 */
export class TemplateRegistry {
  private templates: Map<string, TemplateConfig> = new Map()
  private lastUpdated: Map<string, number> = new Map()

  /**
   * Register a template configuration
   * @throws Error if template name is empty
   */
  register(config: TemplateConfig): void {
    if (!config.name.trim()) {
      throw new Error('Template name cannot be empty')
    }

    this.templates.set(config.name, config)
    this.lastUpdated.set(config.name, Date.now())
  }

  /**
   * Register multiple templates from a record of sources
   */
  async registerBulk(sources: Record<string, TemplateSource>): Promise<void> {
    for (const [name, source] of Object.entries(sources)) {
      this.register({ name, source })
    }
  }

  /**
   * Get template configuration by name
   */
  get(name: string): TemplateConfig | undefined {
    return this.templates.get(name)
  }

  /**
   * Check if template exists in registry
   */
  has(name: string): boolean {
    return this.templates.has(name)
  }

  /**
   * Remove template from registry
   */
  remove(name: string): void {
    this.templates.delete(name)
    this.lastUpdated.delete(name)
  }

  /**
   * Get list of all registered template names
   */
  list(): string[] {
    return Array.from(this.templates.keys())
  }

  /**
   * Clear all templates from registry
   */
  clear(): void {
    this.templates.clear()
    this.lastUpdated.clear()
  }

  /**
   * Get metadata for a template
   */
  getMetadata(name: string): any {
    return this.templates.get(name)?.metadata
  }
}