
import React,{useState} from "react";
import { adminSupabase as supabase } from "../lib/adminSupabase";

const options=[
 ["fleexa-sms","Fleexa · SMS OTP"],
 ["smspool-sms","SMSPool · International SMS"],
 ["rentals","Fleexa · Number Rentals"],
 ["email","Fleexa · Email OTP"],
 ["proxies","Fleexa · Proxies"],
 ["bigisub-airtime","Bigisub · Airtime"],
 ["bigisub-data","Bigisub · Data"],
 ["bigisub-electricity","Bigisub · Electricity"],
 ["bigisub-cable","Bigisub · Cable TV"],
 ["bigisub-betting","Bigisub · Betting"],
 ["bigisub-education","Bigisub · Education PINs"]
];

export default function AdminLiveProviderPrices(){
 const [service,setService]=useState("fleexa-sms");
 const [platform,setPlatform]=useState("");
 const [country,setCountry]=useState("");
 const [site,setSite]=useState("");
 const [network,setNetwork]=useState("");
 const [cable,setCable]=useState("dstv");
 const [result,setResult]=useState(null);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");

 async function load(){
  setBusy(true);
  setError("");
  setResult(null);

  try{
   let functionName="moscat-otp-catalog";
   let body={};

   if(service==="fleexa-sms"){
    body={
     server_key:"server_1",
     service_slug:"sms-otp",
     serviceName:platform.trim()
    };
   }else if(service==="smspool-sms"){
    body={
     server_key:"server_2",
     service_slug:"sms-otp",
     country:country.trim(),
     platform:platform.trim()
    };
   }else if(service==="rentals"){
    body={
     server_key:"server_1",
     service_slug:"number-rentals"
    };
   }else if(service==="email"){
    body={
     server_key:"server_1",
     service_slug:"email-otp",
     site:site.trim()
    };
   }else if(service==="proxies"){
    functionName="moscat-provider-catalog";
    body={action:"proxy_plans"};
   }else{
    functionName="moscat-bigisub-bills";

    const kinds={
     "bigisub-airtime":"airtime_networks",
     "bigisub-data":"data_plans",
     "bigisub-electricity":"electricity_providers",
     "bigisub-cable":"cable_plans",
     "bigisub-betting":"betting_billers",
     "bigisub-education":"education_prices"
    };

    body={
     action:"catalog",
     kind:kinds[service]
    };

    if(service==="bigisub-data")
     body.network=Number(network);

    if(service==="bigisub-cable")
     body.cable_name=cable;
   }

   const {data,error}=await supabase.functions.invoke(
    functionName,{body}
   );

   if(error)throw error;
   if(data?.success===false)
    throw Error(data.message||"Provider catalogue failed.");

   setResult(data);

  }catch(e){
   setError(e.message||"Could not load provider prices.");
  }finally{
   setBusy(false);
  }
 }

 return <section className="mos-content-card">
  <h2>Live provider catalogue</h2>
  <p>
   Load current provider catalogue responses before configuring
   your customer selling prices.
  </p>

  <label>
   Provider service
   <select
    value={service}
    onChange={e=>{
     setService(e.target.value);
     setResult(null);
    }}
   >
    {options.map(([value,label])=>
     <option key={value} value={value}>{label}</option>
    )}
   </select>
  </label>

  {["fleexa-sms","smspool-sms"].includes(service)&&
   <label>
    Platform
    <input
     value={platform}
     onChange={e=>setPlatform(e.target.value)}
     placeholder="e.g. WhatsApp"
    />
   </label>
  }

  {service==="smspool-sms"&&
   <label>
    Country
    <input
     value={country}
     onChange={e=>setCountry(e.target.value)}
     placeholder="Provider country ID"
    />
   </label>
  }

  {service==="email"&&
   <label>
    Platform / Domain
    <input
     value={site}
     onChange={e=>setSite(e.target.value)}
     placeholder="e.g. Google"
    />
   </label>
  }

  {service==="bigisub-data"&&
   <label>
    Network ID
    <input
     type="number"
     value={network}
     onChange={e=>setNetwork(e.target.value)}
     placeholder="Select network ID"
    />
   </label>
  }

  {service==="bigisub-cable"&&
   <label>
    Cable provider
    <select value={cable}
     onChange={e=>setCable(e.target.value)}>
     <option value="dstv">DStv</option>
     <option value="gotv">GOtv</option>
     <option value="startimes">StarTimes</option>
     <option value="showmax">Showmax</option>
    </select>
   </label>
  }

  <button
   type="button"
   className="mos-primary-btn"
   disabled={busy}
   onClick={load}
  >
   {busy?"Loading live prices…":"Load live provider prices"}
  </button>

  {error&&<p className="mos-message">{error}</p>}

  {result&&
   <div className="mcpm-live-result">
    <h3>Provider response</h3>
    <p>
     Prices below are the actual catalogue response.
     Check provider cost and selling price fields.
    </p>
    <pre>{JSON.stringify(result,null,2)}</pre>
   </div>
  }
 </section>;
}
