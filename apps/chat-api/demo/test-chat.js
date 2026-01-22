const WEBSOCKET_URL = 'http://localhost:6311';
// const WEBSOCKET_URL = 'https://api.theblackjet.biz';
const USER_NAMESPACE = '/chat/user';
const ADMIN_NAMESPACE = '/chat/admin';

let userSocket = null;
let adminSocket = null;
let userSessionId = null;
let adminSessionId = null;

// Logging
function log(message, type = 'info') {
  const logsDiv = document.getElementById('logs');
  const timestamp = new Date().toLocaleTimeString();
  const logEntry = document.createElement('div');
  logEntry.className = `log-entry ${type}`;
  logEntry.innerHTML = `<span class="log-timestamp">[${timestamp}]</span>${message}`;
  logsDiv.appendChild(logEntry);
  logsDiv.scrollTop = logsDiv.scrollHeight;
}

// Message Display
function addMessage(container, sender, content, type = 'received') {
  const messagesDiv = document.getElementById(container);
  const messageDiv = document.createElement('div');
  messageDiv.className = `message ${type}`;

  const timestamp = new Date().toLocaleTimeString();
  messageDiv.innerHTML = `
        <div class="message-header">
            <span class="message-sender">${sender}</span>
            <span class="message-time">${timestamp}</span>
        </div>
        <div class="message-content">${content}</div>
    `;

  messagesDiv.appendChild(messageDiv);
  messagesDiv.scrollTop = messagesDiv.scrollHeight;
}

// Update Connection Status
function updateStatus(type, status, connected) {
  document.getElementById(`${type}Status`).textContent = status;
  const dot = document.getElementById(`${type}StatusDot`);
  if (connected) {
    dot.classList.add('connected');
  } else {
    dot.classList.remove('connected');
  }
}

// Update admin session badge
function updateAdminSessionBadge(sessionId) {
  const badge = document.getElementById('currentSessionBadge');
  if (sessionId) {
    badge.textContent = sessionId.substring(0, 16) + '...';
    badge.style.background = '#dcfce7';
    badge.style.color = '#166534';
  } else {
    badge.textContent = 'Not assigned';
    badge.style.background = '#dbeafe';
    badge.style.color = '#1e40af';
  }
}

// ==================== PUBLIC USER ====================
function connectPublicUser() {
  log('Connecting public user to ' + WEBSOCKET_URL + USER_NAMESPACE);

  // Disable connect button
  document.getElementById('userConnectBtn').disabled = true;

  userSocket = io(WEBSOCKET_URL + USER_NAMESPACE, {
    transports: ['websocket', 'polling'],
    path: '/chat/socket.io',
    auth: {
      public: true,
      identifier: '019aa08f-1aac-77c9-a46f-0e21ce49d7f6',
    },
  });

  userSocket.on('connect', () => {
    log('Public user connected! Socket ID: ' + userSocket.id, 'success');
    updateStatus('user', 'Connected', true);

    // Initialize chat for public user
    log('Sending initialize_chat_public event...');
    userSocket.emit(
      'initialize_chat_public',
      {
        metadata: {
          platform: 'web',
          browser: navigator.userAgent,
        },
      },
      response => {
        log('initialize_chat_public response: ' + JSON.stringify(response), 'success');
        if (response) {
          userSessionId = response.sessionId;
          addMessage(
            'userMessages',
            'System',
            `Chat initialized! Session ID: ${userSessionId}`,
            'system',
          );
          document.getElementById('userInput').disabled = false;
          document.getElementById('userSendBtn').disabled = false;
        }
      },
    );
  });

  userSocket.on('disconnect', reason => {
    log('Public user disconnected: ' + reason, 'error');
    updateStatus('user', 'Disconnected', false);
    document.getElementById('userInput').disabled = true;
    document.getElementById('userSendBtn').disabled = true;
    document.getElementById('userConnectBtn').disabled = false;
  });

  userSocket.on('connect_error', error => {
    log('Public user connection error: ' + error.message, 'error');
    updateStatus('user', 'Connection Error', false);
    document.getElementById('userConnectBtn').disabled = false;
  });

  // Listen to message events
  userSocket.on('message_received', data => {
    log('User received message_received: ' + JSON.stringify(data));
    if (data) {
      addMessage(
        'userMessages',
        data.senderType === 'admin' ? 'Admin' : 'User',
        data.content || data.text || 'No content',
        data.senderType === 'admin' ? 'received' : 'sent',
      );
    }
  });

  userSocket.on('message_edited', data => {
    log('User received message_edited: ' + JSON.stringify(data));
    addMessage('userMessages', 'System', 'A message was edited', 'system');
  });

  userSocket.on('message_unsent', data => {
    log('User received message_unsent: ' + JSON.stringify(data));
    addMessage('userMessages', 'System', 'A message was unsent', 'system');
  });

  userSocket.on('new_session_assigned', data => {
    log('User - new_session_assigned: ' + JSON.stringify(data), 'success');
    addMessage('userMessages', 'System', 'Admin has joined the chat!', 'system');
  });

  userSocket.on('admin_typing', data => {
    log('User - admin typing: ' + JSON.stringify(data));
  });
}

// Send message as public user
function sendUserMessage() {
  const input = document.getElementById('userInput');
  const message = input.value.trim();

  if (!message || !userSocket || !userSessionId) return;

  log('User sending message: ' + message);
  userSocket.emit(
    'send_message',
    {
      sessionId: userSessionId,
      content: message,
      type: 'text',
    },
    response => {
      log('User send_message response: ' + JSON.stringify(response));
      document.getElementById('userInput').value = '';
      // if (response) {
      //     addMessage('userMessages', 'You', message, 'sent');
      //     input.value = '';
      // } else {
      //     addMessage('userMessages', 'Error', 'Failed to send message', 'error');
      // }
    },
  );
}

