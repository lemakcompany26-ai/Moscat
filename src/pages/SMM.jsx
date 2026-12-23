
import React, { useCallback, useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import {
  Search, RefreshCw, ShoppingBag, Clock3, BarChart3, ArrowRight,
  CheckCircle2, AlertCircle, ExternalLink, Copy, Wallet, Zap
} from "lucide-react";
import InnerPage from "../components/InnerPage";
import PlatformLogo from "../components/PlatformLogo";
import { supabase } from "../lib/supabase";

const money = n => "₦" + Number(n || 0).toLocaleString("en-NG", {
  minimumFractionDigits: 2, maximumFractionDigits: 2
});

const platforms = [
  ["Instagram","📸","#e879b8"],["TikTok","🎵","#67e8f9"],
  ["YouTube","▶️","#fb7185"],["Facebook","📘","#60a5fa"],
  ["Telegram","✈️","#38bdf8"],["WhatsApp","💬","#4ade80"],
  ["X","𝕏","#e5e7eb"],["Snapchat","👻","#fde047"],
  ["LinkedIn","💼","#60a5fa"],["Spotify","🎧","#4ade80"],
  ["Discord","🎮","#a5b4fc"],["Pinterest","📌","#fb7185"],
  ["Reddit","👽","#fb923c"],["Twitch","🟣","#c4b5fd"],
  ["Threads","🧵","#e5e7eb"],["SoundCloud","☁️","#fb923c"],
  ["Quora","❓","#f87171"],["Kick","🟢","#4ade80"],
  ["Google","🌐","#60a5fa"],["Other","✨","#c4b5fd"]
];

const panel = {
  background:"linear-gradient(145deg,#211638,#151024)",
  border:"1px solid #392653", borderRadius:17, padding:15,
  color:"#f8f4ff", minWidth:0
};
const field = {
  width:"100%", boxSizing:"border-box", padding:12,
  borderRadius:11, border:"1px solid #493568",
  background:"#100c1c", color:"#fff", outline:"none", fontSize:13
};
const button = {
  border:0, borderRadius:11, padding:"12px 15px",
  background:"linear-gradient(110deg,#db2777,#7c3aed)",
  color:"#fff", fontWeight:850, cursor:"pointer"
};
const tabStyle = active => ({
  ...button, flex:1, padding:"10px 8px", fontSize:12,
  background:active?"linear-gradient(110deg,#db2777,#7c3aed)":"#191228",
  border:active?"1px solid #e879f9":"1px solid #392653"
});

function classify(s) {
  const text = `${s.name || ""} ${s.category || ""} ${s.description || ""}`.toLowerCase();
  return platforms.find(([p]) => p !== "Other" &&
    (text.includes(p.toLowerCase()) ||
     (p === "X" && (text.includes("twitter") || text.includes("x.com"))))
  )?.[0] || "Other";
}
function reaction(s) {
  const t = `${s.name || ""} ${s.type || ""}`.toLowerCase();
  if (/follower|subscriber|member/.test(t)) return "👥";
  if (/like|reaction|heart/.test(t)) return "❤️";
  if (/view|watch/.test(t)) return "👁️";
  if (/comment|reply/.test(t)) return "💬";
  if (/share|repost|retweet/.test(t)) return "🔁";
  return "🚀";
}
function categoryName(s) {
  const t = `${s.name || ""} ${s.category || ""} ${s.description || ""}`.toLowerCase();
  if (/comment|reply/.test(t)) return "Comments";
  if (/view|watch/.test(t)) return "Views";
  if (/like|reaction/.test(t)) return "Likes";
  if (/share|repost|retweet/.test(t)) return "Shares";
  if (/follower/.test(t)) return "Followers";
  if (/subscriber/.test(t)) return "Subscribers";
  if (/member/.test(t)) return "Members";
  return s.category || "Other services";
}
function errorMessage(error, data) {
  const body = data?.message || data?.error || data?.details;
  if (body) return String(body);
  const ctx = error?.context;
  if (ctx && typeof ctx.json === "function") {
    return "The service request failed. Refresh and try again; if it continues, the backend function needs attention.";
  }
  return error?.message || "Request failed. Please try again.";
}

export default function SMM() {
  const [services,setServices] = useState([]);
  const [pricing,setPricing] = useState({});
  const [platform,setPlatform] = useState("All");
  const [category,setCategory] = useState("All categories");
  const [search,setSearch] = useState("");
  const [selected,setSelected] = useState(null);
  const [link,setLink] = useState("");
  const [quantity,setQuantity] = useState("");
  const [orders,setOrders] = useState([]);
  const [tab,setTab] = useState("New Order");
  const [loading,setLoading] = useState(true);
  const [placing,setPlacing] = useState(false);
  const [notice,setNotice] = useState("");
  const [isError,setIsError] = useState(false);

  const call = async (action,payload={}) => {
    const {data,error} = await supabase.functions.invoke("moscat-smm-africa",{
      body:{action,...payload}
    });
    if (error) throw new Error(errorMessage(error,data));
    if (data?.error || data?.success === false)
      throw new Error(data.message || data.error || "The request was not completed.");
    return data || {};
  };

  const loadCatalog = useCallback(async () => {
    setLoading(true); setNotice(""); setIsError(false);
    try {
      const d = await call("catalog");
      setServices(Array.isArray(d.services)?d.services:[]);
      setPricing(d.pricing || {});
      if (!d.services?.length)
        setNotice("No live services were returned. Refresh later or check the SMM service connection.");
    } catch(e) {
      setIsError(true); setNotice(e.message);
    } finally { setLoading(false); }
  },[]);

  const loadOrders = useCallback(async () => {
    try {
      const {data:auth} = await supabase.auth.getUser();
      if (!auth?.user) return;
      const {data,error} = await supabase.from("smm_orders")
        .select("*").eq("user_id",auth.user.id)
        .order("created_at",{ascending:false}).limit(30);
      if (error) throw error;
      setOrders(data || []);
    } catch(e) { console.warn("SMM order history:",e.message); }
  },[]);

  useEffect(()=>{ loadCatalog(); loadOrders(); },[loadCatalog,loadOrders]);

  const platformServices = useMemo(() => services.filter(s =>
    platform === "All" || classify(s) === platform
  ),[services,platform]);

  const categoryOptions = useMemo(() =>
    ["All categories",...new Set(platformServices.map(categoryName))],
  [platformServices]);

  const visible = useMemo(()=>platformServices.filter(s=>{
    const matchesCategory = category === "All categories" || categoryName(s) === category;
    const term = search.toLowerCase();
    const matchesSearch = `${s.name||""} ${s.category||""} ${s.service_id||""}`.toLowerCase().includes(term);
    return matchesCategory && matchesSearch;
  }),[platformServices,category,search]);

  const estimate = useMemo(()=>{
    if (!selected || !Number(quantity)) return 0;
    const base = Number(selected.rate_usd||0)*Number(pricing.usd_ngn_rate||1600);
    const markup = Number(pricing.markup_value||0);
    const rate = String(pricing.markup_type||"percent").toLowerCase()==="fixed"
      ? base+markup : base*(1+markup/100);
    return rate*Number(quantity)/1000;
  },[selected,quantity,pricing]);

  async function placeOrder() {
    setPlacing(true); setNotice(""); setIsError(false);
    try {
      if (!selected) throw new Error("Choose a service first.");
      if (!/^https?:\/\/\S+/i.test(link.trim()))
        throw new Error("Enter a valid public URL beginning with https://");
      const q = Number(quantity);
      if (!Number.isInteger(q) || q < Number(selected.min_quantity) || q > Number(selected.max_quantity))
        throw new Error(`Quantity must be between ${selected.min_quantity} and ${selected.max_quantity}.`);
      const d = await call("order",{
        service_id:String(selected.service_id),link:link.trim(),
        quantity:q,idempotency_key:`MSC-SMM-${Date.now()}`
      });
      setNotice(d.message || "Your order request has been submitted.");
      setSelected(null); setLink(""); setQuantity("");
      await loadOrders();
    } catch(e) { setIsError(true); setNotice(e.message); }
    finally { setPlacing(false); }
  }

  async function checkStatus(order) {
    const id = order.id || order.order_id;
    if (!id) { setIsError(true); setNotice("This order has no status reference."); return; }
    try {
      const d = await call("status",{order_id:id});
      setIsError(false);
      setNotice(`Order status: ${d.order?.status || d.status || "Updated"}`);
      await loadOrders();
    } catch(e) { setIsError(true); setNotice(e.message); }
  }

  const copy = async text => {
    try { await navigator.clipboard.writeText(String(text||"")); setNotice("Copied."); setIsError(false); }
    catch { setNotice("Copy is unavailable in this browser."); setIsError(true); }
  };

  return (
    <InnerPage title="SMM Panel" desc="Choose a platform, select a service and manage your social campaigns.">
      <div style={{display:"grid",gap:14,color:"#f8f4ff"}}>
        <section style={{...panel,background:"linear-gradient(120deg,#831843,#4c1d95 65%,#1e1b4b)",display:"flex",alignItems:"center",gap:12}}>
          <div style={{padding:13,borderRadius:15,background:"#ffffff18"}}><BarChart3 size={29} color="#fbcfe8"/></div>
          <div style={{flex:1,minWidth:0}}>
            <b style={{fontSize:18}}>MOSCAT Social Growth</b>
            <p style={{margin:"5px 0 0",fontSize:12,color:"#f5d0fe"}}>Explore social media services with clear pricing and order tracking.</p>
          </div>
          <Zap color="#f9a8d4" size={23}/>
        </section>

        <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:8}}>
          {[
            [Wallet,"Wallet","Your account wallet","#a78bfa"],
            [ShoppingBag,"Services",services.length+" live","#f472b6"],
            [Clock3,"Orders",orders.length+" recent","#67e8f9"]
          ].map(([Icon,label,value,color])=><div key={label} style={{...panel,padding:11}}>
            <Icon size={18} color={color}/><b style={{display:"block",fontSize:15,marginTop:7}}>{value}</b>
            <small style={{color:"#bcaed0"}}>{label}</small>
          </div>)}
        </div>

        <div style={{display:"flex",gap:7}}>
          {["New Order","Search","Recent Orders"].map(t=><button key={t} style={tabStyle(tab===t)} onClick={()=>setTab(t)}>{t}</button>)}
        </div>

        {tab!=="Recent Orders" && <>
          <section style={panel}>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}>
              <h3 style={{margin:0}}>Choose platform</h3>
              <button onClick={loadCatalog} disabled={loading} style={{...button,padding:"8px 10px",fontSize:11}}><RefreshCw size={13}/> Refresh</button>
            </div>
            <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:8,marginTop:13}}>
              <button onClick={()=>{setPlatform("All");setCategory("All categories");}} style={{border:platform==="All"?"1px solid #e879f9":"1px solid #392653",background:platform==="All"?"#542078":"#191228",borderRadius:12,padding:"10px 3px",color:"#fff",fontSize:10}}>🌐<b style={{display:"block",marginTop:5}}>All</b></button>
              {platforms.map(([name,emoji,color])=><button key={name} onClick={()=>{setPlatform(name);setCategory("All categories");setSelected(null);}} style={{border:platform===name?`1px solid ${color}`:"1px solid #392653",background:platform===name?"#342047":"#191228",borderRadius:12,padding:"9px 3px",color:"#fff",minWidth:0}}>
                <span style={{fontSize:19}}>{emoji}</span><b style={{display:"block",fontSize:9,marginTop:4,overflowWrap:"anywhere"}}>{name}</b>
              </button>)}
            </div>
            <div style={{position:"relative",marginTop:13}}>
              <Search size={16} color="#a99abb" style={{position:"absolute",left:12,top:13}}/>
              <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search service name or ID…" style={{...field,paddingLeft:37}}/>
            </div>
            <label style={{display:"block",fontSize:11,color:"#cbbce2",margin:"12px 0 6px"}}>Service category</label>
            <select value={category} onChange={e=>setCategory(e.target.value)} style={field}>
              {categoryOptions.map(c=><option key={c} value={c}>{c}</option>)}
            </select>
          </section>

          {tab==="Search" && <section style={panel}>
            <h3 style={{margin:"0 0 8px"}}>Find a service</h3>
            <p style={{color:"#bcaed0",fontSize:12,margin:0}}>Search by platform, service name, category or service ID using the search field above.</p>
          </section>}

          <section style={panel}>
            <h3 style={{margin:"0 0 12px"}}>Available services <small style={{color:"#a99abb",fontWeight:400}}>({visible.length})</small></h3>
            {loading ? <p style={{color:"#bcaed0",textAlign:"center"}}>Loading live services…</p> :
            visible.length ? visible.map((s,i)=>{
              const p=classify(s), meta=platforms.find(x=>x[0]===p)||platforms[19];
              const active=selected?.service_id===s.service_id;
              const rate=Number(s.rate_usd||0)*Number(pricing.usd_ngn_rate||1600);
              return <button key={s.service_id||i} onClick={()=>{setSelected(s);setQuantity(String(s.min_quantity||""));setLink("");setNotice("");}} style={{width:"100%",display:"flex",alignItems:"center",gap:10,padding:11,marginBottom:8,borderRadius:14,textAlign:"left",color:"#fff",background:`linear-gradient(120deg,${meta[2]}22,#171126)`,border:active?`2px solid ${meta[2]}`:"1px solid #ffffff20",cursor:"pointer"}}>
                <PlatformLogo name={p} size={43}/>
                <span style={{flex:1,minWidth:0}}>
                  <b style={{display:"block",fontSize:12,lineHeight:1.4}}>{reaction(s)} {s.name}</b>
                  <small style={{display:"block",color:"#d8c9eb",fontSize:10,marginTop:4}}>{categoryName(s)} · ID {s.service_id}</small>
                  <small style={{display:"block",color:"#a7f3d0",fontSize:10,marginTop:4}}>Min {Number(s.min_quantity||0).toLocaleString()} · Max {Number(s.max_quantity||0).toLocaleString()}</small>
                  <small style={{display:"block",color:"#c4b5fd",fontSize:9,marginTop:3}}>{s.refill_supported?"♻️ Refill available":"⚡ Standard service"}</small>
                </span>
                <span style={{textAlign:"right",whiteSpace:"nowrap"}}>
                  <b style={{fontSize:12,color:meta[2],display:"block"}}>{money(rate)}</b>
                  <small style={{fontSize:9,color:"#cbbce2"}}>per 1,000</small>
                  <ArrowRight size={14} style={{display:"block",margin:"6px auto 0"}}/>
                </span>
              </button>;
            }) : <p style={{color:"#bcaed0",textAlign:"center",fontSize:12,padding:12}}>{services.length?"No matching services.":"No live services were returned by the server."}</p>}
          </section>
        </>}

        {selected && tab!=="Recent Orders" && <section style={{...panel,borderColor:"#a855f7"}}>
          <div style={{display:"flex",gap:10,alignItems:"center",marginBottom:14}}>
            <PlatformLogo name={classify(selected)} size={46}/>
            <div style={{minWidth:0}}>
              <h3 style={{margin:0,color:"#f0abfc"}}>New order</h3>
              <small style={{color:"#cbbce2"}}>{selected.name} · ID {selected.service_id}</small>
            </div>
          </div>
          <div style={{padding:12,borderRadius:12,background:"#100c1c",fontSize:12,color:"#d8c9eb",lineHeight:1.7}}>
            <b style={{color:"#fff"}}>Service information</b><br/>
            {selected.description || "Use the correct public link for the selected service."}<br/>
            Minimum: {selected.min_quantity} · Maximum: {Number(selected.max_quantity||0).toLocaleString()}<br/>
            Rate: {money(Number(selected.rate_usd||0)*Number(pricing.usd_ngn_rate||1600))} / 1,000
          </div>
          <label style={{display:"block",fontSize:12,color:"#cbbce2",margin:"13px 0 6px"}}>Public post, profile or channel URL</label>
          <input value={link} onChange={e=>setLink(e.target.value)} placeholder="https://…" style={field}/>
          <label style={{display:"block",fontSize:12,color:"#cbbce2",margin:"13px 0 6px"}}>Quantity</label>
          <input type="number" value={quantity} min={selected.min_quantity} max={selected.max_quantity} onChange={e=>setQuantity(e.target.value)} style={field}/>
          <div style={{display:"flex",justifyContent:"space-between",padding:13,margin:"14px 0",background:"#100c1c",borderRadius:12}}>
            <span style={{fontSize:12,color:"#bcaed0"}}>Estimated total</span><b style={{fontSize:17,color:"#f9a8d4"}}>{money(estimate)}</b>
          </div>
          <button onClick={placeOrder} disabled={placing} style={{...button,width:"100%"}}>{placing?"Submitting…":"Confirm and place order"}</button>
          <button onClick={()=>setSelected(null)} style={{width:"100%",marginTop:8,padding:11,background:"transparent",border:"1px solid #493568",borderRadius:10,color:"#cbbce2"}}>Cancel</button>
          <small style={{display:"block",color:"#a99abb",marginTop:10,lineHeight:1.5}}>The server validates the live service price and wallet charge before accepting the order. This estimate is for guidance only.</small>
        </section>}

        {tab==="Recent Orders" && <section style={panel}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
            <h3 style={{margin:0}}>Recent orders</h3>
            <button onClick={loadOrders} style={{...button,padding:"8px 10px",fontSize:11}}>Refresh</button>
          </div>
          {orders.length?orders.map((o,i)=><div key={o.id||i} style={{padding:"13px 0",borderBottom:"1px solid #ffffff14"}}>
            <b style={{fontSize:12}}>{o.service_name||o.name||"SMM order"}</b>
            <div style={{fontSize:11,color:"#bcaed0",marginTop:5}}>Ref: {o.id||o.order_id||"Pending"} · {o.quantity||"—"} units</div>
            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:8}}>
              <b style={{color:"#f9a8d4",fontSize:12}}>{money(o.charged_ngn??o.amount_ngn??o.price_ngn)}</b>
              <button onClick={()=>checkStatus(o)} style={{...button,padding:"7px 10px",fontSize:10}}>Check status</button>
            </div>
          </div>):<p style={{color:"#a99abb",textAlign:"center",fontSize:12}}>Your SMM orders will appear here.</p>}
        </section>}

        {notice && <div style={{...panel,borderColor:isError?"#be4565":"#16865a",color:isError?"#fda4af":"#86efac",fontSize:12}}>
          {isError?<AlertCircle size={16}/>:<CheckCircle2 size={16}/>} {notice}
        </div>}
        <Link to="/dashboard" style={{color:"#c4b5fd",textDecoration:"none",fontSize:12}}>← Back to dashboard</Link>
      </div>
    </InnerPage>
  );
}
