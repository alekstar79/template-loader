/**
 * Core type definitions for Template Loader library
 */

export type TemplateSource = string | (() => Promise<unknown>)

export interface TemplateConfig {
  name: string;
  source: TemplateSource;
  metadata?: {
    cached?: boolean;
    version?: string;
    description?: string;
  };
}

export interface LoaderConfig {
  environment?: 'development' | 'production' | 'auto';
  cache?: boolean;
  cacheTTL?: number; // ms
  enableMetrics?: boolean;
  onError?: (error: TemplateLoadError) => void;
  onWarn?: (message: string) => void;
  fallbackTemplate?: string;
}

export interface TemplateLoadError extends Error {
  templateName: string;
  timestamp: Date;
  retryCount: number;
  source?: string;
}

export interface LoaderMetrics {
  totalLoads: number;
  totalHits: number;
  totalMisses: number;
  totalErrors: number;
  averageLoadTime: number;  // ms
  cacheHitRate: number;     // 0-1
}