FROM node:20-alpine AS base

# Set working directory
WORKDIR /app

# Install pnpm globally (matching deployment.sh version)
RUN corepack enable && corepack prepare pnpm@10 --activate

# Install system dependencies
RUN apk add --no-cache rsync

# Build stage
FROM base AS builder
WORKDIR /app

# Copy root package files (matching deployment.sh ROOT_FILES)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Copy app package.json
COPY apps/chat-api/package.json ./apps/chat-api/

# Copy required library package.json files (libraries used by chat-api and their dependencies)
COPY libs/common/package.json ./libs/common/
COPY libs/database/package.json ./libs/database/
COPY libs/logger/package.json ./libs/logger/
COPY libs/error-handler/package.json ./libs/error-handler/
COPY libs/pdf-generator/package.json ./libs/pdf-generator/
COPY libs/s3/package.json ./libs/s3/
COPY libs/queue/package.json ./libs/queue/
COPY libs/auth/package.json ./libs/auth/
COPY libs/swagger/package.json ./libs/swagger/
COPY libs/payment-gateway/package.json ./libs/payment-gateway/
COPY libs/wildduck/package.json ./libs/wildduck/
COPY libs/uuid/package.json ./libs/uuid/
COPY libs/push-notification/package.json ./libs/push-notification/

# Create .npmrc to use hoisted node_modules (matching deployment.sh)
RUN echo "node-linker=hoisted" > .npmrc

# Install all dependencies (dev dependencies needed for build)
RUN pnpm install --frozen-lockfile

# Copy source files for app and required libraries (including transitive deps)
COPY apps/chat-api ./apps/chat-api
COPY libs/common ./libs/common
COPY libs/database ./libs/database
COPY libs/logger ./libs/logger
COPY libs/error-handler ./libs/error-handler
COPY libs/pdf-generator ./libs/pdf-generator
COPY libs/s3 ./libs/s3
COPY libs/queue ./libs/queue
COPY libs/auth ./libs/auth
COPY libs/swagger ./libs/swagger
COPY libs/payment-gateway ./libs/payment-gateway
COPY libs/wildduck ./libs/wildduck
COPY libs/uuid ./libs/uuid
COPY libs/push-notification ./libs/push-notification
COPY tools ./tools

# Build required libraries and app (matching deployment.sh build order)
RUN pnpm --filter @blackjet/uuid build && \
    pnpm --filter @blackjet/logger build && \
    pnpm --filter @blackjet/database build && \
    pnpm --filter @blackjet/pdf-generator build && \
    pnpm --filter @blackjet/s3 build && \
    pnpm --filter @blackjet/wildduck build && \
    pnpm --filter @blackjet/queue build && \
    pnpm --filter @blackjet/common build && \
    pnpm --filter @blackjet/error-handler build && \
    pnpm --filter @blackjet/auth build && \
    pnpm --filter @blackjet/swagger build && \
    pnpm --filter @blackjet/payment-gateway build && \
    pnpm --filter @blackjet/push-notification build && \
    pnpm --filter chat-api build

# Clean temporary files (matching deployment.sh)
RUN pnpm clean:tmp || true

# Production dependencies stage
FROM base AS prod-deps
WORKDIR /app

# Copy package files (matching deployment.sh ROOT_FILES)
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./

# Copy app package.json
COPY apps/chat-api/package.json ./apps/chat-api/

# Copy required library package.json files (libraries used by chat-api and their dependencies)
COPY libs/common/package.json ./libs/common/
COPY libs/database/package.json ./libs/database/
COPY libs/logger/package.json ./libs/logger/
COPY libs/error-handler/package.json ./libs/error-handler/
COPY libs/pdf-generator/package.json ./libs/pdf-generator/
COPY libs/s3/package.json ./libs/s3/
COPY libs/queue/package.json ./libs/queue/
COPY libs/auth/package.json ./libs/auth/
COPY libs/swagger/package.json ./libs/swagger/
COPY libs/payment-gateway/package.json ./libs/payment-gateway/
COPY libs/wildduck/package.json ./libs/wildduck/
COPY libs/uuid/package.json ./libs/uuid/
COPY libs/push-notification/package.json ./libs/push-notification/

# Create .npmrc to use hoisted node_modules
RUN echo "node-linker=hoisted" > .npmrc

# Clean node_modules first (matching deployment.sh)
RUN rm -rf node_modules

# Install production dependencies only (matching deployment.sh)
RUN pnpm install --prod --frozen-lockfile

# Clean unnecessary files from node_modules (matching deployment.sh clean_node_modules function)
RUN find node_modules -type d \( -name "test" -o -name "tests" -o -name "__tests__" \) -exec rm -rf {} + 2>/dev/null || true && \
    find node_modules -type f \( -name "*.md" -o \( -name "*.ts" -not -name "*.d.ts" \) \) -exec rm -f {} + 2>/dev/null || true

# Final image
FROM node:20-alpine AS runner
WORKDIR /app

# Set environment variables
ENV NODE_ENV production
ENV NODE_OPTIONS="--no-warnings"

