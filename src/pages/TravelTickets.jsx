import React, { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Plane, Bus, Hotel, CalendarDays, Film, RefreshCw,
  Clock3, ShieldCheck, MapPin, Ticket, AlertCircle
} from "lucide-react";
import InnerPage from "../components/InnerPage";
import { supabase } from "../lib/supabase";

const box = {
  background: "linear-gradient(145deg,#211638,#151024)",
  border: "1px solid #392653", borderRadius: 17, padding: 15,
  color: "#f8f4ff", minWidth: 0
};
const categories = [
  {
    id: "flights", name: "Flight Tickets", description: "Domestic and international flights",
    Icon: Plane, color: "#38bdf8", bg: "linear-gradient(135deg,#164e63,#1e1b4b)"
  },
  {
    id: "bus", name: "Bus Tickets", description: "Interstate and local journeys",
    Icon: Bus, color: "#4ade80", bg: "linear-gradient(135deg,#14532d,#172554)"
  },
  {
    id: "hotels", name: "Hotels & Stays", description: "Accommodation and reservations",
    Icon: Hotel, color: "#c084fc", bg: "linear-gradient(135deg,#581c87,#1e1b4b)"
  },
  {
    id: "events", name: "Events", description: "Events and experience tickets",
    Icon: CalendarDays, color: "#fb923c", bg: "linear-gradient(135deg,#7c2d12,#312e81)"
  },
  {
    id: "cinema", name: "Cinema", description: "Movie tickets and showtimes",
    Icon: Film, color: "#f472b6", bg: "linear-gradient(135deg,#831843,#312e81)"
  }
];

const money = n => "₦" + Number(n || 0).toLocaleString("en-NG", {
  minimumFractionDigits: 2, maximumFractionDigits: 2
});

