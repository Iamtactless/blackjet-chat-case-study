# Senior Backend Engineer Interview Case Study

## Real-Time Session Transfer Between Admins

---

## Overview

You will implement a **session transfer feature** that allows an admin to transfer an active chat session to another admin. This is a common scenario in customer support systems for escalations, shift changes, or routing to specialists.

This assignment tests your ability to:
- Coordinate state across multiple connected clients in real-time
- Handle edge cases and race conditions
- Follow established architectural patterns
- Write clean, maintainable TypeScript code

---

## Background

The chat-api uses:
- **NestJS** with WebSocket gateways (Socket.IO)
- **Clean Architecture** (Domain → Application → Infrastructure → Presentation)
- **Redis** for cross-server event propagation and presence
- **PostgreSQL** with Drizzle ORM for persistence
- **Zod** for DTO validation

Review the existing codebase structure before starting:
```
src/modules/chat/
├── domain/           # Entities, constants, types
├── application/      # Handlers and use cases
├── infrastructure/   # Services, repositories
└── presentation/     # Gateways, DTOs
```

---

## Requirements

### Core Flow

1. **Admin A** initiates a transfer request for a session to **Admin B**
2. **Admin B** receives a real-time notification with session details
3. **Admin B** accepts or declines the transfer
4. On **accept**:
   - Session ownership transfers atomically
   - Both admins receive confirmation
   - Customer sees a system message about the handoff
5. On **decline**:
   - Admin A is notified
   - Admin A can choose another admin

### Events to Implement

| Event (Emit) | Direction | Description |
|-------------|-----------|-------------|
| `request_session_transfer` | Admin A → Server | Initiate transfer request |
| `respond_session_transfer` | Admin B → Server | Accept or decline |
| `cancel_session_transfer` | Admin A → Server | Cancel pending request |

| Event (Listen) | Direction | Description |
|---------------|-----------|-------------|
| `session_transfer_requested` | Server → Admin B | Incoming transfer request |
| `session_transfer_accepted` | Server → Admin A | Transfer was accepted |
| `session_transfer_declined` | Server → Admin A | Transfer was declined |
| `session_transfer_cancelled` | Server → Admin B | Request was cancelled |
| `session_transfer_completed` | Server → Both Admins | Final confirmation |
| `session_transferred` | Server → Customer | System message about new admin |

### Edge Cases

1. **Timeout**: Transfer request expires after 30 seconds with no response
2. **Admin B goes offline**: Detect disconnection and notify Admin A
3. **Race condition**: Admin A transfers while Admin B went offline

### Data Model

You may need to track pending transfers. Suggested schema:

```typescript
// Transfer request state
interface SessionTransferRequest {
  id: string;
  sessionId: string;
  fromAdminId: string;
  toAdminId: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'CANCELLED' | 'EXPIRED';
  reason?: string;           // Why transfer is needed
  createdAt: Date;
  respondedAt?: Date;
}
```

---

## Starter Code

### 1. Event Constants

Add to `src/modules/chat/domain/constants/event.constants.ts`:

```typescript
export const TRANSFER_EMIT_EVENTS = {
  REQUEST_SESSION_TRANSFER: 'request_session_transfer',
  RESPOND_SESSION_TRANSFER: 'respond_session_transfer',
  CANCEL_SESSION_TRANSFER: 'cancel_session_transfer',
} as const;

export const TRANSFER_LISTENER_EVENTS = {
  SESSION_TRANSFER_REQUESTED: 'session_transfer_requested',
  SESSION_TRANSFER_ACCEPTED: 'session_transfer_accepted',
  SESSION_TRANSFER_DECLINED: 'session_transfer_declined',
  SESSION_TRANSFER_CANCELLED: 'session_transfer_cancelled',
  SESSION_TRANSFER_COMPLETED: 'session_transfer_completed',
  SESSION_TRANSFERRED: 'session_transferred',
} as const;
```

### 2. DTOs

Create `src/modules/chat/presentation/dtos/session-transfer.dto.ts`:

```typescript
import { createZodDto } from 'nestjs-zod';
import { z } from 'zod';

// Request transfer
export const requestSessionTransferSchema = z.object({
  sessionId: z.string().uuid(),
  toAdminId: z.string().uuid(),
  reason: z.string().max(500).optional(),
});

export class RequestSessionTransferDto extends createZodDto(
  requestSessionTransferSchema,
) {}

// Respond to transfer
export const respondSessionTransferSchema = z.object({
  transferId: z.string().uuid(),
  accept: z.boolean(),
  declineReason: z.string().max(500).optional(),
});

export class RespondSessionTransferDto extends createZodDto(
  respondSessionTransferSchema,
) {}

// Cancel transfer
export const cancelSessionTransferSchema = z.object({
  transferId: z.string().uuid(),
});

export class CancelSessionTransferDto extends createZodDto(
  cancelSessionTransferSchema,
) {}

// Response DTOs - define these based on what clients need
export const sessionTransferRequestedSchema = z.object({
  transferId: z.string().uuid(),
  sessionId: z.string().uuid(),
  fromAdminId: z.string().uuid(),
  fromAdminName: z.string(),
  reason: z.string().optional(),
  customerName: z.string(),
  messageCount: z.number(),
  expiresAt: z.string().datetime(),
});

export class SessionTransferRequestedDto extends createZodDto(
  sessionTransferRequestedSchema,
) {}

// Add more response DTOs as needed...
```

### 3. Handler Stub

Create `src/modules/chat/application/handlers/session-transfer.handler.ts`:

