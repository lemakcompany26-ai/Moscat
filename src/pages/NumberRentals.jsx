
import React,{useEffect,useMemo,useState} from "react";
import InnerPage from "../components/InnerPage";
import {fleexa,getProviderRows} from "../lib/providerApi";

const nameOf=c=>c?.name||c?.country||c?.country_name||c?.title||"Country";
const codeOf=c=>String(c?.code||c?.country_code||c?.iso||"").toUpperCase();
const idOf=c=>c?.id||c?.country_id||c?.code||c?.country_code;
const flagOf=c=>{
 const code=codeOf(c);
 return code.length===2?String.fromCodePoint(...[...code].map(x=>127397+x.charCodeAt(0))):c?.flag||"🌍";
};
const labelOf=x=>typeof x==="string"?x:x?.name||x?.title||x?.duration||x?.label||x?.period||"Provider option";
const priceOf=x=>x?.selling_price??x?.price??x?.amount??x?.cost??null;

export default function NumberRentals(){
 const [server,setServer]=useState("server_1");
 const [countries,setCountries]=useState([]);
 const [areas,setAreas]=useState([]);
 const [durations,setDurations]=useState([]);
 const [country,setCountry]=useState(null);
 const [duration,setDuration]=useState(null);
 const [platform,setPlatform]=useState("WhatsApp");
 const [search,setSearch]=useState("");
 const [loading,setLoading]=useState(true);
 const [notice,setNotice]=useState("");

 useEffect(()=>{
  let active=true;
  async function load(){
   setLoading(true);setNotice("");
   try{
    const [a,d,c]=await Promise.all([
     fleexa.rentalAreas(),fleexa.rental4Durations(),fleexa.internationalCountries()
    ]);
    if(!active)return;
    const countryRows=getProviderRows(c);
    setAreas(getProviderRows(a));
    setDurations(getProviderRows(d));
    setCountries(countryRows);
    setCountry(countryRows.find(x=>codeOf(x)==="US")||countryRows[0]||null);
   }catch(e){if(active)setNotice(e.message||"Could not load rental catalogue.");}
   finally{if(active)setLoading(false);}
  }
  load();
  return()=>{active=false;};
 },[]);

 const availableAreas=useMemo(()=>{
  if(server==="server_1")return areas.filter(a=>{
   const code=String(a.country_code||a.code||"").toUpperCase();
   const countryName=String(a.country_name||a.country||"").toLowerCase();
   return code==="US"||countryName.includes("united states")||countryName==="usa";
  });
  const selectedId=idOf(country);
  if(!selectedId)return [];
  return areas.filter(a=>String(a.country_id||a.country_code||a.code||"")===String(selectedId));
 },[areas,server,country]);

 const filteredCountries=countries.filter(c=>
  nameOf(c).toLowerCase().includes(search.toLowerCase())||
  codeOf(c).toLowerCase().includes(search.toLowerCase())
 );

 return <InnerPage title="Number Rentals" desc="Choose a country, platform and provider-supported rental period.">
  <div className="mc-otp-page">
   {notice&&<p className="mos-message">{notice}</p>}

   <section className="mc-otp-panel">
    <h3>SELECT RENTAL SERVER</h3>
    <div className="mc-server-grid">
     <button className={server==="server_1"?"active":""} onClick={()=>setServer("server_1")}>
      <b>SERVER 1</b><span>🇺🇸 United States</span>
     </button>
     <button className={server==="server_2"?"active":""} onClick={()=>setServer("server_2")}>
      <b>SERVER 2</b><span>🌍 International countries</span>
     </button>
    </div>
   </section>

   {server==="server_1"?<section className="mc-otp-panel">
    <h3>SELECTED COUNTRY</h3>
    <div className="mc-us-country"><span>🇺🇸</span><b>United States</b><small>Server 1</small></div>
   </section>:<section className="mc-otp-panel">
    <h3>CHOOSE COUNTRY</h3>
    <input className="mc-platform-search" placeholder="Search countries…" value={search} onChange={e=>setSearch(e.target.value)}/>
    <div className="mc-country-grid">
     {filteredCountries.map((c,i)=>{
      const selected=String(idOf(country))===String(idOf(c));
      return <button type="button" key={idOf(c)||i} className={selected?"chosen":""} onClick={()=>setCountry(c)}>
       <span className="mc-country-flag">{flagOf(c)}</span>
       <b>{nameOf(c)}</b>
       <small>{codeOf(c)}</small>
      </button>;
     })}
    </div>
    {!filteredCountries.length&&<p className="mc-muted">No countries match your search.</p>}
   </section>}

   <section className="mc-otp-panel">
    <h3>SELECT PLATFORM</h3>
    <div className="mc-platform-grid">
     {["WhatsApp","TikTok","Telegram","Facebook","Instagram","Google","YouTube","X / Twitter","Fiverr","Upwork","GitHub","LinkedIn","Discord","Other"].map(p=>
      <button type="button" key={p} className={platform===p?"chosen":""} onClick={()=>setPlatform(p)}>{p==="WhatsApp"?"🟢 ":""}{p}</button>
     )}
    </div>
   </section>

   <section className="mc-otp-panel">
    <h3>PROVIDER RENTAL DURATIONS</h3>
    {loading?<p className="mc-muted">Loading rental durations…</p>:durations.length?
     <div className="mc-duration-grid">
      {durations.map((d,i)=>{
       const chosen=duration===d;
       const price=priceOf(d);
       return <button type="button" key={d.id||i} className={chosen?"chosen":""} onClick={()=>setDuration(d)}>
        <b>{labelOf(d)}</b>
        <strong>{price!=null?`₦${Number(price).toLocaleString()}`:"Provider price not returned"}</strong>
       </button>;
      })}
     </div>:<p className="mc-muted">No rental duration options were returned by the provider.</p>}
   </section>

   <section className="mc-otp-panel">
    <div className="mc-otp-heading"><h3>AVAILABLE RENTAL AREAS</h3><span>{loading?"Loading…":`${availableAreas.length} results`}</span></div>
    {loading?<p className="mc-muted">Checking provider availability…</p>:availableAreas.length?
     availableAreas.map((a,i)=><article className="mc-live-row" key={a.id||i}>
      <div><b>{a.name||a.area||a.title||nameOf(country)}</b><small>{server==="server_1"?"United States":nameOf(country)} · {platform}</small></div>
      <div className="mc-live-price"><b>{priceOf(a)!=null?`₦${Number(priceOf(a)).toLocaleString()}`:"Price not returned"}</b></div>
     </article>):<p className="mc-muted">No matching rental areas were returned for this server and country.</p>}
   </section>

   <section className="mc-rental-note">
    <b>Rental information</b>
    <p>Only countries, areas and durations returned by the provider are displayed. The selected platform and country are preferences until the provider confirms availability.</p>
    <p>Rental checkout is not enabled here yet. Do not treat a displayed catalogue option as a reserved number.</p>
   </section>
   <button className="mc-rental-buy" disabled>Rental checkout unavailable</button>
  </div>
 </InnerPage>;
}
