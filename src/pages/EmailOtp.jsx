
import React,{useEffect,useMemo,useState} from "react";
import {Link} from "react-router-dom";
import InnerPage from "../components/InnerPage";
import {fleexa,getProviderRows} from "../lib/providerApi";

const platforms=[
 "WhatsApp","TikTok","Telegram","Facebook","Instagram","Google","YouTube",
 "X / Twitter","Discord","Snapchat","LinkedIn","Reddit","Pinterest","Twitch",
 "Microsoft","Apple","Amazon","PayPal","Binance","Coinbase","Steam","Roblox",
 "Netflix","Spotify","Uber","Bolt","Airbnb","Yahoo","Outlook","Gmail",
 "Fiverr","Upwork","Freelancer","GitHub","Vercel","GitLab","Notion","Canva",
 "OpenAI","ChatGPT","Claude","Dropbox","Tinder","Bumble","Zan","Temu",
 "Shein","eBay","TikTok Shop","Other"
];
const getName=x=>typeof x==="string"?x:x?.name||x?.site||x?.domain||x?.title||x?.email||x?.address||"Email option";
const getPrice=x=>x?.selling_price??x?.price??x?.amount??null;
const countryName=c=>c?.name||c?.country||c?.country_name||c?.title||"Country";
const countryCode=c=>String(c?.code||c?.country_code||c?.iso||"").toUpperCase();
const countryId=c=>c?.id||c?.country_id||c?.code||c?.country_code;
const countryFlag=c=>{
 const code=countryCode(c);
 return code.length===2?String.fromCodePoint(...[...code].map(x=>127397+x.charCodeAt(0))):c?.flag||"🌍";
};

