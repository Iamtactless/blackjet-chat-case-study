const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const { io } = require('socket.io-client');
const { randomUUID } = require('crypto');

const envFile = process.env.ENV_FILE || path.resolve(__dirname, '.env.local.test');
if (fs.existsSync(envFile)) {
  dotenv.config({ path: envFile, override: true });
}

function parseBaseUrl(input) {
  const url = new URL(input);
  let prefix = url.pathname.replace(/\/$/, '');
  if (!prefix || prefix === '/') {
    prefix = '/chat';
  }
  return { origin: url.origin, prefix };
}

function sleep(ms) {
  return new Promise(resolve => setTimeout(resolve, ms));
}

function extractErrorCode(error) {
  if (!error || typeof error !== 'object') {
    return undefined;
  }
  const direct = error.error?.code || error.code;
  if (direct) {
    return direct;
  }
  const cause = error.cause;
  if (cause && typeof cause === 'object') {
    return cause.error?.code || cause.code;
  }
  return undefined;
}

function isDisconnectError(error) {
  const message = error?.message || error?.cause?.message || '';
  return message.includes('disconnected');
}

function isTimeoutError(error) {
  const message = error?.message || error?.cause?.message || '';
  return message.includes('timeout');
}

function emitAck(socket, event, payload, timeoutMs) {
  return new Promise((resolve, reject) => {
    const useTimeout = Number.isFinite(timeoutMs) && timeoutMs > 0;
    const emitter = useTimeout ? socket.timeout(timeoutMs) : socket;
    emitter.emit(event, payload, (err, response) => {
      if (err && response === undefined) {
        if (typeof err === 'object' && err !== null && 'success' in err) {
          if (err.success === true) {
            resolve(err);
            return;
          }

          const error = new Error(`Ack error for ${event}`);
          error.cause = err;
          error.event = event;
          error.payload = payload;
          reject(error);
          return;
        }

        const error = new Error(`Ack timeout for ${event}`);
        error.cause = err;
        error.event = event;
        error.payload = payload;
        reject(error);
        return;
      }

      if (err) {
        const error = new Error(`Ack error for ${event}`);
        error.cause = err;
        error.event = event;
        error.payload = payload;
        reject(error);
        return;
      }

      resolve(response);
    });
  });
}

async function waitForConnect(socket, timeoutMs) {
  if (socket.connected) {
    return true;
  }

  return await new Promise(resolve => {
    const timer = timeoutMs
      ? setTimeout(() => {
          cleanup();
          resolve(false);
        }, timeoutMs)
      : null;

    const cleanup = () => {
      if (timer) {
        clearTimeout(timer);
      }
      socket.off('connect', onConnect);
      socket.off('connect_error', onError);
    };

    const onConnect = () => {
      cleanup();
      resolve(true);
    };

    const onError = () => {
      cleanup();
      resolve(false);
    };

    socket.once('connect', onConnect);
    socket.once('connect_error', onError);
  });
}

async function ensureConnected(socket, options) {
  const { attempts, delayMs, timeoutMs } = options;
  for (let i = 0; i < attempts; i += 1) {
    if (socket.connected) {
      return true;
    }
    socket.connect();
    const connected = await waitForConnect(socket, timeoutMs);
    if (connected) {
      return true;
    }
    if (delayMs > 0) {
      await sleep(delayMs);
    }
  }
  return false;
}

async function emitAckSafe(socket, event, payload, timeoutMs) {
  try {
    const response = await emitAck(socket, event, payload, timeoutMs);
    if (response && response.success === false) {
      return { ok: false, error: response, code: extractErrorCode(response) };
    }
    return { ok: true, response };
  } catch (error) {
    return { ok: false, error, code: extractErrorCode(error) };
  }
}

