
import React,{useMemo,useState} from "react";
import {useNavigate} from "react-router-dom";
import {ArrowLeft,RefreshCw} from "lucide-react";
import InnerPage from "../components/InnerPage";
import {
 otpCatalog,otpRows,otpName,otpId,otpCountryName,
 otpCountryCode,otpCountryId,otpFlag,otpPrice
} from "../lib/otpApi";
import {otpOrderAction,newOtpRequestKey} from "../lib/otpOrders";

const money=n=>"₦"+Number(n||0).toLocaleString("en-NG");
const listingId=x=>x?.listing_id??x?.provider_listing_id??x?.id??x?.activation_id??null;

export default function SmsOtp(){
 const navigate=useNavigate();
 const [step,setStep]=useState("server");
 const [server,setServer]=useState("");
 const [countries,setCountries]=useState([]);
 const [services,setServices]=useState([]);
 const [country,setCountry]=useState(null);
 const [platform,setPlatform]=useState(null);
 const [prices,setPrices]=useState([]);
 const [countrySearch,setCountrySearch]=useState("");
 const [platformSearch,setPlatformSearch]=useState("");
 const [loading,setLoading]=useState(false);
 const [buying,setBuying]=useState("");
 const [notice,setNotice]=useState("");
 const [fxReady,setFxReady]=useState(true);

 const serverCountry={
  name:"United States",country_name:"United States",
  code:"US",iso:"US",flag:"🇺🇸"
 };

 async function chooseServer(key){
  setServer(key);setCountry(null);setPlatform(null);
  setCountries([]);setServices([]);setPrices([]);
  setNotice("");setLoading(true);

  try{
   const data=await otpCatalog(key,"sms-otp");
   const list=otpRows(data.countries).filter(x=>
    key!=="server_2"||otpCountryCode(x)!=="US"
   );
   setCountries(list);
   setServices(otpRows(data.services));
   setFxReady(key==="server_1"||Boolean(data.fx_rate_configured));
   setStep("country");

   if(key==="server_1")setCountry(serverCountry);
   if(key==="server_2"&&!list.length)setNotice("No international countries are currently available.");
   if(data.secret_configured===false)setNotice("This provider is not configured. Contact MOSCAT support.");
  }catch(e){
   setNotice(e.message||"Could not load provider countries.");
  }finally{
   setLoading(false);
  }
 }

 const visibleCountries=useMemo(()=>{
  const q=countrySearch.trim().toLowerCase();
  return countries.filter(x=>
   otpCountryName(x).toLowerCase().includes(q)||
   otpCountryCode(x).toLowerCase().includes(q)
  );
 },[countries,countrySearch]);

 const visiblePlatforms=useMemo(()=>{
  const q=platformSearch.trim().toLowerCase();
  return services.map(raw=>({raw,id:otpId(raw),name:otpName(raw)}))
   .filter(x=>x.name&&x.name!=="Service"&&x.name.toLowerCase().includes(q))
   .sort((a,b)=>{
    if(/whatsapp/i.test(a.name))return -1;
    if(/whatsapp/i.test(b.name))return 1;
    return a.name.localeCompare(b.name);
   });
 },[services,platformSearch]);

 async function chooseCountry(item){
  setCountry(item);setPlatform(null);setPrices([]);
  setNotice("");setStep("platform");
 }

 async function choosePlatform(item){
  setPlatform(item);setPrices([]);setNotice("");setLoading(true);
  try{
   const params={platform_key:String(otpId(item))};
   if(server==="server_2"){
    params.country_id=String(otpCountryId(country));
    params.country_code=otpCountryCode(country);
   }else{
    params.country_code="US";
    params.country_name="United States";
   }

   const data=await otpCatalog(server,"sms-otp",params);
   const rows=otpRows(data.prices);
   setPrices(rows);
   setFxReady(server==="server_1"||Boolean(data.fx_rate_configured));
   setStep("listings");
   if(!rows.length)setNotice("No live numbers are available for this platform and country right now.");
  }catch(e){
   setNotice(e.message||"Could not load live provider prices.");
   setStep("listings");
  }finally{
   setLoading(false);
  }
 }

 async function refresh(){
  if(platform)await choosePlatform(platform);
 }

 async function buy(row){
  if(!platform||!server||buying||loading)return;
  const price=Number(otpPrice(row));
  if(!Number.isFinite(price)||price<=0){
   setNotice("The provider did not return a valid selling price.");
   return;
  }
  if(server==="server_2"&&!fxReady){
   setNotice("International exchange pricing is not configured.");
   return;
  }

  const id=listingId(row);
  setBuying(String(id||otpId(row)));setNotice("");

  try{
   const result=await otpOrderAction("purchase",{
    server_key:server,
    service_type:"sms-otp",
    request_key:newOtpRequestKey(),
    platform_key:String(otpId(platform)),
    service_name:otpName(platform),
    country_code:server==="server_1"?"US":otpCountryCode(country),
    country_name:server==="server_1"?"United States":otpCountryName(country),
    country_id:server==="server_2"?String(otpCountryId(country)):undefined,
    listing_id:id,
    provider_listing_id:id,
    selling_price_ngn:price,
    session_minutes:server==="server_1"?3:10
   });

   if(result.order_id){
    navigate("/dashboard/otp-orders",{
     state:{orderId:result.order_id,openChat:true}
    });
   }else setNotice(result.message||"Order submitted. Check your OTP orders.");
  }catch(e){
   setNotice(e.message||"Number purchase failed.");
  }finally{
   setBuying("");
  }
 }

 const back=()=>{
  if(step==="country")setStep("server");
  else if(step==="platform")setStep("country");
  else if(step==="listings")setStep("platform");
 };

 return (
  <InnerPage title="SMS OTP" desc="Buy a number for SMS verification.">
   <div className="mc-otp-page">
    {notice&&<p className="mos-message" role="status">{notice}</p>}

    {step!=="server"&&
     <button type="button" className="mc-step-back" onClick={back}>
      <ArrowLeft size={17}/> Back
     </button>
    }

    {step==="server"&&
     <section className="mc-otp-panel">
      <h3>1. SELECT SERVER</h3>
      <div className="mc-server-grid">
       <button type="button" onClick={()=>chooseServer("server_1")} disabled={loading}>
        <b>SERVER 1</b><span>🇺🇸 United States</span><small>Fleexa · 3-minute session</small>
       </button>
       <button type="button" onClick={()=>chooseServer("server_2")} disabled={loading}>
        <b>SERVER 2</b><span>🌍 International</span><small>SMSPool · 10-minute session</small>
       </button>
      </div>
      {loading&&<p className="mc-muted">Loading live countries…</p>}
     </section>
    }

    {step==="country"&&
     <section className="mc-otp-panel">
      <h3>2. SELECT COUNTRY</h3>
      {server==="server_1"?
       <button type="button" className="mc-live-row chosen"
        onClick={()=>chooseCountry(serverCountry)}>
        <span><b>🇺🇸 United States</b><small>Fleexa Server 1</small></span>
        <strong>Select →</strong>
       </button>:
       <>
        <input className="mc-platform-search" value={countrySearch}
         onChange={e=>setCountrySearch(e.target.value)}
         placeholder="Search countries…"/>
        <div className="mc-country-grid">
         {visibleCountries.map((item,i)=>
          <button type="button" key={otpCountryId(item)||i}
           onClick={()=>chooseCountry(item)}>
           <span>{otpFlag(item)}</span>
           <b>{otpCountryName(item)}</b>
           <small>{otpCountryCode(item)}</small>
          </button>
         )}
        </div>
        {!visibleCountries.length&&!loading&&
         <p className="mc-muted">No matching countries returned by SMSPool.</p>}
       </>
      }
     </section>
    }

    {step==="platform"&&
     <section className="mc-otp-panel">
      <h3>3. SELECT PLATFORM</h3>
      <p className="mc-muted">
       {otpFlag(country)} {otpCountryName(country)} · {server==="server_1"?"Fleexa":"SMSPool"}
      </p>
      <input className="mc-platform-search" value={platformSearch}
       onChange={e=>setPlatformSearch(e.target.value)}
       placeholder="Search WhatsApp, Telegram, TikTok…"/>
      <div className="mc-platform-grid">
       {visiblePlatforms.map(item=>
        <button type="button" key={String(item.id)}
         onClick={()=>choosePlatform(item.raw)} disabled={loading}>
         {item.name}
        </button>
       )}
      </div>
      {!visiblePlatforms.length&&!loading&&
       <p className="mc-muted">No platforms returned by this provider.</p>}
      {loading&&<p className="mc-muted">Loading platforms…</p>}
     </section>
    }

    {step==="listings"&&
     <section className="mc-otp-panel">
      <div className="mc-otp-heading">
       <div>
        <h3>4. LIVE NUMBERS & PRICES</h3>
        <small>{otpName(platform)} · {otpFlag(country)} {otpCountryName(country)}</small>
       </div>
       <button type="button" onClick={refresh} disabled={loading||!!buying}>
        <RefreshCw size={16}/> Refresh
       </button>
      </div>

      <div className="mc-live-summary">
       <span>{prices.length} live listings</span>
       <span>{server==="server_1"?3:10}-minute session</span>
      </div>

      {loading&&<p className="mc-muted">Refreshing provider prices…</p>}

      {prices.map((row,i)=>{
       const price=Number(otpPrice(row));
       const id=listingId(row)||otpId(row)||i;
       return <article className="mc-live-row" key={String(id)}>
        <span>
         <b>{row.name||row.pool_name||row.provider||`Available number ${i+1}`}</b>
         <small>
          {row.quantity!=null?`${row.quantity} available · `:""}
          {row.operator||row.network||"Provider listing"}
         </small>
        </span>
        <div className="mc-live-price">
         <strong>{Number.isFinite(price)&&price>0?money(price):"Price unavailable"}</strong>
         <button type="button" disabled={!Number.isFinite(price)||price<=0||!!buying||loading}
          onClick={()=>buy(row)}>
          {buying===String(id)?"Buying…":"Buy"}
         </button>
        </div>
       </article>;
      })}

      {!loading&&!prices.length&&
       <p className="mc-muted">No live numbers and prices were returned. Try Refresh or choose another platform.</p>}
     </section>
    }
   </div>
  </InnerPage>
 );
}