```typescript
import { Injectable } from '@nestjs/common';
import {
  RequestSessionTransferDto,
  RespondSessionTransferDto,
  CancelSessionTransferDto,
  SessionTransferRequestedDto,
} from '../../presentation/dtos/session-transfer.dto';

@Injectable()
export class SessionTransferHandler {
  constructor(
    // Inject your use cases here
  ) {}

  async requestTransfer(
    payload: RequestSessionTransferDto,
    fromAdminId: string,
  ): Promise<{ transferId: string }> {
    // TODO: Implement
    // 1. Validate fromAdmin owns the session
    // 2. Validate toAdmin exists and is available
    // 3. Create transfer request record
    // 4. Emit to toAdmin: SESSION_TRANSFER_REQUESTED
    // 5. Start timeout timer
    throw new Error('Not implemented');
  }

  async respondToTransfer(
    payload: RespondSessionTransferDto,
    adminId: string,
  ): Promise<void> {
    // TODO: Implement
    // 1. Validate transfer exists and is PENDING
    // 2. Validate adminId is the toAdmin
    // 3. If accept:
    //    a. Transfer session ownership (atomic)
    //    b. Emit SESSION_TRANSFER_ACCEPTED to fromAdmin
    //    c. Emit SESSION_TRANSFER_COMPLETED to both
    //    d. Emit SESSION_TRANSFERRED to customer (system message)
    // 4. If decline:
    //    a. Update transfer status
    //    b. Emit SESSION_TRANSFER_DECLINED to fromAdmin
    throw new Error('Not implemented');
  }

  async cancelTransfer(
    payload: CancelSessionTransferDto,
    adminId: string,
  ): Promise<void> {
    // TODO: Implement
    // 1. Validate transfer exists and is PENDING
    // 2. Validate adminId is the fromAdmin
    // 3. Update transfer status to CANCELLED
    // 4. Emit SESSION_TRANSFER_CANCELLED to toAdmin
    throw new Error('Not implemented');
  }
}
```

### 4. Gateway Integration

Add to `src/modules/chat/presentation/gateways/admin.gateway.interview.ts`:

```typescript
// Add these imports and handler methods
// Note: No authentication decorators needed in interview mode

@UpdateLastSeen()
@SubscribeMessage(TRANSFER_EMIT_EVENTS.REQUEST_SESSION_TRANSFER)
async handleRequestTransfer(
  @ConnectedSocket() client: AuthenticatedSocket,
  @WsBody(new WebSocketValidationPipe(requestSessionTransferSchema))
  data: RequestSessionTransferDto,
): Promise<{ transferId: string }> {
  return await this.sessionTransferHandler.requestTransfer(
    data,
    client.data.user.id,
  );
}

@UpdateLastSeen()
@SubscribeMessage(TRANSFER_EMIT_EVENTS.RESPOND_SESSION_TRANSFER)
async handleRespondTransfer(
  @ConnectedSocket() client: AuthenticatedSocket,
  @WsBody(new WebSocketValidationPipe(respondSessionTransferSchema))
  data: RespondSessionTransferDto,
): Promise<void> {
  return await this.sessionTransferHandler.respondToTransfer(
    data,
    client.data.user.id,
  );
}

@UpdateLastSeen()
@SubscribeMessage(TRANSFER_EMIT_EVENTS.CANCEL_SESSION_TRANSFER)
async handleCancelTransfer(
  @ConnectedSocket() client: AuthenticatedSocket,
  @WsBody(new WebSocketValidationPipe(cancelSessionTransferSchema))
  data: CancelSessionTransferDto,
): Promise<void> {
  return await this.sessionTransferHandler.cancelTransfer(
    data,
    client.data.user.id,
  );
}
```

**Note:** Don't forget to:
1. Import `SessionTransferHandler` in the gateway constructor
2. Register `SessionTransferHandler` in `chat.module.ts`

---

## Evaluation Criteria

### Architecture (25%)
- [ ] Follows Clean Architecture patterns (use cases, handlers, services)
- [ ] Proper separation of concerns
- [ ] Consistent with existing codebase structure
- [ ] Uses dependency injection correctly

### Real-Time Correctness (25%)
- [ ] All parties receive appropriate events
- [ ] Events are sent to correct recipients (not broadcast unnecessarily)
- [ ] Uses existing emit services (`AdminEmitEventService`, `UserEmitEventService`)
- [ ] Cross-namespace coordination works correctly

### Data Integrity (20%)
- [ ] Transfer is atomic (all-or-nothing)
- [ ] Uses database transactions where appropriate
- [ ] No orphaned state on failures
- [ ] Proper cleanup on timeout/cancel

### Edge Case Handling (20%)
- [ ] Implements at least 2 edge cases from the list
- [ ] Graceful error handling
- [ ] Clear error messages
- [ ] No race condition vulnerabilities

### Code Quality (10%)
- [ ] TypeScript types are correct and complete
- [ ] Zod schemas validate appropriately
- [ ] Code is readable and well-organized
- [ ] No obvious security issues

---

## Bonus Points

- Unit tests for at least one use case
- E2E test demonstrating the full flow
- Timeout implementation using Redis TTL or NestJS scheduler
- Optimistic locking to prevent race conditions
- Audit trail of transfer history

---

## Submission

1. Create a new github repository and share it with @Iamtactless
2. Implement the feature
3. Include a video walkthrough and a brief `IMPLEMENTATION.md` explaining:
   - Instructions to run it locally and how to test the feature
   - Your approach
   - Edge cases you handled
   - Trade-offs you made
   - What you would improve with more time

---

## Questions?

If you have questions about the requirements or existing codebase, please ask. Clarifying questions are encouraged and do not count against your time.

---

## Hints

1. Look at `SendMessageUseCase` for an example of multi-party event emission
2. Look at `PresenceService` for checking admin availability
3. Look at `CrossNamespaceService` for event emission patterns
4. Look at `TransactionManagerService` for database transaction handling

Good luck!