export default function TravelTickets() {
  const [status, setStatus] = useState(null);
  const [history, setHistory] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notice, setNotice] = useState("");
  const [selected, setSelected] = useState(null);

  const call = async action => {
    const { data, error } = await supabase.functions.invoke(
      "moscat-travel-tickets", { body: { action } }
    );
    if (error) throw new Error(error.message || "Could not connect.");
    if (data?.error) throw new Error(data.error);
    return data || {};
  };

  const load = useCallback(async () => {
    setLoading(true);
    setNotice("");
    try {
      const [s, h] = await Promise.all([
        call("status"),
        call("history")
      ]);
      setStatus(s);
      setHistory(Array.isArray(h.orders) ? h.orders :
        Array.isArray(h.history) ? h.history : []);
    } catch (e) {
      setNotice(e.message || "Travel information could not be loaded.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  function chooseCategory(item) {
    setSelected(item);
    setNotice(`${item.name} booking is not available yet. No payment has been taken.`);
  }

  return (
    <InnerPage title="Travel & Tickets" desc="Explore journeys, accommodation and entertainment.">
      <div style={{ display: "grid", gap: 15, color: "#f8f4ff" }}>
        <div style={{
          ...box, display: "flex", alignItems: "center", gap: 13,
          background: "linear-gradient(120deg,#115e59,#164e63 55%,#312e81)"
        }}>
          <div style={{ padding: 14, borderRadius: 15, background: "#ffffff18" }}>
            <Plane size={31} color="#99f6e4"/>
          </div>
          <div style={{ flex: 1 }}>
            <b style={{ fontSize: 18 }}>MOSCAT Travel</b>
            <p style={{ margin: "5px 0 0", color: "#ccfbf1", fontSize: 12 }}>
              Your travel and entertainment services in one place.
            </p>
          </div>
          <Ticket color="#99f6e4" size={23}/>
        </div>

        <div style={{
          ...box, display: "flex", gap: 11, alignItems: "center",
          borderColor: "#0f766e", background: "linear-gradient(120deg,#134e4a,#172554)"
        }}>
          <ShieldCheck size={25} color="#5eead4"/>
          <div>
            <b style={{ color: "#99f6e4", fontSize: 13 }}>Booking service preparation</b>
            <p style={{ margin: "4px 0 0", color: "#cbd5e1", fontSize: 11, lineHeight: 1.5 }}>
              Travel booking is being prepared. No booking or wallet payment is currently available from this page.
            </p>
          </div>
        </div>

        <section style={box}>
          <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 10 }}>
            <h3 style={{ margin: 0 }}>Explore services</h3>
            <button onClick={load} disabled={loading} style={{
              border: 0, borderRadius: 10, padding: "9px 11px",
              background: "#155e75", color: "#fff", fontWeight: 800
            }}>
              <RefreshCw size={14} style={{ verticalAlign: "middle", marginRight: 5 }}/>
              Refresh
            </button>
          </div>

          <div style={{ display: "grid", gridTemplateColumns: "repeat(2,minmax(0,1fr))", gap: 10, marginTop: 14 }}>
            {categories.map(item => {
              const Icon = item.Icon;
              const active = selected?.id === item.id;
              return (
                <button key={item.id} onClick={() => chooseCategory(item)}
                  style={{
                    textAlign: "left", minWidth: 0, padding: 13, borderRadius: 15,
                    background: item.bg, color: "#fff", cursor: "pointer",
                    border: active ? `2px solid ${item.color}` : "1px solid #ffffff20"
                  }}>
                  <div style={{
                    width: 42, height: 42, display: "grid", placeItems: "center",
                    borderRadius: 13, background: "#ffffff20", marginBottom: 11
                  }}>
                    <Icon size={23} color={item.color}/>
                  </div>
                  <b style={{ display: "block", fontSize: 12 }}>{item.name}</b>
                  <small style={{ display: "block", color: "#e2e8f0", fontSize: 10, lineHeight: 1.5, marginTop: 5 }}>
                    {item.description}
                  </small>
                  <span style={{
                    display: "inline-block", marginTop: 11, padding: "5px 8px",
                    borderRadius: 20, background: "#00000035",
                    color: item.color, fontSize: 9, fontWeight: 900
                  }}>COMING SOON</span>
                </button>
              );
            })}
          </div>
        </section>

        {selected && <section style={{ ...box, borderColor: "#0d9488" }}>
          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <selected.Icon size={24} color={selected.color}/>
            <div>
              <b>{selected.name}</b>
              <small style={{ display: "block", color: "#99f6e4", marginTop: 3 }}>Coming soon</small>
            </div>
          </div>
          <p style={{ color: "#cbd5e1", fontSize: 12, lineHeight: 1.6 }}>
            This category is being prepared for live availability. Booking and payment have not been enabled.
          </p>
        </section>}

        {notice && <div style={{
          ...box, borderColor: "#0f766e", color: "#99f6e4",
          fontSize: 12, display: "flex", gap: 9, alignItems: "center"
        }}>
          <AlertCircle size={18}/>{notice}
        </div>}

        <section style={box}>
          <h3 style={{ margin: "0 0 12px", display: "flex", gap: 8, alignItems: "center" }}>
            <MapPin size={18} color="#5eead4"/> Travel service status
          </h3>
          {loading ? (
            <p style={{ color: "#bcaed0", fontSize: 12 }}>Checking service availability…</p>
          ) : (
            <>
              <div style={{
                display: "flex", alignItems: "center", justifyContent: "space-between",
                gap: 10, padding: 12, borderRadius: 12, background: "#100c1c"
              }}>
                <div>
                  <b style={{ fontSize: 13 }}>Live booking</b>
                  <small style={{ display: "block", color: "#a99abb", marginTop: 4 }}>
                    {status?.message || "Booking is not yet enabled."}
                  </small>
                </div>
                <span style={{
                  padding: "6px 9px", borderRadius: 20, fontSize: 9,
                  fontWeight: 900, color: "#fbbf24", background: "#fbbf2418",
                  border: "1px solid #fbbf2455", whiteSpace: "nowrap"
                }}>COMING SOON</span>
              </div>
            </>
          )}
        </section>

        <section style={box}>
          <h3 style={{ margin: "0 0 12px", display: "flex", gap: 8, alignItems: "center" }}>
            <Clock3 size={18} color="#c084fc"/> My travel bookings
          </h3>
          {history.length ? history.map((item, i) => (
            <div key={item.id || item.reference || i} style={{
              display: "flex", alignItems: "center", justifyContent: "space-between",
              gap: 10, padding: "12px 0", borderBottom: "1px solid #ffffff12"
            }}>
              <div style={{ minWidth: 0 }}>
                <b style={{ display: "block", fontSize: 12 }}>
                  {item.service_name || item.category || item.description || "Travel booking"}
                </b>
                <small style={{ display: "block", color: "#a99abb", marginTop: 4 }}>
                  {item.reference || item.id || "Booking reference"}
                </small>
                <small style={{ color: "#a99abb" }}>
                  {item.created_at ? new Date(item.created_at).toLocaleString() : ""}
                </small>
              </div>
              <div style={{ textAlign: "right" }}>
                <b style={{ display: "block", fontSize: 12 }}>{money(item.amount_ngn ?? item.amount)}</b>
                <small style={{ color: "#fbbf24", fontSize: 10, textTransform: "uppercase" }}>
                  {item.status || "Pending"}
                </small>
              </div>
            </div>
          )) : (
            <p style={{ color: "#a99abb", fontSize: 12, textAlign: "center", padding: 15 }}>
              No travel bookings yet. Your booking history will appear here when the service goes live.
            </p>
          )}
        </section>

        <Link to="/dashboard" style={{ color: "#99f6e4", textDecoration: "none", fontSize: 12 }}>
          ← Back to dashboard
        </Link>
      </div>
    </InnerPage>
  );
}
