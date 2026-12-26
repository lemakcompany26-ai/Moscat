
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
  Bell,
  BellRing,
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
import {
  enableOtpPush,
  notifyOtpMessage
} from "../lib/pushNotifications";
import "./OtpChatPage.css";

const COUNTRY_DATA = {
  NG: ["Nigeria", "+234"],
  US: ["United States", "+1"],
  CA: ["Canada", "+1"],
  GB: ["United Kingdom", "+44"],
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

const COUNTRY_ALIASES = {
  UK: "GB",
  USA: "US",
  "UNITED STATES OF AMERICA": "US",
  "UNITED KINGDOM": "GB",
  "IVORY COAST": "CI",
  "COTE D IVOIRE": "CI",
  "SOUTH KOREA": "KR",
  UAE: "AE"
};

const COUNTRY_FIELDS = [
  "country_iso",
  "country_iso_code",
  "country_name",
  "country",
  "country_code",
  "country_dial_code",
  "dial_code",
  "calling_code",
  "phone_code"
];

const formatTime = milliseconds => {
  const seconds = Math.max(0, Math.floor(milliseconds / 1000));
  return `${String(Math.floor(seconds / 60)).padStart(2, "0")}:${String(
    seconds % 60
  ).padStart(2, "0")}`;
};

const isFinished = status =>
  ["received", "cancelled", "expired", "failed"].includes(
    String(status || "").toLowerCase()
  );

const getOrderObjects = order => ({
  metadata:
    order?.metadata && typeof order.metadata === "object"
      ? order.metadata
      : {},
  payload:
    order?.provider_payload &&
    typeof order.provider_payload === "object"
      ? order.provider_payload
      : {}
});

const normalizeCountryKey = value => {
  const raw = String(value || "").trim().toUpperCase();

  if (!raw) return "";
  if (COUNTRY_DATA[raw]) return raw;
  if (COUNTRY_ALIASES[raw]) return COUNTRY_ALIASES[raw];

  const found = Object.entries(COUNTRY_DATA).find(
    ([, details]) => details[0].toUpperCase() === raw
  );

  return found?.[0] || "";
};

// Preserve the first confirmed country throughout the session.
// Later provider responses must not erase the original selection.
const mergeOrderSnapshot = (previous, incoming) => {
  if (!previous) return incoming;

  const merged = {
    ...previous,
    ...incoming
  };

  const previousObjects = getOrderObjects(previous);
  const incomingObjects = getOrderObjects(incoming);

  const previousCountry = getCountryDetails(previous);
  const incomingCountry = getCountryDetails(incoming);

  const hasPreviousCountry = Boolean(previousCountry.isoCode);
  const hasIncomingCountry = Boolean(incomingCountry.isoCode);

  // The original selected country takes priority over an incomplete
  // polling response.
  const preserveCountry =
    hasPreviousCountry && !hasIncomingCountry;

  const previousMetadata = previousObjects.metadata;
  const incomingMetadata = incomingObjects.metadata;

  const previousPayload = previousObjects.payload;
  const incomingPayload = incomingObjects.payload;

  const metadata = {
    ...previousMetadata,
    ...incomingMetadata
  };

  const providerPayload = {
    ...previousPayload,
    ...incomingPayload
  };

  if (preserveCountry) {
    COUNTRY_FIELDS.forEach(key => {
      if (
        previousMetadata[key] != null &&
        previousMetadata[key] !== ""
      ) {
        metadata[key] = previousMetadata[key];
      }

      if (
        previousPayload[key] != null &&
        previousPayload[key] !== ""
      ) {
        providerPayload[key] = previousPayload[key];
      }

      if (
        previous[key] != null &&
        previous[key] !== ""
      ) {
        merged[key] = previous[key];
      }
    });
  }

  merged.metadata = metadata;
  merged.provider_payload = providerPayload;

  // Do not allow an international number to be downgraded to
  // an unprefixed national number during polling.
  const oldNumber = String(
    previous.phone_number ||
    previous.number ||
    previousMetadata.phone_number ||
    previousMetadata.number ||
    previousPayload.phone_number ||
    previousPayload.number ||
    ""
  ).trim();

  const newNumber = String(
    incoming.phone_number ||
    incoming.number ||
    incomingMetadata.phone_number ||
    incomingMetadata.number ||
    incomingPayload.phone_number ||
    incomingPayload.number ||
    ""
  ).trim();

  if (oldNumber.startsWith("+") && newNumber) {
    const oldDigits = oldNumber.replace(/\D/g, "");
    const newDigits = newNumber.replace(/\D/g, "");

    if (
      newDigits === oldDigits ||
      (
        oldDigits.length > newDigits.length &&
        oldDigits.endsWith(newDigits)
      )
    ) {
      merged.phone_number = oldNumber;
    }
  }

  // Preserve previously known ISO identity if polling loses it.
  if (preserveCountry && previousCountry.isoCode) {
    merged.country_iso =
      previous.country_iso ||
      previous.country_iso_code ||
      previousMetadata.country_iso ||
      previousPayload.country_iso ||
      previousCountry.isoCode;
  }

  return merged;
};

const getCountryDetails = order => {
  const { metadata, payload } = getOrderObjects(order);

  const isoCandidates = [
    order?.country_iso,
    order?.country_iso_code,
    metadata.country_iso,
    metadata.country_iso_code,
    payload.country_iso,
    payload.country_iso_code,
    order?.country_code,
    metadata.country_code,
    payload.country_code
  ];

  const nameCandidates = [
    order?.country_name,
    metadata.country_name,
    payload.country_name,
    order?.country,
    metadata.country,
    payload.country
  ];

  let isoCode = "";

  for (const candidate of isoCandidates) {
    isoCode = normalizeCountryKey(candidate);
    if (isoCode) break;
  }

  if (!isoCode) {
    for (const candidate of nameCandidates) {
      isoCode = normalizeCountryKey(candidate);
      if (isoCode) break;
    }
  }

  const known = COUNTRY_DATA[isoCode];

  const dialCandidates = [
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
  ];

  const rawDial = dialCandidates.find(Boolean);

  let dialCode = rawDial
    ? `+${String(rawDial).replace(/[^\d]/g, "")}`
    : known?.[1] || "";

  if (dialCode === "+") dialCode = "";

  return {
    isoCode,
    countryName:
      known?.[0] ||
      String(nameCandidates.find(Boolean) || "Selected country"),
    dialCode,
    flag: /^[A-Z]{2}$/.test(isoCode)
      ? String.fromCodePoint(
          ...isoCode.split("").map(
            char => 127397 + char.charCodeAt(0)
          )
        )
      : "🌍"
  };
};

const getInternationalNumber = order => {
  const { metadata, payload } = getOrderObjects(order);

  const raw = String(
    order?.phone_number ||
    order?.number ||
    metadata.phone_number ||
    metadata.number ||
    payload.phone_number ||
    payload.number ||
    payload.phone ||
    ""
  ).trim();

  if (!raw) return "";

  const country = getCountryDetails(order);
  const cleaned = raw.replace(/[^\d+]/g, "");

  if (cleaned.startsWith("+")) {
    return `+${cleaned.slice(1).replace(/\D/g, "")}`;
  }

  if (cleaned.startsWith("00")) {
    return `+${cleaned.slice(2).replace(/\D/g, "")}`;
  }

  const digits = cleaned.replace(/\D/g, "");
  const dialDigits = country.dialCode.replace(/\D/g, "");

  if (!digits) return "";

  if (dialDigits && digits.startsWith(dialDigits)) {
    return `+${digits}`;
  }

  if (!country.dialCode) {
    return `+${digits}`;
  }

  return `${country.dialCode}${digits.replace(/^0+/, "")}`;
};

const extractCompleteOtp = value => {
  const text = String(value || "");
  const match = text.match(/(?:^|\D)(\d{4,8})(?!\d)/);
  return match?.[1] || "";
};

const getMessageText = message =>
  String(message?.body || message?.message || message?.content || "");

function FloatingChatBackground({ active }) {
  if (!active) return null;

  const bubbles = [
    ["📩", "bubble-a"],
    ["🔐", "bubble-b"],
    ["✉️", "bubble-c"],
    ["💬", "bubble-d"],
    ["🔔", "bubble-e"],
    ["OTP", "bubble-f"],
    ["SMS", "bubble-g"],
    ["📨", "bubble-h"]
  ];

  return (
    <div className="mos-otp-float-layer" aria-hidden="true">
      {bubbles.map(([label, className], index) => (
        <span
          key={className}
          className={`mos-otp-float-bubble ${className}`}
          style={{ animationDelay: `${index * -2.7}s` }}
        >
          {label}
        </span>
      ))}
    </div>
  );
}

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
  const [copied, setCopied] = useState("");
  const [pushEnabled, setPushEnabled] = useState(false);
  const [pushBusy, setPushBusy] = useState(false);
  const [now, setNow] = useState(Date.now());

  const orderSnapshotRef = useRef(null);
  const pollingRef = useRef(false);
  const expiryRef = useRef(false);
  const redirectRef = useRef(null);
  const cancelInFlightRef = useRef(false);
  const knownMessageIdsRef = useRef(null);
  const copyTimerRef = useRef(null);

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
    String(order?.status || "").toLowerCase() === "received" ||
    Boolean(order?.otp_code);

  const finished = isFinished(order?.status);
  const isEmailOrder = Boolean(order?.email_address);
  const chatActive = Boolean(order && !finished && !received);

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
    : internationalNumber;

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

    for (
      let index = sortedMessages.length - 1;
      index >= 0;
      index -= 1
    ) {
      const code = extractCompleteOtp(
        getMessageText(sortedMessages[index])
      );

      if (code) return code;
    }

    return "";
  }, [order?.otp_code, sortedMessages]);

  const goToOrders = useCallback(() => {
    navigate("/dashboard/otp-orders", { replace: true });
  }, [navigate]);

  // IMPORTANT:
  // Every database refresh merges with the first confirmed order.
  // It never blindly replaces the original country selection.
  const loadOrder = useCallback(async () => {
    const { data, error: queryError } = await supabase
      .from("otp_orders")
      .select("*")
      .eq("id", orderId)
      .maybeSingle();

    if (queryError) throw queryError;

    if (!data) {
      throw new Error("This order could not be found.");
    }

    const { data: rows, error: messageError } = await supabase
      .from("otp_order_messages")
      .select("*")
      .eq("order_id", orderId)
      .order("created_at", { ascending: true });

    if (messageError) throw messageError;

    const nextMessages = rows || [];
    const nextIds = new Set(
      nextMessages.map(row => String(row.id))
    );

    if (knownMessageIdsRef.current === null) {
      knownMessageIdsRef.current = nextIds;
    } else {
      const newMessages = nextMessages.filter(
        row =>
          !knownMessageIdsRef.current.has(String(row.id))
      );

      if (newMessages.length && !isFinished(data.status)) {
        const newest = newMessages[newMessages.length - 1];

        notifyOtpMessage({
          title: "New verification message",
          body:
            getMessageText(newest).slice(0, 180) ||
            "A new message arrived.",
          url: window.location.pathname
        });
      }

      knownMessageIdsRef.current = nextIds;
    }

    const mergedOrder = mergeOrderSnapshot(
      orderSnapshotRef.current,
      data
    );

    orderSnapshotRef.current = mergedOrder;

    setOrder(mergedOrder);
    setMessages(nextMessages);

    return mergedOrder;
  }, [orderId]);

  const pollOrder = useCallback(async () => {
    if (
      pollingRef.current ||
      cancelInFlightRef.current ||
      !orderId
    ) return;

    pollingRef.current = true;
    setChecking(true);

    try {
      await otpOrderAction("check", {
        order_id: orderId
      });

      const latest = await loadOrder();

      if (
        latest.status === "received" ||
        latest.otp_code
      ) {
        setNotice(
          "Your verification code has arrived and is saved in My Orders."
        );

        if (!redirectRef.current) {
          redirectRef.current = setTimeout(
            goToOrders,
            1600
          );
        }
      } else if (
        ["expired", "cancelled", "failed"].includes(
          latest.status
        )
      ) {
        setNotice(
          latest.status === "expired"
            ? "This session expired. Check your wallet and order history for the final status."
            : "This order is no longer active."
        );

        if (!redirectRef.current) {
          redirectRef.current = setTimeout(
            goToOrders,
            1400
          );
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

        if (
          latest.status === "received" ||
          latest.otp_code
        ) {
          setNotice(
            "This order is successful. Your code is saved in My Orders."
          );

          redirectRef.current = setTimeout(
            goToOrders,
            1300
          );
        } else if (
          ["expired", "cancelled", "failed"].includes(
            latest.status
          )
        ) {
          setNotice("This order has already ended.");

          redirectRef.current = setTimeout(
            goToOrders,
            1300
          );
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

      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }
    };
  }, [goToOrders, loadOrder]);

  useEffect(() => {
    if (!order || finished || received) return undefined;

    const timer = setInterval(
      () => setNow(Date.now()),
      1000
    );

    return () => clearInterval(timer);
  }, [finished, order, received]);

  useEffect(() => {
    if (!order || finished || received) return undefined;

    const timer = setInterval(pollOrder, 3500);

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

      setNotice(
        result.status === "received"
          ? "A code arrived just before expiry. Your order is successful."
          : "The session has expired. The order expiry check is complete."
      );

      await loadOrder();

      if (!redirectRef.current) {
        redirectRef.current = setTimeout(
          goToOrders,
          1500
        );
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
  }, [
    expireOrder,
    finished,
    order,
    received,
    remaining
  ]);

  const copyText = useCallback(async (value, label) => {
    if (!value) return;

    const text = String(value);
    let success = false;

    try {
      if (
        navigator.clipboard?.writeText &&
        window.isSecureContext
      ) {
        await navigator.clipboard.writeText(text);
        success = true;
      }
    } catch {
      success = false;
    }

    if (!success) {
      try {
        const textarea = document.createElement("textarea");

        textarea.value = text;
        textarea.setAttribute("readonly", "");
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        textarea.style.pointerEvents = "none";

        document.body.appendChild(textarea);
        textarea.select();
        textarea.setSelectionRange(
          0,
          textarea.value.length
        );

        success = document.execCommand("copy");
        document.body.removeChild(textarea);
      } catch {
        success = false;
      }
    }

    if (success) {
      setCopied(label);
      setNotice("");
      setError("");

      if (copyTimerRef.current) {
        clearTimeout(copyTimerRef.current);
      }

      copyTimerRef.current = setTimeout(
        () => setCopied(""),
        2000
      );
    } else {
      setError(
        "Copy was blocked by your browser. Please select and copy the text."
      );
    }
  }, []);

  const handleEnablePush = async () => {
    if (pushBusy) return;

    setPushBusy(true);
    setError("");

    try {
      await enableOtpPush({
        orderId,
        sessionUrl: window.location.pathname
      });

      setPushEnabled(true);

      setNotice(
        "Browser notifications are enabled for this device."
      );
    } catch (e) {
      setError(
        e?.message ||
        "Could not enable browser notifications."
      );
    } finally {
      setPushBusy(false);
    }
  };

  async function cancelOrder() {
    if (
      cancelling ||
      finished ||
      cancelInFlightRef.current
    ) return;

    if (received) {
      setNotice(
        "Your code has arrived. This order is successful and cannot be refunded."
      );

      goToOrders();
      return;
    }

    const confirmed = window.confirm(
      "Cancel this order now? The request will be sent to the service and the wallet refund will be processed only after cancellation is confirmed."
    );

    if (!confirmed) return;

    cancelInFlightRef.current = true;
    setCancelling(true);
    setError("");

    try {
      const result = await otpOrderAction("cancel", {
        order_id: orderId
      });

      if (result.status === "received") {
        setNotice(
          "A code arrived before cancellation. Your order is successful; no refund was made."
        );

        await loadOrder();
      } else if (
        result.status === "cancelled" &&
        result.refund !== false
      ) {
        setNotice(
          "Order cancelled. Your wallet refund has been processed."
        );

        if (redirectRef.current) {
          clearTimeout(redirectRef.current);
        }

        goToOrders();
      } else {
        throw new Error(
          "Cancellation could not be confirmed. Your order remains available."
        );
      }
    } catch (e) {
      setError(
        e?.message ||
        "Cancellation could not be confirmed. Your order remains available."
      );
    } finally {
      cancelInFlightRef.current = false;
      setCancelling(false);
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
          <span>
            {error || "This order could not be opened."}
          </span>
          <button type="button" onClick={goToOrders}>
            Return to My Orders
          </button>
        </div>
      </main>
    );
  }

  const serviceLabel =
    order.service_name ||
    order.service ||
    "Verification inbox";

  const operatorLabel =
    order.operator_name ||
    order.operator ||
    order.network_name ||
    "";

  return (
    <main className="mos-otp-chat-screen">
      <FloatingChatBackground active={chatActive} />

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
          <span className="mos-otp-header-flag">
            {isEmailOrder ? "✉️" : country.flag}
          </span>

          <div>
            <b>Live OTP Inbox</b>
            <small>{serviceLabel}</small>
          </div>
        </div>

        <button
          type="button"
          className="mos-otp-icon-button"
          onClick={pollOrder}
          disabled={checking || cancelling}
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
            Closing this screen does not cancel your order.
          </p>
        </div>

        <section className="mos-otp-country-card">
          <span
            className="mos-otp-country-flag"
            aria-hidden="true"
          >
            {isEmailOrder ? "✉️" : country.flag}
          </span>

          <div className="mos-otp-country-content">
            <small>
              {isEmailOrder ? "EMAIL INBOX" : "SELECTED COUNTRY"}
            </small>

            <strong>
              {isEmailOrder
                ? "Email verification"
                : country.countryName}
            </strong>

            <span>
              {isEmailOrder
                ? "Your purchased email inbox"
                : `International calling code: ${
                    country.dialCode || "Not supplied"
                  }`}
            </span>
          </div>

          <span className="mos-otp-country-live">
            {finished || received ? "ENDED" : "ACTIVE"}
          </span>
        </section>

        <section
          className="mos-otp-address-card"
          role="group"
          aria-label="Purchased contact address"
        >
          <div className="mos-otp-address-icon">
            {isEmailOrder
              ? <Mail size={21} />
              : <MessageCircle size={21} />}
          </div>

          <div className="mos-otp-address-content">
            <small>
              {isEmailOrder
                ? "PURCHASED EMAIL ADDRESS"
                : "INTERNATIONAL PHONE NUMBER"}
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
                : internationalNumber || "Number unavailable"}
            </strong>

            {!isEmailOrder && operatorLabel && (
              <span className="mos-otp-number-hint">
                Operator: {operatorLabel}
              </span>
            )}

            <span className="mos-otp-number-hint">
              {copied === "contact"
                ? "✓ Copied!"
                : "Tap this card or copy icon to copy"}
            </span>
          </div>

          <button
            type="button"
            onClick={() => copyText(copyAddress, "contact")}
            disabled={!copyAddress}
            aria-label="Copy complete international number"
            title="Copy"
          >
            {copied === "contact"
              ? <CheckCircle2 size={18} />
              : <Copy size={17} />}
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
              The countdown uses the expiry time saved with your order.
            </small>
          </div>

          <div className="mos-otp-countdown-ring">
            <Clock3 size={25} />
          </div>
        </section>

        {notice && (
          <div className="mos-otp-chat-notice" role="status">
            {notice}
          </div>
        )}

        {error && (
          <div className="mos-otp-chat-error" role="alert">
            {error}
          </div>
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

          {received && (
            <div className="mos-otp-success-card">
              <CheckCircle2 size={25} />

              <div>
                <b>Verification code received</b>

                {completeOtp ? (
                  <button
                    type="button"
                    className="mos-otp-code-copy-box"
                    onClick={() =>
                      copyText(completeOtp, "otp")
                    }
                    aria-label="Copy verification code"
                  >
                    <strong>{completeOtp}</strong>

                    <span>
                      {copied === "otp"
                        ? "✓ COPIED!"
                        : <><Copy size={17} /> TAP TO COPY</>}
                    </span>
                  </button>
                ) : (
                  <p>
                    The complete code has not been confirmed in the saved
                    message. Check the incoming message below.
                  </p>
                )}
              </div>
            </div>
          )}

          {sortedMessages.length ? (
            <div className="mos-otp-message-list">
              {sortedMessages.map(message => {
                const messageText =
                  getMessageText(message) ||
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
                              `message-${message.id}`
                            )
                          }
                        >
                          <strong>{messageOtp}</strong>

                          <span>
                            {copied === `message-${message.id}`
                              ? "✓ Copied!"
                              : <><Copy size={14} /> Copy code</>}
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
                Your inbox is active. New messages will appear here
                automatically.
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
                <i /><i /><i />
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
            Your order is charged once. Closing this screen does not
            create another purchase.
          </span>
        </div>

        <button
          type="button"
          className={`mos-otp-push-toggle ${
            pushEnabled ? "enabled" : ""
          }`}
          onClick={handleEnablePush}
          disabled={pushBusy || pushEnabled}
        >
          {pushBusy ? (
            <LoaderCircle
              size={17}
              className="mos-otp-spin"
            />
          ) : pushEnabled ? (
            <BellRing size={17} />
          ) : (
            <Bell size={17} />
          )}

          {pushBusy
            ? "Enabling notifications…"
            : pushEnabled
              ? "Browser notifications enabled"
              : "Enable OTP notifications"}
        </button>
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
