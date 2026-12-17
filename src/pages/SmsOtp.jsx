
import React,{useEffect,useMemo,useState} from "react";
import {fleexa,getProviderRows} from "../lib/providerApi";
import InnerPage from "../components/InnerPage";

const platforms=[
"WhatsApp","Facebook","TikTok","Telegram","Instagram","Google","YouTube",
"X / Twitter","Discord","Snapchat","LinkedIn","Reddit","Pinterest","Twitch",
"Microsoft","Apple","Amazon","PayPal","Binance","Coinbase","Steam","Roblox",
"Netflix","Spotify","Uber","Bolt","Airbnb","Yahoo","Outlook","Gmail",
"Fiverr","Upwork","Freelancer","GitHub","Vercel","GitLab","Notion","Canva",
"OpenAI","ChatGPT","Claude","Dropbox","Tinder","Bumble","Zan","Temu",
"Shein","eBay","TikTok Shop","Other"
];

const label=x=>typeof x==="string"?x:
 x?.name||x?.serviceName||x?.service_name||x?.title||x?.label||x?.app||"";

const flag=x=>{
 const code=String(x?.code||x?.country_code||x?.iso||"").toUpperCase();
 if(code.length===2)return String.fromCodePoint(...[...code].map(c=>127397+c.charCodeAt(0)));
 return x?.flag||"🌍";
};

export default function SmsOtp(){
 const [server,setServer]=useState("server_1");
 const [country,setCountry]=useState(null);
 const [countries,setCountries]=useState([]);
 const [providerApps,setProviderApps]=useState([]);
 const [prices,setPrices]=useState([]);
 const [platform,setPlatform]=useState("WhatsApp");
 const [search,setSearch]=useState("");
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");

 useEffect(()=>{
  let active=true;
  async function loadCountries(){
   try{
    const result=await fleexa.internationalCountries();
    const list=getProviderRows(result);
    if(active){
     setCountries(list);
     if(!country&&list.length)setCountry(list[0]);
    }
   }catch(e){if(active)setNotice(e.message);}
  }
  loadCountries();
  return()=>{active=false;};
 },[]);

 useEffect(()=>{
  let active=true;
  async function load(){
   setBusy(true);setNotice("");setProviderApps([]);setPrices([]);
   try{
    if(server==="server_1"){
     const [apps,priceRows]=await Promise.all([
      fleexa.usApps(),fleexa.usPrices(platform)
     ]);
     if(active){
      setProviderApps(getProviderRows(apps));
      setPrices(getProviderRows(priceRows));
     }
    }else if(country){
     const result=await fleexa.internationalApps(
      country.id||country.country_id||country.code||country.country_code
     );
     if(active)setProviderApps(getProviderRows(result));
    }
   }catch(e){if(active)setNotice(e.message||"Could not load catalogue.");}
   finally{if(active)setBusy(false);}
  }
  load();
  return()=>{active=false;};
 },[server,country,platform]);

 const filtered=useMemo(()=>platforms.filter(p=>
  p.toLowerCase().includes(search.toLowerCase())
 ),[search]);

 const availableNames=providerApps.map(label).filter(Boolean);
 const priceFor=prices.find(x=>
  String(label(x)).toLowerCase()===platform.toLowerCase()
 );

 return <InnerPage title="SMS OTP" desc="Choose a country and platform to view SMS availability.">
  <div className="mc-otp-page">
   {notice&&<p className="mos-message">{notice}</p>}

   <section className="mc-otp-panel">
    <h3>SELECT SERVER</h3>
    <div className="mc-server-grid">
     <button className={server==="server_1"?"active":""}
      onClick={()=>{setServer("server_1");setCountry(null);}}>
      <b>SERVER 1</b><span>🇺🇸 United States only</span>
     </button>
     <button className={server==="server_2"?"active":""}
      onClick={()=>setServer("server_2")}>
      <b>SERVER 2</b><span>🌍 Worldwide countries</span>
     </button>
    </div>
   </section>

   {server==="server_1"?(
    <section className="mc-otp-panel">
     <h3>COUNTRY</h3>
     <div className="mc-us-country">🇺🇸 <b>United States</b><small>US only</small></div>
    </section>
   ):(
    <section className="mc-otp-panel">
     <h3>SELECT COUNTRY</h3>
     <div className="mc-country-grid">
      {countries.map((c,i)=>{
       const id=c.id||c.country_id||c.code||c.country_code||String(i);
       const name=c.name||c.country||c.country_name||c.title||"Country";
       const chosen=(country?.id||country?.country_id||country?.code||country?.country_code)===id;
       return <button key={id} className={chosen?"chosen":""}
        onClick={()=>setCountry(c)}>
        <span>{flag(c)}</span><b>{name}</b>
       </button>;
      })}
     </div>
    </section>
   )}

   <section className="mc-otp-panel">
    <h3>CHOOSE PLATFORM</h3>
    <input className="mc-platform-search" placeholder="Search 50 platforms..."
     value={search} onChange={e=>setSearch(e.target.value)}/>
    <div className="mc-platform-grid">
     {filtered.map((p,i)=><button key={p}
      className={platform===p?"chosen":""}
      onClick={()=>setPlatform(p)}>
      {i===0&&p==="WhatsApp"?"🟢":""} {p}
     </button>)}
    </div>
   </section>

   <section className="mc-otp-panel">
    <div className="mc-otp-heading">
     <h3>LIVE SERVICE LISTINGS</h3>
     <span>{busy?"Updating…":`${availableNames.length} provider results`}</span>
    </div>
    {busy?<p className="mc-muted">Loading live catalogue…</p>:
     <div className="mc-live-list">
      {(server==="server_1"?[platform]:availableNames).map((name,i)=>{
       const match=prices.find(x=>
        String(x.serviceName||x.name||x.service||x.id).toLowerCase()===String(name).toLowerCase()
       );
       return <div className="mc-live-row" key={`${name}-${i}`}>
        <div><b>{name}</b><small>{server==="server_1"?"United States":"Selected country"}</small></div>
        <div className="mc-live-price">
         <b>{match?.price!=null?`₦${Number(match.price).toLocaleString()}`:
          priceFor?.price!=null?`₦${Number(priceFor.price).toLocaleString()}`:"Price unavailable"}</b>
         <button disabled>Buy</button>
        </div>
       </div>;
      })}
      {!availableNames.length&&server==="server_2"&&
       <p className="mc-muted">No live platform results returned for this country yet.</p>}
     </div>
    }
    <p className="mc-muted">Prices and availability are shown only when returned by the live catalogue. Checkout will be enabled after secure wallet and order processing is deployed.</p>
   </section>
  </div>
 </InnerPage>;
}
