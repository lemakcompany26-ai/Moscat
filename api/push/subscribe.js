import { createClient } from "@supabase/supabase-js";

const supabaseUrl = process.env.SUPABASE_URL;
const serviceRoleKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const allowedMethods = ["POST"];

function sendJson(res, status, data) {
  res.status(status).setHeader("Content-Type", "application/json");
  res.end(JSON.stringify(data));
}

export default async function handler(req, res) {
  if (!allowedMethods.includes(req.method)) {
    res.setHeader("Allow", allowedMethods.join(", "));
    return sendJson(res, 405, {
      success: false,
      message: "Method not allowed."
    });
  }

  if (!supabaseUrl || !serviceRoleKey) {
    return sendJson(res, 500, {
      success: false,
      message: "Push subscription service is not configured."
    });
  }

  const authorization = String(req.headers.authorization || "");
  const accessToken = authorization.startsWith("Bearer ")
    ? authorization.slice(7)
    : "";

  if (!accessToken) {
    return sendJson(res, 401, {
      success: false,
      message: "Authentication required."
    });
  }

  try {
    const admin = createClient(supabaseUrl, serviceRoleKey, {
      auth: {
        persistSession: false,
        autoRefreshToken: false
      }
    });

    const { data: userData, error: userError } =
      await admin.auth.getUser(accessToken);

    if (userError || !userData?.user) {
      return sendJson(res, 401, {
        success: false,
        message: "Your session is invalid. Please sign in again."
      });
    }

    const {
      subscription,
      orderId = null,
      sessionUrl = "/dashboard/otp-orders"
    } = req.body || {};

    if (
      !subscription ||
      typeof subscription !== "object" ||
      !subscription.endpoint ||
      !subscription.keys?.p256dh ||
      !subscription.keys?.auth
    ) {
      return sendJson(res, 400, {
        success: false,
        message: "A valid browser push subscription is required."
      });
    }

    let safeSessionUrl = "/dashboard/otp-orders";

    try {
      const parsed = new URL(sessionUrl, "https://moscat.vercel.app");
      if (parsed.origin === "https://moscat.vercel.app") {
        safeSessionUrl = `${parsed.pathname}${parsed.search}${parsed.hash}`;
      }
    } catch {
      safeSessionUrl = "/dashboard/otp-orders";
    }

    const row = {
      user_id: userData.user.id,
      order_id: orderId,
      endpoint: subscription.endpoint,
      subscription,
      session_url: safeSessionUrl,
      updated_at: new Date().toISOString()
    };

    const { error: saveError } = await admin
      .from("moscat_push_subscriptions")
      .upsert(row, { onConflict: "endpoint" });

    if (saveError) {
      console.error("Push subscription save failed:", saveError.message);

      return sendJson(res, 500, {
        success: false,
        message: "Could not save your notification settings."
      });
    }

    return sendJson(res, 200, {
      success: true,
      message: "Push subscription saved."
    });
  } catch (error) {
    console.error("Push subscription error:", error);

    return sendJson(res, 500, {
      success: false,
      message: "Could not enable browser notifications."
    });
  }
}
