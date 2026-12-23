
import React, {
  useCallback,
  useEffect,
  useMemo,
  useState
} from "react";
import { Link } from "react-router-dom";
import {
  Search,
  RefreshCw,
  ShoppingBag,
  BarChart3,
  ArrowRight,
  CheckCircle2,
  AlertCircle,
  Copy,
  Wallet,
  Zap,
  ExternalLink,
  ShieldCheck,
  TrendingUp,
  Timer,
  Layers,
  ChevronDown
} from "lucide-react";

import InnerPage from "../components/InnerPage";
import PlatformLogo from "../components/PlatformLogo";
import { supabase } from "../lib/supabase";

const money = n =>
  "₦" + Number(n || 0).toLocaleString("en-NG", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });

const panel = {
  background: "linear-gradient(145deg,#211638,#151024)",
  border: "1px solid #392653",
  borderRadius: 17,
  padding: 15,
  color: "#f8f4ff",
  minWidth: 0
};

const field = {
  width: "100%",
  boxSizing: "border-box",
  padding: "12px 13px",
  borderRadius: 11,
  border: "1px solid #493568",
  background: "#100c1c",
  color: "#fff",
  outline: "none",
  fontSize: 13
};

const button = {
  border: 0,
  borderRadius: 11,
  padding: "12px 15px",
  background: "linear-gradient(110deg,#9333ea,#6d28d9)",
  color: "#fff",
  fontWeight: 850,
  cursor: "pointer"
};

const platforms = [
  ["WhatsApp", "#25D366"],
  ["TikTok", "#ffffff"],
  ["Telegram", "#26A5E4"],
  ["Facebook", "#0866FF"],
  ["Instagram", "#E4405F"],
  ["Google", "#4285F4"],
  ["Gmail", "#EA4335"],
  ["YouTube", "#FF0033"],
  ["X", "#ffffff"],
  ["Discord", "#5865F2"],
  ["Microsoft", "#F25022"],
  ["Yahoo", "#6001D2"],
  ["Apple", "#ffffff"],
  ["Viber", "#7360F2"],
  ["Signal", "#3A76F0"],
  ["LinkedIn", "#0A66C2"],
  ["Snapchat", "#FFFC00"],
  ["Spotify", "#1DB954"],
  ["Pinterest", "#BD081C"],
  ["Reddit", "#FF4500"]
];

const aliases = [
  ["WhatsApp", ["whatsapp"]],
  ["TikTok", ["tiktok"]],
  ["Telegram", ["telegram"]],
  ["Facebook", ["facebook", "fb "]],
  ["Instagram", ["instagram", "ig "]],
  ["Gmail", ["gmail"]],
  ["Google", ["google"]],
  ["YouTube", ["youtube", "youtu.be"]],
  ["X", ["twitter", "x.com"]],
  ["Discord", ["discord"]],
  ["Microsoft", ["microsoft", "outlook", "hotmail"]],
  ["Yahoo", ["yahoo"]],
  ["Apple", ["apple", "icloud"]],
  ["Viber", ["viber"]],
  ["Signal", ["signal"]],
  ["LinkedIn", ["linkedin"]],
  ["Snapchat", ["snapchat"]],
  ["Spotify", ["spotify"]],
  ["Pinterest", ["pinterest"]],
  ["Reddit", ["reddit"]]
];

function classify(service) {
  const text = (
    String(service?.name || "") + " " +
    String(service?.category || "") + " " +
    String(service?.description || "")
  ).toLowerCase();

  for (const [name, keys] of aliases) {
    if (keys.some(key => text.includes(key))) return name;
  }

  return "Uncategorized";
}

const categoryOf = service =>
  String(service?.category || "Uncategorized").trim() ||
  "Uncategorized";

async function errorMessage(error, data) {
  if (data?.error) return String(data.error);
  if (data?.message) return String(data.message);

  const context = error?.context;

  if (context && typeof context.json === "function") {
    try {
      const body = await context.json();

      if (body?.error) return String(body.error);
      if (body?.message) return String(body.message);
      if (body?.code) return String(body.code);
    } catch {
      // Continue to the normal error message.
    }
  }

  return error?.message || "The request could not be completed.";
}

function rate(service, pricing) {
  const base =
    Number(service?.rate_usd || 0) *
    Number(pricing?.usd_ngn_rate || 1600);

  const markup = Number(pricing?.markup_value || 0);

  return String(pricing?.markup_type || "percent").toLowerCase() === "fixed"
    ? base + markup
    : base * (1 + markup / 100);
}

