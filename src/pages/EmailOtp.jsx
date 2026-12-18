import React,{useEffect,useMemo,useState} from "react";
import {useNavigate} from "react-router-dom";
import InnerPage from "../components/InnerPage";
import {otpCatalog,otpRows,otpName,otpPrice} from "../lib/otpApi";
import {otpOrderAction,newOtpRequestKey} from "../lib/otpOrders";

const money=n=>"₦"+Number(n||0).toLocaleString("en-NG");
const suggestions=[
 "WhatsApp","TikTok","Telegram","Facebook","Instagram","Google",
 "YouTube","X","Discord","Snapchat","LinkedIn","Reddit",
 "Pinterest","Microsoft","Apple","Amazon","Steam","Netflix",
 "Spotify","Uber","Yahoo","Outlook","Gmail","GitHub",
 "Vercel","Notion","Canva","OpenAI","ChatGPT","Other"
];
const listingName=x=>typeof x==="string"?x:
 x?.domain||x?.email||x?.address||x?.name||x?.title||otpName(x);

export default function EmailOtp(){
 const navigate=useNavigate();
 const [products,setProducts]=useState([]);
 const [platform,setPlatform]=useState("");
 const [custom,setCustom]=useState("");
 const [search,setSearch]=useState("");
 const [domains,setDomains]=useState([]);
 const [selected,setSelected]=useState(null);
 const [loading,setLoading]=useState(true);
 const [loadingDomains,setLoadingDomains]=useState(false);
 const [buying,setBuying]=useState(false);
 const [notice,setNotice]=useState("");

 const chosenPlatform=custom.trim()||platform;

 useEffect(()=>{
  let active=true;
  otpCatalog("server_1","email-otp")
   .then(data=>{
    if(active)setProducts(otpRows(data.products||data.items||data.data||data));
   })
   .catch(e=>{if(active)setNotice(e.message||"Email catalogue unavailable.");})
   .finally(()=>{if(active)setLoading(false);});
  return ()=>{active=false;};
 },[]);

 const visiblePlatforms=useMemo(()=>{
  const fromProvider=products.map(x=>typeof x==="string"?x:
   x.site||x.name||x.platform||x.service||x.title).filter(Boolean);
  return [...new Set([...suggestions,...fromProvider])]
   .filter(x=>x.toLowerCase().includes(search.toLowerCase()));
 },[products,search]);

 async function loadListings(){
  if(!chosenPlatform.trim())return setNotice("Enter or select a platform first.");
  setLoadingDomains(true);
  setNotice("");
  setDomains([]);
  setSelected(null);
  try{
   const data=await otpCatalog("server_1","email-otp",{site:chosenPlatform.trim()});
   const rows=otpRows(data.domains||data.products||data.items||data.data||data);
   setDomains(rows);
   if(!rows.length)setNotice("No live email listings are available for this platform right now.");
  }catch(e){
   setNotice(e.message||"Could not load live email listings.");
  }finally{
   setLoadingDomains(false);
  }
 }

 async function buy(){
  if(!selected||!chosenPlatform.trim()||buying)return;
  const domain=typeof selected==="string"?selected:
   selected.domain||selected.email||selected.address||selected.name;
  if(!domain)return setNotice("The selected listing does not contain a valid domain.");

  setBuying(true);
  setNotice("");
  try{
   const result=await otpOrderAction("purchase",{
    server_key:"server_1",
    service_type:"email-otp",
    request_key:newOtpRequestKey(),
    site:chosenPlatform.trim(),
    platform_key:chosenPlatform.trim(),
    service_name:chosenPlatform.trim(),
    domain
   });
   if(result.order_id){
    navigate("/dashboard/otp-orders",{state:{orderId:result.order_id,openChat:true}});
   }else setNotice(result.message||"Email order submitted.");
  }catch(e){
   setNotice(e.message||"Email purchase failed.");
  }finally{
   setBuying(false);
  }
 }

 return <InnerPage title="Email OTP" desc="Choose a platform and reserve a live email inbox.">
  <div className="mc-otp-page">
   {notice&&<p className="mos-message" role="status">{notice}</p>}

   <section className="mc-otp-panel">
    <h3>1. ENTER OR SELECT A PLATFORM</h3>
    <input className="mc-platform-search" value={custom}
     onChange={e=>setCustom(e.target.value)}
     placeholder="Type a platform or domain service..."/>
    <input className="mc-platform-search" value={search}
     onChange={e=>setSearch(e.target.value)}
     placeholder="Search platform suggestions..."/>
    <div className="mc-platform-grid">
     {visiblePlatforms.map(item=><button type="button" key={item}
      className={!custom&&platform===item?"chosen":""}
      onClick={()=>{setCustom("");setPlatform(item);}}>
      {item}
     </button>)}
    </div>
    <button className="mos-primary-btn" onClick={loadListings}
     disabled={!chosenPlatform.trim()||loadingDomains}>
     {loadingDomains?"Loading live listings…":"Show live listings"}
    </button>
    {loading&&<small className="mc-muted">Connecting to Fleexa email catalogue…</small>}
   </section>

   <section className="mc-otp-panel">
    <div className="mc-otp-heading">
     <h3>2. LIVE EMAIL LISTINGS</h3>
     <span>{domains.length} listings</span>
    </div>
    <p className="mc-muted">Platform: {chosenPlatform||"Not selected"} · Fleexa Server 1</p>
    {loadingDomains&&<p className="mc-muted">Checking provider availability and prices…</p>}
    {domains.map((item,i)=>{
     const price=otpPrice(item);
     const valid=Number.isFinite(Number(price))&&Number(price)>0;
     const chosen=selected===item;
     return <button type="button" key={item.id||item.domain||i}
      className={`mc-live-row mc-email-listing ${chosen?"chosen":""}`}
      onClick={()=>setSelected(item)}>
      <span>
       <b>{listingName(item)}</b>
       <small>{item.status||item.availability||"Provider listing"}</small>
       {valid&&<small>Live provider/customer price</small>}
      </span>
      <strong>{valid?money(price):chosen?"Selected ✓":"Select listing"}</strong>
     </button>;
    })}
    {!loadingDomains&&!domains.length&&<p className="mc-muted">
     Enter or select a platform, then show its live listings.
    </p>}
   </section>

   {selected&&<section className="mc-otp-panel mc-rental-summary">
    <h3>3. CONFIRM EMAIL ORDER</h3>
    <p><span>Platform</span><b>{chosenPlatform}</b></p>
    <p><span>Listing</span><b>{listingName(selected)}</b></p>
    <p><span>Server</span><b>Fleexa Server 1</b></p>
    <p><span>Displayed price</span><b>
     {otpPrice(selected)!=null?money(otpPrice(selected)):"Confirmed at checkout"}
    </b></p>
    <button className="mos-primary-btn" disabled={buying} onClick={buy}>
     {buying?"Reserving email…":"Buy now"}
    </button>
    <small className="mc-muted">
     The secure backend rechecks the provider price and wallet balance before confirming your order.
    </small>
   </section>}

   <section className="mc-otp-panel">
    <h3>EMAIL OTP INBOX</h3>
    <p className="mc-muted">After a successful purchase, open your OTP Orders page to view the reserved email and incoming messages.</p>
   </section>
  </div>
 </InnerPage>;
}
