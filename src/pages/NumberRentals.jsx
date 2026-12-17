
import React,{useEffect,useMemo,useState} from "react";
import InnerPage from "../components/InnerPage";
import {fleexa,getProviderRows} from "../lib/providerApi";

const rentalPrices=[5900,11800,17700,23600,29500,35400];

const flag=c=>{
 const code=String(c?.code||c?.country_code||c?.iso||"").toUpperCase();
 return code.length===2?
  String.fromCodePoint(...[...code].map(x=>127397+x.charCodeAt(0))):
  c?.flag||"🌍";
};

export default function NumberRentals(){
 const [server,setServer]=useState("server_1");
 const [countries,setCountries]=useState([]);
 const [areas,setAreas]=useState([]);
 const [durations,setDurations]=useState([]);
 const [country,setCountry]=useState(null);
 const [platform,setPlatform]=useState("WhatsApp");
 const [months,setMonths]=useState(1);
 const [loading,setLoading]=useState(true);
 const [notice,setNotice]=useState("");

 useEffect(()=>{
  let active=true;
  async function load(){
   setLoading(true);setNotice("");
   try{
    const [a,d,c]=await Promise.all([
     fleexa.rentalAreas(),
     fleexa.rental4Durations(),
     fleexa.internationalCountries()
    ]);
    if(active){
     setAreas(getProviderRows(a));
     setDurations(getProviderRows(d));
     setCountries(getProviderRows(c));
     if(!country&&getProviderRows(c).length)setCountry(getProviderRows(c)[0]);
    }
   }catch(e){if(active)setNotice(e.message||"Could not load rental information.");}
   finally{if(active)setLoading(false);}
  }
  load();
  return()=>{active=false;};
 },[]);

 const countryName=country?.name||country?.country||country?.country_name||"Selected country";
 const availableAreas=useMemo(()=>areas.filter(x=>{
  if(server==="server_1")return true;
  const id=country?.id||country?.country_id||country?.code||country?.country_code;
  return String(x.country_id||x.country_code||x.id||"")===String(id||"");
 }),[areas,server,country]);

 return <InnerPage title="Number Rentals" desc="Rent a number for a longer period and receive OTPs while your rental is active.">
  <div className="mc-otp-page">
   {notice&&<p className="mos-message">{notice}</p>}

   <section className="mc-otp-panel">
    <h3>SELECT RENTAL SERVER</h3>
    <div className="mc-server-grid">
     <button className={server==="server_1"?"active":""}
      onClick={()=>{setServer("server_1");}}>
      <b>SERVER 1</b><span>🇺🇸 United States only</span>
     </button>
     <button className={server==="server_2"?"active":""}
      onClick={()=>setServer("server_2")}>
      <b>SERVER 2</b><span>🌍 All supported countries</span>
     </button>
    </div>
   </section>

   {server==="server_1"?(
    <section className="mc-otp-panel">
     <h3>COUNTRY</h3>
     <div className="mc-us-country">🇺🇸 <b>United States</b></div>
    </section>
   ):(
    <section className="mc-otp-panel">
     <h3>CHOOSE COUNTRY</h3>
     <div className="mc-country-grid">
      {countries.map((c,i)=>{
       const id=c.id||c.country_id||c.code||c.country_code||String(i);
       const selected=(country?.id||country?.country_id||country?.code||country?.country_code)===id;
       return <button key={id} className={selected?"chosen":""}
        onClick={()=>setCountry(c)}>
        <span>{flag(c)}</span>
        <b>{c.name||c.country||c.country_name||"Country"}</b>
       </button>;
      })}
     </div>
    </section>
   )}

   <section className="mc-otp-panel">
    <h3>SELECT PLATFORM</h3>
    <select value={platform} onChange={e=>setPlatform(e.target.value)}>
     {["WhatsApp","Facebook","TikTok","Telegram","Instagram","Google",
       "YouTube","X / Twitter","Fiverr","Upwork","Freelancer","GitHub",
       "Vercel","LinkedIn","Discord","Other"].map(p=><option key={p}>{p}</option>)}
    </select>
   </section>

   <section className="mc-otp-panel">
    <h3>RENTAL DURATION</h3>
    <div className="mc-duration-grid">
     {rentalPrices.map((price,i)=><button key={i}
      className={months===i+1?"chosen":""}
      onClick={()=>setMonths(i+1)}>
      <b>{i+1} {i===0?"Month":"Months"}</b>
      <strong>₦{price.toLocaleString()}</strong>
     </button>)}
    </div>
    <div className="mc-rental-summary">
     <span>{months} {months===1?"month":"months"} selected</span>
     <b>₦{rentalPrices[months-1].toLocaleString()}</b>
    </div>
   </section>

   <section className="mc-otp-panel">
    <h3>NUMBER AVAILABILITY</h3>
    {loading?<p className="mc-muted">Checking rental catalogue…</p>:
     server==="server_1"&&availableAreas.length?
      availableAreas.map((a,i)=><div className="mc-live-row" key={a.id||i}>
       <div><b>{a.name||a.area||a.country||"US number"}</b>
        <small>United States rental area</small></div>
       <span>{a.price!=null?`₦${Number(a.price).toLocaleString()}`:"Availability returned"}</span>
      </div>):
      <p className="mc-muted">
       {server==="server_2"?
        "Country selection is ready. Live long-term rental availability for this country must be confirmed by the rental provider before checkout.":
        "No US rental areas are currently returned by the provider."}
      </p>
    }
    {durations.length>0&&<p className="mc-muted">Provider duration catalogue connected. MOSCAT rental periods and prices are displayed above.</p>}
   </section>

   <section className="mc-rental-note">
    <b>Rental terms</b>
    <p>Your number is available to receive verification messages during the active rental period only. Renew before expiry to continue using it.</p>
    <p>Renewal and checkout will be enabled after secure provider reservation, wallet deduction and renewal processing are connected.</p>
   </section>
   <button className="mc-rental-buy" disabled>
    Continue · ₦{rentalPrices[months-1].toLocaleString()}
   </button>
  </div>
 </InnerPage>;
}