function estimate(service, quantity, pricing) {
  if (!service || !Number(quantity)) return 0;

  const base =
    Number(service.rate_usd || 0) *
    Number(quantity) / 1000 *
    Number(pricing?.usd_ngn_rate || 1600);

  const markup = Number(pricing?.markup_value || 0);

  const total =
    String(pricing?.markup_type || "percent").toLowerCase() === "fixed"
      ? base + markup
      : base * (1 + markup / 100);

  return Math.max(0, total);
}

function makeOrderReference() {
  const random =
    typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
      ? crypto.randomUUID().replace(/-/g, "")
      : Date.now().toString(36) +
        Math.random().toString(36).slice(2, 14);

  return "MSC-SMM-" + random;
}

export default function SMM() {
  const [services, setServices] = useState([]);

  const [pricing, setPricing] = useState({
    usd_ngn_rate: 1600,
    markup_type: "percent",
    markup_value: 0
  });

  const [platform, setPlatform] = useState("All");
  const [category, setCategory] = useState("All categories");
  const [selectedId, setSelectedId] = useState("");
  const [search, setSearch] = useState("");

  const [link, setLink] = useState("");
  const [quantity, setQuantity] = useState("");

  const [orders, setOrders] = useState([]);
  const [balance, setBalance] = useState(null);

  const [tab, setTab] = useState("New Order");

  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);

  const [notice, setNotice] = useState("");
  const [isError, setIsError] = useState(false);

  const [catalogStatus, setCatalogStatus] = useState({
    label: "Connecting",
    stale: false,
    syncedAt: null
  });

  const call = useCallback(async (action, payload = {}) => {
    const result = await supabase.functions.invoke(
      "moscat-smm-africa",
      {
        body: {
          action,
          ...payload
        }
      }
    );

    if (result.error) {
      throw new Error(
        await errorMessage(result.error, result.data)
      );
    }

    if (
      result.data?.ok === false ||
      result.data?.success === false ||
      result.data?.error
    ) {
      const error = new Error(
        result.data.error ||
        result.data.message ||
        "The request failed."
      );

      error.code = result.data.code;
      error.stage = result.data.stage;

      throw error;
    }

    return result.data || {};
  }, []);

  const notify = useCallback((message, error = false) => {
    setNotice(message);
    setIsError(error);
  }, []);

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setNotice("");
    setIsError(false);

    try {
      const data = await call("catalog");

      const list = Array.isArray(data.services)
        ? data.services
        : [];

      setServices(list);

      setPricing(
        data.pricing || {
          usd_ngn_rate: 1600,
          markup_type: "percent",
          markup_value: 0
        }
      );

      setCatalogStatus({
        label:
          data.live_catalogue ||
          (data.is_stale ? "Cached catalogue" : "Live catalogue"),
        stale: Boolean(data.is_stale),
        syncedAt: data.synced_at || null
      });

      setSelectedId(old =>
        list.some(service => String(service.service_id) === old)
          ? old
          : ""
      );

      if (!list.length) {
        setIsError(true);

        setNotice(
          data.message ||
          "No services are currently available. Please refresh shortly."
        );
      } else if (data.is_stale) {
        setNotice(
          data.message ||
          "Showing saved services while the live catalogue refreshes."
        );
      }
    } catch (error) {
      setIsError(true);
      setNotice(error.message);
    } finally {
      setLoading(false);
    }
  }, [call]);

  const loadWallet = useCallback(async () => {
    const auth = await supabase.auth.getUser();

    if (!auth.data?.user) return;

    const result = await supabase
      .from("wallets")
      .select("balance")
      .eq("user_id", auth.data.user.id)
      .maybeSingle();

    if (!result.error && result.data) {
      setBalance(Number(result.data.balance || 0));
    }
  }, []);

  const loadOrders = useCallback(async () => {
    const auth = await supabase.auth.getUser();

    if (!auth.data?.user) return;

    const result = await supabase
      .from("smm_orders")
      .select("*")
      .eq("user_id", auth.data.user.id)
      .order("created_at", { ascending: false })
      .limit(30);

    if (!result.error) {
      setOrders(result.data || []);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
    loadWallet();
    loadOrders();
  }, [loadCatalog, loadWallet, loadOrders]);

  const scoped = useMemo(
    () =>
      services.filter(service =>
        platform === "All" ||
        classify(service) === platform
      ),
    [services, platform]
  );

  const categories = useMemo(
    () => [
      "All categories",
      ...new Set(scoped.map(categoryOf))
    ],
    [scoped]
  );

  const visible = useMemo(() => {
    const term = search.toLowerCase().trim();

    return scoped.filter(service => {
      const categoryMatches =
        category === "All categories" ||
        categoryOf(service) === category;

      const searchMatches =
        !term ||
        (
          `${service.name} ${service.category} ${service.service_id}`
        ).toLowerCase().includes(term);

      return categoryMatches && searchMatches;
    });
  }, [scoped, category, search]);

  const selected =
    services.find(
      service =>
        String(service.service_id) === String(selectedId)
    ) || null;

  const total = estimate(selected, quantity, pricing);

  const packages = visible.filter(
    service =>
      String(service.type || "Default").toLowerCase() === "package"
  );

  function choosePlatform(name) {
    setPlatform(name);
    setCategory("All categories");
    setSelectedId("");
    setQuantity("");
    setLink("");
  }

  function chooseCategory(value) {
    setCategory(value);
    setSelectedId("");
    setQuantity("");
    setLink("");
  }

  function chooseService(id) {
    setSelectedId(id);

    const service = services.find(
      item => String(item.service_id) === String(id)
    );

    setQuantity(
      service?.min_quantity
        ? String(service.min_quantity)
        : ""
    );

    setLink("");
    setNotice("");
    setIsError(false);
  }

  async function placeOrder() {
    if (placing) return;

    setPlacing(true);
    setNotice("");
    setIsError(false);

    try {
      if (!selected) {
        throw new Error("Select a service first.");
      }

      if (
        String(selected.type || "Default").toLowerCase() !== "default"
      ) {
        throw new Error(
          "This service type is not enabled for wallet checkout."
        );
      }

      if (!/^https?:\/\/\S+/i.test(link.trim())) {
        throw new Error(
          "Enter a valid public link beginning with https://"
        );
      }

      const amount = Number(quantity);

      const min = Number(selected.min_quantity || 1);
      const max = Number(selected.max_quantity || 1000000);

      if (
        !Number.isSafeInteger(amount) ||
        amount < min ||
        amount > max
      ) {
        throw new Error(
          `Quantity must be between ${min} and ${max}.`
        );
      }

      if (balance !== null && total > balance) {
        throw new Error(
          "Your wallet balance may be insufficient. Fund your wallet and try again."
        );
      }

      const data = await call("order", {
        service_id: String(selected.service_id),
        link: link.trim(),
        quantity: amount,
        idempotency_key: makeOrderReference()
      });

      notify(
        data.message || "Your order has been submitted."
      );

      setSelectedId("");
      setLink("");
      setQuantity("");

      await Promise.all([
        loadOrders(),
        loadWallet()
      ]);
    } catch (error) {
      notify(error.message, true);
    } finally {
      setPlacing(false);
    }
  }

  async function checkStatus(order) {
    try {
      const data = await call("status", {
        order_id: order.id
      });

      notify(
        "Order status: " +
        (data.order?.status || data.status || "updated")
      );

      await loadOrders();
    } catch (error) {
      notify(error.message, true);
    }
  }

  async function copy(value) {
    try {
      await navigator.clipboard.writeText(String(value || ""));
      notify("Copied to clipboard.");
    } catch {
      notify("Copy is unavailable in this browser.", true);
    }
  }

  const activeOrders = orders.filter(order =>
    ["pending", "processing", "in progress", "queued"].includes(
      String(order.status).toLowerCase()
    )
  );

  const kpis = [
    [
      Wallet,
      "Wallet balance",
      balance === null ? "—" : money(balance),
      "#a78bfa"
    ],
    [
      Layers,
      "Live services",
      services.length.toLocaleString(),
      "#4ade80"
    ],
    [
      ShoppingBag,
      "Total orders",
      orders.length.toLocaleString(),
      "#f472b6"
    ],
    [
      TrendingUp,
      "Active orders",
      activeOrders.length.toLocaleString(),
      "#67e8f9"
    ]
  ];

  const tabs = [
    "New Order",
    "Search",
    "Packages",
    "Recent Orders"
  ];

  return (
    <InnerPage
      title="SMM Panel"
      desc="Explore social media services, clear pricing and order tracking."
    >
      <div
        style={{
          display: "grid",
          gap: 14,
          color: "#f8f4ff"
        }}
      >

        {/* HERO */}
        <section
          style={{
            ...panel,
            background:
              "linear-gradient(120deg,#3b0764,#4c1d95 58%,#111827)",
            display: "flex",
            alignItems: "center",
            gap: 12
          }}
        >
          <div
            style={{
              padding: 13,
              borderRadius: 15,
              background: "#ffffff18"
            }}
          >
            <BarChart3 size={28} color="#d8b4fe" />
          </div>

          <div style={{ flex: 1, minWidth: 0 }}>
            <b style={{ fontSize: 18 }}>
              MOSCAT Social Growth
            </b>

            <p
              style={{
                margin: "5px 0 0",
                fontSize: 12,
                color: "#e9d5ff"
              }}
            >
              One workspace for social campaigns, pricing and order tracking.
            </p>
          </div>

          <Zap color="#a3e635" size={23} />
        </section>

        {/* ACCOUNT SUMMARY */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2,minmax(0,1fr))",
            gap: 8
          }}
        >
          {kpis.map(([Icon, label, value, color]) => (
            <div
              key={label}
              style={{ ...panel, padding: 11 }}
            >
              <Icon size={18} color={color} />

              <b
                style={{
                  display: "block",
                  fontSize: 15,
                  marginTop: 7
                }}
              >
                {value}
              </b>

              <small style={{ color: "#bcaed0" }}>
                {label}
              </small>
            </div>
          ))}
        </div>

        {/* FUND WALLET - DIRECT WALLET NAVIGATION */}
        <Link
          to="/wallet"
          style={{
            ...button,
            display: "flex",
            justifyContent: "center",
            alignItems: "center",
            gap: 9,
            textDecoration: "none",
            background:
              "linear-gradient(110deg,#65a30d,#16a34a)",
            boxShadow: "0 5px 22px #65a30d33",
            padding: 15,
            fontSize: 14
          }}
        >
          <Wallet size={18} />
          Fund Wallet
          <ArrowRight size={17} />
        </Link>

        {/* TABS */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(4,minmax(0,1fr))",
            gap: 6
          }}
        >
          {tabs.map(item => (
            <button
              key={item}
              onClick={() => setTab(item)}
              style={{
                ...button,
                padding: "10px 4px",
                fontSize: 10,
                background:
                  tab === item
                    ? "linear-gradient(110deg,#9333ea,#6d28d9)"
                    : "#191228",
                border:
                  tab === item
                    ? "1px solid #c084fc"
                    : "1px solid #392653"
              }}
            >
              {item}
            </button>
          ))}
        </div>

        {/* CATALOGUE AND CASCADING SELECTORS */}
        {(tab === "New Order" ||
          tab === "Search" ||
          tab === "Packages") && (
          <>
            <section style={panel}>
              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 8
                }}
              >
                <h3 style={{ margin: 0, fontSize: 15 }}>
                  1. Select platform
                </h3>

                <button
                  onClick={loadCatalog}
                  disabled={loading}
                  style={{
                    ...button,
                    padding: "8px 10px",
                    fontSize: 10,
                    opacity: loading ? 0.6 : 1
                  }}
                >
                  <RefreshCw
                    size={13}
                    style={{ verticalAlign: "middle", marginRight: 5 }}
                  />
                  {loading ? "Loading…" : "Refresh"}
                </button>
              </div>

              {/* LIVE / CACHED STATUS */}
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  gap: 7,
                  marginTop: 10,
                  fontSize: 10,
                  color: catalogStatus.stale
                    ? "#fbbf24"
                    : "#a3e635"
                }}
              >
                <span
                  style={{
                    width: 7,
                    height: 7,
                    borderRadius: 20,
                    background: catalogStatus.stale
                      ? "#fbbf24"
                      : "#a3e635",
                    boxShadow: "0 0 10px currentColor"
                  }}
                />

                {catalogStatus.label}

                {catalogStatus.stale
                  ? " · using saved prices"
                  : " · refreshed"}
              </div>

              {catalogStatus.syncedAt && (
                <small
                  style={{
                    display: "block",
                    color: "#9585ad",
                    marginTop: 4,
                    fontSize: 9
                  }}
                >
                  Last sync:{" "}
                  {new Date(catalogStatus.syncedAt).toLocaleString()}
                </small>
              )}

              {/* BRAND SELECTOR */}
              <div
                style={{
                  display: "grid",
                  gridTemplateColumns:
                    "repeat(4,minmax(0,1fr))",
                  gap: 7,
                  marginTop: 13
                }}
              >
                <button
                  onClick={() => choosePlatform("All")}
                  style={{
                    border:
                      platform === "All"
                        ? "1px solid #c084fc"
                        : "1px solid #392653",
                    background:
                      platform === "All"
                        ? "#49236c"
                        : "#191228",
                    borderRadius: 13,
                    padding: "9px 3px",
                    color: "#fff",
                    minWidth: 0
                  }}
                >
                  <Layers size={23} color="#c4b5fd" />
                  <b
                    style={{
                      display: "block",
                      marginTop: 5,
                      fontSize: 10
                    }}
                  >
                    All
                  </b>
                </button>

                {platforms.map(([name, color]) => (
                  <button
                    key={name}
                    onClick={() => choosePlatform(name)}
                    style={{
                      border:
                        platform === name
                          ? `1px solid ${color}`
                          : "1px solid #392653",
                      background:
                        platform === name
                          ? "linear-gradient(145deg,#38234f,#1b1429)"
                          : "#191228",
                      borderRadius: 13,
                      padding: "9px 3px",
                      color: "#fff",
                      minWidth: 0,
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      gap: 5,
                      boxShadow:
                        platform === name
                          ? "0 0 0 1px #a855f733,0 8px 20px #0005"
                          : "none"
                    }}
                  >
                    <PlatformLogo name={name} size={34} />

                    <b
                      style={{
                        display: "block",
                        fontSize: 9,
                        overflowWrap: "anywhere",
                        textAlign: "center"
                      }}
                    >
                      {name}
                    </b>
                  </button>
                ))}
              </div>

              {/* SEARCH */}
              {tab === "Search" && (
                <div
                  style={{
                    position: "relative",
                    marginTop: 13
                  }}
                >
                  <Search
                    size={15}
                    color="#a99abb"
                    style={{
                      position: "absolute",
                      left: 12,
                      top: 13
                    }}
                  />

                  <input
                    value={search}
                    onChange={event => setSearch(event.target.value)}
                    placeholder="Search service name, platform or ID…"
                    style={{
                      ...field,
                      paddingLeft: 36
                    }}
                  />
                </div>
              )}

              {/* CATEGORY */}
              <label
                style={{
                  display: "block",
                  fontSize: 11,
                  color: "#cbbce2",
                  margin: "13px 0 6px"
                }}
              >
                2. Category
              </label>

              <div style={{ position: "relative" }}>
                <select
                  value={category}
                  onChange={event =>
                    chooseCategory(event.target.value)
                  }
                  style={{
                    ...field,
                    appearance: "none",
                    paddingRight: 35
                  }}
                >
                  <option value="All categories">
                    All categories
                  </option>

                  {categories
                    .filter(item => item !== "All categories")
                    .map(item => (
                      <option key={item} value={item}>
                        {item}
                      </option>
                    ))}
                </select>

                <ChevronDown
                  size={16}
                  color="#bcaed0"
                  style={{
                    position: "absolute",
                    right: 12,
                    top: 12,
                    pointerEvents: "none"
                  }}
                />
              </div>

              {/* SERVICE */}
              <label
                style={{
                  display: "block",
                  fontSize: 11,
                  color: "#cbbce2",
                  margin: "13px 0 6px"
                }}
              >
                3. Service · ID · Rate per 1,000
              </label>

              <div style={{ position: "relative" }}>
                <select
                  value={selectedId}
                  onChange={event =>
                    chooseService(event.target.value)
                  }
                  style={{
                    ...field,
                    appearance: "none",
                    paddingRight: 35
                  }}
                >
                  <option value="">
                    {loading
                      ? "Loading services…"
                      : `Choose a service (${visible.length})`}
                  </option>

                  {visible.map(service => (
                    <option
                      key={service.service_id}
                      value={service.service_id}
                    >
                      #{service.service_id} · {service.name} ·{" "}
                      {money(rate(service, pricing))}/1,000
                    </option>
                  ))}
                </select>

                <ChevronDown
                  size={16}
                  color="#bcaed0"
                  style={{
                    position: "absolute",
                    right: 12,
                    top: 12,
                    pointerEvents: "none"
                  }}
                />
              </div>

              <div
                style={{
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  marginTop: 9,
                  fontSize: 10,
                  color: "#bcaed0"
                }}
              >
                <span>
                  {visible.length} matching services
                </span>

                <span>
                  {services.length} live listings
                </span>
              </div>
            </section>

            {/* EMPTY CATALOGUE */}
            {loading && (
              <section style={panel}>
                <p
                  style={{
                    textAlign: "center",
                    color: "#cbbce2",
                    fontSize: 12
                  }}
                >
                  Loading catalogue…
                </p>
              </section>
            )}

            {!loading && !services.length && (
              <section
                style={{
                  ...panel,
                  borderColor: "#7545a5",
                  background:
                    "linear-gradient(145deg,#251638,#120e1e)"
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 9
                  }}
                >
                  <span
                    style={{
                      width: 35,
                      height: 35,
                      borderRadius: 11,
                      display: "grid",
                      placeItems: "center",
                      background: "#7c3aed22",
                      border: "1px solid #7545a5"
                    }}
                  >
                    <AlertCircle
                      size={18}
                      color="#c4b5fd"
                    />
                  </span>

                  <b style={{ fontSize: 13 }}>
                    Catalogue temporarily unavailable
                  </b>
                </div>

                <p
                  style={{
                    fontSize: 12,
                    lineHeight: 1.65,
                    color: "#cbbce2",
                    marginBottom: 0
                  }}
                >
                  {notice ||
                    "No saved services are available yet. Refresh to retry."}
                </p>

                <button
                  onClick={loadCatalog}
                  disabled={loading}
                  style={{
                    ...button,
                    marginTop: 12,
                    width: "100%"
                  }}
                >
                  <RefreshCw
                    size={14}
                    style={{
                      verticalAlign: "middle",
                      marginRight: 6
                    }}
                  />
                  Retry catalogue
                </button>
              </section>
            )}

            {/* PACKAGES */}
            {tab === "Packages" && (
              <section style={panel}>
                <h3
                  style={{
                    margin: "0 0 8px",
                    fontSize: 14
                  }}
                >
                  Packages
                </h3>

                <p
                  style={{
                    fontSize: 11,
                    color: "#bcaed0"
                  }}
                >
                  Package-type listings from the catalogue.
                </p>

                {packages.length ? (
                  packages.map(service => (
                    <div
                      key={service.service_id}
                      style={{
                        padding: 10,
                        border: "1px solid #493568",
                        borderRadius: 11,
                        marginTop: 7
                      }}
                    >
                      <b style={{ fontSize: 12 }}>
                        {service.name}
                      </b>

                      <small
                        style={{
                          display: "block",
                          color: "#bcaed0",
                          marginTop: 4
                        }}
                      >
                        ID {service.service_id} ·{" "}
                        {money(rate(service, pricing))}
                      </small>
                    </div>
                  ))
                ) : (
                  <p
                    style={{
                      fontSize: 11,
                      color: "#a99abb"
                    }}
                  >
                    No package-type services are listed for this selection.
                  </p>
                )}
              </section>
            )}

            {/* SERVICE DETAILS */}
            {selected && tab !== "Packages" && (
              <section
                style={{
                  ...panel,
                  borderColor: "#a855f7"
                }}
              >
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 10,
                    marginBottom: 12
                  }}
                >
                  <PlatformLogo
                    name={classify(selected)}
                    size={43}
                  />

                  <div
                    style={{
                      minWidth: 0,
                      flex: 1
                    }}
                  >
                    <b
                      style={{
                        fontSize: 14,
                        color: "#e9d5ff"
                      }}
                    >
                      {selected.name}
                    </b>

                    <small
                      style={{
                        display: "block",
                        color: "#bcaed0",
                        marginTop: 4
                      }}
                    >
                      Service ID {selected.service_id} ·{" "}
                      {selected.type || "Default"}
                    </small>
                  </div>

                  <span
                    style={{
                      fontSize: 10,
                      color: selected.refill_supported
                        ? "#86efac"
                        : "#c4b5fd",
                      border: "1px solid #493568",
                      padding: "5px 7px",
                      borderRadius: 20
                    }}
                  >
                    {selected.refill_supported
                      ? "Refill"
                      : "Standard"}
                  </span>
                </div>

                {/* SERVICE INFORMATION */}
                <div
                  style={{
                    display: "grid",
                    gridTemplateColumns:
                      "repeat(2,minmax(0,1fr))",
                    gap: 7
                  }}
                >
                  {[
                    [
                      Timer,
                      "Start",
                      selected.start_time || "Check service details"
                    ],
                    [
                      Zap,
                      "Speed",
                      selected.speed || "Varies by service"
                    ],
                    [
                      RefreshCw,
                      "Refill",
                      selected.refill_supported
                        ? "Available"
                        : "Not supported"
                    ],
                    [
                      Layers,
                      "Category",
                      categoryOf(selected)
                    ]
                  ].map(([Icon, label, value]) => (
                    <div
                      key={label}
                      style={{
                        padding: 10,
                        borderRadius: 11,
                        background: "#100c1c",
                        border: "1px solid #342447"
                      }}
                    >
                      <small style={{ color: "#a99abb" }}>
                        <Icon
                          size={12}
                          style={{
                            verticalAlign: "middle",
                            marginRight: 4
                          }}
                        />
                        {label}
                      </small>

                      <b
                        style={{
                          display: "block",
                          fontSize: 11,
                          marginTop: 5
                        }}
                      >
                        {value}
                      </b>
                    </div>
                  ))}
                </div>

                {/* MORE INFO */}
                <details
                  style={{
                    padding: 11,
                    background: "#100c1c",
                    borderRadius: 11,
                    marginTop: 10,
                    border: "1px solid #342447"
                  }}
                >
                  <summary
                    style={{
                      cursor: "pointer",
                      color: "#e9d5ff",
                      fontSize: 12,
                      fontWeight: 800
                    }}
                  >
                    More Info · Service instructions
                  </summary>

                  <p
                    style={{
                      fontSize: 11,
                      color: "#cbbce2",
                      lineHeight: 1.65,
                      marginBottom: 0
                    }}
                  >
                    {selected.description ||
                      "Use a public URL that matches the selected platform. Review the target link carefully before placing your order."}
                  </p>
                </details>

                {/* ORDER DETAILS */}
                <h3
                  style={{
                    fontSize: 14,
                    margin: "15px 0 9px"
                  }}
                >
                  4. Order details
                </h3>

                <label
                  style={{
                    display: "block",
                    fontSize: 11,
                    color: "#cbbce2",
                    marginBottom: 6
                  }}
                >
                  Target link
                </label>

                <input
                  value={link}
                  onChange={event => setLink(event.target.value)}
                  placeholder="https://your-public-profile-or-post"
                  style={field}
                />

                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    fontSize: 10,
                    color: "#a99abb",
                    margin: "10px 0 5px"
                  }}
                >
                  <span>Quantity</span>

                  <span>
                    Min{" "}
                    {Number(
                      selected.min_quantity || 1
                    ).toLocaleString()}{" "}
                    · Max{" "}
                    {Number(
                      selected.max_quantity || 1000000
                    ).toLocaleString()}
                  </span>
                </div>

                <input
                  type="number"
                  min={selected.min_quantity}
                  max={selected.max_quantity}
                  value={quantity}
                  onChange={event =>
                    setQuantity(event.target.value)
                  }
                  placeholder="Enter quantity"
                  style={field}
                />

                {/* PRICE */}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    padding: 13,
                    margin: "12px 0",
                    background: "#100c1c",
                    border: "1px solid #342447",
                    borderRadius: 12
                  }}
                >
                  <div>
                    <span
                      style={{
                        display: "block",
                        fontSize: 12,
                        color: "#bcaed0"
                      }}
                    >
                      Estimated total
                    </span>

                    <small
                      style={{
                        color: "#8f80a6",
                        fontSize: 9
                      }}
                    >
                      Based on current displayed pricing
                    </small>
                  </div>

                  <b
                    style={{
                      fontSize: 18,
                      color: "#a3e635"
                    }}
                  >
                    {money(total)}
                  </b>
                </div>

                {/* WALLET SHORTCUT */}
                {balance !== null && total > balance && (
                  <Link
                    to="/wallet"
                    style={{
                      display: "flex",
                      justifyContent: "center",
                      alignItems: "center",
                      gap: 7,
                      padding: 11,
                      marginBottom: 10,
                      border: "1px solid #65a30d66",
                      borderRadius: 11,
                      color: "#bef264",
                      textDecoration: "none",
                      fontSize: 12,
                      fontWeight: 800
                    }}
                  >
                    <Wallet size={15} />
                    Insufficient balance? Fund wallet
                    <ArrowRight size={14} />
                  </Link>
                )}

                <button
                  onClick={placeOrder}
                  disabled={
                    placing ||
                    String(selected.type || "Default").toLowerCase() !==
                      "default"
                  }
                  style={{
                    ...button,
                    width: "100%",
                    opacity:
                      String(selected.type || "Default").toLowerCase() ===
                      "default"
                        ? 1
                        : 0.5,
                    background:
                      "linear-gradient(110deg,#65a30d,#16a34a)"
                  }}
                >
                  {placing
                    ? "Submitting order…"
                    : "Place Order"}
                </button>

                <small
                  style={{
                    display: "block",
                    color: "#a99abb",
                    fontSize: 10,
                    lineHeight: 1.5,
                    marginTop: 9
                  }}
                >
                  <ShieldCheck
                    size={12}
                    style={{
                      verticalAlign: "middle",
                      marginRight: 4
                    }}
                  />
                  Final price, quantity limits and wallet balance are
                  revalidated securely before checkout.
                </small>
              </section>
            )}
          </>
        )}

        {/* RECENT ORDERS */}
        {tab === "Recent Orders" && (
          <section style={panel}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center"
              }}
            >
              <h3
                style={{
                  margin: 0,
                  fontSize: 15
                }}
              >
                Recent Orders
              </h3>

              <button
                onClick={loadOrders}
                style={{
                  ...button,
                  padding: "8px 10px",
                  fontSize: 10
                }}
              >
                <RefreshCw
                  size={13}
                  style={{
                    verticalAlign: "middle",
                    marginRight: 5
                  }}
                />
                Refresh
              </button>
            </div>

            {orders.length ? (
              orders.map(order => (
                <div
                  key={order.id}
                  style={{
                    padding: "13px 0",
                    borderBottom: "1px solid #ffffff14"
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      gap: 8
                    }}
                  >
                    <b style={{ fontSize: 12 }}>
                      {order.service_name || "Social service"}
                    </b>

                    <small
                      style={{
                        color: "#a3e635",
                        textTransform: "uppercase"
                      }}
                    >
                      {order.status}
                    </small>
                  </div>

                  <small
                    style={{
                      display: "block",
                      color: "#bcaed0",
                      marginTop: 5
                    }}
                  >
                    Ref {order.id} ·{" "}
                    {Number(order.quantity || 0).toLocaleString()} units
                  </small>

                  <div
                    style={{
                      display: "flex",
                      justifyContent: "space-between",
                      alignItems: "center",
                      marginTop: 8
                    }}
                  >
                    <b
                      style={{
                        fontSize: 12,
                        color: "#d8b4fe"
                      }}
                    >
                      {money(order.selling_price_ngn)}
                    </b>

                    <button
                      onClick={() => checkStatus(order)}
                      style={{
                        ...button,
                        padding: "7px 10px",
                        fontSize: 10
                      }}
                    >
                      Check status
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <p
                style={{
                  fontSize: 12,
                  color: "#a99abb",
                  textAlign: "center",
                  padding: 15
                }}
              >
                Your SMM orders will appear here.
              </p>
            )}
          </section>
        )}

        {/* SUPPORT AND UPDATES */}
        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(2,minmax(0,1fr))",
            gap: 8
          }}
        >
          <section
            style={{
              ...panel,
              padding: 12
            }}
          >
            <h4
              style={{
                margin: "0 0 7px",
                fontSize: 12
              }}
            >
              Community & Support
            </h4>

            <p
              style={{
                fontSize: 10,
                color: "#bcaed0",
                lineHeight: 1.5
              }}
            >
              Need help with a service or order? Our support team can assist.
            </p>

            <a
              href="mailto:Support@moscat.com.ng"
              style={{
                color: "#c4b5fd",
                fontSize: 10,
                textDecoration: "none"
              }}
            >
              Email support{" "}
              <ExternalLink
                size={11}
                style={{ verticalAlign: "middle" }}
              />
            </a>
          </section>

          <section
            style={{
              ...panel,
              padding: 12
            }}
          >
            <h4
              style={{
                margin: "0 0 7px",
                fontSize: 12
              }}
            >
              MOSCAT Updates
            </h4>

            <p
              style={{
                fontSize: 10,
                color: "#bcaed0",
                lineHeight: 1.5
              }}
            >
              Prices and availability may change. Refresh before ordering.
            </p>

            <span
              style={{
                color: catalogStatus.stale
                  ? "#fbbf24"
                  : "#a3e635",
                fontSize: 10
              }}
            >
              {catalogStatus.label}
              {catalogStatus.stale
                ? " · saved prices"
                : " · refreshed"}
            </span>
          </section>
        </div>

        {/* NOTIFICATIONS */}
        {notice && (
          <div
            style={{
              ...panel,
              padding: 12,
              borderColor: isError
                ? "#be4565"
                : "#16865a",
              color: isError
                ? "#fda4af"
                : "#86efac",
              fontSize: 12
            }}
          >
            {isError ? (
              <AlertCircle
                size={15}
                style={{
                  verticalAlign: "middle",
                  marginRight: 6
                }}
              />
            ) : (
              <CheckCircle2
                size={15}
                style={{
                  verticalAlign: "middle",
                  marginRight: 6
                }}
              />
            )}

            {notice}
          </div>
        )}

        <Link
          to="/dashboard"
          style={{
            color: "#c4b5fd",
            textDecoration: "none",
            fontSize: 12
          }}
        >
          ← Back to dashboard
        </Link>
      </div>
    </InnerPage>
  );
}
