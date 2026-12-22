
import React,{useEffect,useMemo,useState} from "react";
import {useNavigate} from "react-router-dom";
import {ArrowLeft,RefreshCw,Search,ChevronRight,Wallet,Smartphone,Globe,CheckCircle2} from "lucide-react";
import InnerPage from "../components/InnerPage";
import {otpCatalog,otpRows,otpName,otpId,otpCountryName,otpCountryCode,otpCountryId,otpFlag,otpPrice} from "../lib/otpApi";
import {otpOrderAction,newOtpRequestKey} from "../lib/otpOrders";
import {supabase} from "../lib/supabase";
import "./SmsOtp.css";

const PAGE_SIZE=15;
const PLATFORMS=[
["WhatsApp","🟢"],["Facebook","🔵"],["TikTok","🎵"],["Telegram","✈️"],["Instagram","📸"],["Google","🔴"],["YouTube","▶️"],["X","𝕏"],["Discord","🎮"],["Snapchat","👻"],["Signal","💬"],["LinkedIn","💼"],["Reddit","🟠"],["Pinterest","📌"],["Microsoft","🪟"],
["Apple","🍎"],["Amazon","📦"],["Netflix","🎬"],["Spotify","🎧"],["Steam","🎮"],["Uber","🚗"],["Yahoo","🟣"],["Outlook","📧"],["Gmail","✉️"],["GitHub","🐙"],["Vercel","▲"],["Notion","📝"],["Canva","🎨"],["OpenAI","🤖"],["ChatGPT","🤖"],
["Twitch","🟣"],["eBay","🛍️"],["PayPal","💳"],["Binance","🟡"],["Coinbase","🔵"],["Bybit","🟠"],["Cash App","💵"],["Wise","🌍"],["Discord","🎮"],["WeChat","💬"],["LINE","🟢"],["Viber","📞"],["KakaoTalk","💛"],["Shopee","🛒"],["Lazada","🛍️"],
["AliExpress","📦"],["Bolt","🚕"],["DoorDash","🍔"],["Deliveroo","🥡"],["Grab","🚙"],["Airbnb","🏠"],["Booking.com","🏨"],["Dropbox","📁"],["Proton","🔐"],["Quora","❓"],["VK","🔵"],["Mastodon","🐘"],["Bluesky","🦋"],["Other","🌐"]
];
const money=n=>"₦"+Number(n||0).toLocaleString("en-NG",{minimumFractionDigits:2,maximumFractionDigits:2});
const listingId=x=>x?.pool??x?.pool_id??x?.listing_id??x?.provider_listing_id??x?.id??null;
const errorText=e=>{const m=String(e?.message||"");if(m.includes("429")||m.toLowerCase().includes("too many requests"))return "Service is busy. Please wait and retry. Your wallet has not been charged.";if(m.toLowerCase().includes("insufficient"))return "Insufficient wallet balance. Please fund your wallet.";return m||"Request failed. Please try again.";};
function Pagination({page,total,onChange}){const pages=Math.max(1,Math.ceil(total/PAGE_SIZE));return pages<=1?null:<div className="mc-sms-pagination"><button disabled={page<=1} onClick={()=>onChange(page-1)}>Previous</button><span>Page {page} of {pages}</span><button disabled={page>=pages} onClick={()=>onChange(page+1)}>Next</button></div>;}

