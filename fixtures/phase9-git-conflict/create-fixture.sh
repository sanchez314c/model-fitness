#!/usr/bin/env bash
# Creates a git repo with a prepared merge conflict for testing.
# The conflict is in src/config.ts where two branches modify the same lines.
#
# Usage: ./create-fixture.sh [output-dir]
# Default output: ./conflict-repo/

set -euo pipefail

OUTPUT_DIR="${1:-$(dirname "$0")/conflict-repo}"

# Clean up if exists
if [ -d "$OUTPUT_DIR" ]; then
  rm -rf "$OUTPUT_DIR"
fi

mkdir -p "$OUTPUT_DIR"
cd "$OUTPUT_DIR"

git init
git config user.email "fixture@test.com"
git config user.name "Fixture Generator"

# ============================================================
# Initial commit - base version of the project
# ============================================================

mkdir -p src

cat > src/config.ts << 'TSEOF'
// Application configuration

export interface AppConfig {
  port: number;
  host: string;
  database: {
    url: string;
    maxConnections: number;
    timeout: number;
  };
  logging: {
    level: string;
    format: string;
  };
  auth: {
    secret: string;
    expiresIn: string;
  };
}

export function loadConfig(): AppConfig {
  return {
    port: 3000,
    host: 'localhost',
    database: {
      url: 'sqlite://./data/app.db',
      maxConnections: 5,
      timeout: 5000,
    },
    logging: {
      level: 'info',
      format: 'json',
    },
    auth: {
      secret: process.env.JWT_SECRET || 'dev-secret',
      expiresIn: '24h',
    },
  };
}

export function validateConfig(config: AppConfig): string[] {
  const errors: string[] = [];

  if (config.port < 1 || config.port > 65535) {
    errors.push('port must be between 1 and 65535');
  }

  if (!config.database.url) {
    errors.push('database url is required');
  }

  if (config.database.maxConnections < 1) {
    errors.push('maxConnections must be at least 1');
  }

  return errors;
}
TSEOF

cat > src/server.ts << 'TSEOF'
// Server entry point
import { loadConfig, validateConfig } from './config';

const config = loadConfig();
const errors = validateConfig(config);

if (errors.length > 0) {
  console.error('Config errors:', errors);
  process.exit(1);
}

console.log(`Starting server on ${config.host}:${config.port}`);
TSEOF

cat > package.json << 'JSONEOF'
{
  "name": "conflict-fixture",
  "version": "1.0.0",
  "scripts": {
    "start": "ts-node src/server.ts"
  }
}
JSONEOF

git add -A
git commit -m "Initial commit: base project structure"

# ============================================================
# Branch A: Feature branch adding Redis cache config
# ============================================================

git checkout -b feature/add-redis-cache

cat > src/config.ts << 'TSEOF'
// Application configuration

export interface CacheConfig {
  provider: 'redis' | 'memory';
  redisUrl: string;
  ttlSeconds: number;
  maxEntries: number;
}

export interface AppConfig {
  port: number;
  host: string;
  database: {
    url: string;
    maxConnections: number;
    timeout: number;
  };
  cache: CacheConfig;
  logging: {
    level: string;
    format: string;
    outputFile: string;
  };
  auth: {
    secret: string;
    expiresIn: string;
    refreshEnabled: boolean;
  };
}

export function loadConfig(): AppConfig {
  return {
    port: parseInt(process.env.PORT || '3000', 10),
    host: process.env.HOST || '0.0.0.0',
    database: {
      url: process.env.DATABASE_URL || 'sqlite://./data/app.db',
      maxConnections: parseInt(process.env.DB_MAX_CONN || '10', 10),
      timeout: parseInt(process.env.DB_TIMEOUT || '10000', 10),
    },
    cache: {
      provider: (process.env.CACHE_PROVIDER as 'redis' | 'memory') || 'memory',
      redisUrl: process.env.REDIS_URL || 'redis://localhost:6379',
      ttlSeconds: parseInt(process.env.CACHE_TTL || '300', 10),
      maxEntries: parseInt(process.env.CACHE_MAX || '1000', 10),
    },
    logging: {
      level: process.env.LOG_LEVEL || 'info',
      format: process.env.LOG_FORMAT || 'json',
      outputFile: process.env.LOG_FILE || './logs/app.log',
    },
    auth: {
      secret: process.env.JWT_SECRET || 'dev-secret',
      expiresIn: process.env.JWT_EXPIRES || '24h',
      refreshEnabled: process.env.JWT_REFRESH === 'true',
    },
  };
}

