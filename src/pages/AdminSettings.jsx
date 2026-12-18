
import React,{useState} from "react";
import InnerPage from "../components/InnerPage";
import {supabase} from "../lib/supabase";

export default function AdminSettings(){
 const [busy,setBusy]=useState(false);
 const [data,setData]=useState(null);
 const [message,setMessage]=useState("");

 async function test(){
  setBusy(true);
  setMessage("");
  setData(null);
  try{
   const r=await supabase.functions.invoke(
    "moscat-provider-health",
    {body:{providers:["bigisub","paystack","fleexa"]}}
   );
   if(r.error)throw r.error;
   if(!r.data)throw Error("No response from provider health endpoint.");
   setData(r.data.providers||r.data.results||r.data);
   setMessage("Provider check completed.");
  }catch(e){
   setMessage(e.message||"Provider test failed. Confirm admin access.");
  }finally{
   setBusy(false);
  }
 }

 const rows=Array.isArray(data)
  ?data
  :data&&typeof data==="object"
   ?Object.entries(data).map(([provider,v])=>({provider,...v}))
   :[];

 return (
  <InnerPage
   title="Platform Settings"
   desc="Review MOSCAT integrations and backend health."
  >
   <section className="mos-content-card">
    <h2>Provider connections</h2>
    <p>
     Run a read-only live check for Bigisub, Paystack and Fleexa.
     Secret values are never displayed.
    </p>

    <button onClick={test} disabled={busy}>
     {busy?"Testing…":"Test provider connections"}
    </button>

    {message&&<p role="status">{message}</p>}

    {rows.map((r,i)=>{
     const ok=r.connected===true||
      r.ok===true||
      r.status==="connected";

     return (
      <div className="provider-result" key={r.provider||i}>
       <b>{r.provider||r.name||"Provider"}</b>
       <span>{r.message||"Connection result"}</span>
       <strong style={{color:ok?"#22c55e":"#f59e0b"}}>
        {ok?"CONNECTED":"CHECK"}
       </strong>
      </div>
     );
    })}
   </section>

   <section className="mos-content-card">
    <h2>Email OTP configuration</h2>
    <p>
     Supabase Authentication email templates must include
     {" {{ .Token }} "}for six-digit codes.
    </p>
   </section>
  </InnerPage>
 );
}
