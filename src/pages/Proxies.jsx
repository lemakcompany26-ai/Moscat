
import React,{useEffect,useMemo,useState} from "react";
import InnerPage from "../components/InnerPage";
import {supabase} from "../lib/supabase";

export default function Proxies(){
 const [items,setItems]=useState([]);
 const [loading,setLoading]=useState(true);
 const [notice,setNotice]=useState("");
 const [search,setSearch]=useState("");
 const [country,setCountry]=useState("All");
 const [selected,setSelected]=useState(null);

 useEffect(()=>{
  let active=true;
  async function load(){
   try{
    const {data,error}=await supabase.from("proxy_inventory")
     .select("*").eq("is_active",true)
     .order("created_at",{ascending:false});
    if(error)throw error;
    if(active)setItems(data||[]);
   }catch(e){if(active)setNotice(e.message);}
   finally{if(active)setLoading(false);}
  }
  load();
  return()=>{active=false;};
 },[]);

 const countries=useMemo(()=>[
  "All",...new Set(items.map(x=>x.country).filter(Boolean))
 ],[items]);

 const filtered=items.filter(x=>{
  const term=search.toLowerCase();
  const text=[x.name,x.country,x.protocol,x.duration,x.type,x.location]
   .filter(Boolean).join(" ").toLowerCase();
  return (!term||text.includes(term))&&
   (country==="All"||x.country===country);
 });

 const price=x=>Number(x.price)>0?
  `₦${Number(x.price).toLocaleString()}`:"Price unavailable";

 return <InnerPage title="Residential Proxies" desc="Browse available residential proxy plans.">
  <div className="mc-proxy-page">
   <section className="mc-proxy-hero">
    <small>MOSCAT PROXY MARKETPLACE</small>
    <h2>Residential proxies</h2>
    <p>Explore available locations, connection types and durations.</p>
    <div className="mc-proxy-stats">
     <div><b>{items.length}</b><small>Active listings</small></div>
     <div><b>{countries.length-1}</b><small>Locations</small></div>
    </div>
   </section>

   {notice&&<p className="mos-message">{notice}</p>}

   <section className="mc-proxy-filter">
    <input value={search} onChange={e=>setSearch(e.target.value)}
     placeholder="Search country, protocol or plan..."/>
    <select value={country} onChange={e=>setCountry(e.target.value)}>
     {countries.map(c=><option key={c}>{c}</option>)}
    </select>
   </section>

   <div className="mc-proxy-heading">
    <h3>AVAILABLE PLANS</h3>
    <small>{filtered.length} results</small>
   </div>

   {loading?<div className="mc-proxy-empty">Loading live proxy listings…</div>:
    filtered.length?(
     <div className="mc-proxy-grid">
      {filtered.map(x=><article className="mc-proxy-card" key={x.id}>
       <div className="mc-proxy-card-top">
        <span className="mc-proxy-icon">🌐</span>
        <span className="mc-proxy-live">AVAILABLE</span>
       </div>
       <h3>{x.name||x.type||"Residential proxy"}</h3>
       <p className="mc-proxy-country">📍 {x.country||x.location||"Location not specified"}</p>
       <div className="mc-proxy-details">
        <div><small>PROTOCOL</small><b>{x.protocol||"Contact support"}</b></div>
        <div><small>DURATION</small><b>{x.duration||"As listed"}</b></div>
        <div><small>TYPE</small><b>{x.type||"Residential"}</b></div>
       </div>
       <div className="mc-proxy-price">
        <span>Customer price</span><b>{price(x)}</b>
       </div>
       <button onClick={()=>setSelected(x)}>View plan</button>
      </article>)}
     </div>
    ):<div className="mc-proxy-empty">
      {items.length?"No plans match your search.":"No active proxy listings are available yet."}
     </div>
   }

   {selected&&<div className="mc-proxy-modal">
    <div className="mc-proxy-modal-card">
     <button className="mc-proxy-close" onClick={()=>setSelected(null)}>✕</button>
     <small>MOSCAT PROXY PLAN</small>
     <h2>{selected.name||selected.type||"Residential proxy"}</h2>
     <p>{selected.country||selected.location||"Location not specified"}</p>
     <div className="mc-proxy-price">
      <span>Customer price</span><b>{price(selected)}</b>
     </div>
     <p className="mc-muted">Order checkout will become available when secure proxy provisioning and wallet payment are connected.</p>
     <button disabled className="mc-proxy-disabled">Purchase coming soon</button>
    </div>
   </div>}
  </div>
 </InnerPage>;
}
