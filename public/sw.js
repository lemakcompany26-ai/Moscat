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
      body: event.data
        ? event.data.text()
        : "A new MOSCAT update is available."
    };
  }

  const title = payload.title || "MOSCAT notification";
  const body = payload.body || "You have a new MOSCAT update.";
  const targetUrl = payload.url || "/dashboard/notifications";

  event.waitUntil(
    self.registration.showNotification(title, {
      body,
      icon: payload.icon || "/favicon.ico",
      badge: payload.badge || "/favicon.ico",
      tag: payload.tag || "moscat-notification",
      renotify: false,
      data: {
        url: targetUrl,
        kind: payload.kind || "service",
        otp_code: payload.otp_code || null
      }
    })
  );
});

self.addEventListener("notificationclick", event => {
  event.notification.close();

  const rawUrl =
    event.notification?.data?.url || "/dashboard/notifications";

  let targetUrl = "/dashboard/notifications";

  try {
    const parsed = new URL(rawUrl, self.location.origin);

    if (parsed.origin === self.location.origin) {
      targetUrl =
        parsed.pathname + parsed.search + parsed.hash;
    }
  } catch {
    targetUrl = "/dashboard/notifications";
  }

  event.waitUntil(
    self.clients.matchAll({
      type: "window",
      includeUncontrolled: true
    }).then(async clients => {
      for (const client of clients) {
        if ("focus" in client) {
          await client.navigate(targetUrl);
          return client.focus();
        }
      }

      return self.clients.openWindow(targetUrl);
    })
  );
});
