
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search, RefreshCw, ShoppingBag, Globe, TrendingUp,
  CheckCircle2, AlertCircle, Clock3, BarChart3, ArrowRight
} from "lucide-react";
import InnerPage from "../components/InnerPage";
import PlatformLogo from "../components/PlatformLogo";
import { supabase } from "../lib/supabase";

const money = n => "₦" + Number(n || 0).toLocaleString("en-NG", {
  minimumFractionDigits: 2, maximumFractionDigits: 2
});

const themes = [
  { match: ["instagram"], color: "#f472b6", bg: "linear-gradient(120deg,#831843,#4a194f)" },
  { match: ["tiktok"], color: "#67e8f9", bg: "linear-gradient(120deg,#164e63,#172554)" },
  { match: ["youtube"], color: "#f87171", bg: "linear-gradient(120deg,#7f1d1d,#431407)" },
  { match: ["facebook"], color: "#60a5fa", bg: "linear-gradient(120deg,#1e40af,#172554)" },
  { match: ["telegram"], color: "#38bdf8", bg: "linear-gradient(120deg,#075985,#172554)" },
  { match: ["whatsapp"], color: "#4ade80", bg: "linear-gradient(120deg,#14532d,#172554)" },
  { match: ["twitter", " x ", "x.com"], color: "#e5e7eb", bg: "linear-gradient(120deg,#27272a,#111827)" },
  { match: ["snapchat"], color: "#fde047", bg: "linear-gradient(120deg,#854d0e,#422006)" },
  { match: ["linkedin"], color: "#60a5fa", bg: "linear-gradient(120deg,#1e3a8a,#172554)" },
  { match: ["spotify"], color: "#4ade80", bg: "linear-gradient(120deg,#14532d,#052e16)" },
  { match: ["discord"], color: "#a5b4fc", bg: "linear-gradient(120deg,#3730a3,#1e1b4b)" },
  { match: ["pinterest"], color: "#fb7185", bg: "linear-gradient(120deg,#881337,#4c0519)" }
];

const categories = [
  { name: "All platforms", icon: "🌐" },
  { name: "Instagram", icon: "📸" },
  { name: "TikTok", icon: "🎵" },
  { name: "YouTube", icon: "▶️" },
  { name: "Facebook", icon: "📘" },
  { name: "Telegram", icon: "✈️" },
  { name: "WhatsApp", icon: "💬" },
  { name: "Other", icon: "✨" }
];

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
  padding: 12,
  borderRadius: 11,
  border: "1px solid #493568",
  background: "#100c1c",
  color: "#fff",
  outline: "none",
  fontSize: 13
};

const primaryButton = {
  border: 0,
  borderRadius: 11,
  padding: "12px 15px",
  background: "linear-gradient(110deg,#db2777,#7c3aed)",
  color: "#fff",
  fontWeight: 850,
  cursor: "pointer"
};

function getTheme(name = "") {
  const value = ` ${String(name).toLowerCase()} `;
  return themes.find(t => t.match.some(word => value.includes(word))) || {
    color: "#c4b5fd",
    bg: "linear-gradient(120deg,#312e81,#1e1b4b)"
  };
}

