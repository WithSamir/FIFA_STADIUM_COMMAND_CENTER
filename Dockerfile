# ============================================================
# Antigravity App — FIFA World Cup 2026
# Production Dockerfile for Google Cloud Run
#
# Multi-stage build:
#   Stage 1 (builder): Install all deps, compile TypeScript
#   Stage 2 (runner):  Copy only production artifacts for minimal image
# ============================================================

# --- Stage 1: Build ---
FROM node:20-alpine AS builder

WORKDIR /app

# Copy dependency manifests first (Docker cache optimisation)
COPY package.json package-lock.json* ./

# Install ALL dependencies (including devDependencies for tsc)
RUN npm ci

# Copy source code and TypeScript config
COPY tsconfig.json ./
COPY src/ ./src/

# Compile TypeScript → dist/
RUN npm run build

# --- Stage 2: Production Runner ---
FROM node:20-alpine AS runner

WORKDIR /app

# Set production environment
ENV NODE_ENV=production

# Copy dependency manifest and install production-only deps
COPY package.json package-lock.json* ./
RUN npm ci --omit=dev && npm cache clean --force

# Copy compiled JavaScript from builder stage
COPY --from=builder /app/dist ./dist

# Copy static frontend assets (served by Express)
COPY src/public ./dist/public

# Cloud Run sets the PORT env var — Express reads it from env config
EXPOSE 8080
ENV PORT=8080

# Run the production server
CMD ["node", "dist/server.js"]