# Create a non-root user with UID/GID 1000 to match AWS ubuntu user
# Handle existing node user/group gracefully
RUN (deluser node 2>/dev/null || true) && \
    (delgroup node 2>/dev/null || true) && \
    addgroup --system --gid 1000 ubuntu && \
    adduser --system --uid 1000 --ingroup ubuntu ubuntu

# Copy root files (matching deployment.sh ROOT_FILES)
COPY --from=builder --chown=ubuntu:ubuntu /app/package.json ./
COPY --from=builder --chown=ubuntu:ubuntu /app/pnpm-lock.yaml ./
COPY --from=builder --chown=ubuntu:ubuntu /app/pnpm-workspace.yaml ./

# Copy app dist and package.json
COPY --from=builder --chown=ubuntu:ubuntu /app/apps/chat-api/dist ./apps/chat-api/dist
COPY --from=builder --chown=ubuntu:ubuntu /app/apps/chat-api/package.json ./apps/chat-api/

# Create directory structure for required library packages (matching deployment.sh pattern)
RUN mkdir -p ./apps/chat-api/node_modules/@blackjet/common/dist \
    && mkdir -p ./apps/chat-api/node_modules/@blackjet/database/dist \
    && mkdir -p ./apps/chat-api/node_modules/@blackjet/logger/dist \
    && mkdir -p ./apps/chat-api/node_modules/@blackjet/error-handler/dist \
    && mkdir -p ./apps/chat-api/node_modules/@blackjet/pdf-generator/dist \
    && mkdir -p ./apps/chat-api/node_modules/@blackjet/s3/dist \
    && mkdir -p ./apps/chat-api/node_modules/@blackjet/queue/dist \
    && mkdir -p ./apps/chat-api/node_modules/@blackjet/auth/dist \
    && mkdir -p ./apps/chat-api/node_modules/@blackjet/swagger/dist \
    && mkdir -p ./apps/chat-api/node_modules/@blackjet/payment-gateway/dist \
    && mkdir -p ./apps/chat-api/node_modules/@blackjet/wildduck/dist \
    && mkdir -p ./apps/chat-api/node_modules/@blackjet/uuid/dist \
    && mkdir -p ./apps/chat-api/node_modules/@blackjet/push-notification/dist \
    && chown -R ubuntu:ubuntu /app

# Copy built libraries to app's node_modules (matching deployment.sh copy_library_files pattern)
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/common/dist ./apps/chat-api/node_modules/@blackjet/common/dist
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/common/package.json ./apps/chat-api/node_modules/@blackjet/common/
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/database/dist ./apps/chat-api/node_modules/@blackjet/database/dist
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/database/package.json ./apps/chat-api/node_modules/@blackjet/database/
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/logger/dist ./apps/chat-api/node_modules/@blackjet/logger/dist
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/logger/package.json ./apps/chat-api/node_modules/@blackjet/logger/
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/error-handler/dist ./apps/chat-api/node_modules/@blackjet/error-handler/dist
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/error-handler/package.json ./apps/chat-api/node_modules/@blackjet/error-handler/
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/pdf-generator/dist ./apps/chat-api/node_modules/@blackjet/pdf-generator/dist
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/pdf-generator/package.json ./apps/chat-api/node_modules/@blackjet/pdf-generator/
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/s3/dist ./apps/chat-api/node_modules/@blackjet/s3/dist
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/s3/package.json ./apps/chat-api/node_modules/@blackjet/s3/
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/queue/dist ./apps/chat-api/node_modules/@blackjet/queue/dist
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/queue/package.json ./apps/chat-api/node_modules/@blackjet/queue/
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/auth/dist ./apps/chat-api/node_modules/@blackjet/auth/dist
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/auth/package.json ./apps/chat-api/node_modules/@blackjet/auth/
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/swagger/dist ./apps/chat-api/node_modules/@blackjet/swagger/dist
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/swagger/package.json ./apps/chat-api/node_modules/@blackjet/swagger/
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/payment-gateway/dist ./apps/chat-api/node_modules/@blackjet/payment-gateway/dist
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/payment-gateway/package.json ./apps/chat-api/node_modules/@blackjet/payment-gateway/
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/wildduck/dist ./apps/chat-api/node_modules/@blackjet/wildduck/dist
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/wildduck/package.json ./apps/chat-api/node_modules/@blackjet/wildduck/
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/uuid/dist ./apps/chat-api/node_modules/@blackjet/uuid/dist
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/uuid/package.json ./apps/chat-api/node_modules/@blackjet/uuid/
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/push-notification/dist ./apps/chat-api/node_modules/@blackjet/push-notification/dist
COPY --from=builder --chown=ubuntu:ubuntu /app/libs/push-notification/package.json ./apps/chat-api/node_modules/@blackjet/push-notification/

# Copy production dependencies (matching deployment.sh finalize_deployment)
COPY --from=prod-deps --chown=ubuntu:ubuntu /app/node_modules ./node_modules

# Set user
USER ubuntu

# Start the app
CMD ["node", "apps/chat-api/dist/src/main.js"]