export default function SMM() {
  const [services, setServices] = useState([]);
  const [pricing, setPricing] = useState({});
  const [category, setCategory] = useState("All platforms");
  const [search, setSearch] = useState("");
  const [selected, setSelected] = useState(null);
  const [link, setLink] = useState("");
  const [quantity, setQuantity] = useState("");
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [placing, setPlacing] = useState(false);
  const [notice, setNotice] = useState("");
  const [isError, setIsError] = useState(false);

  const call = async (action, payload = {}) => {
    const { data, error } = await supabase.functions.invoke(
      "moscat-smm-africa",
      { body: { action, ...payload } }
    );

    if (error) throw new Error(error.message || "Request failed.");
    if (data?.error) throw new Error(data.error);
    if (data?.success === false) {
      throw new Error(data.message || "Request failed.");
    }
    return data || {};
  };

  const loadCatalog = useCallback(async () => {
    setLoading(true);
    setNotice("");
    setIsError(false);

    try {
      const data = await call("catalog");
      setServices(Array.isArray(data.services) ? data.services : []);
      setPricing(data.pricing || {});

      if (!data.services?.length) {
        setNotice("No live services are currently available. Please refresh later.");
      }
    } catch (e) {
      setIsError(true);
      setNotice(e.message || "Could not load live services.");
    } finally {
      setLoading(false);
    }
  }, []);

  const loadOrders = useCallback(async () => {
    try {
      const { data: auth } = await supabase.auth.getUser();
      if (!auth?.user) return;

      const { data, error } = await supabase
        .from("smm_orders")
        .select("*")
        .eq("user_id", auth.user.id)
        .order("created_at", { ascending: false })
        .limit(15);

      if (error) throw error;
      setOrders(data || []);
    } catch (e) {
      console.warn("SMM order history:", e.message);
    }
  }, []);

  useEffect(() => {
    loadCatalog();
    loadOrders();
  }, [loadCatalog, loadOrders]);

  const visible = useMemo(() => services.filter(service => {
    const name = String(service.name || "");
    const cat = String(service.category || "");
    const term = search.toLowerCase();

    const matchesSearch =
      `${name} ${cat} ${service.service_id || ""}`
        .toLowerCase().includes(term);

    const platform = category.toLowerCase();
    const matchesCategory =
      category === "All platforms" ||
      (category === "Other"
        ? !categories.slice(1, 7).some(c =>
            `${name} ${cat}`.toLowerCase().includes(c.name.toLowerCase())
          )
        : `${name} ${cat}`.toLowerCase().includes(platform));

    return matchesSearch && matchesCategory;
  }), [services, search, category]);

  const estimate = useMemo(() => {
    if (!selected || !quantity) return 0;

    const q = Number(quantity);
    if (!Number.isFinite(q) || q <= 0) return 0;

    const base = Number(selected.rate_usd || 0) *
      Number(pricing.usd_ngn_rate || 1600);

    const markupType = String(pricing.markup_type || "percent").toLowerCase();
    const markupValue = Number(pricing.markup_value || 0);

    const rate = markupType === "fixed"
      ? base + markupValue
      : base * (1 + markupValue / 100);

    return rate * q / 1000;
  }, [selected, quantity, pricing]);

  async function placeOrder() {
    setPlacing(true);
    setNotice("");
    setIsError(false);

    try {
      if (!selected) throw new Error("Select a service first.");
      if (!/^https?:\/\/\S+/i.test(link.trim())) {
        throw new Error("Enter a valid public URL beginning with https://");
      }

      const q = Number(quantity);
      if (
        !Number.isInteger(q) ||
        q < Number(selected.min_quantity) ||
        q > Number(selected.max_quantity)
      ) {
        throw new Error(
          `Quantity must be between ${selected.min_quantity} and ${selected.max_quantity}.`
        );
      }

      const data = await call("order", {
        service_id: String(selected.service_id),
        link: link.trim(),
        quantity: q,
        idempotency_key: `MSC-SMM-${Date.now()}`
      });

      const order = data.order || data;
      const orderId = order.id || order.order_id || data.order_id;

      setNotice(data.message || "Your order request has been submitted.");
      setSelected(null);
      setLink("");
      setQuantity("");
      await loadOrders();

      if (orderId && data.order) {
        setOrders(old => [
          order,
          ...old.filter(item => item.id !== orderId)
        ]);
      }
    } catch (e) {
      setIsError(true);
      setNotice(e.message || "Order could not be placed.");
    } finally {
      setPlacing(false);
    }
  }

  async function checkStatus(order) {
    const id = order.id || order.order_id;
    if (!id) {
      setIsError(true);
      setNotice("This order has no status reference yet.");
      return;
    }

    try {
      setIsError(false);
      const data = await call("status", { order_id: id });
      setNotice(`Order status: ${data.order?.status || data.status || "Updated"}`);
      await loadOrders();
    } catch (e) {
      setIsError(true);
      setNotice(e.message);
    }
  }

  return (
    <InnerPage
      title="SMM Panel"
      desc="Choose a platform, browse services and manage your orders."
    >
      <div style={{ display: "grid", gap: 15, color: "#f8f4ff" }}>

        <section style={{
          ...panel,
          display: "flex",
          alignItems: "center",
          gap: 13,
          background: "linear-gradient(120deg,#831843,#4c1d95 65%,#1e1b4b)"
        }}>
          <div style={{
            padding: 14,
            borderRadius: 15,
            background: "#ffffff18"
          }}>
            <BarChart3 size={30} color="#fbcfe8"/>
          </div>
          <div style={{ flex: 1 }}>
            <b style={{ fontSize: 18 }}>MOSCAT Social Growth</b>
            <p style={{ margin: "5px 0 0", color: "#f5d0fe", fontSize: 12 }}>
              Explore social media services and track your campaigns.
            </p>
          </div>
          <TrendingUp color="#f9a8d4" size={23}/>
        </section>

        <div style={{
          display: "grid",
          gridTemplateColumns: "repeat(2,minmax(0,1fr))",
          gap: 10
        }}>
          <div style={panel}>
            <ShoppingBag color="#f472b6" size={21}/>
            <b style={{ display: "block", fontSize: 20, marginTop: 7 }}>
              {services.length}
            </b>
            <small style={{ color: "#bcaed0" }}>Live listings</small>
          </div>
          <div style={panel}>
            <Clock3 color="#a78bfa" size={21}/>
            <b style={{ display: "block", fontSize: 20, marginTop: 7 }}>
              {orders.length}
            </b>
            <small style={{ color: "#bcaed0" }}>Recent orders</small>
          </div>
        </div>

        <section style={panel}>
          <div style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 10
          }}>
            <h3 style={{ margin: 0 }}>Choose platform</h3>
            <button
              onClick={loadCatalog}
              disabled={loading}
              style={{
                ...primaryButton,
                padding: "8px 10px",
                fontSize: 11
              }}
            >
              <RefreshCw size={13}/> Refresh
            </button>
          </div>

          <div style={{
            display: "grid",
            gridTemplateColumns: "repeat(2,minmax(0,1fr))",
            gap: 9,
            marginTop: 13
          }}>
            {categories.map(item => {
              const active = category === item.name;
              return (
                <button
                  key={item.name}
                  onClick={() => setCategory(item.name)}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: 9,
                    padding: 12,
                    borderRadius: 12,
                    color: "#fff",
                    cursor: "pointer",
                    textAlign: "left",
                    border: active
                      ? "1px solid #e879f9"
                      : "1px solid #392653",
                    background: active
                      ? "linear-gradient(120deg,#581c87,#312e81)"
                      : "#191228"
                  }}
                >
                  <span style={{ fontSize: 21 }}>{item.icon}</span>
                  <b style={{ fontSize: 12 }}>{item.name}</b>
                </button>
              );
            })}
          </div>

          <div style={{ position: "relative", marginTop: 14 }}>
            <Search
              size={16}
              color="#a99abb"
              style={{ position: "absolute", left: 12, top: 13 }}
            />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              placeholder="Search platforms or services…"
              style={{ ...field, paddingLeft: 37 }}
            />
          </div>
        </section>

        <section style={panel}>
          <h3 style={{
            margin: "0 0 12px",
            display: "flex",
            alignItems: "center",
            gap: 8
          }}>
            <Globe size={18} color="#c084fc"/>
            Available platform services
          </h3>

          {loading ? (
            <p style={{ color: "#bcaed0", textAlign: "center" }}>
              Loading live platform services…
            </p>
          ) : visible.length ? (
            visible.map((service, index) => {
              const theme = getTheme(
                `${service.name || ""} ${service.category || ""}`
              );

              const active = selected?.service_id === service.service_id;

              return (
                <button
                  key={service.service_id || index}
                  onClick={() => {
                    setSelected(service);
                    setQuantity(String(service.min_quantity || ""));
                    setLink("");
                    setNotice("");
                  }}
                  style={{
                    width: "100%",
                    display: "flex",
                    alignItems: "center",
                    gap: 12,
                    padding: 12,
                    marginBottom: 9,
                    borderRadius: 15,
                    textAlign: "left",
                    color: "#fff",
                    background: theme.bg,
                    border: active
                      ? `2px solid ${theme.color}`
                      : "1px solid #ffffff20",
                    cursor: "pointer",
                    minWidth: 0
                  }}
                >
                  <PlatformLogo
                    name={`${service.name || ""} ${service.category || ""}`}
                    size={46}
                  />

                  <span style={{ flex: 1, minWidth: 0 }}>
                    <b style={{
                      display: "block",
                      fontSize: 12,
                      lineHeight: 1.4,
                      overflowWrap: "anywhere"
                    }}>
                      {service.name}
                    </b>
                    <small style={{
                      display: "block",
                      color: "#e9d5ff",
                      fontSize: 10,
                      marginTop: 4
                    }}>
                      {service.category || "Social media service"}
                    </small>
                    <small style={{
                      display: "block",
                      color: "#bbf7d0",
                      fontSize: 10,
                      marginTop: 5
                    }}>
                      Min {Number(service.min_quantity || 0).toLocaleString()}
                      {" · "}
                      Max {Number(service.max_quantity || 0).toLocaleString()}
                    </small>
                  </span>

                  <span style={{
                    textAlign: "right",
                    whiteSpace: "nowrap"
                  }}>
                    <b style={{
                      color: theme.color,
                      fontSize: 12,
                      display: "block"
                    }}>
                      {money(
                        Number(service.rate_usd || 0) *
                        Number(pricing.usd_ngn_rate || 1600)
                      )}
                    </b>
                    <small style={{
                      display: "block",
                      color: "#e9d5ff",
                      fontSize: 9,
                      marginTop: 3
                    }}>
                      Base / 1,000
                    </small>
                    <ArrowRight
                      size={14}
                      color={theme.color}
                      style={{ marginTop: 5 }}
                    />
                  </span>
                </button>
              );
            })
          ) : (
            <p style={{
              textAlign: "center",
              color: "#bcaed0",
              padding: 15,
              fontSize: 12
            }}>
              {services.length
                ? "No services match your search."
                : "No live services are currently available."}
            </p>
          )}
        </section>

        {selected && (
          <section style={{ ...panel, borderColor: "#a855f7" }}>
            <div style={{
              display: "flex",
              alignItems: "center",
              gap: 11,
              marginBottom: 15
            }}>
              <PlatformLogo
                name={`${selected.name || ""} ${selected.category || ""}`}
                size={48}
              />
              <div>
                <h3 style={{ margin: 0, color: "#f0abfc" }}>
                  Place an order
                </h3>
                <small style={{ color: "#cbbce2" }}>
                  {selected.name}
                </small>
              </div>
            </div>

            <label style={{
              display: "block",
              fontSize: 12,
              color: "#cbbce2",
              marginBottom: 6
            }}>
              Public post or profile URL
            </label>
            <input
              value={link}
              onChange={e => setLink(e.target.value)}
              placeholder="https://…"
              style={field}
            />

            <label style={{
              display: "block",
              fontSize: 12,
              color: "#cbbce2",
              margin: "13px 0 6px"
            }}>
              Quantity
            </label>
            <input
              type="number"
              value={quantity}
              min={selected.min_quantity}
              max={selected.max_quantity}
              onChange={e => setQuantity(e.target.value)}
              style={field}
            />

            <small style={{
              display: "block",
              color: "#a99abb",
              marginTop: 6
            }}>
              Minimum {selected.min_quantity}
              {" · "}
              Maximum {Number(selected.max_quantity || 0).toLocaleString()}
            </small>

            <div style={{
              display: "flex",
              justifyContent: "space-between",
              margin: "16px 0",
              padding: 13,
              borderRadius: 12,
              background: "#100c1c"
            }}>
              <span style={{ color: "#bcaed0", fontSize: 12 }}>
                Estimated total
              </span>
              <b style={{ color: "#f9a8d4", fontSize: 17 }}>
                {money(estimate)}
              </b>
            </div>

            <button
              onClick={placeOrder}
              disabled={placing}
              style={{ ...primaryButton, width: "100%" }}
            >
              {placing ? "Submitting order…" : "Confirm and place order"}
            </button>

            <button
              onClick={() => setSelected(null)}
              style={{
                width: "100%",
                marginTop: 8,
                padding: 11,
                background: "transparent",
                border: "1px solid #493568",
                borderRadius: 10,
                color: "#cbbce2"
              }}
            >
              Cancel
            </button>

            <small style={{
              display: "block",
              color: "#a99abb",
              marginTop: 10,
              lineHeight: 1.5
            }}>
              The secure server recalculates the final price and validates
              your wallet before accepting an order.
            </small>
          </section>
        )}

        {notice && (
          <div style={{
            ...panel,
            borderColor: isError ? "#be4565" : "#16865a",
            color: isError ? "#fda4af" : "#86efac",
            fontSize: 12
          }}>
            {isError
              ? <AlertCircle size={16}/>
              : <CheckCircle2 size={16}/>}
            {" "}{notice}
          </div>
        )}

        <section style={panel}>
          <h3 style={{
            margin: "0 0 10px",
            display: "flex",
            gap: 8,
            alignItems: "center"
          }}>
            <Clock3 size={18} color="#c084fc"/>
            My recent orders
          </h3>

          {orders.length ? orders.map((order, index) => (
            <div
              key={order.id || index}
              style={{
                padding: "12px 0",
                borderBottom: "1px solid #ffffff12"
              }}
            >
              <div style={{
                display: "flex",
                justifyContent: "space-between",
                gap: 8
              }}>
                <b style={{ fontSize: 12 }}>
                  {order.service_name || order.name || "SMM order"}
                </b>
                <span style={{
                  color: "#f9a8d4",
                  fontSize: 11,
                  whiteSpace: "nowrap"
                }}>
                  {money(order.charged_ngn ?? order.amount_ngn ?? order.price_ngn)}
                </span>
              </div>

              <small style={{ color: "#a99abb" }}>
                Order: {order.id || order.order_id || "Pending reference"}
              </small>

              <div style={{
                display: "flex",
                alignItems: "center",
                justifyContent: "space-between",
                marginTop: 8
              }}>
                <small style={{ color: "#a99abb" }}>
                  {order.created_at
                    ? new Date(order.created_at).toLocaleString()
                    : ""}
                </small>
                <button
                  onClick={() => checkStatus(order)}
                  style={{
                    ...primaryButton,
                    padding: "7px 10px",
                    fontSize: 10
                  }}
                >
                  Check status
                </button>
              </div>
            </div>
          )) : (
            <p style={{
              color: "#a99abb",
              textAlign: "center",
              fontSize: 12,
              padding: 12
            }}>
              Your SMM orders will appear here.
            </p>
          )}
        </section>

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
