import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState
} from "react";
import { useNavigate, useParams } from "react-router-dom";
import {
  ArrowLeft,
  CheckCircle2,
  Clock3,
  Copy,
  Inbox,
  LoaderCircle,
  Mail,
  MessageCircle,
  RefreshCw,
  ShieldCheck,
  X
} from "lucide-react";
import { supabase } from "../lib/supabase";
import { otpOrderAction } from "../lib/otpOrders";
import "./OtpChatPage.css";

const formatTime = milliseconds => {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  const minutes = Math.floor(seconds / 60);
  const remaining = seconds % 60;

  return `${String(minutes).padStart(2, "0")}:${String(remaining).padStart(2, "0")}`;
};

const isFinished = status =>
  ["received", "cancelled", "expired", "failed"].includes(
    String(status || "").toLowerCase()
  );

const COUNTRY_DIAL_CODES = {
  NG: ["Nigeria", "+234"],
  US: ["United States", "+1"],
  USA: ["United States", "+1"],
  CA: ["Canada", "+1"],
  GB: ["United Kingdom", "+44"],
  UK: ["United Kingdom", "+44"],
  GH: ["Ghana", "+233"],
  KE: ["Kenya", "+254"],
  ZA: ["South Africa", "+27"],
  IN: ["India", "+91"],
  PK: ["Pakistan", "+92"],
  BD: ["Bangladesh", "+880"],
  PH: ["Philippines", "+63"],
  ID: ["Indonesia", "+62"],
  MY: ["Malaysia", "+60"],
  SG: ["Singapore", "+65"],
  AU: ["Australia", "+61"],
  NZ: ["New Zealand", "+64"],
  DE: ["Germany", "+49"],
  FR: ["France", "+33"],
  IT: ["Italy", "+39"],
  ES: ["Spain", "+34"],
  NL: ["Netherlands", "+31"],
  BE: ["Belgium", "+32"],
  CH: ["Switzerland", "+41"],
  AT: ["Austria", "+43"],
  SE: ["Sweden", "+46"],
  NO: ["Norway", "+47"],
  DK: ["Denmark", "+45"],
  FI: ["Finland", "+358"],
  PL: ["Poland", "+48"],
  PT: ["Portugal", "+351"],
  IE: ["Ireland", "+353"],
  RO: ["Romania", "+40"],
  TR: ["Turkey", "+90"],
  UA: ["Ukraine", "+380"],
  RU: ["Russia", "+7"],
  BR: ["Brazil", "+55"],
  MX: ["Mexico", "+52"],
  AR: ["Argentina", "+54"],
  CO: ["Colombia", "+57"],
  CL: ["Chile", "+56"],
  EG: ["Egypt", "+20"],
  MA: ["Morocco", "+212"],
  DZ: ["Algeria", "+213"],
  TN: ["Tunisia", "+216"],
  UG: ["Uganda", "+256"],
  TZ: ["Tanzania", "+255"],
  RW: ["Rwanda", "+250"],
  ET: ["Ethiopia", "+251"],
  CM: ["Cameroon", "+237"],
  CI: ["Ivory Coast", "+225"],
  SN: ["Senegal", "+221"],
  SA: ["Saudi Arabia", "+966"],
  AE: ["United Arab Emirates", "+971"],
  IL: ["Israel", "+972"],
  JP: ["Japan", "+81"],
  KR: ["South Korea", "+82"],
  TH: ["Thailand", "+66"],
  VN: ["Vietnam", "+84"],
  CN: ["China", "+86"],
  HK: ["Hong Kong", "+852"],
  TW: ["Taiwan", "+886"]
};

