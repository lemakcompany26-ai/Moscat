
import React,{useEffect,useMemo,useState} from "react";
import InnerPage from "../components/InnerPage";
import {supabase} from "../lib/supabase";

const money=n=>"₦"+Number(n||0).toLocaleString("en-NG",{maximumFractionDigits:2});
const flag=code=>String(code||"").length===2?String.fromCodePoint(...[...code.toUpperCase()].map(c=>127397+c.charCodeAt(0))):"🌍";
const requestKey=()=>globalThis.crypto?.randomUUID?.()||`proxy-${Date.now()}-${Math.random().toString(36).slice(2)}`;

async function proxyAction(action,payload={}){
 const {data,error}=await supabase.functions.invoke("moscat-proxy",{body:{action,...payload}});
 if(error&&!data)throw new Error(error.message||"Proxy request failed.");
 if(!data?.success)throw new Error(data?.message||"Proxy request failed.");
 return data;
}

export default function Proxies(){
 const [plans,setPlans]=useState([]);
 const [countries,setCountries]=useState([]);
 const [categories,setCategories]=useState([]);
 const [orders,setOrders]=useState([]);
 const [country,setCountry]=useState("");
 const [region,setRegion]=useState("Random");
 const [proxyType,setProxyType]=useState("2");
 const [search,setSearch]=useState("");
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState("");
 const [notice,setNotice]=useState("");
 const [expiry,setExpiry]=useState(6);

 async function loadCatalog(code=""){
  setLoading(true);
  setNotice("");
  try{
   const data=await proxyAction("catalog",code?{country_code:code}:{});
   setPlans(data.plans||[]);
   setCountries(data.countries||[]);
   setCategories(data.categories||[]);
   setExpiry(data.expiry_hours||6);
   if(!code&&!country&&data.countries?.length){
    setCountry(data.countries[0].code);
   }
  }catch(e){
   setNotice(e.message||"Could not load proxy plans.");
  }finally{
   setLoading(false);
  }
 }

 async function loadOrders(){
  try{
   const data=await proxyAction("history");
   setOrders(data.orders||[]);
  }catch(e){
   setNotice(e.message||"Could not load proxy orders.");
  }
 }

 useEffect(()=>{
  loadCatalog();
  loadOrders();
 },[]);

 const selectedCountry=countries.find(c=>c.code===country);
 const states=selectedCountry?.states||[];

 const filtered=useMemo(()=>plans.filter(p=>
  !search||`${p.label||""} ${p.id||""}`.toLowerCase().includes(search.toLowerCase())
 ),[plans,search]);

 async function changeCountry(code){
  setCountry(code);
  setRegion("Random");
  await loadCatalog(code);
 }

 async function buy(plan){
  if(!country){
   setNotice("Select a country first.");
   return;
  }
  if(!window.confirm(`Purchase ${plan.label||"Residential proxy"} for ${money(plan.selling_price_ngn??plan.price_ngn)}? This will debit your MOSCAT wallet.`))return;

  setBusy("buy-"+plan.id);
  setNotice("");
  try{
   const result=await proxyAction("purchase",{
    request_key:requestKey(),
    plan_id:String(plan.id),
    country_code:country,
    country_name:selectedCountry?.name||country,
    region:region==="Random"?"":region,
    proxy_type:Number(proxyType)
   });
   setNotice(result.message||"Proxy order submitted.");
   await loadOrders();
  }catch(e){
   setNotice(e.message||"Proxy purchase failed.");
  }finally{
   setBusy("");
  }
 }

 async function extract(order,slot){
  setBusy("extract-"+slot.id);
  setNotice("");
  try{
   const result=await proxyAction("extract",{
    order_id:order.id,
    slot_id:slot.id
   });
   setNotice(result.message||"Proxy credentials retrieved.");
   await loadOrders();
  }catch(e){
   setNotice(e.message||"Could not retrieve proxy credentials.");
  }finally{
   setBusy("");
  }
 }

 async function copyProxy(credentials){
  const value=credentials.url||`${credentials.host}:${credentials.port}:${credentials.username}:${credentials.password}`;
  try{
   await navigator.clipboard.writeText(value);
   setNotice("Proxy details copied.");
  }catch{
   setNotice("Copy failed. Please copy the details manually.");
  }
 }

 const categoryNames=categories.map(c=>c.name).filter(Boolean);

 return <InnerPage title="Residential Proxies" desc="Live residential proxy plans and secure account delivery.">
  <div className="mc-proxy-page">

   <section className="mc-proxy-hero">
    <small>MOSCAT LIVE PROXY MARKETPLACE</small>
    <h2>Residential proxies</h2>
    <p>Choose a live plan, select your location and receive your proxy credentials after extraction.</p>
    <div className="mc-proxy-stats">
     <div><b>{plans.length}</b><small>Live plans</small></div>
     <div><b>{countries.length}</b><small>Countries</small></div>
     <div><b>{expiry}h</b><small>Maximum slot duration</small></div>
    </div>
   </section>

   {notice&&<p className="mos-message" role="status">{notice}</p>}

   <section className="mc-proxy-config">
    <label>Choose country
     <select value={country} onChange={e=>changeCountry(e.target.value)}>
      <option value="">Select country</option>
      {countries.map(c=>
       <option key={c.code} value={c.code}>{flag(c.code)} {c.name}</option>
      )}
     </select>
    </label>

    {states.length>0&&<label>State / location
     <select value={region} onChange={e=>setRegion(e.target.value)}>
      <option value="Random">Random location</option>
      {states.filter(s=>s!=="Random").map(s=>
       <option key={s} value={s}>{s}</option>
      )}
     </select>
    </label>}

    <label>Proxy protocol
     <select value={proxyType} onChange={e=>setProxyType(e.target.value)}>
      <option value="2">HTTP / HTTPS</option>
      <option value="3">SOCKS5</option>
     </select>
    </label>
   </section>

   <section className="mc-proxy-filter">
    <input
     value={search}
     onChange={e=>setSearch(e.target.value)}
     placeholder="Search live plans..."
    />
   </section>

   <div className="mc-proxy-heading">
    <h3>LIVE AVAILABLE PLANS</h3>
    <small>{filtered.length} plans</small>
   </div>

   {categoryNames.length>0&&
    <div className="mc-proxy-categories">
     {categoryNames.map(name=><span key={name}>{name}</span>)}
    </div>
   }

   {loading?
    <div className="mc-proxy-empty">Loading live proxy plans…</div>:
    filtered.length>0?
     <div className="mc-proxy-grid">
      {filtered.map(plan=>
       <article className="mc-proxy-card" key={plan.id}>
        <div className="mc-proxy-card-top">
         <span className="mc-proxy-icon">🌐</span>
         <span className="mc-proxy-live">LIVE</span>
        </div>

        <h3>{plan.label}</h3>
        <p className="mc-proxy-country">
         {flag(country)} {selectedCountry?.name||"Select a country"}
        </p>

        <div className="mc-proxy-details">
         <div><small>IP SLOTS</small><b>{plan.quantity}</b></div>
         <div><small>PROTOCOL</small><b>{proxyType==="3"?"SOCKS5":"HTTP / HTTPS"}</b></div>
         <div><small>VALIDITY</small><b>Up to {expiry} hours</b></div>
         <div><small>LOCATION</small><b>{region}</b></div>
        </div>

        <div className="mc-proxy-price">
         <span>Price</span>
         <b>{money(plan.selling_price_ngn??plan.price_ngn)}</b>
        </div>

        <button disabled={!country||!!busy} onClick={()=>buy(plan)}>
         {busy==="buy-"+plan.id?"Processing…":"Buy now"}
        </button>
       </article>
      )}
     </div>:
     <div className="mc-proxy-empty">
      {plans.length?"No plans match your search.":"No live proxy plans are currently available."}
     </div>
   }

   <section className="mc-proxy-history">
    <div className="mc-proxy-heading">
     <h3>MY PROXY ORDERS</h3>
     <button disabled={!!busy} onClick={loadOrders}>Refresh</button>
    </div>

    {!orders.length?
     <div className="mc-proxy-empty">Your proxy purchases will appear here.</div>:
     orders.map(order=>
      <article className="mc-proxy-order" key={order.id}>
       <div className="mc-proxy-order-head">
        <div>
         <b>{order.plan_label}</b>
         <small>{flag(order.country_code)} {order.country_name} · {order.region||"Random"}</small>
        </div>
        <strong>{money(order.selling_price)}</strong>
       </div>

       <div className="mc-proxy-order-meta">
        <span>{order.status}</span>
        <span>{order.quantity} IP slot(s)</span>
        <span>{new Date(order.created_at).toLocaleString()}</span>
       </div>

       {(order.slots||[]).map(slot=>
        <div className="mc-proxy-slot" key={slot.id}>
         <div>
          <b>Proxy slot</b>
          <small>{slot.status||"purchased"} · {slot.expires_at?new Date(slot.expires_at).toLocaleString():"Awaiting extraction"}</small>
         </div>

         {slot.credentials?
          <div className="mc-proxy-credentials">
           <p><span>Host</span><b>{slot.credentials.host}</b></p>
           <p><span>Port</span><b>{slot.credentials.port}</b></p>
           <p><span>Username</span><b>{slot.credentials.username}</b></p>
           <p><span>Password</span><b>{slot.credentials.password}</b></p>
           <button onClick={()=>copyProxy(slot.credentials)}>Copy proxy</button>
          </div>:
          <button
           disabled={!!busy}
           onClick={()=>extract(order,slot)}
          >
           {busy==="extract-"+slot.id?"Extracting…":"Get proxy credentials"}
          </button>
         }
        </div>
       )}
      </article>
     )
    }
   </section>

   <p className="mc-muted">
    Proxy slots are temporary and expire after the validity period shown.
    Extract a purchased slot to receive its connection details.
   </p>
  </div>
 </InnerPage>;
}