// ==================== ADMIN ====================
function connectAdmin() {
  const token = document.getElementById('adminToken').value.trim();

  if (!token) {
    log('Please enter admin JWT token', 'error');
    return;
  }

  log('Connecting admin to ' + WEBSOCKET_URL + ADMIN_NAMESPACE);

  adminSocket = io(WEBSOCKET_URL + ADMIN_NAMESPACE, {
    transports: ['websocket', 'polling'],
    path: '/chat/socket.io',
    auth: {
      token: token,
    },
  });

  adminSocket.on('connect', () => {
    log('Admin connected! Socket ID: ' + adminSocket.id, 'success');
    updateStatus('admin', 'Connected', true);
    document.getElementById('adminConnectBtn').disabled = true;
    document.getElementById('adminToken').disabled = true;

    // Initialize admin
    log('Sending admin_init event...');
    adminSocket.emit('admin_init', {}, response => {
      log('admin_init response: ' + JSON.stringify(response), 'success');
      if (response) {
        addMessage('adminMessages', 'System', 'Admin initialized successfully!', 'system');
        document.getElementById('adminInput').disabled = false;
        document.getElementById('adminSendBtn').disabled = false;
      }
    });
  });

  adminSocket.on('disconnect', reason => {
    log('Admin disconnected: ' + reason, 'error');
    updateStatus('admin', 'Disconnected', false);
    document.getElementById('adminConnectBtn').disabled = false;
    document.getElementById('adminToken').disabled = false;
    document.getElementById('adminInput').disabled = true;
    document.getElementById('adminSendBtn').disabled = true;
  });

  adminSocket.on('connect_error', error => {
    log('Admin connection error: ' + error.message, 'error');
    updateStatus('admin', 'Connection Error', false);
    document.getElementById('adminConnectBtn').disabled = false;
    document.getElementById('adminToken').disabled = false;
  });

  // Listen to message events
  adminSocket.on('message_received', data => {
    log('Admin received message_received: ' + JSON.stringify(data));
    if (data) {
      addMessage(
        'adminMessages',
        data.senderType !== 'admin' ? 'User' : 'Admin',
        data.content || data.text || 'No content',
        data.senderType === 'admin' ? 'sent' : 'received',
      );
    }
  });

  adminSocket.on('message_edited', data => {
    log('Admin received message_edited: ' + JSON.stringify(data));
    addMessage('adminMessages', 'System', 'A message was edited', 'system');
  });

  adminSocket.on('message_unsent', data => {
    log('Admin received message_unsent: ' + JSON.stringify(data));
    addMessage('adminMessages', 'System', 'A message was unsent', 'system');
  });

  adminSocket.on('new_session_assigned', data => {
    log('Admin - new_session_assigned: ' + JSON.stringify(data), 'success');
    // if (data) {
    //     adminSessionId = data.data.session.id;
    //     updateAdminSessionBadge(adminSessionId);
    //     addMessage('adminMessages', 'System', `New session assigned: ${adminSessionId}`, 'system');
    // }
  });

  adminSocket.on('session_list_update', data => {
    log('Admin - session_list_update: ' + JSON.stringify(data));
  });

  adminSocket.on('user_typing', data => {
    log('Admin - user typing: ' + JSON.stringify(data));
  });
}

// Send message as admin
function sendAdminMessage() {
  const input = document.getElementById('adminInput');
  const message = input.value.trim();

  // Check for manual session ID override
  const manualSessionId = document.getElementById('adminSessionId').value.trim();
  const sessionIdToUse = manualSessionId || adminSessionId;

  if (!message || !adminSocket) return;

  if (!sessionIdToUse) {
    addMessage(
      'adminMessages',
      'Error',
      'Please enter a Session ID or wait for one to be assigned',
      'error',
    );
    return;
  }

  log('Admin sending message to session: ' + sessionIdToUse);
  adminSocket.emit(
    'send_message',
    {
      sessionId: sessionIdToUse,
      content: message,
      type: 'text',
    },
    response => {
      log('Admin send_message response: ' + JSON.stringify(response));
      document.getElementById('adminInput').value = '';
      // if (response && response.messageId) {
      //     addMessage('adminMessages', 'You', message, 'sent');
      //     input.value = '';

      //     // Update badge if using manual session ID
      //     if (manualSessionId) {
      //         updateAdminSessionBadge(manualSessionId);
      //     }
      // } else {
      //     addMessage('adminMessages', 'Error', 'Failed to send message', 'error');
      // }
    },
  );
}

// Event Listeners
document.getElementById('userConnectBtn').addEventListener('click', connectPublicUser);
document.getElementById('userSendBtn').addEventListener('click', sendUserMessage);
document.getElementById('userInput').addEventListener('keypress', e => {
  if (e.key === 'Enter') sendUserMessage();
});

document.getElementById('adminConnectBtn').addEventListener('click', connectAdmin);
document.getElementById('adminSendBtn').addEventListener('click', sendAdminMessage);
document.getElementById('adminInput').addEventListener('keypress', e => {
  if (e.key === 'Enter') sendAdminMessage();
});

// Update badge when manual session ID changes
document.getElementById('adminSessionId').addEventListener('input', e => {
  const manualSessionId = e.target.value.trim();
  if (manualSessionId) {
    updateAdminSessionBadge(manualSessionId);
  } else if (adminSessionId) {
    updateAdminSessionBadge(adminSessionId);
  }
});
