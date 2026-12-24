const { createClient } = require("@supabase/supabase-js");
const webpush = require("web-push");

function sendJson(res, status, body) {
  res.status(status).json(body);
}

module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    res.setHeader("Allow", "POST");
    return sendJson(res, 405, { success: false });
  }

  const secret = process.env.MOSCAT_PUSH_INTERNAL_SECRET;
  const supplied = String(req.headers["x-moscat-push-secret"] || "");

  if (!secret || supplied !== secret) {
    return sendJson(res, 401, { success: false });
  }

  const {
    orderId,
    userId,
    title,
    body,
    sessionUrl
  } = req.body || {};

  if (!orderId || !userId) {
    return sendJson(res, 400, { success: false });
  }

  const required = [
    process.env.SUPABASE_URL,
    process.env.SUPABASE_SERVICE_ROLE_KEY,
    process.env.VAPID_PUBLIC_KEY,
    process.env.VAPID_PRIVATE_KEY
  ];

  if (required.some(value => !value)) {
    return sendJson(res, 500, {
      success: false,
      message: "Push service configuration incomplete."
    });
  }

  try {
    webpush.setVapidDetails(
      process.env.VAPID_SUBJECT || "mailto:support@moscat.com.ng",
      process.env.VAPID_PUBLIC_KEY,
      process.env.VAPID_PRIVATE_KEY
    );

    const db = createClient(
      process.env.SUPABASE_URL,
      process.env.SUPABASE_SERVICE_ROLE_KEY,
      { auth: { persistSession: false, autoRefreshToken: false } }
    );

    const { data: subscriptions, error } = await db
      .from("moscat_push_subscriptions")
      .select("id, subscription, session_url")
      .eq("user_id", userId)
      .eq("order_id", orderId);

    if (error) throw error;

    const safeUrl = (() => {
      try {
        const parsed = new URL(
          sessionUrl || subscriptions?.[0]?.session_url || "/dashboard/otp-orders",
          "https://moscat.vercel.app"
        );
        return parsed.origin === "https://moscat.vercel.app"
          ? `${parsed.pathname}${parsed.search}${parsed.hash}`
          : "/dashboard/otp-orders";
      } catch {
        return "/dashboard/otp-orders";
      }
    })();

    const payload = JSON.stringify({
      title: title || "New MOSCAT verification message",
      body: body || "A new message has arrived in your OTP inbox.",
      url: safeUrl,
      tag: `moscat-order-${orderId}`
    });

    let sent = 0;
    const expired = [];

    for (const row of subscriptions || []) {
      try {
        await webpush.sendNotification(row.subscription, payload);
        sent += 1;
      } catch (error) {
        if (error.statusCode === 404 || error.statusCode === 410) {
          expired.push(row.id);
        } else {
          console.error("Push delivery failed:", error.statusCode);
        }
      }
    }

    if (expired.length) {
      await db
        .from("moscat_push_subscriptions")
        .delete()
        .in("id", expired);
    }

    return sendJson(res, 200, {
      success: true,
      sent
    });
  } catch (error) {
    console.error("MOSCAT push sender error:", error.message);

    return sendJson(res, 500, {
      success: false,
      message: "Push delivery failed."
    });
  }
};
