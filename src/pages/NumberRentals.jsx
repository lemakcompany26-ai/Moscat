import React,{useEffect,useMemo,useState} from "react";
import {useNavigate} from "react-router-dom";
import InnerPage from "../components/InnerPage";
import {otpCatalog,otpRows,otpName,otpPrice} from "../lib/otpApi";
import {fleexa,getProviderRows} from "../lib/providerApi";
import {otpOrderAction,newOtpRequestKey} from "../lib/otpOrders";

const money=n=>"₦"+Number(n||0).toLocaleString("en-NG");
const months=[1,2,3,4,5,6];

export default function NumberRentals(){
 const navigate=useNavigate();
 const [areas,setAreas]=useState([]);
 const [durations,setDurations]=useState([]);
 const [platforms,setPlatforms]=useState([]);
 const [area,setArea]=useState(null);
 const [platform,setPlatform]=useState("");
 const [duration,setDuration]=useState(1);
 const [search,setSearch]=useState("");
 const [loading,setLoading]=useState(true);
 const [buying,setBuying]=useState(false);
 const [notice,setNotice]=useState("");

 useEffect(()=>{
  let active=true;
  Promise.all([
   otpCatalog("server_1","number-rentals"),
   fleexa.usApps()
  ]).then(([catalog,apps])=>{
   if(!active)return;
   const a=otpRows(catalog.areas);
   setAreas(a);
   setDurations(otpRows(catalog.durations));
   setArea(a[0]||null);
   setPlatforms(getProviderRows(apps));
  }).catch(e=>{
   if(active)setNotice(e.message||"Rental catalogue unavailable.");
  }).finally(()=>{if(active)setLoading(false);});
  return ()=>{active=false;};
 },[]);

 const visiblePlatforms=useMemo(()=>platforms.filter(p=>
  otpName(p).toLowerCase().includes(search.toLowerCase())
 ),[platforms,search]);

 const durationRow=n=>durations.find(d=>
  Number(d.months??d.time??d.duration??d.id)===n
 );

 const monthlyPrice=area?Number(
  area.price_ngn??area.monthly_price??area.price??
  area.amount_ngn??area.cost_ngn??0
 ):0;

 const durationAvailable=n=>Boolean(durationRow(n)&&monthlyPrice>0);

 async function purchase(){
  if(!platform||!area||!durationAvailable(duration)||buying)return;
  setBuying(true);
  setNotice("");
  try{
   const result=await otpOrderAction("purchase",{
    server_key:"server_1",
    service_type:"number-rentals",
    request_key:newOtpRequestKey(),
    app_name:platform,
    service_name:platform,
    duration_months:duration,
    area_code:String(area.area_code??area.code??area.id??"US")
   });
   if(result.order_id){
    navigate("/dashboard/otp-orders",{state:{orderId:result.order_id,openChat:true}});
   }else setNotice(result.message||"Rental request submitted.");
  }catch(e){
   setNotice(e.message||"Rental purchase failed.");
  }finally{
   setBuying(false);
  }
 }

 return <InnerPage title="Number Rentals" desc="Rent a supported United States number for your selected platform and duration.">
  <div className="mc-otp-page">
   {notice&&<p className="mos-message" role="status">{notice}</p>}

   <section className="mc-otp-panel">
    <h3>1. SELECT COUNTRY</h3>
    <div className="mc-live-row chosen">
     <span><b>🇺🇸 United States</b><small>Fleexa Server 1</small></span>
     <strong>Available provider country</strong>
    </div>
    <small className="mc-muted">The current rental endpoint returns United States areas. Other countries will appear only when Fleexa supplies them.</small>
   </section>

   <section className="mc-otp-panel">
    <h3>2. SELECT PLATFORM</h3>
    <input className="mc-platform-search" value={search}
     onChange={e=>setSearch(e.target.value)}
     placeholder="Search WhatsApp, Telegram, TikTok..."/>
    {loading?<p className="mc-muted">Loading provider platforms…</p>:
     visiblePlatforms.map((p,i)=><button type="button"
      key={p.id||otpName(p)||i}
      className={`mc-live-row ${platform===otpName(p)?"chosen":""}`}
      onClick={()=>setPlatform(otpName(p))}>
      <b>{otpName(p)}</b><span>{platform===otpName(p)?"Selected ✓":"Select platform"}</span>
     </button>)}
    {!loading&&!visiblePlatforms.length&&<p className="mc-muted">No platforms returned by Fleexa.</p>}
   </section>

   <section className="mc-otp-panel">
    <h3>3. AVAILABLE RENTAL AREAS</h3>
    {areas.map((a,i)=><button type="button"
     key={a.id||a.area_code||i}
     className={`mc-live-row ${area===a?"chosen":""}`}
     onClick={()=>setArea(a)}>
     <span><b>{otpName(a)}</b><small>🇺🇸 United States · Fleexa</small></span>
     <strong>{otpPrice(a)!=null?money(otpPrice(a)):"Price unavailable"}</strong>
    </button>)}
    {!loading&&!areas.length&&<p className="mc-muted">No rental areas currently returned by the provider.</p>}
   </section>

   <section className="mc-otp-panel">
    <h3>4. SELECT DURATION</h3>
    <div className="mc-duration-grid">
     {months.map(n=>{
      const ok=durationAvailable(n);
      return <button type="button" key={n} disabled={!ok}
       className={`mc-duration-choice ${duration===n?"chosen":""}`}
       onClick={()=>setDuration(n)}>
       <b>{n} {n===1?"Month":"Months"}</b>
       <strong>{ok?money(monthlyPrice*n):"Unavailable"}</strong>
      </button>;
     })}
    </div>
    <small className="mc-muted">Only durations returned by Fleexa are selectable. The backend rechecks the current provider price before purchase.</small>
   </section>

   <section className="mc-otp-panel mc-rental-summary">
    <h3>RENTAL SUMMARY</h3>
    <p><span>Country</span><b>🇺🇸 United States</b></p>
    <p><span>Platform</span><b>{platform||"Not selected"}</b></p>
    <p><span>Area</span><b>{area?otpName(area):"Not selected"}</b></p>
    <p><span>Duration</span><b>{duration} month{duration>1?"s":""}</b></p>
    <p><span>Estimated total</span><b>{durationAvailable(duration)?money(monthlyPrice*duration):"Awaiting live price"}</b></p>
    <button className="mos-primary-btn"
     disabled={!platform||!area||!durationAvailable(duration)||buying}
     onClick={purchase}>
     {buying?"Processing rental…":"Rent number"}
    </button>
   </section>
  </div>
 </InnerPage>;
}
