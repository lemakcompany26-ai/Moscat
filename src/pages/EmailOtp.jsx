
import React,{useMemo,useState} from "react";
import {useNavigate} from "react-router-dom";
import {Mail,Search,RefreshCw,CheckCircle2,ShieldCheck,ArrowRight,Inbox,Loader2,ChevronLeft,ChevronRight} from "lucide-react";
import InnerPage from "../components/InnerPage";
import {otpCatalog,otpRows,otpName} from "../lib/otpApi";
import {otpOrderAction,newOtpRequestKey} from "../lib/otpOrders";
import "./EmailOtp.css";

const PAGE=15;
const platforms=["WhatsApp","TikTok","Telegram","Facebook","Instagram","Google","YouTube","X","Discord","Snapchat","LinkedIn","Reddit","Pinterest","Microsoft","Apple","Amazon","Steam","Netflix","Spotify","Uber","Yahoo","Outlook","Gmail","GitHub","Vercel","Notion","Canva","OpenAI","ChatGPT","PayPal","Binance","Twitter","Twitch","Roblox","LINE","WeChat","Signal","KakaoTalk","Airbnb","Booking.com","Bolt","Grab","Wise","eBay","AliExpress","Dropbox","Zoom","Adobe","Quora","Other"];
const money=v=>"₦"+Number(v||0).toLocaleString("en-NG",{minimumFractionDigits:2,maximumFractionDigits:2});
const name=x=>typeof x==="string"?x:x?.site||x?.name||x?.platform||x?.service||x?.title||otpName(x);
const listing=x=>typeof x==="string"?x:x?.domain||x?.email||x?.email_address||x?.address||x?.name||x?.title||otpName(x);
const price=x=>{const n=Number(x?.selling_price_ngn??x?.selling_price??x?.price_ngn??x?.price??x?.amount);return Number.isFinite(n)&&n>0?n:null};
const errorText=e=>{const m=String(e?.message||"");if(m.includes("429")||m.toLowerCase().includes("too many requests"))return "Service temporarily rate-limited. Please wait and retry. Your wallet has not been charged.";if(m.toLowerCase().includes("insufficient"))return "Insufficient wallet balance. Please fund your wallet.";return m||"Request failed. Please try again.";};

function Pagination({page,total,onChange}){const pages=Math.max(1,Math.ceil(total/PAGE));return pages<=1?null:<div className="mc-email-pagination"><button disabled={page<=1} onClick={()=>onChange(Math.max(1,page-1))}><ChevronLeft size={17}/>Previous</button><span>Page {page} of {pages}<small>{total} items</small></span><button disabled={page>=pages} onClick={()=>onChange(Math.min(pages,page+1))}>Next<ChevronRight size={17}/></button></div>}

