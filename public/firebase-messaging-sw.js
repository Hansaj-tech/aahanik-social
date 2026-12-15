// Firebase Cloud Messaging service worker — background push notifications.
// Service workers can't read Next's env vars, so this config is duplicated
// from NEXT_PUBLIC_FIREBASE_* here. These are public client values, not secrets.
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-app-compat.js');
importScripts('https://www.gstatic.com/firebasejs/10.12.0/firebase-messaging-compat.js');

firebase.initializeApp({
  apiKey: "AIzaSyCSjX9vhFdNsN2tpy_M2vq_kFKqvFEq7w8",
  authDomain: "aahanik-social.firebaseapp.com",
  projectId: "aahanik-social",
  storageBucket: "aahanik-social.firebasestorage.app",
  messagingSenderId: "928092254859",
  appId: "1:928092254859:web:880410cee0d87f71c29a8e",
});

const messaging = firebase.messaging();

self.addEventListener('install', () => self.skipWaiting());
self.addEventListener('activate', (e) => e.waitUntil(self.clients.claim()));

messaging.onBackgroundMessage((payload) => {
  const { title = 'Aahanik', body = '' } = payload.notification || {};
  const url = payload.fcmOptions?.link || payload.data?.url || '/';
  self.registration.showNotification(title, {
    body,
    icon: '/icon-light-32x32.png',
    data: { url },
  });
});

self.addEventListener('notificationclick', (event) => {
  event.notification.close();
  const url = event.notification.data?.url ?? '/';
  event.waitUntil(
    self.clients.matchAll({ type: 'window', includeUncontrolled: true }).then((clients) => {
      for (const client of clients) {
        if (client.url.includes(self.location.origin) && 'focus' in client) {
          client.navigate(url);
          return client.focus();
        }
      }
      return self.clients.openWindow(url);
    }),
  );
});