export default function SmsOtp(){
 const navigate=useNavigate();
 const [step,setStep]=useState("server"),[server,setServer]=useState(""),[services,setServices]=useState([]),[countries,setCountries]=useState([]),[country,setCountry]=useState(null),[platform,setPlatform]=useState(null),[prices,setPrices]=useState([]),[balance,setBalance]=useState(null);
 const [search,setSearch]=useState(""),[page,setPage]=useState(1),[loading,setLoading]=useState(false),[buying,setBuying]=useState(false),[notice,setNotice]=useState(""),[confirmItem,setConfirmItem]=useState(null);

 async function loadWallet(){try{const {data:{user}}=await supabase.auth.getUser();if(!user)return;const {data,error}=await supabase.from("wallets").select("balance").eq("user_id",user.id).maybeSingle();if(error)throw error;setBalance(Number(data?.balance||0));}catch{setBalance(null);}}
 useEffect(()=>{loadWallet();},[]);
 function reset(){setServices([]);setCountries([]);setCountry(null);setPlatform(null);setPrices([]);setSearch("");setPage(1);setConfirmItem(null);}
 async function chooseServer(key){
  reset();setServer(key);setNotice("");
  if(key==="server_1"){setServices(PLATFORMS.map(([name,icon])=>({name,serviceName:name,_icon:icon})));setStep("platforms");return;}
  setLoading(true);
  try{const d=await otpCatalog(key,"sms-otp");setServices(otpRows(d.services));setStep("platforms");if(!otpRows(d.services).length)setNotice("No international platforms are currently available.");}
  catch(e){setNotice(errorText(e));}finally{setLoading(false);}
 }
 const filteredServices=useMemo(()=>services.filter(x=>otpName(x).toLowerCase().includes(search.toLowerCase())),[services,search]);
 const pageServices=filteredServices.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE);
 const filteredCountries=useMemo(()=>countries.filter(x=>(otpCountryName(x)+" "+otpCountryCode(x)).toLowerCase().includes(search.toLowerCase())),[countries,search]);
 const pageCountries=filteredCountries.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE);
 const pagePrices=prices.slice((page-1)*PAGE_SIZE,page*PAGE_SIZE);

 async function choosePlatform(item){
  setPlatform(item);setCountry(null);setPrices([]);setSearch("");setPage(1);setNotice("");setLoading(true);
  try{
   if(server==="server_1"){
    const d=await otpCatalog("server_1","sms-otp",{platform_key:String(otpId(item))});
    setPrices(otpRows(d.prices).map(x=>({...x,_platform:item})));setStep("listings");
   }else{
    const d=await otpCatalog("server_2","sms-otp");
    setCountries(otpRows(d.countries).filter(x=>otpCountryCode(x)!=="US"&&!otpCountryName(x).toLowerCase().includes("united states")));
    setStep("countries");
   }
  }catch(e){setNotice(errorText(e));}finally{setLoading(false);}
 }
 async function chooseCountry(item){
  setCountry(item);setPrices([]);setPage(1);setNotice("");setLoading(true);
  try{const d=await otpCatalog("server_2","sms-otp",{platform_key:String(otpId(platform)),country_id:String(otpCountryId(item)),country_code:otpCountryCode(item)});setPrices(otpRows(d.prices));setStep("listings");if(!otpRows(d.prices).length)setNotice("No live numbers are available for this country and platform.");}
  catch(e){setNotice(errorText(e));setStep("listings");}finally{setLoading(false);}
 }
 async function refresh(){
  setLoading(true);setNotice("");
  try{const args=server==="server_1"?{platform_key:String(otpId(platform))}:{platform_key:String(otpId(platform)),country_id:String(otpCountryId(country)),country_code:otpCountryCode(country)};
   const d=await otpCatalog(server,"sms-otp",args);setPrices(otpRows(d.prices));
   if(!otpRows(d.prices).length)setNotice("No live numbers are available right now.");
  }catch(e){setNotice(errorText(e));}finally{setLoading(false);}
 }
 function openConfirm(item){const n=Number(otpPrice(item));if(!Number.isFinite(n)||n<=0)return setNotice("A valid selling price is not available.");if(balance!==null&&balance<n)return setNotice("Insufficient wallet balance. Please fund your wallet.");setConfirmItem(item);}
 async function purchase(){
  if(!confirmItem||buying)return;
  const amount=Number(otpPrice(confirmItem));if(!Number.isFinite(amount)||amount<=0)return setNotice("Invalid listing price.");
  setBuying(true);setNotice("");
  try{
   const us=server==="server_1";
   const payload={server_key:server,service_type:"sms-otp",request_key:newOtpRequestKey(),platform_key:String(otpId(platform)),service_name:otpName(platform),country_code:us?"US":otpCountryCode(country),country_name:us?"United States":otpCountryName(country),country_id:us?undefined:String(otpCountryId(country)),selling_price_ngn:amount,session_minutes:us?3:10};
   const id=listingId(confirmItem);if(id!=null)payload.pool=String(id);
   const result=await otpOrderAction("purchase",payload);
   if(result.order_id)navigate("/dashboard/otp-orders",{state:{orderId:result.order_id,openChat:true}});
   else setNotice(result.message||"Request received. Check MY NUMBERS for its status.");
   setConfirmItem(null);await loadWallet();
  }catch(e){setNotice(errorText(e));await loadWallet();}finally{setBuying(false);}
 }
 function back(){setNotice("");setPage(1);setSearch("");if(step==="listings"){setStep(server==="server_1"?"platforms":"countries");setConfirmItem(null);}else if(step==="countries"){setStep("platforms");setCountry(null);}else if(step==="platforms"){setStep("server");reset();}}

 return <InnerPage title="SMS OTP" desc="Choose a platform and receive your verification code.">
 <div className="mc-sms-page">
  <div className="mc-sms-top">
   <button className="mc-sms-back" onClick={()=>navigate("/dashboard/otp-orders")}><Smartphone size={17}/> MY NUMBERS</button>
   <div className="mc-sms-wallet"><Wallet size={16}/><span>{balance===null?"Wallet":money(balance)}</span><button onClick={()=>navigate("/dashboard/wallet")}>Add funds</button></div>
  </div>
  {notice&&<div className="mc-sms-notice" role="status">{notice}{notice.toLowerCase().includes("wallet")&&<button onClick={()=>navigate("/dashboard/wallet")}>Fund wallet</button>}</div>}
  {step!=="server"&&<button className="mc-sms-backlink" onClick={back}><ArrowLeft size={17}/> Back</button>}
  {step==="server"&&<section className="mc-sms-panel"><div className="mc-sms-title"><span className="mc-sms-icon"><Globe/></span><div><h3>Choose your server</h3><p>Select where you want your SMS code.</p></div></div><div className="mc-sms-server-grid"><button onClick={()=>chooseServer("server_1")}><span className="mc-sms-server-flag">🇺🇸</span><span className="mc-sms-server-copy"><b>Server 1</b><small>United States only</small></span><ChevronRight/></button><button onClick={()=>chooseServer("server_2")}><span className="mc-sms-server-flag">🌍</span><span className="mc-sms-server-copy"><b>Server 2</b><small>International countries</small></span><ChevronRight/></button></div></section>}
  {step==="platforms"&&<section className="mc-sms-panel"><div className="mc-sms-title"><span className="mc-sms-icon"><Smartphone/></span><div><h3>Select a platform</h3><p>Choose the service you want to verify.</p></div></div><label className="mc-sms-search"><Search/><input value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} placeholder="Search platforms..."/></label><div className="mc-sms-list">{pageServices.map((x,i)=>{const name=otpName(x);const icon=x._icon||"🌐";return <button className="mc-sms-list-row" key={String(otpId(x)||i)} onClick={()=>choosePlatform(x)}><span className="mc-sms-platform-mark">{icon}</span><span className="mc-sms-row-copy"><b>{name}</b><small>VIEW AVAILABLE NUMBERS</small></span><ChevronRight/></button>;})}{!filteredServices.length&&!loading&&<p className="mc-sms-empty">No matching platforms found.</p>}</div><Pagination page={page} total={filteredServices.length} onChange={setPage}/><p className="mc-sms-count">Showing {pageServices.length} of {filteredServices.length} platforms</p></section>}
  {step==="countries"&&<section className="mc-sms-panel"><div className="mc-sms-title"><span className="mc-sms-icon"><Globe/></span><div><h3>Select a country</h3><p>Choose a country for {otpName(platform)}.</p></div></div><label className="mc-sms-search"><Search/><input value={search} onChange={e=>{setSearch(e.target.value);setPage(1);}} placeholder="Search countries..."/></label><div className="mc-sms-list">{pageCountries.map((x,i)=><button className="mc-sms-country-row" key={String(otpCountryId(x)||i)} onClick={()=>chooseCountry(x)}><span className="mc-sms-country-flag">{otpFlag(x)}</span><span className="mc-sms-row-copy"><b>{otpCountryName(x)}</b><small>{otpCountryCode(x)}</small></span><span className="mc-sms-country-price">View prices</span><ChevronRight/></button>)}</div><Pagination page={page} total={filteredCountries.length} onChange={setPage}/></section>}
  {step==="listings"&&<section className="mc-sms-panel"><div className="mc-sms-title mc-sms-listing-heading"><span className="mc-sms-icon"><Smartphone/></span><div><h3>{otpName(platform)}</h3><p>{server==="server_1"?"United States":otpFlag(country)+" "+otpCountryName(country)}</p></div><button className="mc-sms-refresh" onClick={refresh} disabled={loading}><RefreshCw size={16}/></button></div><div className="mc-sms-list">{pagePrices.map((x,i)=>{const price=Number(otpPrice(x));const name=x.name||x.pool_name||x.operator||x.service_name||"Available number";return <article className="mc-sms-price-row" key={String(listingId(x)||i)}><span className="mc-sms-platform-mark">📱</span><span className="mc-sms-row-copy"><b>{name}</b><small>{x.quantity!=null?`${x.quantity} available`:"Live availability"}</small></span><span className="mc-sms-price">{price>0?money(price):"—"}</span><button className="mc-sms-buy" disabled={price<=0||loading||buying} onClick={()=>openConfirm(x)}>Buy</button></article>;})}{!prices.length&&!loading&&<p className="mc-sms-empty">No live listings available. Refresh or choose another service.</p>}</div><Pagination page={page} total={prices.length} onChange={setPage}/></section>}
  {loading&&<div className="mc-sms-loading"><span className="mc-sms-spinner"/> Loading live availability...</div>}
  {confirmItem&&<div className="mc-sms-modal-backdrop"><section className="mc-sms-confirm" role="dialog" aria-modal="true"><span className="mc-sms-confirm-icon"><CheckCircle2/></span><h3>Confirm your purchase</h3><p>{otpName(platform)} · {server==="server_1"?"United States":otpCountryName(country)}</p><div className="mc-sms-confirm-total"><span>Total</span><b>{money(otpPrice(confirmItem))}</b></div>{balance!==null&&<div className="mc-sms-confirm-balance"><span>Wallet balance</span><b>{money(balance)}</b></div>}<button className="mc-sms-confirm-buy" onClick={purchase} disabled={buying}>{buying?"Processing...":"CONFIRM & BUY"}</button><button className="mc-sms-confirm-cancel" onClick={()=>setConfirmItem(null)} disabled={buying}>Cancel</button></section></div>}
 </div></InnerPage>;
}