function attachErrorLogging(socket, label, stats, quietErrors) {
  socket.on('connect_error', err => {
    stats.connectErrors += 1;
    if (!quietErrors) {
      console.error(`[${label}] connect_error`, err?.message || err);
    }
  });
  socket.on('exception', payload => {
    stats.eventErrors += 1;
    if (!quietErrors) {
      console.error(`[${label}] exception`, payload);
    }
  });
  socket.onAny((event, payload) => {
    if (event.endsWith('_error')) {
      stats.eventErrors += 1;
      if (!quietErrors) {
        console.error(`[${label}] ${event}`, payload);
      }
    }
  });
}

async function connectAdmin({
  origin,
  prefix,
  socketPath,
  adminToken,
  ackTimeoutMs,
  reconnectOptions,
  stats,
  quietErrors,
}) {
  const adminNamespace = `${prefix}/admin`;
  const socket = io(`${origin}${adminNamespace}`, {
    path: socketPath,
    transports: ['websocket'],
    auth: { token: adminToken },
    reconnection: true,
    reconnectionAttempts: reconnectOptions.attempts,
    reconnectionDelay: reconnectOptions.delayMs,
  });

  attachErrorLogging(socket, 'admin', stats, quietErrors);
  const connected = await waitForConnect(socket, reconnectOptions.timeoutMs);
  if (!connected) {
    return socket;
  }
  await emitAckSafe(socket, 'admin_init', {}, ackTimeoutMs);
  await emitAckSafe(socket, 'admin_status_change', { status: 'ONLINE' }, ackTimeoutMs);

  return socket;
}

async function connectPublicClient({
  origin,
  prefix,
  socketPath,
  identifier,
  ackTimeoutMs,
  reconnectOptions,
  stats,
  quietErrors,
}) {
  const userNamespace = `${prefix}/user`;
  const socket = io(`${origin}${userNamespace}`, {
    path: socketPath,
    transports: ['websocket'],
    auth: { public: true, identifier },
    reconnection: true,
    reconnectionAttempts: reconnectOptions.attempts,
    reconnectionDelay: reconnectOptions.delayMs,
  });

  attachErrorLogging(socket, `public:${identifier}`, stats, quietErrors);
  const connected = await waitForConnect(socket, reconnectOptions.timeoutMs);
  if (!connected) {
    return { socket, sessionId: null, identifier };
  }
  const response = await emitAckSafe(
    socket,
    'initialize_chat_public',
    {
      metadata: { source: 'stress-public-presence' },
    },
    ackTimeoutMs,
  );

  return {
    socket,
    sessionId: response.ok ? response.response.sessionId : null,
    identifier,
  };
}

function recordError(stats, code) {
  stats.ackFailures += 1;
  if (code) {
    stats.errorCodes[code] = (stats.errorCodes[code] || 0) + 1;
  }
}

async function ensurePublicReady(client, options) {
  const connected = await ensureConnected(client.socket, options.reconnectOptions);
  if (!connected) {
    return false;
  }

  if (client.sessionId) {
    return true;
  }

  const init = await emitAckSafe(
    client.socket,
    'initialize_chat_public',
    {
      metadata: { source: 'stress-public-presence' },
    },
    options.ackTimeoutMs,
  );

  if (init.ok) {
    client.sessionId = init.response.sessionId;
    return true;
  }

  recordError(options.stats, init.code);
  return false;
}

async function emitAckWithRetry(options) {
  const {
    socket,
    event,
    payload,
    timeoutMs,
    retries,
    retryDelayMs,
    ensureReady,
    stats,
    onSessionInvalid,
  } = options;
  let lastResult = { ok: false, error: null, code: undefined };

  for (let attempt = 0; attempt <= retries; attempt += 1) {
    if (!socket.connected) {
      await ensureReady();
    }

    const result = await emitAckSafe(socket, event, payload, timeoutMs);
    if (result.ok) {
      return result;
    }

    lastResult = result;
    recordError(stats, result.code);
    if (isTimeoutError(result.error)) {
      stats.timeouts += 1;
    }
    if (isDisconnectError(result.error)) {
      stats.disconnects += 1;
      await ensureReady();
    }
    if (result.code === 'SESSION_ALREADY_CLOSED' || result.code === 'SESSION_NOT_FOUND') {
      stats.sessionClosed += 1;
      if (onSessionInvalid) {
        onSessionInvalid();
      }
      await ensureReady();
    }
    if (result.code === 'NO_ADMIN_AVAILABLE') {
      stats.noAdminAvailable += 1;
    }

    if (attempt < retries && retryDelayMs > 0) {
      stats.retries += 1;
      await sleep(retryDelayMs);
    }
  }

  return lastResult;
}