const getCountryDetails = order => {
  const metadata =
    order?.metadata && typeof order.metadata === "object"
      ? order.metadata
      : {};

  const payload =
    order?.provider_payload && typeof order.provider_payload === "object"
      ? order.provider_payload
      : {};

  const values = [
    order?.country_name,
    order?.country,
    order?.country_iso,
    order?.country_iso_code,
    order?.country_code,
    metadata.country_name,
    metadata.country,
    metadata.country_iso,
    metadata.country_iso_code,
    metadata.country_code,
    payload.country_name,
    payload.country,
    payload.country_iso,
    payload.country_iso_code,
    payload.country_code
  ]
    .filter(Boolean)
    .map(value => String(value).trim());

  const isoCode = (
    values.find(value => /^[A-Za-z]{2}$/.test(value)) || ""
  ).toUpperCase();

  const rawName =
    values.find(value => !/^[A-Za-z]{2}$/.test(value)) || "";

  const dialValues = [
    order?.country_dial_code,
    order?.dial_code,
    order?.calling_code,
    order?.phone_code,
    metadata.country_dial_code,
    metadata.dial_code,
    metadata.calling_code,
    metadata.phone_code,
    payload.country_dial_code,
    payload.dial_code,
    payload.calling_code,
    payload.phone_code
  ].filter(Boolean);

  let matched = COUNTRY_DIAL_CODES[isoCode];

  if (!matched && rawName) {
    matched = Object.values(COUNTRY_DIAL_CODES).find(
      ([name]) => name.toLowerCase() === rawName.toLowerCase()
    );
  }

  let dialCode = String(
    dialValues[0] || matched?.[1] || ""
  ).trim();

  if (dialCode && !dialCode.startsWith("+")) {
    dialCode = `+${dialCode.replace(/\D/g, "")}`;
  }

  return {
    countryName: matched?.[0] || rawName || "Selected country",
    dialCode,
    isoCode
  };
};

const getFlagEmoji = isoCode => {
  if (!/^[A-Z]{2}$/.test(isoCode || "")) return "🌍";

  return String.fromCodePoint(
    ...isoCode.split("").map(char => 127397 + char.charCodeAt(0))
  );
};

const getInternationalNumber = order => {
  const metadata = order?.metadata || {};
  const payload = order?.provider_payload || {};

  const phone = String(
    order?.phone_number ||
    order?.number ||
    metadata.phone_number ||
    metadata.number ||
    payload.phone_number ||
    payload.number ||
    payload.phone ||
    ""
  ).trim();

  if (!phone) return "";

  const { dialCode } = getCountryDetails(order);
  const cleaned = phone.replace(/[^\d+]/g, "");

  if (cleaned.startsWith("+")) return cleaned;

  if (cleaned.startsWith("00")) {
    return `+${cleaned.slice(2)}`;
  }

  if (!dialCode) return cleaned;

  const digits = cleaned.replace(/\D/g, "");
  const dialDigits = dialCode.replace(/\D/g, "");

  if (digits.startsWith(dialDigits)) {
    return `+${digits}`;
  }

  return `${dialCode}${digits.replace(/^0+/, "")}`;
};

// Never treat a short fragment such as 255 as a complete OTP.
const extractCompleteOtp = value => {
  const text = String(value || "");
  const match = text.match(/(?:^|\D)(\d{4,8})(?!\d)/);

  return match?.[1] || "";
};

