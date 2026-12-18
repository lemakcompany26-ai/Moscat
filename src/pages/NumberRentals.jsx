
import React,{useEffect,useMemo,useState} from "react";
import {useNavigate} from "react-router-dom";
import {ArrowLeft,RefreshCw} from "lucide-react";
import InnerPage from "../components/InnerPage";
import {otpCatalog,otpRows,otpName} from "../lib/otpApi";
import {fleexa,getProviderRows} from "../lib/providerApi";
import {otpOrderAction,newOtpRequestKey} from "../lib/otpOrders";

const money=n=>"₦"+Number(n||0).toLocaleString("en-NG");
const months=[1,2,3,4,5,6];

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

 useEffect(()=>{
  let active=true;
  fleexa.usApps().then(data=>{
   if(active)setPlatforms(getProviderRows(data));
  }).catch(e=>{
   if(active)setNotice(e.message||"Fleexa platforms could not be loaded.");
  }).finally(()=>{if(active)setLoading(false);});
  return ()=>{active=false;};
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

  try{
   const catalog=await otpCatalog("server_1","number-rentals",{
    platform_key:name
   });
   const rows=otpRows(catalog.areas);
   setAreas(rows);
   setStep("listings");

   if(!rows.length){
    setNotice("Fleexa did not return available rental areas. Refresh or try another platform.");
   }
  }catch(e){
   setNotice(e.message||"Fleexa rental prices could not be loaded.");
   setStep("listings");
  }finally{
   setLoading(false);
  }
 }

 async function refresh(){
  if(platform){
   const current=platforms.find(p=>otpName(p)===platform);
   if(current)await choosePlatform(current);
  }
 }

 async function purchase(){
  if(!platform||!area||!selectedDuration||buying)return;
  const total=Number(selectedDuration.selling_price_ngn);
  if(!Number.isFinite(total)||total<=0){
   setNotice("The provider has not returned a valid price for this duration.");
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
    area_code:String(area.area_code??area.code??area.id??"US")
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
  <InnerPage
   title="Number Rentals"
   desc="Choose a country, platform and rental duration."
  >
   <div className="mc-otp-page">

    {notice&&<p className="mos-message" role="status">{notice}</p>}

    {step==="country"&&
     <section className="mc-otp-panel">
      <h3>1. SELECT COUNTRY</h3>
      <button type="button" className="mc-live-row chosen"
       onClick={()=>setStep("platform")}>
       <span><b>🇺🇸 United States</b><small>Fleexa Server 1</small></span>
       <strong>Continue →</strong>
      </button>
      <small className="mc-muted">
       United States is the country currently returned by the connected Fleexa SMS 4 rental catalogue.
      </small>
     </section>
    }

    {step==="platform"&&
     <section className="mc-otp-panel">
      <button className="mc-step-back" type="button"
       onClick={()=>setStep("country")}><ArrowLeft size={17}/> Country</button>
      <h3>2. SELECT PLATFORM</h3>
      <input className="mc-platform-search" value={search}
       onChange={e=>setSearch(e.target.value)}
       placeholder="Search WhatsApp, Telegram, TikTok…"/>
      {loading?<p className="mc-muted">Loading live Fleexa platforms…</p>:
       visiblePlatforms.map((p,i)=>
        <button type="button" key={p.id||otpName(p)||i}
         className="mc-live-row"
         onClick={()=>choosePlatform(p)}>
         <b>{otpName(p)}</b><strong>Select →</strong>
        </button>
       )}
      {!loading&&!visiblePlatforms.length&&
       <p className="mc-muted">No platforms were returned by Fleexa.</p>}
     </section>
    }

    {step==="listings"&&
     <>
      <section className="mc-otp-panel">
       <button className="mc-step-back" type="button"
        onClick={()=>setStep("platform")}><ArrowLeft size={17}/> Platforms</button>
       <div className="mc-otp-heading">
        <div><h3>3. LIVE RENTAL LISTINGS</h3>
         <small>🇺🇸 United States · {platform}</small>
        </div>
        <button type="button" onClick={refresh} disabled={loading}>
         <RefreshCw size={16}/> Refresh
        </button>
       </div>

       {loading?<p className="mc-muted">Loading live areas and prices…</p>:
        areas.map((a,i)=>
         <button type="button" key={a.id||a.area_code||i}
          className={`mc-live-row ${area===a?"chosen":""}`}
          onClick={()=>{setArea(a);setDuration(1);}}>
          <span><b>{otpName(a)}</b>
           <small>🇺🇸 United States · Fleexa</small>
          </span>
          <strong>{a.selling_price_ngn!=null?money(a.selling_price_ngn):"Price unavailable"}</strong>
         </button>
        )
       }
       {!loading&&!areas.length&&
        <p className="mc-muted">No rental areas or live prices were returned. Check the provider error above.</p>}
      </section>

      {area&&
       <section className="mc-otp-panel">
        <h3>4. SELECT DURATION</h3>
        <div className="mc-duration-grid">
         {months.map(n=>{
          const row=area.duration_prices?.find(d=>Number(d.months)===n);
          const price=Number(row?.selling_price_ngn);
          const valid=Boolean(row&&Number.isFinite(price)&&price>0);
          return <button type="button" key={n} disabled={!valid}
           className={`mc-duration-choice ${duration===n?"chosen":""}`}
           onClick={()=>setDuration(n)}>
           <b>{n} {n===1?"Month":"Months"}</b>
           <strong>{valid?money(price):"Unavailable"}</strong>
          </button>;
         })}
        </div>
        <small className="mc-muted">
         Prices are returned by Fleexa and include the active MOSCAT Admin Pricing markup.
        </small>
       </section>
      }

      {area&&
       <section className="mc-otp-panel mc-rental-summary">
        <h3>RENTAL SUMMARY</h3>
        <p><span>Country</span><b>🇺🇸 United States</b></p>
        <p><span>Platform</span><b>{platform}</b></p>
        <p><span>Area</span><b>{otpName(area)}</b></p>
        <p><span>Duration</span><b>{duration} month{duration>1?"s":""}</b></p>
        <p><span>Total</span><b>{selectedDuration?money(selectedDuration.selling_price_ngn):"Price unavailable"}</b></p>
        <button className="mos-primary-btn"
         disabled={!selectedDuration||buying}
         onClick={purchase}>
         {buying?"Processing rental…":"Rent number"}
        </button>
       </section>
      }
     </>
    }
   </div>
  </InnerPage>
 );
}
