const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');
const { io } = require('socket.io-client');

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
          resolve(err);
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
  adminInit,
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
  if (adminInit) {
    await emitAckSafe(socket, 'admin_init', {}, ackTimeoutMs);
  }
  await emitAckSafe(socket, 'admin_status_change', { status: 'ONLINE' }, ackTimeoutMs);

  return socket;
}

function collectSessionIds(target, payload) {
  if (!payload || typeof payload !== 'object') {
    return;
  }

  const sessionId = payload.sessionId;
  if (typeof sessionId === 'string') {
    target.add(sessionId);
  }
}

function pickSessionIds(sessionIds, maxSessions) {
  const ids = Array.from(sessionIds);
  if (maxSessions > 0 && ids.length > maxSessions) {
    return ids.slice(0, maxSessions);
  }
  return ids;
}

function recordError(stats, code) {
  stats.ackFailures += 1;
  if (code) {
    stats.errorCodes[code] = (stats.errorCodes[code] || 0) + 1;
  }
}

async function ensureAdminReady(socket, options) {
  const { reconnectOptions, ackTimeoutMs, adminInit } = options;
  const connected = await ensureConnected(socket, reconnectOptions);
  if (!connected) {
    return false;
  }
  if (adminInit) {
    await emitAckSafe(socket, 'admin_init', {}, ackTimeoutMs);
  }
  await emitAckSafe(socket, 'admin_status_change', { status: 'ONLINE' }, ackTimeoutMs);
  return true;
}

async function emitAckWithRetry(options) {
  const { socket, event, payload, timeoutMs, retries, retryDelayMs, ensureReady, stats } = options;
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

    if (attempt < retries && retryDelayMs > 0) {
      stats.retries += 1;
      await sleep(retryDelayMs);
    }
  }

  return lastResult;
}

async function seedSessions(socket, options, sessionIds) {
  const response = await emitAckWithRetry({
    socket,
    event: 'get_admin_session_list',
    payload: {
      status: ['ACTIVE'],
      assignmentFilter: 'assigned',
      limit: 50,
      offset: 0,
    },
    timeoutMs: options.ackTimeoutMs,
    retries: options.retryAttempts,
    retryDelayMs: options.retryDelayMs,
    ensureReady: options.ensureReady,
    stats: options.stats,
  });
  if (response.ok && response.response && Array.isArray(response.response.sessions)) {
    for (const session of response.response.sessions) {
      const isActive = session?.status === 'ACTIVE';
      const isAssigned = session?.assignment?.isCurrentlyAssigned === true;
      if (isActive && isAssigned && typeof session.sessionId === 'string') {
        sessionIds.add(session.sessionId);
      }
    }
  }
}

async function toggleAdminStatus(socket, options) {
  const statuses = ['ONLINE', 'OFFLINE'];
  let index = 0;
  while (Date.now() < options.endAt) {
    await emitAckWithRetry({
      socket,
      event: 'admin_status_change',
      payload: { status: statuses[index % statuses.length] },
      timeoutMs: options.ackTimeoutMs,
      retries: options.retryAttempts,
      retryDelayMs: options.retryDelayMs,
      ensureReady: options.ensureReady,
      stats: options.stats,
    });
    index += 1;
    if (options.statusToggleIntervalMs > 0) {
      await sleep(options.statusToggleIntervalMs);
    }
  }
  await emitAckWithRetry({
    socket,
    event: 'admin_status_change',
    payload: { status: 'ONLINE' },
    timeoutMs: options.ackTimeoutMs,
    retries: options.retryAttempts,
    retryDelayMs: options.retryDelayMs,
    ensureReady: options.ensureReady,
    stats: options.stats,
  });
}

