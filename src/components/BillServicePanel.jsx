import React,{useEffect,useMemo,useState} from "react";
import {supabase} from "../lib/supabase";

const networks=[
 {id:1,name:"MTN"},{id:2,name:"Glo"},{id:3,name:"Airtel"},{id:4,name:"9Mobile"}
];

const titles={
 airtime:"Buy Airtime",
 "data-bundles":"Buy Data",
 electricity:"Pay Electricity",
 "cable-tv":"Cable TV Subscription",
 "betting-funding":"Fund Betting Account",
 "education-pins":"Buy Education PIN"
};

const rowsOf=value=>{
 if(Array.isArray(value))return value;
 for(const key of ["plans","providers","billers","items","data","prices","networks"])
  if(Array.isArray(value?.[key]))return value[key];
 return [];
};

const labelOf=row=>typeof row==="string"?row:
 row?.name||row?.network_name||row?.provider_name||row?.plan_name||
 row?.size||row?.description||row?.title||row?.code||"Available option";

const priceOf=row=>row?.selling_price_ngn??row?.selling_price??
 row?.price_ngn??row?.amount??row?.price??null;

const money=n=>"₦"+Number(n||0).toLocaleString("en-NG");

export default function BillServicePanel({service}){
 const [catalog,setCatalog]=useState([]);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");
 const [result,setResult]=useState(null);
 const [verified,setVerified]=useState(null);
 const [cableName,setCableName]=useState("");
 const [form,setForm]=useState({
  network:"1",phone_number:"",amount:"",plan:"",
  company:"",meter_no:"",meter_type:"prepaid",
  biller_code:"",customer_id:"",
  cable_name:"",smartcard_number:"",education_type:"",
  quantity:"1",email:""
 });

 const set=(key,value)=>setForm(old=>({...old,[key]:value,}));
 const call=async(action,payload={})=>{
  const {data,error}=await supabase.functions.invoke("moscat-bigisub-bills",{
   body:{action,...payload}
  });
  if(error)throw new Error(error.message);
  if(!data?.success)throw new Error(data?.message||"Provider request failed.");
  return data;
 };

 async function loadCatalog(kind,extra={}){
  setBusy(true);
  setNotice("");
  try{
   const response=await call("catalog",{kind,...extra});
   setCatalog(rowsOf(response.data));
  }catch(e){
   setCatalog([]);
   setNotice(e.message||"Could not load provider catalogue.");
  }finally{
   setBusy(false);
  }
 }

 useEffect(()=>{
  setCatalog([]);
  setVerified(null);
  setResult(null);
  if(service==="airtime")loadCatalog("airtime_networks");
  if(service==="data-bundles")loadCatalog("data_plans",{network:1});
  if(service==="electricity")loadCatalog("electricity_providers");
  if(service==="betting-funding")loadCatalog("betting_billers");
  if(service==="education-pins")loadCatalog("education_prices");
 },[service]);

 const plans=useMemo(()=>catalog.filter(p=>
  Number(p.network??p.network_id)===Number(form.network)&&
  p.plan_disabled!==true&&p.disabled!==true
 ),[catalog,form.network]);

 const selectedPlan=useMemo(()=>catalog.find(p=>
  String(p.id??p.plan_id??p.code)===String(form.plan)
 ),[catalog,form.plan]);

 async function loadCablePlans(){
  if(!cableName.trim())return setNotice("Enter the cable provider name first.");
  set("cable_name",cableName.trim());
  await loadCatalog("cable_plans",{cable_name:cableName.trim()});
 }

 async function verifyAccount(){
  setBusy(true);
  setNotice("");
  setVerified(null);
  try{
   let response;
   if(service==="electricity"){
    response=await call("electricity_verify",{
     company:form.company,meter_no:form.meter_no,meter_type:form.meter_type
    });
   }else if(service==="betting-funding"){
    response=await call("betting_validate",{
     biller_code:form.biller_code,customer_id:form.customer_id
    });
   }else if(service==="cable-tv"){
    response=await call("cable_verify",{
     cable_name:form.cable_name,
     smartcard_number:form.smartcard_number
    });
   }else return;
   setVerified(response.data||response.result||response);
   setNotice("Account verified successfully.");
  }catch(e){
   setNotice(e.message||"Verification failed.");
  }finally{
   setBusy(false);
  }
 }

 async function purchase(e){
  e.preventDefault();
  if(!window.confirm("Confirm this payment from your MOSCAT wallet?"))return;
  setBusy(true);
  setNotice("");
  setResult(null);
  try{
   const payload={service,request_id:globalThis.crypto?.randomUUID?.()||`bill-${Date.now()}`};

   if(service==="airtime"){
    Object.assign(payload,{
     network:Number(form.network),
     phone_number:form.phone_number,
     amount:Number(form.amount)
    });
   }

   if(service==="data-bundles"){
    if(!form.plan)throw Error("Select a data plan.");
    Object.assign(payload,{
     network:Number(form.network),
     plan:Number(form.plan),
     phone_number:form.phone_number
    });
   }

   if(service==="electricity"){
    if(!verified)throw Error("Verify the meter before payment.");
    Object.assign(payload,{
     company:form.company,meter_no:form.meter_no,
     meter_type:form.meter_type,phone_number:form.phone_number,
     amount:Number(form.amount)
    });
   }

   if(service==="betting-funding"){
    if(!verified)throw Error("Verify the betting account before payment.");
    Object.assign(payload,{
     biller_code:form.biller_code,
     customer_id:form.customer_id,
     amount:Number(form.amount)
    });
   }

   if(service==="cable-tv"){
    if(!verified)throw Error("Verify the smartcard before payment.");
    Object.assign(payload,{
     cable_name:form.cable_name,
     plan:Number(form.plan),
     smartcard_number:form.smartcard_number,
     phone_number:form.phone_number
    });
   }

   if(service==="education-pins"){
    if(!form.plan)throw Error("Select an education PIN product.");
    Object.assign(payload,{
     education_type:form.education_type||form.plan,
     plan:form.plan,
     quantity:Number(form.quantity),
     email:form.email
    });
   }

   const response=await call("purchase",payload);
   setResult(response);
   setNotice(response.message||"Payment request submitted.");
  }catch(e){
   setNotice(e.message||"Payment could not be completed.");
  }finally{
   setBusy(false);
  }
 }

 const field=(label,key,type="text",props={})=><label className="mos-bill-field">
  {label}
  <input type={type} value={form[key]}
   onChange={e=>{set(key,e.target.value);setVerified(null);}}
   required {...props}/>
 </label>;

 const select=(label,key,list,valueKey,labelKey)=>(
  <label className="mos-bill-field">
   {label}
   <select value={form[key]} onChange={e=>{
    set(key,e.target.value);setVerified(null);
   }} required>
    <option value="">Choose {label.toLowerCase()}</option>
    {list.map((row,i)=><option key={row[valueKey]??i}
     value={row[valueKey]??row.id??row.code??labelOf(row)}>
     {row[labelKey]??labelOf(row)}
    </option>)}
   </select>
  </label>
 );

 return <section className="mos-content-card mos-bill-panel">
  <h2>{titles[service]||"Bill payment"}</h2>
  {busy&&<p className="mos-loading">Loading / processing…</p>}
  {notice&&<p className="mos-message" role="status">{notice}</p>}

  <form className="mos-promo-form" onSubmit={purchase}>
   {(service==="airtime"||service==="data-bundles")&&
    select("Network","network",networks,"id","name")}

   {service==="airtime"&&<>
    {field("Phone number","phone_number","tel",{placeholder:"08012345678",maxLength:11})}
    {field("Amount (₦)","amount","number",{min:25,step:1})}
   </>}

   {service==="data-bundles"&&<>
    {select("Live data plan","plan",plans,"id","size")}
    {field("Phone number","phone_number","tel",{placeholder:"08012345678",maxLength:11})}
    {selectedPlan&&<p className="mos-form-note">
     Provider price: {priceOf(selectedPlan)!=null?money(priceOf(selectedPlan)):"See confirmed checkout price"}
    </p>}
   </>}

   {service==="electricity"&&<>
    {select("Electricity provider","company",catalog,"code","name")}
    {field("Meter number","meter_no","text",{minLength:10,maxLength:15})}
    <label className="mos-bill-field">Meter type
     <select value={form.meter_type} onChange={e=>{set("meter_type",e.target.value);setVerified(null);}}>
      <option value="prepaid">Prepaid</option><option value="postpaid">Postpaid</option>
     </select>
    </label>
    <button type="button" className="mos-secondary-btn"
     disabled={busy||!form.company||!form.meter_no} onClick={verifyAccount}>Verify meter</button>
    {verified&&<p className="mos-form-note">Verified: {verified.customer_name||verified.name||"Customer confirmed"}</p>}
    {field("Phone number","phone_number","tel",{maxLength:11})}
    {field("Amount (₦)","amount","number",{min:500})}
   </>}

   {service==="betting-funding"&&<>
    {select("Betting platform","biller_code",catalog,"code","name")}
    {field("Betting account ID","customer_id")}
    <button type="button" className="mos-secondary-btn"
     disabled={busy||!form.biller_code||!form.customer_id} onClick={verifyAccount}>Verify account</button>
    {verified&&<p className="mos-form-note">Verified: {verified.customer_name||"Customer confirmed"}</p>}
    {field("Amount (₦)","amount","number",{min:1})}
   </>}

   {service==="cable-tv"&&<>
    <label className="mos-bill-field">Cable provider name
     <input value={cableName} onChange={e=>setCableName(e.target.value)}
      placeholder="Enter provider name" required/>
    </label>
    <button type="button" className="mos-secondary-btn"
     disabled={busy||!cableName.trim()} onClick={loadCablePlans}>Load live plans</button>
    {catalog.length>0&&select("Subscription plan","plan",catalog,"id","name")}
    {field("Smartcard / IUC number","smartcard_number")}
    <button type="button" className="mos-secondary-btn"
     disabled={busy||!form.smartcard_number||!form.cable_name} onClick={verifyAccount}>Verify smartcard</button>
    {verified&&<p className="mos-form-note">Verified: {verified.customer_name||"Customer confirmed"}</p>}
    {field("Phone number","phone_number","tel",{maxLength:11})}
   </>}

   {service==="education-pins"&&<>
    {select("Education PIN product","plan",catalog,"id","name")}
    {selectedPlan&&<p className="mos-form-note">
     Listed price: {priceOf(selectedPlan)!=null?money(priceOf(selectedPlan)):"Confirmed at checkout"}
    </p>}
    <label className="mos-bill-field">Quantity
     <input type="number" min="1" max="20" value={form.quantity}
      onChange={e=>set("quantity",e.target.value)} required/>
    </label>
    {field("Email address","email","email")}
   </>}

   <button className="mos-primary-btn" disabled={busy||
    (service==="electricity"&&!verified)||
    (service==="betting-funding"&&!verified)||
    (service==="cable-tv"&&!verified)||
    ((service==="data-bundles"||service==="cable-tv"||service==="education-pins")&&!form.plan)}>
    {busy?"Processing…":"Continue payment"}
   </button>
  </form>

  {result&&<div className="mos-bill-result">
   <b>Transaction status: {result.status||"Submitted"}</b>
   {result.reference&&<p>Reference: {result.reference}</p>}
   {result.provider_reference&&<p>Provider reference: {result.provider_reference}</p>}
   {result.result?.token&&<p>Electricity token: <strong>{result.result.token}</strong></p>}
   {result.result?.units&&<p>Units: {result.result.units}</p>}
   {result.amount!=null&&<p>Wallet debit: {money(result.amount)}</p>}
  </div>}
  <p className="mos-form-note">Do not repeat a payment while its status is processing. The backend performs the final price and wallet checks.</p>
 </section>;
    }