export default function OtpChatPage() {
  const { orderId } = useParams();
  const navigate = useNavigate();

  const [order, setOrder] = useState(null);
  const [messages, setMessages] = useState([]);
  const [loading, setLoading] = useState(true);
  const [checking, setChecking] = useState(false);
  const [cancelling, setCancelling] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [now, setNow] = useState(Date.now());

  const pollingRef = useRef(false);
  const expiryRef = useRef(false);
  const redirectRef = useRef(null);

  const expiryValue =
    order?.session_expires_at ||
    order?.otp_expires_at ||
    order?.expires_at ||
    null;

  const expiryMs = expiryValue
    ? new Date(expiryValue).getTime()
    : NaN;

  const remaining = Number.isFinite(expiryMs)
    ? Math.max(0, expiryMs - now)
    : null;

  const received =
    order?.status === "received" || Boolean(order?.otp_code);

  const finished = isFinished(order?.status);
  const isEmailOrder = Boolean(order?.email_address);

  const address =
    order?.email_address ||
    order?.phone_number ||
    order?.service_name ||
    "Your verification inbox";

  const country = useMemo(
    () => getCountryDetails(order),
    [order]
  );

  const internationalNumber = useMemo(
    () => getInternationalNumber(order),
    [order]
  );

  const copyAddress = isEmailOrder
    ? address
    : internationalNumber || address;

  const sortedMessages = useMemo(
    () =>
      [...messages].sort(
        (a, b) =>
          new Date(a.created_at || 0) -
          new Date(b.created_at || 0)
      ),
    [messages]
  );

  const completeOtp = useMemo(() => {
    const savedCode = extractCompleteOtp(order?.otp_code);

    if (savedCode) return savedCode;

    for (const message of sortedMessages) {
      const code = extractCompleteOtp(
        message.body || message.message
      );

      if (code) return code;
    }

    return "";
  }, [order?.otp_code, sortedMessages]);

  const loadOrder = useCallback(async () => {
    const { data, error: queryError } = await supabase
      .from("otp_orders")
      .select("*")
      .eq("id", orderId)
      .maybeSingle();

    if (queryError) throw queryError;
    if (!data) throw new Error("This order could not be found.");

    setOrder(data);

    const { data: rows, error: messageError } = await supabase
      .from("otp_order_messages")
      .select("*")
      .eq("order_id", orderId)
      .order("created_at", { ascending: true });

    if (messageError) throw messageError;

    setMessages(rows || []);

    return data;
  }, [orderId]);

  const goToOrders = useCallback(() => {
    navigate("/dashboard/otp-orders", { replace: true });
  }, [navigate]);

  const pollOrder = useCallback(async () => {
    if (pollingRef.current || !orderId) return;

    pollingRef.current = true;
    setChecking(true);

    try {
      await otpOrderAction("check", {
        order_id: orderId
      });

      const latest = await loadOrder();

      if (latest.status === "received" || latest.otp_code) {
        setNotice(
          "Your verification code has arrived. It is saved in My Orders."
        );

        if (!redirectRef.current) {
          redirectRef.current = setTimeout(goToOrders, 1400);
        }
      } else if (
        ["expired", "cancelled", "failed"].includes(latest.status)
      ) {
        setNotice(
          latest.status === "expired"
            ? "This session expired. Your refund has been processed."
            : "This order is no longer active."
        );

        if (!redirectRef.current) {
          redirectRef.current = setTimeout(goToOrders, 1400);
        }
      } else {
        setError("");
      }
    } catch (e) {
      setError(
        e?.message ||
        "Could not refresh this inbox. Please try again."
      );
    } finally {
      pollingRef.current = false;
      setChecking(false);
      setLoading(false);
    }
  }, [goToOrders, loadOrder, orderId]);

  useEffect(() => {
    let mounted = true;

    async function initialise() {
      try {
        const latest = await loadOrder();

        if (!mounted) return;

        setLoading(false);

        if (latest.status === "received" || latest.otp_code) {
          setNotice(
            "This order is successful. Your code is saved in My Orders."
          );

          redirectRef.current = setTimeout(goToOrders, 1200);
        } else if (
          ["expired", "cancelled", "failed"].includes(latest.status)
        ) {
          setNotice("This order has already ended.");
          redirectRef.current = setTimeout(goToOrders, 1200);
        }
      } catch (e) {
        if (mounted) {
          setError(
            e?.message || "Could not open this OTP order."
          );
          setLoading(false);
        }
      }
    }

    initialise();

    return () => {
      mounted = false;

      if (redirectRef.current) {
        clearTimeout(redirectRef.current);
      }
    };
  }, [goToOrders, loadOrder]);

  useEffect(() => {
    if (!order || finished || received) return undefined;

    const timer = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(timer);
  }, [finished, order, received]);

  useEffect(() => {
    if (!order || finished || received) return undefined;

    const timer = setInterval(() => {
      pollOrder();
    }, 3500);

    return () => clearInterval(timer);
  }, [finished, order, pollOrder, received]);

  const expireOrder = useCallback(async () => {
    if (expiryRef.current || !orderId) return;

    expiryRef.current = true;

    setNotice(
      "Checking for a final incoming code before closing this session…"
    );

    try {
      const result = await otpOrderAction("expire", {
        order_id: orderId
      });

      if (result.status === "received") {
        setNotice(
          "A code arrived just before expiry. Your order is successful."
        );
      } else {
        setNotice(
          "The session has expired. Refund processing completed."
        );
      }

      await loadOrder();

      if (!redirectRef.current) {
        redirectRef.current = setTimeout(goToOrders, 1500);
      }
    } catch (e) {
      expiryRef.current = false;

      setError(
        e?.message ||
        "Could not complete the expiry check. Please refresh."
      );
    }
  }, [goToOrders, loadOrder, orderId]);

  useEffect(() => {
    if (
      !order ||
      finished ||
      received ||
      remaining === null ||
      remaining > 0
    ) {
      return;
    }

    expireOrder();
  }, [expireOrder, finished, order, received, remaining]);

  async function cancelOrder() {
    if (cancelling || finished) return;

    if (received) {
      setNotice(
        "Your code has arrived. This order is successful and cannot be refunded."
      );

      goToOrders();
      return;
    }

    const confirmed = window.confirm(
      "Cancel this OTP order? If no code has arrived, the order will be cancelled and the wallet refund will be processed."
    );

    if (!confirmed) return;

    setCancelling(true);
    setError("");

    try {
      const result = await otpOrderAction("cancel", {
        order_id: orderId
      });

      if (result.status === "received") {
        setNotice(
          "A code arrived before cancellation. Your order is successful. No refund was made."
        );
      } else if (
        result.status === "cancelled" &&
        result.refund !== false
      ) {
        setNotice(
          "Order cancelled. Your wallet refund has been processed."
        );
      } else {
        throw new Error(
          result.message || "Cancellation could not be confirmed."
        );
      }

      await loadOrder();

      if (result.status === "cancelled") {
        if (redirectRef.current) {
          clearTimeout(redirectRef.current);
        }

        goToOrders();
      }
    } catch (e) {
      setError(
        e?.message ||
        "Cancellation could not be confirmed. Your order remains available."
      );
    } finally {
      setCancelling(false);
    }
  }

  async function copyText(value, label) {
    if (!value) return;

    try {
      await navigator.clipboard.writeText(String(value));

      setNotice(`${label} copied.`);
      setError("");
    } catch {
      setError(
        "Copy was blocked by your browser. Please select and copy the text."
      );
    }
  }

  if (loading) {
    return (
      <main className="mos-otp-chat-screen">
        <div className="mos-otp-chat-loading">
          <LoaderCircle size={34} className="mos-otp-spin" />
          <b>Opening your secure inbox…</b>
          <span>
            Checking your order and remaining session time.
          </span>
        </div>
      </main>
    );
  }

  if (!order) {
    return (
      <main className="mos-otp-chat-screen">
        <div className="mos-otp-chat-loading">
          <Inbox size={34} />
          <b>Order unavailable</b>
          <span>{error || "This order could not be opened."}</span>

          <button type="button" onClick={goToOrders}>
            Return to My Orders
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="mos-otp-chat-screen">
      <header className="mos-otp-chat-header">
        <button
          type="button"
          className="mos-otp-icon-button"
          onClick={goToOrders}
          aria-label="Return to orders"
          title="Close chat"
        >
          <ArrowLeft size={21} />
        </button>

        <div className="mos-otp-chat-header-title">
          <span className="mos-otp-live-dot" />

          <div>
            <b>Live OTP Inbox</b>
            <small>
              {order.service_name || "Verification inbox"}
            </small>
          </div>
        </div>

        <button
          type="button"
          className="mos-otp-icon-button"
          onClick={pollOrder}
          disabled={checking}
          aria-label="Refresh inbox"
          title="Refresh inbox"
        >
          <RefreshCw
            size={18}
            className={checking ? "mos-otp-spin" : ""}
          />
        </button>
      </header>

      <section className="mos-otp-chat-body">
        <div className="mos-otp-chat-intro">
          <div className="mos-otp-chat-shield">
            <ShieldCheck size={25} />
          </div>

          <h1>Your temporary inbox</h1>

          <p>
            Keep this session open or reopen it from Ongoing Orders.
            Closing the screen does not cancel your order.
          </p>
        </div>

        {!isEmailOrder && (
          <section className="mos-otp-country-card">
            <span className="mos-otp-country-flag" aria-hidden="true">
              {getFlagEmoji(country.isoCode)}
            </span>

            <div className="mos-otp-country-content">
              <small>SELECTED COUNTRY</small>
              <strong>{country.countryName}</strong>

              {country.dialCode && (
                <span>
                  International calling code: {country.dialCode}
                </span>
              )}
            </div>

            <span className="mos-otp-country-live">ACTIVE</span>
          </section>
        )}

        <section className="mos-otp-address-card">
          <div className="mos-otp-address-icon">
            {isEmailOrder
              ? <Mail size={21} />
              : <MessageCircle size={21} />}
          </div>

          <div className="mos-otp-address-content">
            <small>
              {isEmailOrder
                ? "PURCHASED EMAIL ADDRESS"
                : "YOUR INTERNATIONAL PHONE NUMBER"}
            </small>

            <strong
              className={
                !isEmailOrder
                  ? "mos-otp-international-number"
                  : ""
              }
            >
              {isEmailOrder
                ? address
                : internationalNumber || "Number loading…"}
            </strong>

            {!isEmailOrder && (
              <span className="mos-otp-number-hint">
                International calling code included.
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() =>
              copyText(
                copyAddress,
                isEmailOrder
                  ? "Email address"
                  : "International number"
              )
            }
            disabled={!copyAddress}
            aria-label="Copy complete number"
            title="Copy"
          >
            <Copy size={17} />
          </button>
        </section>

        <section className="mos-otp-countdown-card">
          <div>
            <span className="mos-otp-countdown-label">
              <Clock3 size={15} />
              SESSION TIME REMAINING
            </span>

            <strong
              className={
                remaining !== null && remaining < 60000
                  ? "urgent"
                  : ""
              }
            >
              {remaining === null
                ? "--:--"
                : formatTime(remaining)}
            </strong>

            <small>
              The original countdown continues when you close this screen.
            </small>
          </div>

          <div className="mos-otp-countdown-ring">
            <Clock3 size={25} />
          </div>
        </section>

        {notice && (
          <div className="mos-otp-chat-notice">
            {notice}
          </div>
        )}

        {error && (
          <div className="mos-otp-chat-error">
            {error}
          </div>
        )}

        {received && (
          <section className="mos-otp-success-card">
            <CheckCircle2 size={25} />

            <div>
              <b>Verification code received</b>

              <p>
                Your verification code is ready. Tap the code to copy it.
              </p>

              {completeOtp ? (
                <button
                  type="button"
                  className="mos-otp-code-copy-box"
                  onClick={() =>
                    copyText(completeOtp, "Verification code")
                  }
                  aria-label="Copy verification code"
                >
                  <strong>{completeOtp}</strong>

                  <span>
                    <Copy size={17} />
                    TAP TO COPY
                  </span>
                </button>
              ) : (
                <p>
                  The complete verification code has not been confirmed.
                  Please check the incoming message and My Orders.
                </p>
              )}
            </div>
          </section>
        )}

        <section className="mos-otp-messages-panel">
          <div className="mos-otp-messages-heading">
            <div>
              <b>Incoming messages</b>
              <small>Messages received for this order</small>
            </div>

            <span className={checking ? "checking" : ""}>
              <span className="mos-otp-live-dot" />
              {checking ? "Checking" : "Live"}
            </span>
          </div>

          {sortedMessages.length ? (
            <div className="mos-otp-message-list">
              {sortedMessages.map(message => {
                const messageText =
                  message.body ||
                  message.message ||
                  "New message received.";

                const messageOtp =
                  extractCompleteOtp(messageText);

                return (
                  <article
                    className="mos-otp-message"
                    key={message.id}
                  >
                    <span className="mos-otp-message-avatar">
                      <Mail size={15} />
                    </span>

                    <div>
                      <div className="mos-otp-message-top">
                        <b>Incoming message</b>

                        <small>
                          {message.created_at
                            ? new Date(
                                message.created_at
                              ).toLocaleTimeString("en-NG")
                            : "Just received"}
                        </small>
                      </div>

                      <p>{messageText}</p>

                      {messageOtp && (
                        <button
                          type="button"
                          className="mos-otp-message-code-copy"
                          onClick={() =>
                            copyText(
                              messageOtp,
                              "Verification code"
                            )
                          }
                        >
                          <strong>{messageOtp}</strong>
                          <span>
                            <Copy size={14} />
                            Copy code
                          </span>
                        </button>
                      )}
                    </div>
                  </article>
                );
              })}
            </div>
          ) : (
            <div className="mos-otp-waiting">
              <div className="mos-otp-waiting-icon">
                <Mail size={25} />
              </div>

              <b>Waiting for your code</b>

              <p>
                Your inbox is active. New messages will appear here automatically.
              </p>
            </div>
          )}

          {!received && !finished && (
            <div
              className="mos-otp-typing mos-otp-typing-live"
              role="status"
              aria-live="polite"
            >
              <span
                className="mos-otp-typing-dots"
                aria-hidden="true"
              >
                <i />
                <i />
                <i />
              </span>

              <strong>
                {checking
                  ? "Checking for incoming OTP…"
                  : "Listening for incoming OTP…"}
              </strong>

              <small>
                Messages appear here automatically.
              </small>
            </div>
          )}
        </section>

        <div className="mos-otp-chat-help">
          <ShieldCheck size={17} />

          <span>
            Your order is charged once. Closing this screen does not create another purchase.
          </span>
        </div>
      </section>

      <footer className="mos-otp-chat-footer">
        <button
          type="button"
          className="mos-otp-close-button"
          onClick={goToOrders}
        >
          <X size={17} />
          Close chat
        </button>

        <button
          type="button"
          className="mos-otp-cancel-button"
          onClick={cancelOrder}
          disabled={cancelling || finished || received}
        >
          {cancelling ? (
            <>
              <LoaderCircle
                size={17}
                className="mos-otp-spin"
              />
              Cancelling…
            </>
          ) : received ? (
            <>
              <CheckCircle2 size={17} />
              Successful
            </>
          ) : (
            "Cancel order"
          )}
        </button>
      </footer>
    </main>
  );
}