async function main() {
  const baseUrl = process.env.BASE_URL_CHAT || 'http://localhost:6311/chat';
  const { origin, prefix } = parseBaseUrl(baseUrl);
  const socketPath = process.env.SOCKET_IO_PATH || `${prefix}/socket.io`;
  const ackTimeoutMs = Number.parseInt(process.env.ACK_TIMEOUT_MS || '20000', 10);
  const runDurationMs = Number.parseInt(process.env.RUN_DURATION_MS || '120000', 10);
  const statusToggleIntervalMs = Number.parseInt(
    process.env.STATUS_TOGGLE_INTERVAL_MS || '5000',
    10,
  );
  const messageIntervalMs = Number.parseInt(process.env.MESSAGE_INTERVAL_MS || '1500', 10);
  const messageBurst = Number.parseInt(process.env.MESSAGE_BURST || '1', 10);
  const readAllIntervalMs = Number.parseInt(process.env.READ_ALL_INTERVAL_MS || '5000', 10);
  const readAllBurst = Number.parseInt(process.env.READ_ALL_BURST || '1', 10);
  const maxSessions = Number.parseInt(process.env.MAX_SESSIONS || '50', 10);
  const adminStatusMode = process.env.ADMIN_STATUS_MODE || 'toggle';
  const adminInit = (process.env.ADMIN_INIT || 'true') !== 'false';
  const seedSessionList = (process.env.SEED_SESSION_LIST || 'true') !== 'false';
  const retryAttempts = Number.parseInt(process.env.RETRY_ATTEMPTS || '3', 10);
  const retryDelayMs = Number.parseInt(process.env.RETRY_DELAY_MS || '500', 10);
  const reconnectAttempts = Number.parseInt(process.env.RECONNECT_ATTEMPTS || '5', 10);
  const reconnectDelayMs = Number.parseInt(process.env.RECONNECT_DELAY_MS || '500', 10);
  const connectTimeoutMs = Number.parseInt(process.env.CONNECT_TIMEOUT_MS || '10000', 10);
  const quietErrors = (process.env.QUIET_ERRORS || 'true') !== 'false';
  const adminToken = process.env.ADMIN_TOKEN || '';

  if (!adminToken) {
    console.log('ADMIN_TOKEN is required for the admin stress test.');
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
    presenceNotFound: 0,
    errorCodes: {},
  };

  const reconnectOptions = {
    attempts: reconnectAttempts,
    delayMs: reconnectDelayMs,
    timeoutMs: connectTimeoutMs,
  };

  const adminSocket = await connectAdmin({
    origin,
    prefix,
    socketPath,
    adminToken,
    ackTimeoutMs,
    adminInit,
    reconnectOptions,
    stats,
    quietErrors,
  });

  const ensureReady = () =>
    ensureAdminReady(adminSocket, {
      reconnectOptions,
      ackTimeoutMs,
      adminInit,
    });

  const sessionIds = new Set();
  adminSocket.on('new_session_assigned', payload => {
    collectSessionIds(sessionIds, payload);
  });
  adminSocket.on('admin_added_to_session', payload => {
    collectSessionIds(sessionIds, payload);
  });

  const requestOptions = {
    ackTimeoutMs,
    retryAttempts,
    retryDelayMs,
    ensureReady,
    stats,
  };

  if (seedSessionList) {
    await seedSessions(adminSocket, requestOptions, sessionIds);
  }

  const endAt = Date.now() + runDurationMs;

  const statusLoop =
    adminStatusMode === 'toggle'
      ? toggleAdminStatus(adminSocket, {
          ...requestOptions,
          endAt,
          statusToggleIntervalMs,
        })
      : Promise.resolve();

  const sendMessageLoop = (async () => {
    let counter = 0;
    while (Date.now() < endAt) {
      const ids = pickSessionIds(sessionIds, maxSessions);
      if (ids.length > 0) {
        await Promise.all(
          ids.flatMap(sessionId => {
            const tasks = [];
            const burstSize = Math.max(messageBurst, 1);
            for (let i = 0; i < burstSize; i += 1) {
              tasks.push(
                (async () => {
                  const result = await emitAckWithRetry({
                    socket: adminSocket,
                    event: 'send_message',
                    payload: {
                      sessionId,
                      content: `admin ping ${counter}-${i}`,
                    },
                    timeoutMs: ackTimeoutMs,
                    retries: retryAttempts,
                    retryDelayMs,
                    ensureReady,
                    stats,
                  });
                  if (!result.ok) {
                    if (result.code === 'SESSION_ALREADY_CLOSED') {
                      sessionIds.delete(sessionId);
                      stats.sessionClosed += 1;
                    }
                  }
                })(),
              );
            }
            return tasks;
          }),
        );
        counter += 1;
      }
      if (messageIntervalMs > 0) {
        await sleep(messageIntervalMs);
      }
    }
  })();

  const readLoop = (async () => {
    while (Date.now() < endAt) {
      const ids = pickSessionIds(sessionIds, maxSessions);
      if (ids.length > 0) {
        await Promise.all(
          ids.flatMap(sessionId => {
            const tasks = [];
            const burstSize = Math.max(readAllBurst, 1);
            for (let i = 0; i < burstSize; i += 1) {
              tasks.push(
                (async () => {
                  const result = await emitAckWithRetry({
                    socket: adminSocket,
                    event: 'message_read_all',
                    payload: { sessionId },
                    timeoutMs: ackTimeoutMs,
                    retries: retryAttempts,
                    retryDelayMs,
                    ensureReady,
                    stats,
                  });
                  if (!result.ok) {
                    if (result.code === 'SESSION_ALREADY_CLOSED') {
                      sessionIds.delete(sessionId);
                      stats.sessionClosed += 1;
                    }
                    if (result.code === 'PRESENCE_NOT_FOUND') {
                      stats.presenceNotFound += 1;
                    }
                  }
                })(),
              );
            }
            return tasks;
          }),
        );
      }
      if (readAllIntervalMs > 0) {
        await sleep(readAllIntervalMs);
      }
    }
  })();

  await Promise.all([statusLoop, sendMessageLoop, readLoop]);

  adminSocket.disconnect();

  console.log('Admin stress completed', {
    sessionCount: sessionIds.size,
    stats,
  });
}

main().catch(error => {
  console.log('Admin stress aborted', { error: error?.message || error });
});
