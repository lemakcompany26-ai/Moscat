const CACHE_NAME = "moscat-otp-shell-v1";

self.addEventListener("install", event => {
  self.skipWaiting();
});

self.addEventListener("activate", event => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", event => {
  let payload = {};

  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = {
      body: event.data ? event.data.text() : "A new verification message has arrived."
    };
  }

  const title = payload.title || "New MOSCAT verification message";
  const body = payload.body || "A new message has arrived in your OTP inbox.";
  const targetUrl = payload.url || "/dashboard/otp-orders";

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: payload.icon || "/favicon.ico",
      badge: payload.badge || "/favicon.ico",
      tag: payload.tag || "moscat-otp-message",
      renotify: false,
      data: { url: targetUrl }
    })
  );
});

self.addEventListener("notificationclick", event => {
  event.notification.close();

  const rawUrl = event.notification?.data?.url || "/dashboard/otp-orders";
  let targetUrl = "/dashboard/otp-orders";

  try {
    const parsed = new URL(rawUrl, self.location.origin);
    if (parsed.origin === self.location.origin) {
      targetUrl = `${parsed.pathname}${parsed.search}${parsed.hash}`;
    }
  } catch {
    targetUrl = "/dashboard/otp-orders";
  }

  event.waitUntil(
    self.clients.matchAll({
      type: "window",
      includeUncontrolled: true
    }).then(clientList => {
      for (const client of clientList) {
        if ("focus" in client) {
          client.navigate(targetUrl);
          return client.focus();
        }
      }

      return self.clients.openWindow(targetUrl);
    })
  );
});
