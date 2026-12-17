
import React,{useEffect,useState} from "react";
import {Link} from "react-router-dom";
import InnerPage from "../components/InnerPage";
import {fleexa,getProviderRows} from "../lib/providerApi";

const platforms=[
 "WhatsApp","TikTok","Telegram","Facebook",
 "Instagram","Google","Twitter / X","Other"
];

export default function SmsOtp(){
 const [server,setServer]=useState("server_1");
 const [country,setCountry]=useState("US");
 const [platform,setPlatform]=useState("WhatsApp");
 const [countries,setCountries]=useState([]);
 const [apps,setApps]=useState([]);
 const [prices,setPrices]=useState([]);
 const [loading,setLoading]=useState(false);
 const [notice,setNotice]=useState("");
 const [selected,setSelected]=useState(null);

 async function loadUS(){
  setLoading(true);setNotice("");
  try{
   const [a,p]=await Promise.all([
    fleexa.usApps(),
    fleexa.usPrices(platform)
   ]);
   setApps(getProviderRows(a));
   setPrices(getProviderRows(p));
  }catch(e){setNotice(e.message||"Could not load Fleexa catalogue.");}
  finally{setLoading(false);}
 }

 async function loadInternational(){
  setLoading(true);setNotice("");
  try{
   const c=await fleexa.internationalCountries();
   setCountries(getProviderRows(c));
   const a=await fleexa.internationalApps(country);
   setApps(getProviderRows(a));
   setPrices([]);
  }catch(e){setNotice(e.message||"Could not load international catalogue.");}
  finally{setLoading(false);}
 }

 useEffect(()=>{
  if(server==="server_1")loadUS();
  else loadInternational();
 },[server]);

 useEffect(()=>{
  if(server==="server_1")loadUS();
  else loadInternational();
 },[platform,country]);

 return <InnerPage title="SMS OTP" desc="Get a virtual number and receive verification codes.">
  {notice&&<div className="mos-message">{notice}</div>}

  <div className="mos-content-card">
   <h2>Select SMS server</h2>
   <div className="mos-server-grid">
    <button className={server==="server_1"?"mos-server-active":"mos-secondary-btn"}
     onClick={()=>{setServer("server_1");setCountry("US");}}>
     <strong>Server 1 · Fleexa</strong>
     <small>United States · 3-minute reservation</small>
    </button>
    <button className={server==="server_2"?"mos-server-active":"mos-secondary-btn"}
     onClick={()=>setServer("server_2")}>
     <strong>Server 2 · SMSPool</strong>
     <small>International · 10-minute reservation</small>
    </button>
   </div>
  </div>

  <div className="mos-content-card">
   <h2>Choose country</h2>
   {server==="server_1"?
    <div className="mos-country-selected">🇺🇸 United States (US)</div>:
    <select value={country} onChange={e=>setCountry(e.target.value)}>
     {countries.map((c,i)=><option key={i} value={c.id||c.country_id||c.code}>
      {c.name||c.country||c.title}
     </option>)}
    </select>
   }
  </div>

  <div className="mos-content-card">
   <h2>Select social media platform</h2>
   <div className="mos-platform-grid">
    {platforms.map(p=><button key={p}
     className={platform===p?"mos-platform-active":"mos-platform"}
     onClick={()=>setPlatform(p)}>{p}</button>)}
   </div>
  </div>

  <div className="mos-content-card">
   <div className="mos-section-heading">
    <h2>Available numbers and prices</h2>
    <span>{loading?"Loading…":`${apps.length} options`}</span>
   </div>

   {loading?<p>Loading provider catalogue…</p>:
    apps.length===0?<p>No options returned. Try another platform or server.</p>:
    apps.map((app,i)=>{
     const name=app.name||app.service||app.title||app.serviceName||"SMS service";
     const price=prices.find(p=>
      String(p.serviceName||p.name||p.service||p.id)===String(name)
     )?.price;
     return <div className="mos-otp-option" key={app.id||i}>
      <div>
       <strong>{name}</strong>
       <small>{app.stock||app.available||"Availability subject to provider"}</small>
      </div>
      <div>
       <strong>{price?`₦${price}`:"Price pending"}</strong>
       <button className="mos-primary-btn" onClick={()=>setSelected(app)}>
        Select
       </button>
      </div>
     </div>;
    })}
  </div>

  {selected&&<div className="mos-content-card">
   <h2>Confirm selection</h2>
   <p>Platform: {platform}</p>
   <p>Server: {server==="server_1"?"Fleexa":"SMSPool"}</p>
   <p>Country: {country}</p>
   <p>Service: {selected.name||selected.service||selected.title}</p>
   <p className="mos-form-note">
    Order checkout is not enabled until the secure provider purchase,
    wallet deduction and refund backend has been implemented.
   </p>
   <button className="mos-secondary-btn" onClick={()=>setSelected(null)}>Close</button>
  </div>}

  <Link className="mos-primary-btn" to="/dashboard/otp-orders">
   Open OTP inbox and order history
  </Link>
 </InnerPage>;
}
