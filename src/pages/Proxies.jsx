import React,{useEffect,useState} from "react";
import InnerPage from "../components/InnerPage";
import {supabase} from "../lib/supabase";

export default function Proxies(){
 const [items,setItems]=useState([]);
 const [loading,setLoading]=useState(true);
 const [notice,setNotice]=useState("");

 useEffect(()=>{
  supabase.from("proxy_inventory")
   .select("*").eq("is_active",true).order("created_at",{ascending:false})
   .then(({data,error})=>{
    if(error)setNotice(error.message);
    else setItems(data||[]);
    setLoading(false);
   });
 },[]);

 return <InnerPage title="Residential Proxies" desc="Browse available proxy inventory and published prices.">
  {notice&&<p className="mos-message">{notice}</p>}
  <div className="mos-content-card">
   <h2>Available proxy plans</h2>
   {loading?<p>Loading proxy inventory…</p>:items.length?
    items.map(x=><div className="mos-admin-service" key={x.id}>
     <div><strong>{x.name||x.country||"Residential proxy"}</strong>
      <small>{[x.country,x.protocol,x.duration].filter(Boolean).join(" · ")}</small></div>
     <strong>{x.price?`₦${Number(x.price).toLocaleString()}`:"Contact support"}</strong>
    </div>):<p>No active proxy listings are available yet.</p>}
  </div>
  <p className="mos-form-note">Only inventory marked active by an administrator is displayed. Checkout will be enabled after proxy order and wallet processing are connected.</p>
 </InnerPage>;
}
