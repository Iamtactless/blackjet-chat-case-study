/**
 * Firebase Cloud Messaging Service Worker
 * This service worker handles push notifications when the app is in the background
 */

// Import Firebase scripts for service worker
importScripts(
  'https://www.gstatic.com/firebasejs/10.7.0/firebase-app-compat.js',
);
importScripts(
  'https://www.gstatic.com/firebasejs/10.7.0/firebase-messaging-compat.js',
);

// Firebase configuration
// IMPORTANT: Replace with your actual Firebase configuration
// Project: blackjet-dev
// const firebaseConfig = {
//   apiKey: 'AIzaSyAiok2q_71b1ezT3h5hXxJ6J5LpUJ6Vx3I',
//   authDomain: 'blackjet-dev.firebaseapp.com',
//   projectId: 'blackjet-dev',
//   storageBucket: 'blackjet-dev.firebasestorage.app',
//   messagingSenderId: '665386464356',
//   appId: '1:665386464356:web:52ba0efd7118b49e989b71',
//   measurementId: 'G-370R7WQ0YF',
// };
// Project: BLACKJET
const firebaseConfig = {
  apiKey: 'AIzaSyC8_WE5OHQ122fMEHHcdtEeLZ9PiJFaQ5Y',
  authDomain: 'black-jet-25c58.firebaseapp.com',
  projectId: 'black-jet-25c58',
  storageBucket: 'black-jet-25c58.firebasestorage.app',
  messagingSenderId: '236234872636',
  appId: '1:236234872636:web:814cdf92426748cba3f039',
  measurementId: 'G-HT0KL1SM8L',
};

// Initialize Firebase in service worker
firebase.initializeApp(firebaseConfig);

// Initialize Firebase Messaging
const messaging = firebase.messaging();

// Handle background messages
messaging.onBackgroundMessage((payload) => {
  console.log(
    '[firebase-messaging-sw.js] Received background message:',
    payload,
  );

  // Extract notification data
  const notificationTitle = payload.notification?.title || 'New Message';
  const notificationOptions = {
    body: payload.notification?.body || 'You have a new message',
    icon: '/favicon.ico', // Update with your app icon
    badge: '/favicon.ico', // Update with your badge icon
    tag: payload.data?.sessionId || 'default',
    data: payload.data,
    requireInteraction: false,
    vibrate: [200, 100, 200],
    actions: [
      {
        action: 'view',
        title: 'View',
        icon: '/favicon.ico', // Update with action icon
      },
      {
        action: 'dismiss',
        title: 'Dismiss',
        icon: '/favicon.ico', // Update with action icon
      },
    ],
  };

  // Show notification
  return self.registration.showNotification(
    notificationTitle,
    notificationOptions,
  );
});

// Handle notification click
self.addEventListener('notificationclick', (event) => {
  console.log('[firebase-messaging-sw.js] Notification click:', event);

  event.notification.close();

  // Handle action clicks
  if (event.action === 'view') {
    // Open the chat session
    const sessionId = event.notification.data?.sessionId;
    const urlToOpen = sessionId ? `/chat?sessionId=${sessionId}` : '/chat';

    event.waitUntil(
      clients.openWindow(urlToOpen).then((windowClient) => {
        if (windowClient) {
          windowClient.focus();
        }
      }),
    );
  } else if (event.action === 'dismiss') {
    // Just close the notification (already done above)
    return;
  } else {
    // Default click - open chat
    event.waitUntil(
      clients
        .matchAll({ type: 'window', includeUncontrolled: true })
        .then((clientList) => {
          // Check if there's already a window open
          for (const client of clientList) {
            if (client.url.includes('/chat') && 'focus' in client) {
              return client.focus();
            }
          }
          // If no window is open, open a new one
          if (clients.openWindow) {
            const sessionId = event.notification.data?.sessionId;
            const urlToOpen = sessionId
              ? `/chat?sessionId=${sessionId}`
              : '/chat';
            return clients.openWindow(urlToOpen);
          }
        }),
    );
  }
});

// Handle service worker activation
self.addEventListener('activate', (event) => {
  console.log('[firebase-messaging-sw.js] Service Worker activated');
  event.waitUntil(self.clients.claim());
});

// Handle service worker installation
self.addEventListener('install', (event) => {
  console.log('[firebase-messaging-sw.js] Service Worker installed');
  self.skipWaiting();
});

// Handle push events directly (for custom handling if needed)
self.addEventListener('push', (event) => {
  console.log('[firebase-messaging-sw.js] Push event received:', event);

  if (event.data) {
    try {
      const data = event.data.json();
      console.log('[firebase-messaging-sw.js] Push data:', data);

      // You can add custom handling here if needed
      // For example, update a badge count, sync data, etc.
    } catch (error) {
      console.error(
        '[firebase-messaging-sw.js] Error parsing push data:',
        error,
      );
    }
  }
});

// Log service worker version for debugging
console.log('[firebase-messaging-sw.js] Service Worker version 1.0.0 loaded');
