# BlackJet Chat API - Interview Assignment

Welcome to the BlackJet Chat API interview assignment. This is a real-world NestJS application that handles real-time chat functionality using WebSockets.

## Overview

The Chat API provides:
- Real-time messaging between users and admins via WebSocket
- Message persistence and retrieval
- File upload support for chat attachments
- Push notifications for new messages
- Admin dashboard for managing chat conversations

## Architecture

This project follows **Clean Architecture** principles:

```
apps/chat-api/src/
├── main.ts                    # Application entry point
├── app.module.ts              # Root NestJS module
├── modules/
│   └── chat/
│       ├── domain/            # Business entities and rules
│       ├── application/       # Use cases and handlers
│       ├── infrastructure/    # Repositories and external services
│       └── presentation/      # WebSocket gateways and DTOs
└── shared/
    ├── bootstrap/             # Application initialization
    ├── config/                # Environment configuration
    ├── infrastructure/        # Core services (DB, Redis, S3)
    └── utils/                 # Helper functions
```

### Shared Libraries

The project includes these internal libraries (in `libs/`):

| Library | Purpose |
|---------|---------|
| `@blackjet/auth` | Authentication guards and decorators |
| `@blackjet/database` | Drizzle ORM client and schemas |
| `@blackjet/logger` | Structured logging with Sentry |
| `@blackjet/common` | Shared interfaces and constants |
| `@blackjet/error-handler` | Global error handling |
| `@blackjet/s3` | AWS S3 file operations |
| `@blackjet/swagger` | API documentation |
| `@blackjet/uuid` | UUID generation |
| `@blackjet/push-notification` | Firebase push notifications |

## Getting Started

### Prerequisites

- Node.js >= 20.0.0
- pnpm >= 10.x
- PostgreSQL (or Docker)
- Redis (or Docker)

### Installation
```bash
# Install dependencies (this also builds the shared libraries)
pnpm install

# Build dependdencies
pnpm build

# Run docker database and redis locally
docker compose -f docker-compose.local-db.yml up -d

# Migrate database schemas
pnpm --filter @blackjet/database db:migrate

# Seed database with admin login credentials and permissions
DATABASE_URL=postgresql://test_db_user:test_db_password@localhost:54322/test_db pnpm --filter @blackjet/database db:seed:admins
```


### Running Locally

```bash
# Development mode (with hot reload)
pnpm dev

# Admin login
# Run the following curl command to login and retrieve auth token that's required for admin chat
curl --location 'localhost:6312/chat/v1/auth/login' \
--header 'Content-Type: application/json' \
--data-raw '{
    "email": "support@blackjet.local",
    "password": "Support123!"
}'
# Alternatively, visit the following postman url to view the request
https://www.postman.com/dev-co-s-team/workspace/chat-public/http-request/69717be95bf1ced30abc8dc4

# Postman shared collection
https://www.postman.com/dev-co-s-team/workspace/chat-public/collection/69717b9fb666861f46799077?action=share&source=copy-link&creator=46641231
You can use the postman collection shared via the above url to test chat functionality
```

### Testing it manually with postman

Included postman collection json and a video


### Starting the case study
Refer to `CASE-STUDY.md` for the case study details
