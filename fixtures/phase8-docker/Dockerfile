# =============================================================================
# PRODUCTION DOCKERFILE - Phase 8 Docker Test App
# Multi-stage build, non-root user, health check, optimized caching
# =============================================================================

# -----------------------------------------------------------------------------
# Stage 1: Production Dependencies
# -----------------------------------------------------------------------------
FROM node:22-alpine AS deps-prod
WORKDIR /app

# Install build dependencies for native modules
RUN apk add --no-cache libc6-compat

# Copy package files
COPY package.json package-lock.json* ./

# Install all dependencies then prune dev dependencies
RUN npm install && \
    npm prune --production && \
    npm cache clean --force

# -----------------------------------------------------------------------------
# Stage 2: Builder (with dev dependencies)
# -----------------------------------------------------------------------------
FROM node:22-alpine AS builder
WORKDIR /app

# Install build dependencies for native modules
RUN apk add --no-cache libc6-compat

# Copy package files
COPY package.json package-lock.json* ./

# Install all dependencies (including dev for typescript)
RUN npm install && \
    npm cache clean --force

# Copy source code
COPY . .

# Build TypeScript
RUN npm run build

# -----------------------------------------------------------------------------
# Stage 3: Production Runner
# -----------------------------------------------------------------------------
FROM node:22-alpine AS runner
WORKDIR /app

# Create non-root user with explicit uid/gid
RUN addgroup --gid 1001 --system nodejs && \
    adduser --uid 1001 --system nodejs

# Set environment to production
ENV NODE_ENV=production
ENV PORT=3000

# Copy built application and production dependencies
COPY --from=builder /app/dist ./dist
COPY --from=deps-prod /app/node_modules ./node_modules
COPY --from=builder /app/package.json ./

# Change ownership to non-root user
RUN chown -R nodejs:nodejs /app

# Switch to non-root user
USER nodejs

# Expose port
EXPOSE 3000

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=5s --retries=3 \
    CMD node -e "require('http').get('http://localhost:3000/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})"

# Start the application
CMD ["node", "dist/index.js"]
