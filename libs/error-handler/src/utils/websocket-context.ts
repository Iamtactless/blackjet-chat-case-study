import type { ArgumentsHost } from '@nestjs/common';
import type { Socket } from 'socket.io';

/**
 * WebSocket context information
 */
export interface WebSocketContext {
  socketId: string;
  eventPattern: string;
  namespace: string;
  data: unknown;
  clientAddress?: string;
  headers?: Record<string, unknown>;
  query?: Record<string, unknown>;
  auth?: unknown;
}

/**
 * Safely serialize data for Sentry context
 * Handles circular references, large objects, and special types
 */
export function safeSerialize(value: unknown, maxDepth = 10, maxStringLength = 10000): unknown {
  // Handle null and undefined
  if (value === null || value === undefined) {
    return value;
  }

  // Handle primitives
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') {
    return value;
  }

  // Handle functions
  if (typeof value === 'function') {
    return `[Function: ${value.name || 'anonymous'}]`;
  }

  // Handle symbols
  if (typeof value === 'symbol') {
    return value.toString();
  }

  // Prevent infinite recursion
  if (maxDepth <= 0) {
    return '[Max Depth Reached]';
  }

  // Handle Date objects
  if (value instanceof Date) {
    return value.toISOString();
  }

  // Handle RegExp
  if (value instanceof RegExp) {
    return value.toString();
  }

  // Handle Error objects
  if (value instanceof Error) {
    return {
      name: value.name,
      message: value.message,
      stack: value.stack,
    };
  }

  // Handle Arrays
  if (Array.isArray(value)) {
    return value.map(item => safeSerialize(item, maxDepth - 1, maxStringLength));
  }

  // Handle Objects - serialize to JSON string to prevent [Object] display
  if (typeof value === 'object' && value !== null) {
    try {
      const seen = new WeakSet();
      const json = JSON.stringify(
        value,
        function (key, val) {
          // Skip the key for the root object
          if (key === '') return val;

          // Handle circular references
          if (typeof val === 'object' && val !== null) {
            if (seen.has(val)) {
              return '[Circular Reference]';
            }
            seen.add(val);
          }

          // Handle special types
          if (val instanceof Date) {
            return val.toISOString();
          }
          if (val instanceof RegExp) {
            return val.toString();
          }
          if (val instanceof Error) {
            return {
              name: val.name,
              message: val.message,
              stack: val.stack,
            };
          }
          if (typeof val === 'function') {
            return `[Function: ${val.name || 'anonymous'}]`;
          }
          if (typeof val === 'symbol') {
            return val.toString();
          }

          return val;
        },
        2,
      ); // Pretty print with 2 spaces

      // Truncate if too long
      if (json.length > maxStringLength) {
        return json.substring(0, maxStringLength) + '... [Truncated]';
      }

      return json;
    } catch {
      // If serialization fails, try to return a simple representation
      try {
        const keys = Object.keys(value);
        if (keys.length > 0) {
          return `[Object with keys: ${keys.slice(0, 5).join(', ')}${
            keys.length > 5 ? ', ...' : ''
          }]`;
        }
        return '[Empty Object]';
      } catch {
        return '[Unserializable Object]';
      }
    }
  }

  // Fallback for unknown types
  return String(value);
}

/**
 * Extract WebSocket context from NestJS ArgumentsHost
 */
export function extractWebSocketContext(host: ArgumentsHost): WebSocketContext | null {
  if (host.getType() !== 'ws') {
    return null;
  }

  try {
    const wsContext = host.switchToWs();
    const client = wsContext.getClient<Socket>();
    const eventPattern = wsContext.getPattern();
    const data = wsContext.getData();

    return {
      socketId: client.id,
      eventPattern,
      namespace: client.nsp?.name || '/',
      data,
      clientAddress: client.handshake?.address,
      headers: client.handshake?.headers as Record<string, unknown>,
      query: client.handshake?.query as Record<string, unknown>,
      auth: client.handshake?.auth,
    };
  } catch (error) {
    console.error('Failed to extract WebSocket context:', error);
    return null;
  }
}

/**
 * Extract socket ID from WebSocket client
 */
export function extractSocketId(client: Socket): string {
  return client.id;
}

/**
 * Extract event pattern from WebSocket context
 */
export function extractEventPattern(host: ArgumentsHost): string | null {
  if (host.getType() !== 'ws') {
    return null;
  }

  try {
    return host.switchToWs().getPattern();
  } catch {
    return null;
  }
}

/**
 * Extract namespace from WebSocket client
 */
export function extractNamespace(client: Socket): string {
  return client.nsp?.name || '/';
}

/**
 * Extract user from WebSocket client
 * This assumes the client has user data attached (e.g., from authentication)
 */
export function extractUserFromSocket(client: Socket): {
  id?: string;
  email?: string;
  username?: string;
} | null {
  // Check various possible locations where user data might be stored
  const socketData = (client as unknown as { data?: Record<string, unknown> })?.data;

  if (socketData?.user && typeof socketData.user === 'object') {
    const user = socketData.user as Record<string, unknown>;
    return {
      id: user.id as string | undefined,
      email: user.email as string | undefined,
      username: user.username as string | undefined,
    };
  }

  // Check handshake auth
  if (client.handshake?.auth && typeof client.handshake.auth === 'object') {
    const auth = client.handshake.auth as Record<string, unknown>;
    if (auth.user && typeof auth.user === 'object') {
      const user = auth.user as Record<string, unknown>;
      return {
        id: user.id as string | undefined,
        email: user.email as string | undefined,
        username: user.username as string | undefined,
      };
    }
  }

  return null;
}

/**
 * Create error context from WebSocket
 */
export function createWebSocketErrorContext(
  client: Socket,
  eventPattern: string,
  data: unknown,
): Record<string, unknown> {
  return {
    socketId: client.id,
    eventPattern,
    namespace: client.nsp?.name || '/',
    data: safeSerialize(data),
    handshake: {
      address: client.handshake?.address,
      headers: safeSerialize(client.handshake?.headers),
      query: safeSerialize(client.handshake?.query),
      auth: safeSerialize(client.handshake?.auth),
    },
    rooms: Array.from(client.rooms || []),
  };
}
