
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

const getName=x=>typeof x==="string"?x:
 x?.name||x?.site||x?.domain||x?.title||x?.email||x?.address||"Email option";

const getPrice=x=>x?.selling_price??x?.price??x?.amount??null;

export default function EmailOtp(){
 const [products,setProducts]=useState([]);
 const [domains,setDomains]=useState([]);
 const [platform,setPlatform]=useState("WhatsApp");
 const [search,setSearch]=useState("");
 const [selected,setSelected]=useState(null);
 const [loading,setLoading]=useState(true);
 const [loadingDomains,setLoadingDomains]=useState(false);
 const [notice,setNotice]=useState("");

 useEffect(()=>{
  let active=true;
  fleexa.emailProducts()
   .then(result=>{if(active)setProducts(getProviderRows(result));})
   .catch(e=>{if(active)setNotice(e.message||"Could not load email platforms.");})
   .finally(()=>{if(active)setLoading(false);});
  return()=>{active=false;};
 },[]);

 async function choosePlatform(name){
  setPlatform(name);
  setSelected(null);
  setDomains([]);
  setNotice("");
  setLoadingDomains(true);
  try{
   const result=await fleexa.emailDomains(name);
   setDomains(getProviderRows(result));
   if(!getProviderRows(result).length)
    setNotice("No email addresses are currently returned for this platform.");
  }catch(e){setNotice(e.message||"Could not load email listings.");}
  finally{setLoadingDomains(false);}
 }

 const filtered=useMemo(()=>platforms.filter(x=>
  x.toLowerCase().includes(search.toLowerCase())
 ),[search]);

 const liveProducts=useMemo(()=>{
  const rows=products.filter(p=>{
   const name=getName(p).toLowerCase();
   return name===platform.toLowerCase()||
    name.includes(platform.toLowerCase());
  });
  return rows;
 },[products,platform]);

 return <InnerPage title="Email OTP" desc="Choose a platform, select an available email and receive verification messages.">
  <div className="mc-otp-page">
   <section className="mc-otp-panel">
    <h3>1. SELECT PLATFORM</h3>
    <input className="mc-platform-search"
     placeholder="Search 50 platforms..."
     value={search}
     onChange={e=>setSearch(e.target.value)}/>
    <div className="mc-platform-grid">
     {filtered.map((name,i)=><button key={name}
      className={platform===name?"chosen":""}
      onClick={()=>choosePlatform(name)}>
      {i===0&&name==="WhatsApp"?"🟢 ":""}{name}
     </button>)}
    </div>
   </section>

   <section className="mc-otp-panel">
    <div className="mc-otp-heading">
     <h3>2. AVAILABLE EMAILS</h3>
     <span>{loadingDomains?"Updating…":`${domains.length} listings`}</span>
    </div>
    <div className="mc-email-selected-platform">
     <span>Selected platform</span>
     <b>{platform}</b>
    </div>

    {loadingDomains?<p className="mc-muted">Loading live email availability…</p>:
     domains.length?domains.map((item,i)=>{
      const name=getName(item);
      const price=getPrice(item);
      const chosen=selected===item;
      return <article className={`mc-email-row ${chosen?"selected":""}`}
       key={item.id||item.email||item.domain||i}>
       <div className="mc-email-main">
        <b>{name}</b>
        <small>{item.status||item.availability||"Availability returned by catalogue"}</small>
       </div>
       <div className="mc-email-action">
        <b>{price!=null?`₦${Number(price).toLocaleString()}`:"Price pending"}</b>
        <button onClick={()=>setSelected(item)}>
         {chosen?"Selected":"Select"}
        </button>
       </div>
      </article>;
     }):<p className="mc-muted">
      Select a platform to request its current email listings. Only addresses returned by the provider will appear here.
     </p>
    }
   </section>

   {selected&&<section className="mc-otp-panel">
    <h3>3. CONFIRM EMAIL</h3>
    <div className="mc-email-confirm">
     <span>Platform</span><b>{platform}</b>
     <span>Email / product</span><b>{getName(selected)}</b>
     <span>Price</span>
     <b>{getPrice(selected)!=null?
      `₦${Number(getPrice(selected)).toLocaleString()}`:
      "Awaiting configured MOSCAT price"}</b>
    </div>
    <button className="mc-email-buy" disabled>
     Purchase unavailable
    </button>
    <p className="mc-muted">
     Secure email reservation, wallet deduction and inbox creation must be connected before purchase can be enabled.
    </p>
   </section>}

   {notice&&<p className="mos-message">{notice}</p>}

   <section className="mc-otp-panel">
    <h3>EMAIL OTP INBOX</h3>
    <p className="mc-muted">After a successful purchase, your temporary email and incoming verification messages will appear in your order chat.</p>
    <Link to="/dashboard/otp-orders" className="mc-email-inbox-link">
     Open my OTP orders and inbox →
    </Link>
   </section>
  </div>
 </InnerPage>;
}
