
import React,{useEffect,useMemo,useState} from "react";
import {useNavigate} from "react-router-dom";
import {ArrowLeft,RefreshCw,CheckCircle2,Clock,Smartphone} from "lucide-react";
import InnerPage from "../components/InnerPage";
import {otpCatalog,otpRows,otpName} from "../lib/otpApi";
import {fleexa,getProviderRows} from "../lib/providerApi";
import {otpOrderAction,newOtpRequestKey} from "../lib/otpOrders";
import "./NumberRentals.css";

const money=n=>"₦"+Number(n||0).toLocaleString("en-NG");
const durations=[1,2,3,4,5,6];

export default function NumberRentals(){
 const navigate=useNavigate();
 const [step,setStep]=useState("country");
 const [platforms,setPlatforms]=useState([]);
 const [platform,setPlatform]=useState("");
 const [areas,setAreas]=useState([]);
 const [area,setArea]=useState(null);
 const [duration,setDuration]=useState(1);
 const [search,setSearch]=useState("");
 const [loading,setLoading]=useState(true);
 const [buying,setBuying]=useState(false);
 const [notice,setNotice]=useState("");
 const [wallet,setWallet]=useState(null);

 useEffect(()=>{
  let alive=true;
  fleexa.usApps().then(data=>{
   if(alive)setPlatforms(getProviderRows(data));
  }).catch(e=>{
   if(alive)setNotice(e.message||"Platforms could not be loaded.");
  }).finally(()=>{
   if(alive)setLoading(false);
  });
  return ()=>{alive=false;};
 },[]);

 const visiblePlatforms=useMemo(()=>platforms.filter(p=>
  otpName(p).toLowerCase().includes(search.trim().toLowerCase())
 ),[platforms,search]);

 const selectedDuration=area?.duration_prices?.find(d=>
  Number(d.months??d.time??d.duration)===Number(duration)
 );

 async function choosePlatform(item){
  const name=otpName(item);
  setPlatform(name);
  setArea(null);
  setAreas([]);
  setNotice("");
  setLoading(true);
  setStep("listings");
  try{
   const result=await otpCatalog("server_1","number-rentals");
   const rows=otpRows(result.areas);
   setAreas(rows);
   if(!rows.length){
    setNotice(result.catalog_warnings?.join(" ")||
      "No rental areas are currently available.");
   }
  }catch(e){
   setNotice(e.message||"Live rental prices could not be loaded.");
  }finally{
   setLoading(false);
  }
 }

 async function refresh(){
  if(!platform)return;
  setLoading(true);
  setNotice("");
  try{
   const result=await otpCatalog("server_1","number-rentals");
   setAreas(otpRows(result.areas));
  }catch(e){
   setNotice(e.message||"Could not refresh rental prices.");
  }finally{
   setLoading(false);
  }
 }

 async function purchase(){
  if(!platform||!area||!selectedDuration||buying)return;
  const price=Number(selectedDuration.selling_price_ngn);
  if(!Number.isFinite(price)||price<=0){
   setNotice("A valid price is not available for this duration.");
   return;
  }

  setBuying(true);
  setNotice("");
  try{
   const result=await otpOrderAction("purchase",{
    server_key:"server_1",
    service_type:"number-rentals",
    request_key:newOtpRequestKey(),
    app_name:platform,
    service_name:platform,
    duration_months:Number(duration),
    area_code:String(area.area_code??area.code??area.id??"")
   });

   if(result.order_id){
    navigate("/dashboard/otp-orders",{
     state:{orderId:result.order_id,openChat:true}
    });
   }else{
    setNotice(result.message||"Rental request submitted.");
   }
  }catch(e){
   setNotice(e.message||"Rental purchase failed.");
  }finally{
   setBuying(false);
  }
 }

 return (
  <InnerPage title="Number Rentals"
   desc="Rent a number for your selected platform.">

   <div className="nr-page">
    {notice&&<div className="nr-notice" role="status">{notice}</div>}

    <div className="nr-progress">
     <div className={step==="country"?"active":""}>01 <span>Country</span></div>
     <div className={step==="platform"?"active":""}>02 <span>Platform</span></div>
     <div className={step==="listings"?"active":""}>03 <span>Rental</span></div>
    </div>

    {step==="country"&&(
     <section className="nr-panel">
      <div className="nr-panel-title">
       <span className="nr-icon"><Smartphone size={19}/></span>
       <div><h3>Select country</h3><p>Choose the available rental region.</p></div>
      </div>
      <button className="nr-country" onClick={()=>setStep("platform")}>
       <span className="nr-flag">🇺🇸</span>
       <span><b>United States</b><small>Available rental region</small></span>
       <strong>Continue →</strong>
      </button>
     </section>
    )}

    {step==="platform"&&(
     <section className="nr-panel">
      <button className="nr-back" onClick={()=>setStep("country")}>
       <ArrowLeft size={16}/> Country
      </button>
      <div className="nr-panel-title">
       <span className="nr-icon"><Smartphone size={19}/></span>
       <div><h3>Select platform</h3><p>Choose the service you want to use.</p></div>
      </div>
      <input className="nr-search" value={search}
       onChange={e=>setSearch(e.target.value)}
       placeholder="Search WhatsApp, Telegram, TikTok..."/>
      {loading?<p className="nr-muted">Loading platforms...</p>:
       <div className="nr-platform-list">
        {visiblePlatforms.map((p,i)=>(
         <button key={p.id||otpName(p)||i}
          className="nr-list-row"
          onClick={()=>choosePlatform(p)}>
          <span>{otpName(p)}</span><strong>Select →</strong>
         </button>
        ))}
       </div>
      }
      {!loading&&!visiblePlatforms.length&&
       <p className="nr-muted">No platforms found.</p>}
     </section>
    )}

    {step==="listings"&&(
     <>
      <section className="nr-panel">
       <button className="nr-back" onClick={()=>setStep("platform")}>
        <ArrowLeft size={16}/> Platforms
       </button>
       <div className="nr-heading">
        <div><h3>Available rental areas</h3>
         <p>United States · {platform}</p></div>
        <button className="nr-refresh" onClick={refresh} disabled={loading}>
         <RefreshCw size={15}/> Refresh
        </button>
       </div>

       {loading?<p className="nr-muted">Loading live areas and prices...</p>:
        areas.map((a,i)=>(
         <button key={a.id||a.area_code||i}
          className={"nr-list-row nr-area "+(area===a?"selected":"")}
          onClick={()=>{setArea(a);setDuration(1);}}>
          <span><b>{otpName(a)}</b>
           <small>United States · Rental area</small></span>
          <strong>{a.selling_price_ngn!=null?
           money(a.selling_price_ngn)+" / month":"Price unavailable"}</strong>
         </button>
        ))
       }
       {!loading&&!areas.length&&
        <p className="nr-muted">No rental areas or live prices are available right now.</p>}
      </section>

      {area&&(
       <section className="nr-panel">
        <div className="nr-panel-title">
         <span className="nr-icon"><Clock size={19}/></span>
         <div><h3>Choose duration</h3><p>Select an available rental period.</p></div>
        </div>
        <div className="nr-duration-grid">
         {durations.map(n=>{
          const row=area.duration_prices?.find(d=>
           Number(d.months??d.time??d.duration)===n
          );
          const price=Number(row?.selling_price_ngn);
          const valid=Boolean(row&&Number.isFinite(price)&&price>0);
          return (
           <button key={n} disabled={!valid}
            className={"nr-duration "+(duration===n?"selected":"")}
            onClick={()=>setDuration(n)}>
            <span>{n} {n===1?"Month":"Months"}</span>
            <b>{valid?money(price):"Unavailable"}</b>
            {duration===n&&valid&&<CheckCircle2 size={15}/>}
           </button>
          );
         })}
        </div>
        <p className="nr-muted nr-small">
         Only durations with a live price are available for purchase.
        </p>
       </section>
      )}

      {area&&(
       <section className="nr-panel nr-summary">
        <h3>Rental summary</h3>
        <div><span>Country</span><b>🇺🇸 United States</b></div>
        <div><span>Platform</span><b>{platform}</b></div>
        <div><span>Area</span><b>{otpName(area)}</b></div>
        <div><span>Duration</span><b>{duration} month{duration===1?"":"s"}</b></div>
        <div className="nr-total"><span>Total</span>
         <strong>{selectedDuration?
          money(selectedDuration.selling_price_ngn):"Unavailable"}</strong>
        </div>
        <button className="nr-buy" onClick={purchase}
         disabled={!selectedDuration||buying}>
         {buying?"Processing...":"Rent number"}
        </button>
        <p className="nr-muted nr-small">
         Your wallet is charged only after the server validates the live price.
        </p>
       </section>
      )}
     </>
    )}
   </div>
  </InnerPage>
 );
}
