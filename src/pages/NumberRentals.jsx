
import React,{useEffect,useMemo,useState} from "react";
import {useNavigate} from "react-router-dom";
import {ArrowLeft,RefreshCw,CheckCircle2,Clock,Smartphone,ShieldCheck} from "lucide-react";
import InnerPage from "../components/InnerPage";
import {otpCatalog,otpRows,otpName,otpCountryName,otpCountryCode,otpFlag,otpCountryId} from "../lib/otpApi";
import {otpOrderAction,newOtpRequestKey} from "../lib/otpOrders";
import "./NumberRentals.css";

const PAGE=15,DURATIONS=[1,2,3,4,5,6];
const money=v=>"₦"+Number(v||0).toLocaleString("en-NG",{minimumFractionDigits:2,maximumFractionDigits:2});
const num=v=>{const n=Number(String(v??"").replace(/,/g,"").replace(/[^0-9.-]/g,""));return Number.isFinite(n)?n:0};
const months=x=>{const v=x?.months??x?.time??x?.duration??x?.id??x?.name??x?.label;return Number(String(v??"").match(/\d+/)?.[0]||0)};
const areaCode=x=>x?.area_code??x?.areaCode??x?.code??x?.id??x?.name??null;
const getPrice=x=>num(x?.selling_price_ngn??x?.selling_price??x?.price_ngn??x?.price??x?.amount);
function Pagination({page,total,onChange}){const pages=Math.max(1,Math.ceil(total/PAGE));return pages<=1?null:<div className="nr-pagination"><button disabled={page<=1} onClick={()=>onChange(Math.max(1,page-1))}>← Previous</button><span>Page <b>{page}</b> of <b>{pages}</b><small>{total} items</small></span><button disabled={page>=pages} onClick={()=>onChange(Math.min(pages,page+1))}>Next →</button></div>}