async function runScenario(client, options) {
  console.log('running scenario');
  const {
    iterations,
    delayMs,
    ackTimeoutMs,
    messageEvery,
    readAllEvery,
    typingEvery,
    concurrentBurst,
    messageBurst,
    readAllBurst,
    skipUpdateStatus,
    retryAttempts,
    retryDelayMs,
    ensureReady,
    stats,
  } = options;
  const statuses = ['ONLINE', 'IDLE'];

  for (let i = 0; i < iterations; i += 1) {
    if (!client.sessionId) {
      await ensureReady();
      if (!client.sessionId) {
        stats.skipped += 1;
        if (delayMs > 0) {
          await sleep(delayMs);
        }
        continue;
      }
    }

    const status = statuses[i % statuses.length];
    const tasks = [];
    if (!skipUpdateStatus) {
      tasks.push(
        emitAckWithRetry({
          socket: client.socket,
          event: 'update_status',
          payload: {
            sessionId: client.sessionId,
            status,
          },
          timeoutMs: ackTimeoutMs,
          retries: retryAttempts,
          retryDelayMs,
          ensureReady,
          stats,
          onSessionInvalid: () => {
            client.sessionId = null;
          },
        }),
      );
    }

    if (messageEvery > 0 && i % messageEvery === 0) {
      const burstSize = Math.max(messageBurst, 1);
      for (let j = 0; j < burstSize; j += 1) {
        tasks.push(
          emitAckWithRetry({
            socket: client.socket,
            event: 'send_message',
            payload: {
              sessionId: client.sessionId,
              content: `public ping ${i}-${j}`,
            },
            timeoutMs: ackTimeoutMs,
            retries: retryAttempts,
            retryDelayMs,
            ensureReady,
            stats,
            onSessionInvalid: () => {
              client.sessionId = null;
            },
          }),
        );
      }
    }

    if (readAllEvery > 0 && i % readAllEvery === 0) {
      const burstSize = Math.max(readAllBurst, 1);
      for (let j = 0; j < burstSize; j += 1) {
        tasks.push(
          emitAckWithRetry({
            socket: client.socket,
            event: 'message_read_all',
            payload: {
              sessionId: client.sessionId,
            },
            timeoutMs: ackTimeoutMs,
            retries: retryAttempts,
            retryDelayMs,
            ensureReady,
            stats,
            onSessionInvalid: () => {
              client.sessionId = null;
            },
          }),
        );
      }
    }

    if (tasks.length > 0) {
      if (concurrentBurst) {
        await Promise.all(tasks);
      } else {
        for (const task of tasks) {
          await task;
        }
      }
    }

    if (typingEvery > 0 && i % typingEvery === 0) {
      await emitAck(
        client.socket,
        'typing_start',
        {
          sessionId: client.sessionId,
        },
        ackTimeoutMs,
      );
      await emitAck(
        client.socket,
        'typing_stop',
        {
          sessionId: client.sessionId,
        },
        ackTimeoutMs,
      );
    }

    if (delayMs > 0) {
      await sleep(delayMs);
    }
  }
}

