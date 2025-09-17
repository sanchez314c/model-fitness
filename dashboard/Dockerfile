# =============================================================================
# Multi-stage Dockerfile for Model Fitness Dashboard (SvelteKit + Node.js)
# =============================================================================

# -----------------------------------------------------------------------------
# Stage 1: Dependencies
# -----------------------------------------------------------------------------
FROM node:20-alpine AS dependencies

# Install build dependencies for native modules (better-sqlite3)
RUN apk add --no-cache python3 make g++

WORKDIR /app

# Copy package files first for optimal layer caching
COPY package.json package-lock.json ./

# Install all dependencies (dev + production)
# npm ci is faster and more reliable than npm install
RUN npm ci --include=dev

# -----------------------------------------------------------------------------
# Stage 2: Builder
# -----------------------------------------------------------------------------
FROM node:20-alpine AS builder

WORKDIR /app

# Copy node_modules from dependencies stage
COPY --from=dependencies /app/node_modules ./node_modules

# Copy source code
COPY . .

# Build the SvelteKit application
# SvelteKit adapter-node outputs to build/ directory
RUN npm run build

# -----------------------------------------------------------------------------
# Stage 3: Production Runner
# -----------------------------------------------------------------------------
FROM node:20-alpine AS production

# Install runtime dependencies only
# better-sqlite3 needs libc compatibility
RUN apk add --no-cache libc6-compat

# Create non-root user for security
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 sveltekit

WORKDIR /app

# Copy package files
COPY package.json package-lock.json ./

# Install only production dependencies
RUN npm ci --omit=dev --ignore-scripts

# Copy built application from builder stage
COPY --from=builder --chown=sveltekit:nodejs /app/build ./build

# Copy static assets if any exist
COPY --chown=sveltekit:nodejs static ./static

# Set ownership to non-root user
RUN chown -R sveltekit:nodejs /app

# Switch to non-root user
USER sveltekit

# Expose the default port (configurable via ENV)
EXPOSE 3000

# Set environment to production
ENV NODE_ENV=production
ENV PORT=3000
ENV HOST=0.0.0.0

# Health check - probes the root endpoint
# Interval: 30s, Timeout: 3s, Start period: 5s, Retries: 3
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD node -e "require('http').get('http://localhost:' + process.env.PORT + '/', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start the application
# adapter-node builds a server entry point at build/index.js
CMD ["node", "build/index.js"]