export default function EmailOtp(){
 const [products,setProducts]=useState([]);
 const [countries,setCountries]=useState([]);
 const [country,setCountry]=useState(null);
 const [domains,setDomains]=useState([]);
 const [platform,setPlatform]=useState("WhatsApp");
 const [search,setSearch]=useState("");
 const [countrySearch,setCountrySearch]=useState("");
 const [selected,setSelected]=useState(null);
 const [loading,setLoading]=useState(true);
 const [loadingDomains,setLoadingDomains]=useState(false);
 const [notice,setNotice]=useState("");

 useEffect(()=>{
  let active=true;
  Promise.all([fleexa.emailProducts(),fleexa.internationalCountries()])
   .then(([p,c])=>{
    if(!active)return;
    setProducts(getProviderRows(p));
    const list=getProviderRows(c);
    setCountries(list);
    setCountry(list.find(x=>countryCode(x)==="US")||list[0]||null);
   })
   .catch(e=>{if(active)setNotice(e.message||"Could not load email catalogue.");})
   .finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;};
 },[]);

 async function choosePlatform(name){
  setPlatform(name);setSelected(null);setDomains([]);setNotice("");setLoadingDomains(true);
  try{
   const result=await fleexa.emailDomains(name);
   const list=getProviderRows(result);
   setDomains(list);
   if(!list.length)setNotice("No email addresses are currently returned for this platform.");
  }catch(e){setNotice(e.message||"Could not load email listings.");}
  finally{setLoadingDomains(false);}
 }

 const filteredPlatforms=useMemo(()=>platforms.filter(x=>
  x.toLowerCase().includes(search.toLowerCase())
 ),[search]);

 const filteredCountries=useMemo(()=>countries.filter(c=>
  countryName(c).toLowerCase().includes(countrySearch.toLowerCase())||
  countryCode(c).toLowerCase().includes(countrySearch.toLowerCase())
 ),[countries,countrySearch]);

 const liveProducts=products.filter(p=>{
  const n=getName(p).toLowerCase();
  return n===platform.toLowerCase()||n.includes(platform.toLowerCase());
 });

 return <InnerPage title="Email OTP" desc="Choose a country preference and platform to browse available email options.">
  <div className="mc-otp-page">
   {notice&&<p className="mos-message">{notice}</p>}

   <section className="mc-otp-panel">
    <h3>1. SELECT COUNTRY</h3>
    <input className="mc-platform-search" placeholder="Search country…" value={countrySearch} onChange={e=>setCountrySearch(e.target.value)}/>
    <div className="mc-country-grid">
     {filteredCountries.map((c,i)=>{
      const chosen=String(countryId(country))===String(countryId(c));
      return <button type="button" key={countryId(c)||i} className={chosen?"chosen":""} onClick={()=>setCountry(c)}>
       <span className="mc-country-flag">{countryFlag(c)}</span>
       <b>{countryName(c)}</b>
       <small>{countryCode(c)}</small>
      </button>;
     })}
    </div>
    {!filteredCountries.length&&!loading&&<p className="mc-muted">No matching countries were returned.</p>}
    <p className="mc-muted">Selected region: {country?`${countryFlag(country)} ${countryName(country)}`:"Choose a country"}. The email provider currently returns platform listings without a country filter.</p>
   </section>

   <section className="mc-otp-panel">
    <h3>2. SELECT PLATFORM</h3>
    <input className="mc-platform-search" placeholder="Search 50 platforms…" value={search} onChange={e=>setSearch(e.target.value)}/>
    <div className="mc-platform-grid">
     {filteredPlatforms.map(name=><button type="button" key={name} className={platform===name?"chosen":""} onClick={()=>choosePlatform(name)}>{name==="WhatsApp"?"🟢 ":""}{name}</button>)}
    </div>
   </section>

   <section className="mc-otp-panel">
    <div className="mc-otp-heading"><h3>3. AVAILABLE EMAILS</h3><span>{loadingDomains?"Updating…":`${domains.length} listings`}</span></div>
    <div className="mc-email-selected-platform"><span>Selected platform</span><b>{platform}</b></div>
    {loading?<p className="mc-muted">Loading email products…</p>:liveProducts.length>0&&<div className="mc-live-list">
     {liveProducts.map((p,i)=><article className="mc-live-row" key={p.id||i}>
      <div><b>{getName(p)}</b><small>Provider email product</small></div>
      <div className="mc-live-price"><b>{getPrice(p)!=null?`₦${Number(getPrice(p)).toLocaleString()}`:"Price pending"}</b></div>
     </article>)}
    </div>}
    {loadingDomains?<p className="mc-muted">Loading live email availability…</p>:
     domains.length?domains.map((item,i)=>{
      const chosen=selected===item;
      return <article className={`mc-email-row ${chosen?"selected":""}`} key={item.id||item.email||item.domain||i}>
       <div className="mc-email-main"><b>{getName(item)}</b><small>{item.status||item.availability||"Provider listing"}</small></div>
       <div className="mc-email-action"><b>{getPrice(item)!=null?`₦${Number(getPrice(item)).toLocaleString()}`:"Price pending"}</b><button type="button" onClick={()=>setSelected(item)}>{chosen?"Selected":"Select"}</button></div>
      </article>;
     }):<p className="mc-muted">Choose a platform to request its current email listings.</p>}
   </section>

   {selected&&<section className="mc-otp-panel">
    <h3>4. SELECTED EMAIL</h3>
    <div className="mc-email-confirm">
     <span>Platform</span><b>{platform}</b>
     <span>Country preference</span><b>{country?`${countryFlag(country)} ${countryName(country)}`:"Not selected"}</b>
     <span>Email / product</span><b>{getName(selected)}</b>
     <span>Price</span><b>{getPrice(selected)!=null?`₦${Number(getPrice(selected)).toLocaleString()}`:"Awaiting MOSCAT price"}</b>
    </div>
    <button className="mc-email-buy" disabled>Purchase unavailable</button>
    <p className="mc-muted">Secure email reservation, wallet deduction and inbox creation must be connected before purchase can be enabled.</p>
   </section>}

   <section className="mc-otp-panel">
    <h3>EMAIL OTP INBOX</h3>
    <p className="mc-muted">After a successful purchase, your temporary email and incoming verification messages will appear in your order chat.</p>
    <Link to="/dashboard/otp-orders" className="mc-email-inbox-link">Open my OTP orders and inbox →</Link>
   </section>
  </div>
 </InnerPage>;
}
