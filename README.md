# Template Loader

[![NPM](https://img.shields.io/npm/v/@alekstar79/template-loader.svg)](https://www.npmjs.com/package/@alekstar79/template-loader)
[![GitHub repo](https://img.shields.io/badge/github-repo-green.svg?style=flat)](https://github.com/alekstar79/template-loader)
[![Typescript](https://img.shields.io/badge/TypeScript-Ready-blue?logo=typescript)]()
[![License](https://img.shields.io/badge/License-MIT-green)]()
[![Version](https://img.shields.io/badge/Version-1.0.0-orange)]()
[![Coverage](https://img.shields.io/badge/Coverage-100%25-green)]()

Universal template loading system with caching, metrics and multi-strategy support.

![Template Loader](banner.svg)

<!-- TOC -->
* [Template Loader](#template-loader)
  * [Features](#features)
  * [Installation](#installation)
  * [Usage](#usage)
    * [Basic Usage](#basic-usage)
    * [Advanced Configuration](#advanced-configuration)
  * [Metrics](#metrics)
  * [API Reference](#api-reference)
    * [TemplateRegistry](#templateregistry)
    * [TemplateLoader](#templateloader)
  * [Testing](#testing)
    * [Start tests](#start-tests)
    * [Coverage](#coverage)
  * [License](#license)
<!-- TOC -->

## Features

- 🚀 **Universal** - Works in browser and Node.js environments
- 💾 **Smart Caching** - TTL-based caching with configurable expiration
- 📊 **Metrics** - Performance monitoring and cache statistics
- 🔄 **Retry Mechanism** - Automatic retry with exponential backoff
- 🎯 **Multi-Strategy** - Support for sync/async template sources
- 🔧 **TypeScript** - Fully typed API

## Installation

```bash
npm install @alekstar79/template-loader
```

## Usage

### Basic Usage

```typescript
import { TemplateLoader, TemplateRegistry } from '@alekstar79/template-loader'

const registry = new TemplateRegistry()
const loader = new TemplateLoader(registry)

// Register templates
registry.register({ name: 'header', source: '<header>Welcome</header>' })
registry.register({
  name: 'footer',
  source: async () => {
    const response = await fetch('/templates/footer.html')
    return response.text()
  }
})

// Load templates
const header = await loader.loadTemplate('header')
const footer = await loader.loadTemplate('footer')
```

### Advanced Configuration

```typescript
const loader = new TemplateLoader(registry, {
  environment: 'production',
  cache: true,
  cacheTTL: 3600000, // 1 hour
  enableMetrics: true,
  fallbackTemplate: '<div>Template not found</div>',
  onError: (error) => console.error('Template error:', error),
  onWarn: (message) => console.warn('Template warning:', message)
})
```

## Metrics

```typescript
const metrics = loader.getMetrics()
console.log('Cache hit rate:', metrics.cacheHitRate)
console.log('Average load time:', metrics.averageLoadTime)
```

## API Reference

### TemplateRegistry

- register(config: TemplateConfig): void
- get(name: string): TemplateConfig | undefined
- has(name: string): boolean
- list(): string[]

### TemplateLoader

- loadTemplate(name: string, maxRetries?: number): Promise<string>
- loadTemplates(names: string[]): Promise<Record<string, string>>
- getMetrics(): LoaderMetrics
- clearCache(): void

## Testing

### Start tests

```shell
yarn test
yarn run test:ui  # Visual test runner
yarn run coverage # Coverage report
```

### Coverage

| File                | % Stmts | % Branch | % Funcs | % Lines |
|---------------------|---------|----------|---------|---------|
| All files           | 100     | 98.8     | 97.14   |         |
| TemplateCache.ts    | 100     | 100      | 100     |         |
| TemplateLoader.ts   | 100     | 98.24    | 94.73   |         |
| TemplateRegistry.ts | 100     | 100      | 100     |         |
| index.ts            | 100     | 100      | 100     | 100     |


## License

MIT © 2025 @alekstar79
