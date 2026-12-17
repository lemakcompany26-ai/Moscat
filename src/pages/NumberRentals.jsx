
import React,{useEffect,useState} from "react";
import InnerPage from "../components/InnerPage";
import {otpCatalog,otpRows,otpPrice,otpName} from "../lib/otpApi";

const money=n=>"₦"+Number(n).toLocaleString("en-NG");

export default function NumberRentals(){
 const [areas,setAreas]=useState([]);
 const [durations,setDurations]=useState([]);
 const [loading,setLoading]=useState(true);
 const [notice,setNotice]=useState("");

 useEffect(()=>{
  let active=true;
  otpCatalog("server_1","number-rentals").then(data=>{
   if(!active)return;
   setAreas(otpRows(data.areas));
   setDurations(otpRows(data.durations));
  }).catch(e=>{if(active)setNotice(e.message);})
   .finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;};
 },[]);

 return <InnerPage title="Number Rentals" desc="Long-term number rentals from our United States provider.">
  <div className="mc-otp-page">
   {notice&&<p className="mos-message">{notice}</p>}
   <section className="mc-otp-panel">
    <h3>RENTAL SERVER</h3>
    <div className="mc-us-country">
     <span>🇺🇸</span><b>United States</b><small>Fleexa Server 1</small>
    </div>
   </section>

   <section className="mc-otp-panel">
    <h3>AVAILABLE RENTAL DURATIONS</h3>
    {loading?<p className="mc-muted">Loading live durations…</p>:
     durations.length?<div className="mc-duration-grid">
      {durations.map((d,i)=>{
       const p=otpPrice(d);
       return <article className="mc-rental-option" key={d.id||i}>
        <b>{otpName(d)}</b>
        <strong>{p!==null?money(p):"Price unavailable"}</strong>
       </article>;
      })}
     </div>:<p className="mc-muted">No rental durations returned by Fleexa.</p>}
   </section>

   <section className="mc-otp-panel">
    <h3>AVAILABLE RENTAL AREAS</h3>
    {loading?<p className="mc-muted">Loading provider areas…</p>:
     areas.length?areas.map((a,i)=>{
      const p=otpPrice(a);
      return <article className="mc-live-row" key={a.id||i}>
       <div><b>{otpName(a)}</b><small>🇺🇸 United States</small></div>
       <div className="mc-live-price"><b>{p!==null?money(p):"Price unavailable"}</b></div>
      </article>;
     }):<p className="mc-muted">No rental areas currently available.</p>}
   </section>

   <section className="mc-rental-note">
    <b>Rental checkout</b>
    <p>These are live provider listings. Rental purchase, wallet reservation, rental history and SMS inbox delivery still need the secure order workflow before checkout can be enabled.</p>
   </section>
  </div>
 </InnerPage>;
}
