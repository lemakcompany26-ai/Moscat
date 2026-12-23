
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search, RefreshCw, ShoppingBag, BarChart3, ArrowRight,
  CheckCircle2, AlertCircle, Wallet, ShieldCheck, TrendingUp,
  Layers, ChevronRight, Package, Star, Sparkles
} from "lucide-react";
import InnerPage from "../components/InnerPage";
import PlatformLogo from "../components/PlatformLogo";
import { supabase } from "../lib/supabase";

const money = n => "₦" + Number(n || 0).toLocaleString("en-NG", {
  minimumFractionDigits: 2,
  maximumFractionDigits: 2
});

const platforms = [
  ["WhatsApp", "#25D366"], ["TikTok", "#ff3d78"],
  ["Telegram", "#26A5E4"], ["Facebook", "#0866FF"],
  ["Instagram", "#E4405F"], ["Google", "#4285F4"],
  ["Gmail", "#EA4335"], ["YouTube", "#FF0033"],
  ["X", "#ffffff"], ["Discord", "#5865F2"],
  ["Microsoft", "#F25022"], ["Yahoo", "#6001D2"],
  ["Apple", "#ffffff"], ["Viber", "#7360F2"],
  ["Signal", "#3A76F0"], ["LinkedIn", "#0A66C2"],
  ["Snapchat", "#FFFC00"], ["Spotify", "#1DB954"],
  ["Pinterest", "#BD081C"], ["Reddit", "#FF4500"]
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

const categoryIcons = [
  ["followers", "👥", "#7c3aed"],
  ["subscriber", "🔔", "#dc2778"],
  ["views", "👀", "#0891b2"],
  ["likes", "❤️", "#e11d48"],
  ["comments", "💬", "#0d9488"],
  ["shares", "🔁", "#2563eb"],
  ["reaction", "✨", "#d97706"],
  ["member", "🌍", "#16a34a"],
  ["vote", "🗳️", "#9333ea"],
  ["stream", "📡", "#db2777"],
  ["review", "⭐", "#ca8a04"],
  ["save", "🔖", "#7c3aed"],
  ["watch", "🎬", "#0284c7"],
  ["default", "🚀", "#9333ea"]
];

const classify = service => {
  const value = [
    service?.name, service?.category, service?.description
  ].join(" ").toLowerCase();

  for (const [name, keys] of aliases) {
    if (keys.some(key => value.includes(key))) return name;
  }
  return "Uncategorized";
};

const categoryOf = service =>
  String(service?.category || "Uncategorized").trim() || "Uncategorized";

const categoryStyle = value => {
  const key = String(value || "").toLowerCase();
  return categoryIcons.find(([word]) =>
    word !== "default" && key.includes(word)
  ) || categoryIcons[categoryIcons.length - 1];
};

const panel = {
  background: "linear-gradient(145deg,#1d142c,#110d1b)",
  border: "1px solid #38244e",
  borderRadius: 19,
  padding: 15,
  color: "#f8f4ff",
  minWidth: 0
};

const field = {
  width: "100%",
  boxSizing: "border-box",
  padding: 13,
  borderRadius: 12,
  border: "1px solid #493568",
  background: "#100c1c",
  color: "#fff",
  outline: "none",
  fontSize: 13
};

const primary = {
  border: 0,
  borderRadius: 13,
  padding: "13px 16px",
  background: "linear-gradient(110deg,#9333ea,#6d28d9)",
  color: "#fff",
  fontWeight: 850,
  cursor: "pointer"
};

const ratePerThousand = (service, pricing) => {
  const usd = Number(service?.rate_usd || 0);
  const fx = Number(pricing?.usd_ngn_rate || 1600);
  const markup = Number(pricing?.markup_value || 0);

  if (!Number.isFinite(usd) || usd < 0) return 0;

  const base = usd * fx;
  const result = String(pricing?.markup_type).toLowerCase() === "fixed"
    ? base + markup
    : base * (1 + markup / 100);

  return Math.max(0, result);
};

const makeOrderReference = () => {
  const id = typeof crypto !== "undefined" &&
    typeof crypto.randomUUID === "function"
    ? crypto.randomUUID().replace(/-/g, "")
    : Date.now().toString(36) + Math.random().toString(36).slice(2);

  return "MSC-SMM-" + id;
};

async function getError(error, data) {
  if (data?.error) return String(data.error);
  if (data?.message) return String(data.message);

  if (error?.context?.json) {
    try {
      const body = await error.context.json();
      if (body?.error) return String(body.error);
      if (body?.message) return String(body.message);
    } catch {}
  }

  return error?.message || "The request could not be completed.";
}

function SectionTitle({ number, title, subtitle }) {
  return (
    <div style={{ marginBottom: 13 }}>
      <div style={{ display: "flex", alignItems: "center", gap: 9 }}>
        <span style={{
          width: 28, height: 28, borderRadius: 9,
          display: "grid", placeItems: "center",
          background: "linear-gradient(135deg,#9333ea,#6d28d9)",
          fontSize: 12, fontWeight: 900
        }}>{number}</span>
        <b style={{ fontSize: 14 }}>{title}</b>
      </div>
      {subtitle && (
        <p style={{
          color: "#a99abb", fontSize: 11,
          margin: "6px 0 0 37px"
        }}>{subtitle}</p>
      )}
    </div>
  );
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
  const [quote, setQuote] = useState(null);
  const [quoteLoading, setQuoteLoading] = useState(false);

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
    const result = await supabase.functions.invoke("moscat-smm-africa", {
      body: { action, ...payload }
    });

    if (result.error) {
      throw new Error(await getError(result.error, result.data));
    }

    if (
      result.data?.ok === false ||
      result.data?.success === false ||
      result.data?.error
    ) {
      throw new Error(
        result.data.error || result.data.message || "Request failed."
      );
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
      const list = Array.isArray(data.services) ? data.services : [];

      setServices(list);
      setPricing(data.pricing || {
        usd_ngn_rate: 1600,
        markup_type: "percent",
        markup_value: 0
      });

      setCatalogStatus({
        label: data.live_catalogue ||
          (data.is_stale ? "Saved catalogue" : "Live catalogue"),
        stale: Boolean(data.is_stale),
        syncedAt: data.synced_at || null
      });

      setSelectedId(old =>
        list.some(s => String(s.service_id) === old) ? old : ""
      );

      if (!list.length) {
        notify(data.message || "No services are available right now.", true);
      } else if (data.is_stale) {
        notify(data.message ||
          "Showing saved listings while the catalogue refreshes.");
      }
    } catch (error) {
      notify(error.message, true);
    } finally {
      setLoading(false);
    }
  }, [call, notify]);

  const loadWallet = useCallback(async () => {
    const auth = await supabase.auth.getUser();
    if (!auth.data?.user) return;

    const result = await supabase.from("wallets")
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

    const result = await supabase.from("smm_orders")
      .select("*")
      .eq("user_id", auth.data.user.id)
      .order("created_at", { ascending: false })
      .limit(30);

    if (result.error) {
      console.error("MOSCAT SMM order history:", result.error);
      return;
    }

    setOrders(result.data || []);
  }, []);

  useEffect(() => {
    loadCatalog();
    loadWallet();
    loadOrders();
  }, [loadCatalog, loadWallet, loadOrders]);

  const selected = useMemo(() =>
    services.find(s =>
      String(s.service_id) === String(selectedId)
    ) || null,
  [services, selectedId]);

  /*
   * Server quote is the source of truth for the displayed total.
   * It uses the same settings and calculation as the order/debit backend.
   */
  useEffect(() => {
    let cancelled = false;

    setQuote(null);

    if (!selected || !quantity) {
      setQuoteLoading(false);
      return;
    }

    const amount = Number(quantity);
    const min = Number(selected.min_quantity || 1);
    const max = Number(selected.max_quantity || 1000000);

    if (!Number.isSafeInteger(amount) || amount < min || amount > max) {
      setQuoteLoading(false);
      return;
    }

    setQuoteLoading(true);

    const timer = setTimeout(async () => {
      try {
        const data = await call("quote", {
          service_id: String(selected.service_id),
          quantity: amount
        });

        if (!cancelled) setQuote(data.quote || null);
      } catch (error) {
        if (!cancelled) {
          setQuote(null);
          setNotice(error.message);
          setIsError(true);
        }
      } finally {
        if (!cancelled) setQuoteLoading(false);
      }
    }, 250);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [call, selected, quantity]);

  const scoped = useMemo(() => services.filter(service =>
    platform === "All" || classify(service) === platform
  ), [services, platform]);

  const categories = useMemo(() => [
    "All categories",
    ...new Set(scoped.map(categoryOf))
  ], [scoped]);

  const visible = useMemo(() => {
    const term = search.toLowerCase().trim();

    return scoped.filter(service => {
      const categoryMatches = category === "All categories" ||
        categoryOf(service) === category;

      const searchMatches = !term ||
        `${service.name} ${service.category} ${service.service_id}`
          .toLowerCase().includes(term);

      return categoryMatches && searchMatches;
    });
  }, [scoped, category, search]);

  const total = Number(quote?.total_ngn || 0);
  const activeOrders = orders.filter(order =>
    ["pending", "processing", "in progress", "queued"].includes(
      String(order.status || "").toLowerCase()
    )
  );

  const choosePlatform = name => {
    setPlatform(name);
    setCategory("All categories");
    setSelectedId("");
    setQuantity("");
    setLink("");
    setQuote(null);
  };

  const chooseCategory = name => {
    setCategory(name);
    setSelectedId("");
    setQuantity("");
    setLink("");
    setQuote(null);
  };

  const chooseService = service => {
    setSelectedId(String(service.service_id));
    setQuantity(String(service.min_quantity || 1));
    setLink("");
    setQuote(null);
    setNotice("");
    setIsError(false);
  };

  async function placeOrder() {
    if (placing) return;

    setPlacing(true);
    setNotice("");
    setIsError(false);

    try {
      if (!selected) throw new Error("Choose a service first.");

      if (String(selected.type || "Default").toLowerCase() !== "default") {
        throw new Error(
          "This service type is not enabled for wallet checkout."
        );
      }

      if (!/^https?:\/\/\S+/i.test(link.trim())) {
        throw new Error("Enter a valid public link beginning with https://");
      }

      const amount = Number(quantity);
      const min = Number(selected.min_quantity || 1);
      const max = Number(selected.max_quantity || 1000000);

      if (!Number.isSafeInteger(amount) || amount < min || amount > max) {
        throw new Error(`Quantity must be between ${min} and ${max}.`);
      }

      if (!quote || Number(quote.quantity) !== amount) {
        throw new Error("Please wait for the latest price quote.");
      }

      if (balance !== null && total > balance) {
        throw new Error("Insufficient wallet balance. Please fund your wallet.");
      }

      const data = await call("order", {
        service_id: String(selected.service_id),
        link: link.trim(),
        quantity: amount,
        idempotency_key: makeOrderReference()
      });

      const charged = Number(
        data.charged_ngn ??
        data.order?.selling_price_ngn ??
        quote.total_ngn
      );

      notify(
        `${data.message || "Your order has been submitted."} Amount: ${money(charged)}`
      );

      setSelectedId("");
      setLink("");
      setQuantity("");
      setQuote(null);

      await Promise.all([loadOrders(), loadWallet()]);
      setTab("Recent Orders");
    } catch (error) {
      notify(error.message, true);
    } finally {
      setPlacing(false);
    }
  }

  async function checkStatus(order) {
    try {
      const data = await call("status", { order_id: order.id });
      notify(
        "Order status: " +
        (data.order?.status || data.status || "updated")
      );
      await loadOrders();
    } catch (error) {
      notify(error.message, true);
    }
  }

  const kpis = [
    [Wallet, "Wallet balance",
      balance === null ? "—" : money(balance), "#a78bfa"],
    [Layers, "Live services",
      services.length.toLocaleString(), "#4ade80"],
    [ShoppingBag, "Total orders",
      orders.length.toLocaleString(), "#f472b6"],
    [TrendingUp, "Active orders",
      activeOrders.length.toLocaleString(), "#67e8f9"]
  ];

  const tabs = ["New Order", "Search", "Recent Orders"];

  return (
    <InnerPage
      title="SMM Panel"
      desc="Discover social media services and track your campaigns."
    >
      <div style={{ display: "grid", gap: 14, color: "#f8f4ff" }}>

        <section style={{
          ...panel,
          padding: 18,
          background:
            "radial-gradient(circle at 90% 10%,#9333ea55,transparent 35%),linear-gradient(125deg,#321052,#171024 72%)",
          borderColor: "#7540a0"
        }}>
          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <div style={{
              width: 53, height: 53, display: "grid",
              placeItems: "center", borderRadius: 17,
              background: "#ffffff16", border: "1px solid #ffffff25"
            }}>
              <BarChart3 size={29} color="#d8b4fe" />
            </div>
            <div style={{ flex: 1 }}>
              <div style={{
                fontSize: 10, color: "#c4a5fd",
                fontWeight: 900, letterSpacing: 2
              }}>MOSCAT SOCIAL HUB ✨</div>
              <h2 style={{ fontSize: 20, margin: "5px 0" }}>
                Grow your presence 🚀
              </h2>
              <p style={{
                fontSize: 11, color: "#d8c5ed",
                margin: 0, lineHeight: 1.5
              }}>
                Explore services, choose a category and launch your campaign.
              </p>
            </div>
            <Sparkles color="#bef264" size={23} />
          </div>
        </section>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(2,minmax(0,1fr))",
          gap: 8
        }}>
          {kpis.map(([Icon, label, value, color]) => (
            <div key={label} style={{
              ...panel,
              padding: 12,
              borderColor: `${color}55`,
              background: `linear-gradient(145deg,${color}17,#151020)`
            }}>
              <Icon size={19} color={color} />
              <b style={{ display: "block", fontSize: 16, marginTop: 7 }}>
                {value}
              </b>
              <small style={{ color: "#bcaed0", fontSize: 10 }}>
                {label}
              </small>
            </div>
          ))}
        </div>

        <Link to="/wallet" style={{
          ...primary,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          gap: 9,
          textDecoration: "none",
          background: "linear-gradient(110deg,#65a30d,#16a34a)"
        }}>
          <Wallet size={18} /> Fund Wallet <ArrowRight size={17} />
        </Link>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(3,minmax(0,1fr))",
          gap: 6,
          padding: 5,
          borderRadius: 15,
          background: "#0e0a16",
          border: "1px solid #38244e"
        }}>
          {tabs.map(item => (
            <button
              key={item}
              onClick={() => setTab(item)}
              style={{
                border: tab === item
                  ? "1px solid #c084fc"
                  : "1px solid transparent",
                borderRadius: 11,
                padding: "11px 3px",
                background: tab === item
                  ? "linear-gradient(120deg,#9333ea,#6d28d9)"
                  : "transparent",
                color: tab === item ? "#fff" : "#bcaed0",
                fontWeight: 800,
                fontSize: 10
              }}
            >{item}</button>
          ))}
        </div>

        {(tab === "New Order" || tab === "Search") && (
          <>
            {tab === "Search" && (
              <section style={panel}>
                <SectionTitle number="⌕" title="Find a service 🔎" />
                <div style={{ position: "relative" }}>
                  <Search size={17} color="#a99abb" style={{
                    position: "absolute", left: 13, top: 14
                  }} />
                  <input
                    value={search}
                    onChange={e => setSearch(e.target.value)}
                    placeholder="Search service name, platform or ID..."
                    style={{ ...field, paddingLeft: 40 }}
                  />
                </div>
              </section>
            )}

            <section style={panel}>
              <SectionTitle
                number="1"
                title="Choose your platform 🌐"
                subtitle="Tap a platform to explore its available services."
              />

              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(4,minmax(0,1fr))",
                gap: 8
              }}>
                <button
                  onClick={() => choosePlatform("All")}
                  style={{
                    border: platform === "All"
                      ? "1px solid #c084fc" : "1px solid #38244e",
                    background: platform === "All" ? "#482268" : "#171020",
                    borderRadius: 14, padding: "11px 3px",
                    color: "#fff", display: "grid", placeItems: "center",
                    gap: 5
                  }}>
                  <Layers size={26} color="#c4b5fd" />
                  <b style={{ fontSize: 10 }}>All</b>
                </button>

                {platforms.map(([name, color]) => (
                  <button
                    key={name}
                    onClick={() => choosePlatform(name)}
                    style={{
                      border: platform === name
                        ? `1px solid ${color}` : "1px solid #38244e",
                      background: platform === name
                        ? "linear-gradient(145deg,#482268,#20142e)" : "#171020",
                      borderRadius: 14, padding: "9px 3px",
                      color: "#fff", display: "grid",
                      justifyItems: "center", gap: 5, minWidth: 0
                    }}>
                    <PlatformLogo name={name} size={35} />
                    <b style={{ fontSize: 9, textAlign: "center" }}>{name}</b>
                  </button>
                ))}
              </div>
            </section>

            <section style={panel}>
              <SectionTitle
                number="2"
                title="Browse categories 🎨"
                subtitle="Choose the type of service you need."
              />

              <div style={{
                display: "grid",
                gridTemplateColumns: "repeat(2,minmax(0,1fr))",
                gap: 8
              }}>
                {categories.map(name => {
                  const [, emoji, color] = name === "All categories"
                    ? ["all", "🌈", "#9333ea"]
                    : categoryStyle(name);

                  const count = name === "All categories"
                    ? scoped.length
                    : scoped.filter(s => categoryOf(s) === name).length;

                  const active = category === name;

                  return (
                    <button
                      key={name}
                      onClick={() => chooseCategory(name)}
                      style={{
                        border: active ? `1px solid ${color}` : "1px solid #39264d",
                        background: active
                          ? `linear-gradient(140deg,${color}44,#21152e)`
                          : "linear-gradient(140deg,#21172f,#15101f)",
                        borderRadius: 14, padding: 11,
                        color: "#fff", textAlign: "left", minWidth: 0
                      }}>
                      <span style={{
                        width: 35, height: 35, borderRadius: 11,
                        display: "grid", placeItems: "center",
                        background: `${color}25`, fontSize: 20
                      }}>{emoji}</span>
                      <b style={{
                        display: "block", fontSize: 11,
                        marginTop: 9, lineHeight: 1.35,
                        overflowWrap: "anywhere"
                      }}>{name}</b>
                      <small style={{ color: "#bcaed0", fontSize: 9 }}>
                        {count} services
                      </small>
                    </button>
                  );
                })}
              </div>
            </section>

            <section style={panel}>
              <div style={{
                display: "flex", justifyContent: "space-between",
                alignItems: "center", gap: 8
              }}>
                <SectionTitle
                  number="3"
                  title="Available services 🛍️"
                  subtitle="Select a service to see its live selling price."
                />
                <button
                  onClick={loadCatalog}
                  disabled={loading}
                  style={{ ...primary, padding: "9px 10px", fontSize: 10 }}>
                  <RefreshCw size={13} /> {loading ? "Loading" : "Refresh"}
                </button>
              </div>

              <div style={{
                display: "flex", alignItems: "center", gap: 7,
                margin: "0 0 12px", fontSize: 10,
                color: catalogStatus.stale ? "#fbbf24" : "#a3e635"
              }}>
                <span style={{
                  width: 7, height: 7, borderRadius: 20,
                  background: catalogStatus.stale ? "#fbbf24" : "#a3e635"
                }} />
                {catalogStatus.label}
                {catalogStatus.stale ? " · saved catalogue" : " · refreshed"}
              </div>

              {catalogStatus.syncedAt && (
                <small style={{
                  display: "block", color: "#9585ad", marginBottom: 10
                }}>
                  Last sync: {new Date(catalogStatus.syncedAt).toLocaleString()}
                </small>
              )}

              {loading && (
                <p style={{ color: "#cbbce2", textAlign: "center", fontSize: 12 }}>
                  ✨ Loading service listings...
                </p>
              )}

              {!loading && !visible.length && (
                <p style={{
                  textAlign: "center", color: "#bcaed0", fontSize: 12
                }}>
                  No matching services. Try another platform or category.
                </p>
              )}

              <div style={{ display: "grid", gap: 9 }}>
                {!loading && visible.map(service => {
                  const active =
                    String(selectedId) === String(service.service_id);
                  const [, emoji] = categoryStyle(categoryOf(service));

                  return (
                    <button
                      key={service.service_id}
                      onClick={() => chooseService(service)}
                      style={{
                        width: "100%", textAlign: "left",
                        border: active ? "1px solid #c084fc" : "1px solid #39264d",
                        borderRadius: 15, padding: 12, color: "#fff",
                        background: active
                          ? "linear-gradient(120deg,#43205f,#21142e)"
                          : "linear-gradient(120deg,#1c1428,#120e1b)"
                      }}>
                      <div style={{
                        display: "flex", alignItems: "center", gap: 10
                      }}>
                        <PlatformLogo name={classify(service)} size={39} />
                        <div style={{ minWidth: 0, flex: 1 }}>
                          <b style={{
                            display: "block", fontSize: 12,
                            lineHeight: 1.4, overflowWrap: "anywhere"
                          }}>{service.name}</b>
                          <small style={{
                            display: "block", color: "#bcaed0", marginTop: 4
                          }}>
                            #{service.service_id} · {emoji} {categoryOf(service)}
                          </small>
                        </div>
                        <ChevronRight size={18} color="#d8b4fe" />
                      </div>

                      <div style={{
                        display: "flex", justifyContent: "space-between",
                        gap: 8, marginTop: 10, paddingTop: 9,
                        borderTop: "1px solid #ffffff12"
                      }}>
                        <span style={{ color: "#a99abb", fontSize: 10 }}>
                          Min {Number(service.min_quantity || 1).toLocaleString()}
                          {" · "}Max {Number(service.max_quantity || 1000000).toLocaleString()}
                        </span>
                        <b style={{ color: "#bef264", fontSize: 12 }}>
                          {money(ratePerThousand(service, pricing))}/1K
                        </b>
                      </div>
                    </button>
                  );
                })}
              </div>
            </section>

            {selected && (
              <section style={{
                ...panel,
                borderColor: "#a855f7",
                background:
                  "radial-gradient(circle at 100% 0%,#6b21a833,transparent 40%),#171020"
              }}>
                <div style={{
                  display: "flex", alignItems: "center", gap: 11
                }}>
                  <PlatformLogo name={classify(selected)} size={48} />
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <small style={{
                      color: "#c4a5fd", fontWeight: 900, letterSpacing: 1
                    }}>YOUR SELECTED SERVICE ✨</small>
                    <b style={{
                      display: "block", marginTop: 4, fontSize: 14
                    }}>{selected.name}</b>
                    <small style={{ color: "#bcaed0" }}>
                      Service ID {selected.service_id}
                    </small>
                  </div>
                  <Star color="#facc15" size={20} />
                </div>

                <div style={{
                  display: "grid",
                  gridTemplateColumns: "repeat(2,minmax(0,1fr))",
                  gap: 8, marginTop: 14
                }}>
                  {[
                    ["⏱️", "Start", selected.start_time || "Varies"],
                    ["⚡", "Speed", selected.speed || "Varies"],
                    ["🔄", "Refill",
                      selected.refill_supported ? "Available" : "Not supported"],
                    ["📂", "Category", categoryOf(selected)]
                  ].map(([emoji, label, value]) => (
                    <div key={label} style={{
                      padding: 11, borderRadius: 12,
                      background: "#100c1c", border: "1px solid #342447"
                    }}>
                      <small style={{ color: "#a99abb" }}>
                        {emoji} {label}
                      </small>
                      <b style={{
                        display: "block", fontSize: 11, marginTop: 5
                      }}>{value}</b>
                    </div>
                  ))}
                </div>

                <details style={{
                  marginTop: 11, padding: 12,
                  background: "#100c1c", borderRadius: 12,
                  border: "1px solid #342447"
                }}>
                  <summary style={{
                    cursor: "pointer", color: "#e9d5ff",
                    fontSize: 12, fontWeight: 800
                  }}>📖 Service instructions</summary>
                  <p style={{
                    fontSize: 11, color: "#cbbce2",
                    lineHeight: 1.6, marginBottom: 0
                  }}>
                    {selected.description ||
                      "Use a public URL matching the selected platform. Check your target link before ordering."}
                  </p>
                </details>

                <h3 style={{ fontSize: 14, margin: "16px 0 10px" }}>
                  4. Campaign details 📝
                </h3>

                <label style={{
                  display: "block", color: "#cbbce2",
                  fontSize: 11, marginBottom: 6
                }}>Target link</label>

                <input
                  value={link}
                  onChange={e => setLink(e.target.value)}
                  placeholder="https://your-public-profile-or-post"
                  style={field}
                />

                <div style={{
                  display: "flex", justifyContent: "space-between",
                  fontSize: 10, color: "#a99abb", margin: "12px 0 6px"
                }}>
                  <span>Quantity</span>
                  <span>
                    Min {Number(selected.min_quantity || 1).toLocaleString()}
                    {" · "}Max {Number(selected.max_quantity || 1000000).toLocaleString()}
                  </span>
                </div>

                <input
                  type="number"
                  min={selected.min_quantity}
                  max={selected.max_quantity}
                  value={quantity}
                  onChange={e => setQuantity(e.target.value)}
                  placeholder="Enter quantity"
                  style={field}
                />

                <div style={{
                  display: "flex", justifyContent: "space-between",
                  alignItems: "center", gap: 8, padding: 14,
                  margin: "13px 0", background: "#100c1c",
                  border: "1px solid #493568", borderRadius: 13
                }}>
                  <div>
                    <b style={{ display: "block", fontSize: 12 }}>
                      Total campaign cost
                    </b>
                    <small style={{ color: "#9585ad", fontSize: 9 }}>
                      {quoteLoading
                        ? "Getting secure live quote..."
                        : quote
                          ? "Confirmed by MOSCAT pricing backend"
                          : "Enter a valid quantity for a quote"}
                    </small>
                  </div>
                  <b style={{ color: "#bef264", fontSize: 19 }}>
                    {quoteLoading ? "…" : money(total)}
                  </b>
                </div>

                {balance !== null && quote && total > balance && (
                  <Link to="/wallet" style={{
                    display: "flex", justifyContent: "center",
                    alignItems: "center", gap: 7, padding: 11,
                    marginBottom: 10, border: "1px solid #65a30d66",
                    borderRadius: 11, color: "#bef264",
                    textDecoration: "none", fontSize: 12, fontWeight: 800
                  }}>
                    <Wallet size={15} /> Fund wallet to continue
                    <ArrowRight size={14} />
                  </Link>
                )}

                <button
                  onClick={placeOrder}
                  disabled={
                    placing || quoteLoading || !quote ||
                    String(selected.type || "Default").toLowerCase() !== "default"
                  }
                  style={{
                    ...primary,
                    width: "100%",
                    background: "linear-gradient(110deg,#65a30d,#16a34a)",
                    opacity: placing || quoteLoading || !quote ? .55 : 1
                  }}>
                  {placing ? "Submitting order…" : "🚀 Place Order"}
                </button>

                <small style={{
                  display: "block", color: "#a99abb",
                  fontSize: 10, lineHeight: 1.5, marginTop: 10
                }}>
                  <ShieldCheck size={12} style={{ verticalAlign: "middle" }} />
                  {" "}The backend rechecks the live price, quantity and wallet before charging.
                </small>
              </section>
            )}
          </>
        )}

        {tab === "Recent Orders" && (
          <section style={panel}>
            <div style={{
              display: "flex", justifyContent: "space-between",
              alignItems: "center"
            }}>
              <h3 style={{ margin: 0, fontSize: 15 }}>📦 Recent Orders</h3>
              <button
                onClick={loadOrders}
                style={{ ...primary, padding: "8px 10px", fontSize: 10 }}>
                <RefreshCw size={13} /> Refresh
              </button>
            </div>

            {orders.length ? orders.map(order => (
              <div key={order.id} style={{
                padding: "13px 0", borderBottom: "1px solid #ffffff14"
              }}>
                <b style={{ fontSize: 12 }}>
                  {order.service_name || "Social service"}
                </b>
                <small style={{
                  display: "block", color: "#bcaed0", marginTop: 5
                }}>
                  Ref {order.id} · {Number(order.quantity || 0).toLocaleString()} units
                </small>
                <div style={{
                  display: "flex", justifyContent: "space-between",
                  alignItems: "center", gap: 6, marginTop: 8
                }}>
                  <b style={{ color: "#bef264", fontSize: 12 }}>
                    {money(order.selling_price_ngn)}
                  </b>
                  <span style={{ color: "#c4b5fd", fontSize: 10 }}>
                    {order.status}
                  </span>
                  <button
                    onClick={() => checkStatus(order)}
                    style={{ ...primary, padding: "7px 10px", fontSize: 10 }}>
                    Check status
                  </button>
                </div>
              </div>
            )) : (
              <div style={{
                textAlign: "center", padding: 22, color: "#bcaed0"
              }}>
                <Package size={27} />
                <p style={{ fontSize: 12 }}>
                  Your SMM orders will appear here.
                </p>
              </div>
            )}
          </section>
        )}

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(2,minmax(0,1fr))",
          gap: 8
        }}>
          <section style={{ ...panel, padding: 13 }}>
            <b style={{ fontSize: 12 }}>💜 Community & Support</b>
            <p style={{
              fontSize: 10, color: "#bcaed0", lineHeight: 1.5
            }}>
              Need help with a service or order? Our support team can assist.
            </p>
            <a href="mailto:Support@moscat.com.ng" style={{
              color: "#c4b5fd", fontSize: 10, textDecoration: "none"
            }}>Email support ↗</a>
          </section>

          <section style={{ ...panel, padding: 13 }}>
            <b style={{ fontSize: 12 }}>📢 MOSCAT Updates</b>
            <p style={{
              fontSize: 10, color: "#bcaed0", lineHeight: 1.5
            }}>
              Prices and availability may change. Refresh before ordering.
            </p>
            <span style={{
              color: catalogStatus.stale ? "#fbbf24" : "#a3e635",
              fontSize: 10
            }}>{catalogStatus.label}</span>
          </section>
        </div>

        {notice && (
          <div style={{
            ...panel, padding: 12,
            borderColor: isError ? "#be4565" : "#16865a",
            color: isError ? "#fda4af" : "#86efac",
            fontSize: 12
          }}>
            {isError ? <AlertCircle size={15} /> : <CheckCircle2 size={15} />}
            {" "}{notice}
          </div>
        )}

        <Link to="/dashboard" style={{
          color: "#c4b5fd", textDecoration: "none", fontSize: 12
        }}>← Back to dashboard</Link>
      </div>
    </InnerPage>
  );
}
