/**
 * Main library entry point
 * Universal template loading system with caching, metrics and multi-strategy support
 */

export { TemplateLoader, createTemplateLoader } from './TemplateLoader'
export { TemplateRegistry } from './TemplateRegistry'
export { TemplateCache } from './TemplateCache'

export type {
  TemplateConfig,
  TemplateLoadError,
  LoaderMetrics,
  TemplateSource,
  LoaderConfig
} from './types'