export default function EmailOtp(){
 const navigate=useNavigate();
 const [platform,setPlatform]=useState("");
 const [custom,setCustom]=useState("");
 const [search,setSearch]=useState("");
 const [listingSearch,setListingSearch]=useState("");
 const [domains,setDomains]=useState([]);
 const [selected,setSelected]=useState(null);
 const [page,setPage]=useState(1);
 const [listPage,setListPage]=useState(1);
 const [loading,setLoading]=useState(false);
 const [buying,setBuying]=useState(false);
 const [notice,setNotice]=useState("");
 const [bad,setBad]=useState(false);
 const chosen=custom.trim()||platform;
 const notify=(m,b=false)=>{setNotice(m);setBad(b)};
 const visible=useMemo(()=>[...new Set(platforms)].filter(x=>x.toLowerCase().includes(search.trim().toLowerCase())),[search]);
 const filtered=useMemo(()=>domains.filter(x=>!listingSearch||String(listing(x)).toLowerCase().includes(listingSearch.toLowerCase())),[domains,listingSearch]);
 const items=filtered.slice((listPage-1)*PAGE,listPage*PAGE);
 const selectedPrice=selected?price(selected):null;

 function choose(x){setPlatform(x);setCustom("");setDomains([]);setSelected(null);setListPage(1);setListingSearch("");notify("");}
 async function loadListings(){
  const site=chosen.trim();if(!site||loading)return;
  setLoading(true);setDomains([]);setSelected(null);setListPage(1);notify("");
  try{
   const d=await otpCatalog("server_1","email-otp",{site});
   const rows=otpRows(d.domains||d.products||d.items||d.data||d);
   setDomains(rows);
   if(!rows.length)notify("No live email listings are available for this platform right now.");
  }catch(e){notify(errorText(e),true)}finally{setLoading(false)}
 }
 async function buy(){
  if(!selected||buying)return;
  const domain=typeof selected==="string"?selected:selected.domain||selected.email||selected.email_address||selected.address||selected.name;
  const p=price(selected);
  if(!domain||p===null){notify("This listing has no valid email address or selling price. Refresh the listings.",true);return}
  if(!chosen.trim()){notify("Choose a platform first.",true);return}
  setBuying(true);notify("");
  try{
   const result=await otpOrderAction("purchase",{server_key:"server_1",service_type:"email-otp",request_key:newOtpRequestKey(),site:chosen.trim(),platform_key:chosen.trim(),service_name:chosen.trim(),domain});
   if(result.order_id)navigate("/dashboard/otp-orders",{state:{orderId:result.order_id,openChat:true}});
   else notify(result.message||"Order was not confirmed. Check OTP Orders.",true);
  }catch(e){notify(errorText(e),true)}finally{setBuying(false)}
 }

 return <InnerPage title="Email OTP" desc="Choose a platform, reserve an email inbox and receive your verification code.">
 <div className="mc-email-page">
 {notice&&<div className={`mc-email-notice ${bad?"error":""}`} role="status">{notice}</div>}
 <section className="mc-email-panel">
  <div className="mc-email-heading"><h3><Mail size={19}/>CHOOSE YOUR PLATFORM</h3><span>SERVER 1</span></div>
  <label className="mc-email-search"><Search size={17}/><input value={custom} onChange={e=>{setCustom(e.target.value);setPlatform("");setDomains([]);setSelected(null)}} placeholder="Enter platform name..."/></label>
  <label className="mc-email-search"><Search size={17}/><input value={search} onChange={e=>{setSearch(e.target.value);setPage(1)}} placeholder="Search platforms..."/></label>
  <div className="mc-email-platform-grid">{visible.slice((page-1)*PAGE,page*PAGE).map(x=><button type="button" key={x} className={!custom&&platform===x?"chosen":""} onClick={()=>choose(x)}>{x}</button>)}</div>
  {!visible.length&&<div className="mc-email-empty">No platforms match your search.</div>}
  <Pagination page={page} total={visible.length} onChange={setPage}/>
  <button type="button" className="mc-email-primary" disabled={!chosen.trim()||loading} onClick={loadListings}>{loading?"Loading listings...":"Show live email listings"}<ArrowRight size={17}/></button>
 </section>
 <section className="mc-email-panel">
  <div className="mc-email-heading"><h3><Inbox size={19}/>LIVE EMAIL LISTINGS</h3><button type="button" className="mc-email-refresh" onClick={loadListings} disabled={!chosen.trim()||loading}><RefreshCw size={15}/>Refresh</button></div>
  <p className="mc-email-muted">Platform: <b>{chosen||"Not selected"}</b></p>
  {!!domains.length&&<label className="mc-email-search"><Search size={17}/><input value={listingSearch} onChange={e=>{setListingSearch(e.target.value);setListPage(1);setSelected(null)}} placeholder="Search email listings..."/></label>}
  {loading&&<div className="mc-email-loading"><Loader2 size={23}/>Checking live listings and prices...</div>}
  {!loading&&items.map((x,i)=>{const p=price(x),active=selected===x;return <button type="button" key={x.id||x.domain||x.email||i} className={`mc-email-listing ${active?"chosen":""}`} onClick={()=>setSelected(x)}><span className="mc-email-listing-icon"><Mail size={19}/></span><span className="mc-email-listing-main"><b>{listing(x)}</b><small>{x.status||x.availability||"Available listing"}</small></span><span className="mc-email-listing-price"><strong>{p!==null?money(p):"Unavailable"}</strong>{active&&<CheckCircle2 size={18}/>}</span></button>})}
  {!loading&&!domains.length&&<div className="mc-email-empty"><Inbox size={27}/><b>No listings loaded</b><p>Select a platform and load its live email listings.</p></div>}
  {!loading&&domains.length>0&&!filtered.length&&<div className="mc-email-empty">No listings match your search.</div>}
  {!loading&&<Pagination page={listPage} total={filtered.length} onChange={setListPage}/>}
  {!!filtered.length&&<p className="mc-email-count">Showing {items.length} of {filtered.length} listings</p>}
 </section>
 {selected&&<section className="mc-email-panel mc-email-confirm"><h3>CONFIRM EMAIL PURCHASE</h3><p><span>Platform</span><b>{chosen}</b></p><p><span>Email listing</span><b>{listing(selected)}</b></p><p className="mc-email-total"><span>You pay</span><b>{selectedPrice!==null?money(selectedPrice):"Unavailable"}</b></p><button type="button" className="mc-email-primary" disabled={buying||selectedPrice===null} onClick={buy}>{buying?"Reserving inbox...":"Buy now"}<ArrowRight size={18}/></button><small>Your wallet is checked and charged securely by the backend. Successful purchases open your private OTP chat.</small></section>}
 <section className="mc-email-security"><ShieldCheck size={21}/><div><b>Secure email verification</b><p>Your purchased inbox and incoming verification messages appear in OTP Orders. Eligible refunds are processed by the backend.</p></div></section>
 </div>
 </InnerPage>;
}