export default function NumberRentals(){
 const navigate=useNavigate();
 const [server,setServer]=useState("server_1");
 const [step,setStep]=useState("country");
 const [platforms,setPlatforms]=useState([]);
 const [countries,setCountries]=useState([]);
 const [country,setCountry]=useState(null);
 const [platform,setPlatform]=useState("");
 const [areas,setAreas]=useState([]);
 const [area,setArea]=useState(null);
 const [duration,setDuration]=useState(1);
 const [search,setSearch]=useState("");
 const [loading,setLoading]=useState(false);
 const [buying,setBuying]=useState(false);
 const [accepted,setAccepted]=useState(false);
 const [notice,setNotice]=useState("");
 const [page,setPage]=useState(1);
 const [areaPage,setAreaPage]=useState(1);
 const notify=m=>setNotice(m||"");
 const countryLabel=country?otpCountryName(country):"";
 const currentArea=server==="server_2"?country:area;
 const durationRows=Array.isArray(currentArea?.duration_prices)?currentArea.duration_prices:[];
 const selectedDuration=durationRows.find(x=>months(x)===Number(duration));
 const visiblePlatforms=useMemo(()=>platforms.filter(x=>otpName(x).toLowerCase().includes(search.trim().toLowerCase())),[platforms,search]);
 const visibleCountries=useMemo(()=>countries.filter(x=>otpCountryName(x).toLowerCase().includes(search.trim().toLowerCase())),[countries,search]);
 const visibleAreas=useMemo(()=>areas.filter(x=>otpName(x).toLowerCase().includes(search.trim().toLowerCase())),[areas,search]);
 const rows=server==="server_2"?visibleCountries:step==="country"?visibleCountries:step==="platform"?visiblePlatforms:visibleAreas;
 const pageRows=rows.slice((page-1)*PAGE,page*PAGE);

 async function loadServer1(){
  setLoading(true);notify("");
  try{
   const d=await otpCatalog("server_1","number-rentals");
   const a=otpRows(d.apps||d.services||d.platforms);
   setPlatforms(a);
   if(!a.length)notify(d.catalog_warnings?.join(" ")||"No Server 1 rental platforms are currently available.");
  }catch(e){notify(e.message||"Could not load Server 1 platforms.")}finally{setLoading(false)}
 }
 async function loadServer2(){
  setLoading(true);notify("");setCountries([]);setCountry(null);setArea(null);setAreas([]);
  try{
   const d=await otpCatalog("server_2","number-rentals");
   const a=otpRows(d.countries||d.areas);
   setCountries(a);
   if(!a.length)notify(d.message||"No Server 2 rental countries are currently available.");
   if(d.fx_rate_configured===false)notify("The Server 2 exchange rate is not configured. Contact support.");
  }catch(e){notify(e.message||"Could not load Server 2 rental countries.")}finally{setLoading(false)}
 }
 useEffect(()=>{if(server==="server_1")loadServer1();else loadServer2()},[server]);

 async function loadAreas(app=platform){
  if(!app)return;
  setLoading(true);notify("");setAreas([]);setArea(null);setAccepted(false);setPage(1);
  try{
   const d=await otpCatalog("server_1","number-rentals",{app_name:app});
   const a=otpRows(d.areas);
   setAreas(a);
   if(!a.length)notify(d.catalog_warnings?.join(" ")||"No rental areas or prices are currently available.");
  }catch(e){notify(e.message||"Could not load live rental areas.")}finally{setLoading(false)}
 }
 function selectCountry(x){
  setCountry(x);setArea(x);setDuration(1);setAccepted(false);setSearch("");setPage(1);setStep("listings");notify("");
 }
 async function selectPlatform(x){
  const n=otpName(x);if(!n||n==="Service")return notify("Invalid platform.");
  setPlatform(n);setSearch("");setStep("listings");setDuration(1);setAccepted(false);
  await loadAreas(n);
 }
 async function refresh(){
  if(loading)return;
  if(server==="server_2")await loadServer2();
  else if(step==="listings")await loadAreas(platform);
  else await loadServer1();
 }
 async function purchase(){
  if(buying||!currentArea||!selectedDuration)return;
  if(!accepted)return notify("Please read and accept the rental terms before continuing.");
  const p=getPrice(selectedDuration);
  if(p<=0)return notify("No valid selling price is available. Refresh the listings.");
  setBuying(true);notify("");
  try{
   const payload=server==="server_2"?{
    server_key:"server_2",service_type:"number-rentals",request_key:newOtpRequestKey(),
    country_id:otpCountryId(country),country_code:otpCountryCode(country),
    country_name:countryLabel,duration_months:Number(duration),terms_accepted:true
   }:{
    server_key:"server_1",service_type:"number-rentals",request_key:newOtpRequestKey(),
    app_name:platform,service_name:platform,duration_months:Number(duration),
    area_code:String(areaCode(area)),terms_accepted:true
   };
   if(server==="server_1"&&(payload.area_code==="null"||payload.area_code==="undefined"||!payload.area_code))throw new Error("The selected area has no valid provider code.");
   if(server==="server_2"&&(payload.country_id===null||payload.country_id===undefined||payload.country_id===""))throw new Error("The selected country has no valid provider rental ID.");
   const result=await otpOrderAction("purchase",payload);
   if(result.order_id)navigate("/dashboard/otp-orders",{state:{orderId:result.order_id,openChat:true}});
   else notify(result.message||"Order not confirmed. Check OTP Orders.");
  }catch(e){notify(e.message||"Rental purchase failed. Refresh and try again.")}finally{setBuying(false)}
 }
 const resetServer=s=>{setServer(s);setStep("country");setSearch("");setPage(1);setCountry(null);setArea(null);setPlatform("");setAreas([]);setAccepted(false);setNotice("")};
 const back=()=>{setNotice("");setAccepted(false);setArea(null);if(server==="server_2")setStep("country");else if(step==="listings")setStep("platform");else setStep("country")};

 return <InnerPage title="Number Rentals" desc="Choose a rental server, country and available duration.">
 <div className="nr-page">
 {notice&&<div className="nr-notice" role="status">{notice}</div>}
 <div className="nr-panel">
  <div className="nr-heading"><div><h3>Choose rental server</h3><p>Select your preferred provider region.</p></div></div>
  <div className="nr-duration-grid">
   <button className={`nr-duration ${server==="server_1"?"selected":""}`} onClick={()=>resetServer("server_1")}><b>SERVER 1</b><span>United States</span></button>
   <button className={`nr-duration ${server==="server_2"?"selected":""}`} onClick={()=>resetServer("server_2")}><b>SERVER 2</b><span>Supported countries</span></button>
  </div>
 </div>

 {server==="server_1"&&step==="country"&&<section className="nr-panel">
  <div className="nr-panel-title"><span className="nr-icon"><Smartphone size={19}/></span><div><h3>Select country</h3><p>Server 1 supports United States rentals.</p></div></div>
  <button className="nr-country" onClick={()=>setStep("platform")}><span className="nr-flag">🇺🇸</span><span><b>United States</b><small>Server 1 rental region</small></span><strong>Continue →</strong></button>
 </section>}

 {server==="server_1"&&step==="platform"&&<section className="nr-panel">
  <button className="nr-back" onClick={back}><ArrowLeft size={16}/>Country</button>
  <div className="nr-panel-title"><span className="nr-icon"><Smartphone size={19}/></span><div><h3>Select platform</h3><p>Choose a live supported rental service.</p></div></div>
  <input className="nr-search" value={search} onChange={e=>{setSearch(e.target.value);setPage(1)}} placeholder="Search platforms..."/>
  {loading?<p className="nr-muted">Loading platforms...</p>:pageRows.map((x,i)=><button className="nr-list-row" key={x.id||otpName(x)||i} onClick={()=>selectPlatform(x)}><span>{otpName(x)}</span><strong>Select →</strong></button>)}
  {!loading&&!rows.length&&<p className="nr-muted">No platforms found.</p>}
  <Pagination page={page} total={rows.length} onChange={setPage}/>
 </section>}

 {(server==="server_2"||step==="country")&&server==="server_2"&&<section className="nr-panel">
  <div className="nr-panel-title"><span className="nr-icon"><Smartphone size={19}/></span><div><h3>Select rental country</h3><p>Countries and prices are supplied by the live provider.</p></div></div>
  <input className="nr-search" value={search} onChange={e=>{setSearch(e.target.value);setPage(1)}} placeholder="Search countries..."/>
  {loading?<p className="nr-muted">Loading supported countries and prices...</p>:pageRows.map((x,i)=>{const id=otpCountryId(x);return <button className="nr-list-row nr-area" key={id??i} onClick={()=>selectCountry(x)}><span><b>{otpFlag(x)} {otpCountryName(x)}</b><small>Provider-supported rental country</small></span><strong>Choose →</strong></button>})}
  {!loading&&!rows.length&&<p className="nr-muted">No rental countries found.</p>}
  <Pagination page={page} total={rows.length} onChange={setPage}/>
 </section>}

 {server==="server_1"&&step==="listings"&&<section className="nr-panel">
  <button className="nr-back" onClick={back}><ArrowLeft size={16}/>Platforms</button>
  <div className="nr-heading"><div><h3>Available rental areas</h3><p>🇺🇸 United States · {platform}</p></div><button className="nr-refresh" onClick={refresh} disabled={loading}><RefreshCw size={15}/>Refresh</button></div>
  <input className="nr-search" value={search} onChange={e=>{setSearch(e.target.value);setPage(1)}} placeholder="Search rental areas..."/>
  {loading?<p className="nr-muted">Loading live areas and prices...</p>:pageRows.map((x,i)=>{const p=getPrice(x),dp=Array.isArray(x.duration_prices)?x.duration_prices:[],has=dp.some(y=>getPrice(y)>0);return <button className={`nr-list-row nr-area ${area===x?"selected":""}`} key={x.id||x.area_code||i} disabled={p<=0&&!has} onClick={()=>{setArea(x);setDuration(1);setAccepted(false);notify("")}}><span><b>{otpName(x)}</b><small>United States · {platform}</small></span><strong>{p>0?money(p)+" / month":has?"View duration prices":"Unavailable"}</strong></button>})}
  {!loading&&!rows.length&&<p className="nr-muted">No rental areas available.</p>}
  <Pagination page={page} total={rows.length} onChange={setPage}/>
 </section>}

 {currentArea&&step==="listings"&&<section className="nr-panel">
  <div className="nr-panel-title"><span className="nr-icon"><Clock size={19}/></span><div><h3>Choose rental duration</h3><p>{server==="server_2"?`${otpFlag(country)} ${countryLabel}`:`🇺🇸 United States · ${platform}`}</p></div></div>
  <div className="nr-duration-grid">{DURATIONS.map(m=>{const row=durationRows.find(x=>months(x)===m),p=getPrice(row),valid=!!row&&p>0&&row.available!==false;return <button type="button" key={m} disabled={!valid} className={`nr-duration ${duration===m?"selected":""}`} onClick={()=>{setDuration(m);setAccepted(false)}}><span>{m} {m===1?"Month":"Months"}</span><b>{valid?money(p):"Unavailable"}</b>{duration===m&&valid&&<CheckCircle2 size={15}/>}</button>})}</div>
  <p className="nr-muted nr-small">Only durations with a valid provider price and available stock can be purchased.</p>
  <div className="nr-summary"><h3>Rental summary</h3><div><span>Server</span><b>{server==="server_1"?"Server 1":"Server 2"}</b></div><div><span>Country</span><b>{server==="server_1"?"🇺🇸 United States":`${otpFlag(country)} ${countryLabel}`}</b></div>{server==="server_1"&&<div><span>Platform</span><b>{platform}</b></div>}<div><span>Duration</span><b>{duration} month{duration===1?"":"s"}</b></div><div className="nr-total"><span>Total</span><strong>{selectedDuration&&getPrice(selectedDuration)>0?money(getPrice(selectedDuration)):"Unavailable"}</strong></div></div>
  <label className="nr-terms"><input type="checkbox" checked={accepted} onChange={e=>setAccepted(e.target.checked)}/><span>I have read and accept the rental terms. I understand that rental availability, duration and refund eligibility are subject to provider confirmation.</span></label>
  <button type="button" className="nr-buy" onClick={purchase} disabled={!selectedDuration||getPrice(selectedDuration)<=0||buying||!accepted}>{buying?"Processing...":"Accept terms & rent number"}</button>
  <p className="nr-muted nr-small"><ShieldCheck size={15}/> Your wallet is charged only through the secure backend after provider validation.</p>
 </section>}
 </div>
 </InnerPage>;
}