async function main() {
  const baseUrl = process.env.BASE_URL_CHAT || 'http://localhost:6311/chat';
  const { origin, prefix } = parseBaseUrl(baseUrl);
  const socketPath = process.env.SOCKET_IO_PATH || `${prefix}/socket.io`;
  const ackTimeoutMs = Number.parseInt(process.env.ACK_TIMEOUT_MS || '20000', 10);
  const clientCount = Number.parseInt(process.env.CLIENTS || '10', 10);
  const iterations = Number.parseInt(process.env.ITERATIONS || '50', 10);
  const delayMs = Number.parseInt(process.env.ITERATION_DELAY_MS || '0', 10);
  const messageEvery = Number.parseInt(process.env.MESSAGE_EVERY || '1', 10);
  const messageBurst = Number.parseInt(process.env.MESSAGE_BURST || '1000', 10);
  const readAllEvery = Number.parseInt(process.env.READ_ALL_EVERY || '5', 10);
  const readAllBurst = Number.parseInt(process.env.READ_ALL_BURST || '1', 10);
  const typingEvery = Number.parseInt(process.env.TYPING_EVERY || '4', 10);
  const concurrentBurst = (process.env.CONCURRENT_BURST || 'true') !== 'false';
  const skipUpdateStatus = (process.env.SKIP_UPDATE_STATUS || 'false') === 'true';
  const sameIdentifier = (process.env.SAME_IDENTIFIER || 'true') !== 'false';
  const skipAdmin = false;
  const retryAttempts = Number.parseInt(process.env.RETRY_ATTEMPTS || '3', 10);
  const retryDelayMs = Number.parseInt(process.env.RETRY_DELAY_MS || '500', 10);
  const reconnectAttempts = Number.parseInt(process.env.RECONNECT_ATTEMPTS || '5', 10);
  const reconnectDelayMs = Number.parseInt(process.env.RECONNECT_DELAY_MS || '500', 10);
  const connectTimeoutMs = Number.parseInt(process.env.CONNECT_TIMEOUT_MS || '10000', 10);
  const quietErrors = (process.env.QUIET_ERRORS || 'true') !== 'false';
  const adminToken = process.env.ADMIN_TOKEN || '';

  if (!skipAdmin && !adminToken) {
    console.log('ADMIN_TOKEN is required unless SKIP_ADMIN=true');
    return;
  }

  const stats = {
    ackFailures: 0,
    timeouts: 0,
    disconnects: 0,
    retries: 0,
    connectErrors: 0,
    eventErrors: 0,
    sessionClosed: 0,
    noAdminAvailable: 0,
    skipped: 0,
    errorCodes: {},
  };

  const reconnectOptions = {
    attempts: reconnectAttempts,
    delayMs: reconnectDelayMs,
    timeoutMs: connectTimeoutMs,
  };

  const adminSocket = skipAdmin
    ? null
    : await connectAdmin({
        origin,
        prefix,
        socketPath,
        adminToken,
        ackTimeoutMs,
        reconnectOptions,
        stats,
        quietErrors,
      });

  if (adminSocket) {
    await sleep(250);
  }

  const baseIdentifier = `public-${randomUUID()}`;
  const clients = [];
  for (let i = 0; i < clientCount; i += 1) {
    const identifier = sameIdentifier ? baseIdentifier : `public-${randomUUID()}`;
    const client = await connectPublicClient({
      origin,
      prefix,
      socketPath,
      identifier,
      ackTimeoutMs,
      reconnectOptions,
      stats,
      quietErrors,
    });
    clients.push(client);
  }

  const options = {
    iterations,
    delayMs,
    ackTimeoutMs,
    messageEvery,
    readAllEvery,
    typingEvery,
    messageBurst,
    readAllBurst,
    concurrentBurst,
    skipUpdateStatus,
    retryAttempts,
    retryDelayMs,
    stats,
  };
  await Promise.all(
    clients.map(async client => {
      const ensureReady = () =>
        ensurePublicReady(client, {
          reconnectOptions,
          ackTimeoutMs,
          stats,
        });
      await ensureReady();
      await runScenario(client, {
        ...options,
        ensureReady,
      });
    }),
  );

  for (const client of clients) {
    client.socket.disconnect();
  }

  if (adminSocket) {
    adminSocket.disconnect();
  }

  console.log('Public stress completed', {
    clients: clientCount,
    stats,
  });
}

main().catch(error => {
  console.log('Public stress aborted', { error: error?.message || error });
});
