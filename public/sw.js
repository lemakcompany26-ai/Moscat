
self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("push", (event) => {
  let payload = {};

  try {
    payload = event.data ? event.data.json() : {};
  } catch {
    payload = {
      body:
        event.data?.text() ||
        "A new MOSCAT update is available."
    };
  }

  const icon = "/IMG_20261224_101430.png";

  event.waitUntil(
    self.registration.showNotification(
      payload.title || "MOSCAT • New update",
      {
        body:
          payload.body ||
          "You have a new update in your MOSCAT account.",
        icon,
        badge: icon,
        tag: payload.tag || "moscat-notification",
        renotify: true,
        vibrate: [120, 70, 120],
        timestamp: Date.now(),
        data: {
          url: payload.url || "/dashboard/notifications",
          kind: payload.kind || "service",
          otp_code: payload.otp_code || null
        }
      }
    )
  );
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  let targetUrl = "/dashboard/notifications";

  try {
    const parsed = new URL(
      event.notification?.data?.url || targetUrl,
      self.location.origin
    );

    if (parsed.origin === self.location.origin) {
      targetUrl =
        parsed.pathname +
        parsed.search +
        parsed.hash;
    }
  } catch {
    targetUrl = "/dashboard/notifications";
  }

  event.waitUntil(
    self.clients
      .matchAll({
        type: "window",
        includeUncontrolled: true
      })
      .then(async (clients) => {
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