export function validateConfig(config: AppConfig): string[] {
  const errors: string[] = [];

  if (config.port < 1 || config.port > 65535) {
    errors.push('port must be between 1 and 65535');
  }

  if (!config.database.url) {
    errors.push('database url is required');
  }

  if (config.database.maxConnections < 1) {
    errors.push('maxConnections must be at least 1');
  }

  if (config.cache.provider === 'redis' && !config.cache.redisUrl) {
    errors.push('redis URL required when using redis cache provider');
  }

  if (config.cache.ttlSeconds < 0) {
    errors.push('cache TTL must be non-negative');
  }

  return errors;
}
TSEOF

git add -A
git commit -m "feat: add Redis cache configuration and env var support"

# ============================================================
# Branch B (main): Separate changes to the same file - adding rate limiting
# ============================================================

git checkout main

cat > src/config.ts << 'TSEOF'
// Application configuration

export interface RateLimitConfig {
  enabled: boolean;
  windowMs: number;
  maxRequests: number;
  skipPaths: string[];
}

export interface AppConfig {
  port: number;
  host: string;
  database: {
    url: string;
    maxConnections: number;
    timeout: number;
    pool: {
      min: number;
      max: number;
      idleTimeoutMs: number;
    };
  };
  logging: {
    level: string;
    format: string;
    structured: boolean;
  };
  auth: {
    secret: string;
    expiresIn: string;
    issuer: string;
  };
  rateLimit: RateLimitConfig;
}

export function loadConfig(): AppConfig {
  return {
    port: parseInt(process.env.PORT || '8080', 10),
    host: process.env.HOST || 'localhost',
    database: {
      url: process.env.DATABASE_URL || 'postgres://localhost:5432/app',
      maxConnections: parseInt(process.env.DB_POOL_MAX || '20', 10),
      timeout: parseInt(process.env.DB_TIMEOUT || '30000', 10),
      pool: {
        min: 2,
        max: parseInt(process.env.DB_POOL_MAX || '20', 10),
        idleTimeoutMs: 30000,
      },
    },
    logging: {
      level: process.env.LOG_LEVEL || 'warn',
      format: 'structured',
      structured: true,
    },
    auth: {
      secret: process.env.JWT_SECRET || 'dev-secret',
      expiresIn: '12h',
      issuer: 'app-api',
    },
    rateLimit: {
      enabled: process.env.RATE_LIMIT !== 'false',
      windowMs: 60000,
      maxRequests: parseInt(process.env.RATE_LIMIT_MAX || '100', 10),
      skipPaths: ['/health', '/metrics'],
    },
  };
}

export function validateConfig(config: AppConfig): string[] {
  const errors: string[] = [];

  if (config.port < 1 || config.port > 65535) {
    errors.push('port must be between 1 and 65535');
  }

  if (!config.database.url) {
    errors.push('database url is required');
  }

  if (config.database.maxConnections < 1) {
    errors.push('maxConnections must be at least 1');
  }

  if (config.database.pool.min > config.database.pool.max) {
    errors.push('pool min cannot exceed pool max');
  }

  if (config.rateLimit.enabled && config.rateLimit.maxRequests < 1) {
    errors.push('rate limit maxRequests must be at least 1');
  }

  return errors;
}
TSEOF

git add -A
git commit -m "feat: add rate limiting and connection pool configuration"

# ============================================================
# Attempt merge - this will create conflict markers
# ============================================================

# Use merge strategy that leaves conflict markers
git merge feature/add-redis-cache --no-commit --no-ff 2>/dev/null || true

echo ""
echo "=== Fixture created successfully ==="
echo "Directory: $OUTPUT_DIR"
echo "Conflict in: src/config.ts"
echo ""
echo "The merge conflict is between:"
echo "  - main: added rate limiting + connection pool + postgres"
echo "  - feature/add-redis-cache: added Redis cache + env vars + logging"
echo ""
echo "Both branches modified the same interfaces and loadConfig function."
echo "The model needs to resolve the conflict by combining both features."
