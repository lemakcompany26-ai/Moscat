
import React,{useEffect,useMemo,useState} from "react";
import {supabase} from "../lib/supabase";
import {
 Check,ChevronRight,Copy,ShieldCheck,X,Smartphone,Wifi,
 Lightbulb,Tv,Ticket,AlertCircle,Receipt
} from "lucide-react";
import "./BillServicePanel.css";

const networks=[
 {id:1,name:"MTN",color:"#FFCC00",ink:"#241d00",mark:"M"},
 {id:2,name:"Glo",color:"#00A859",ink:"#fff",mark:"G"},
 {id:3,name:"Airtel",color:"#ED1C24",ink:"#fff",mark:"A"},
 {id:4,name:"9mobile",color:"#006B54",ink:"#fff",mark:"9"}
];

const cables=[
 {name:"GOtv",color:"#68B82E",mark:"GO"},
 {name:"StarTimes",color:"#F37021",mark:"ST"},
 {name:"DStv",color:"#0077C8",mark:"D"},
 {name:"Showmax",color:"#FF2E63",mark:"S"}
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
 row?.name||row?.network_name||row?.provider_name||
 row?.plan_name||row?.size||row?.description||row?.title||
 row?.code||"Available option";

const sellingPrice=row=>row?.selling_price_ngn??null;
const money=n=>"₦"+Number(n||0).toLocaleString("en-NG",{minimumFractionDigits:2,maximumFractionDigits:2});
const phoneClean=value=>String(value||"").replace(/\D/g,"");
const validPhone=value=>/^(070|080|081|090|091)\d{8}$/.test(phoneClean(value));
const makeRequestId=()=>globalThis.crypto?.randomUUID?.()||`moscat-${Date.now()}-${Math.random().toString(36).slice(2)}`;

export default function BillServicePanel({service}){
 const [catalog,setCatalog]=useState([]);
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");
 const [noticeType,setNoticeType]=useState("info");
 const [result,setResult]=useState(null);
 const [verified,setVerified]=useState(null);
 const [cableName,setCableName]=useState("");
 const [mode,setMode]=useState("now");
 const [entryMode,setEntryMode]=useState("single");
 const [copied,setCopied]=useState(false);
 const [form,setForm]=useState({
  network:"1",phone_number:"",amount:"",plan:"",
  company:"",meter_no:"",meter_type:"prepaid",
  biller_code:"",customer_id:"",
  cable_name:"",smartcard_number:"",
  education_type:"",quantity:"1",email:""
 });

 const set=(key,value)=>setForm(old=>({...old,[key]:value}));

 const notify=(message,type="info")=>{
  setNotice(message);
  setNoticeType(type);
 };

 const call=async(action,payload={})=>{
  const {data,error}=await supabase.functions.invoke("moscat-bigisub-bills",{
   body:{action,...payload}
  });
  if(error)throw new Error(error.message);
  if(!data?.success)throw new Error(data?.message||"The service request could not be completed.");
  return data;
 };

 async function loadCatalog(kind,extra={}){
  setBusy(true);
  notify("");
  try{
   const response=await call("catalog",{kind,...extra});
   setCatalog(rowsOf(response.data));
  }catch(e){
   setCatalog([]);
   notify(e.message||"Could not load the live catalogue.","error");
  }finally{
   setBusy(false);
  }
 }

 useEffect(()=>{
  setCatalog([]);
  setVerified(null);
  setResult(null);
  set("plan","");
  notify("");
  if(service==="airtime")loadCatalog("airtime_networks");
  if(service==="data-bundles")loadCatalog("data_plans",{network:1});
  if(service==="electricity")loadCatalog("electricity_providers");
  if(service==="betting-funding")loadCatalog("betting_billers");
  if(service==="education-pins")loadCatalog("education_prices");
 },[service]);

 useEffect(()=>{
  if(service==="data-bundles"&&form.network)
   loadCatalog("data_plans",{network:Number(form.network)});
 },[form.network,service]);

 const plans=useMemo(()=>catalog.filter(p=>
  (p.network==null&&p.network_id==null)||
  Number(p.network??p.network_id)===Number(form.network)
 ).filter(p=>p.plan_disabled!==true&&p.disabled!==true),[catalog,form.network]);

 const selectedPlan=useMemo(()=>catalog.find(p=>
  String(p.id??p.plan_id??p.code)===String(form.plan)
 ),[catalog,form.plan]);

 const planPrice=sellingPrice(selectedPlan);
 const estimatedPrice=service==="airtime"?Number(form.amount||0):
  service==="data-bundles"||service==="cable-tv"?planPrice:
  service==="education-pins"&&planPrice!=null?Number(planPrice)*Number(form.quantity||1):
  Number(form.amount||0);

 const phoneValid=validPhone(form.phone_number);
 const amountValid=Number(form.amount)>=(service==="betting-funding"?100:service==="electricity"?500:25);

 async function loadCablePlans(name=cableName){
  const provider=String(name||"").trim();
  if(!provider)return notify("Choose a cable provider first.","error");
  set("cable_name",provider);
  set("plan","");
  setVerified(null);
  setBusy(true);
  try{
   const response=await call("catalog",{kind:"cable_plans",cable_name:provider});
   setCatalog(rowsOf(response.data));
   notify("");
  }catch(e){
   setCatalog([]);
   notify(e.message||"Could not load cable plans.","error");
  }finally{
   setBusy(false);
  }
 }

 async function verifyAccount(){
  setBusy(true);
  setNotice("");
  setVerified(null);
  try{
   let response;
   if(service==="electricity"){
    response=await call("electricity_verify",{
     company:form.company,
     meter_no:form.meter_no,
     meter_type:form.meter_type
    });
   }else if(service==="betting-funding"){
    response=await call("betting_validate",{
     biller_code:form.biller_code,
     customer_id:form.customer_id
    });
   }else if(service==="cable-tv"){
    response=await call("cable_verify",{
     cable_name:form.cable_name,
     smartcard_number:form.smartcard_number
    });
   }else return;

   setVerified(response.data||response.result||response);
   notify("Account verified successfully. Check the details before paying.","success");
  }catch(e){
   notify(e.message||"Verification failed.","error");
  }finally{
   setBusy(false);
  }
 }

 async function purchase(e){
  e.preventDefault();
  if(mode==="voucher")return notify("Gift Voucher is not enabled by the current bills backend. Switch to Buy Now.","error");
  if(entryMode==="bulk")return notify("Bulk purchase is not enabled by the current backend. Switch to Single to continue safely.","error");

  if(service==="airtime"&&!phoneValid)return notify("Enter a valid 11-digit Nigerian phone number.","error");
  if(service==="data-bundles"&&(!phoneValid||!form.plan))return notify("Choose a data plan and enter a valid phone number.","error");
  if(service==="electricity"&&!verified)return notify("Verify the meter before payment.","error");
  if(service==="betting-funding"&&!verified)return notify("Verify the betting account before payment.","error");
  if(service==="cable-tv"&&!verified)return notify("Verify the smartcard before payment.","error");
  if(service==="education-pins"&&!form.plan)return notify("Select an education PIN product.","error");

  if(service==="airtime"&&Number(form.amount)<25)return notify("Enter an airtime amount of at least ₦25.","error");
  if(service==="electricity"&&Number(form.amount)<500)return notify("Enter an electricity amount of at least ₦500.","error");
  if(service==="betting-funding"&&(Number(form.amount)<100||Number(form.amount)>1000000))return notify("Betting funding must be between ₦100 and ₦1,000,000.","error");

  if(!window.confirm("Confirm this payment from your MOSCAT wallet?"))return;

  setBusy(true);
  setNotice("");
  setResult(null);

  try{
   const payload={
    service,
    request_id:makeRequestId()
   };

   if(service==="airtime"){
    Object.assign(payload,{
     network:Number(form.network),
     phone_number:phoneClean(form.phone_number),
     amount:Number(form.amount)
    });
   }

   if(service==="data-bundles"){
    Object.assign(payload,{
     network:Number(form.network),
     plan:Number(form.plan),
     phone_number:phoneClean(form.phone_number)
    });
   }

   if(service==="electricity"){
    Object.assign(payload,{
     company:form.company,
     meter_no:form.meter_no,
     meter_type:form.meter_type,
     phone_number:phoneClean(form.phone_number),
     amount:Number(form.amount)
    });
   }

   if(service==="betting-funding"){
    Object.assign(payload,{
     biller_code:form.biller_code,
     customer_id:form.customer_id,
     amount:Number(form.amount)
    });
   }

   if(service==="cable-tv"){
    Object.assign(payload,{
     cable_name:form.cable_name,
     plan:Number(form.plan),
     smartcard_number:form.smartcard_number,
     phone_number:phoneClean(form.phone_number)
    });
   }

   if(service==="education-pins"){
    Object.assign(payload,{
     education_type:form.education_type||form.plan,
     plan:form.plan,
     quantity:Number(form.quantity),
     email:form.email
    });
   }

   const response=await call("purchase",payload);
   setResult(response);
   notify(response.message||"Payment request submitted.","success");
  }catch(e){
   notify(e.message||"Payment could not be completed.","error");
  }finally{
   setBusy(false);
  }
 }

 const field=(label,key,type="text",props={})=><label className="mb-field">
  <span>{label}</span>
  <input type={type} value={form[key]}
   onChange={e=>{set(key,e.target.value);setVerified(null);}}
   required {...props}/>
 </label>;

 const selectField=(label,key,list,valueKey,labelKey)=><label className="mb-field">
  <span>{label}</span>
  <select value={form[key]} onChange={e=>{set(key,e.target.value);setVerified(null);}} required>
   <option value="">Choose {label.toLowerCase()}</option>
   {list.map((row,i)=>{
    const value=typeof row==="string"?row:(row[valueKey]??row.id??row.code??labelOf(row));
    const text=typeof row==="string"?row:(row[labelKey]??labelOf(row));
    return <option key={String(value)+i} value={value}>{text}</option>;
   })}
  </select>
 </label>;

 const HeadingIcon=service==="airtime"?Smartphone:
  service==="data-bundles"?Wifi:
  service==="electricity"?Lightbulb:
  service==="cable-tv"?Tv:Ticket;

 const chosenNetwork=networks.find(n=>String(n.id)===String(form.network))||networks[0];
 const chosenCable=cables.find(c=>c.name===form.cable_name);

 async function copyReference(){
  const ref=result?.reference||result?.transaction_id;
  if(!ref)return;
  try{
   await navigator.clipboard.writeText(String(ref));
   setCopied(true);
   setTimeout(()=>setCopied(false),1600);
  }catch{}
 }

 return <section className="mb-wrap">
  <div className="mb-intro">
   <div className="mb-intro-icon"><HeadingIcon size={22}/></div>
   <div><span>MOSCAT BILLS</span><h2>{titles[service]||"Bill payment"}</h2><p>Secure wallet checkout with live catalogue options.</p></div>
  </div>

  <div className="mb-mode">
   <button type="button" className={mode==="now"?"active":""} onClick={()=>setMode("now")}>Buy Now</button>
   <button type="button" className={mode==="voucher"?"active":""} onClick={()=>setMode("voucher")}>Gift Voucher</button>
  </div>

  {mode==="voucher"&&<div className="mb-notice info"><AlertCircle size={17}/> Gift Voucher is not yet connected to the active bills endpoint. Switch to Buy Now to make a wallet purchase.</div>}

  {(service==="airtime"||service==="data-bundles")&&<>
   <div className="mb-step-title"><span>01</span><div><b>Select mobile network</b><small>Choose the network for this purchase</small></div></div>
   <div className="mb-provider-grid">
    {networks.map(n=><button type="button" key={n.id}
     className={"mb-provider "+(String(form.network)===String(n.id)?"selected":"")}
     style={{"--brand":n.color,"--ink":n.ink}}
     onClick={()=>{set("network",String(n.id));set("plan","");setVerified(null);}}>
     <span className="mb-provider-mark">{n.mark}</span><b>{n.name}</b>
     {String(form.network)===String(n.id)&&<Check size={17}/>}
    </button>)}
   </div>
  </>}

  {service==="cable-tv"&&<>
   <div className="mb-step-title"><span>01</span><div><b>Select TV provider</b><small>Choose your subscription provider</small></div></div>
   <div className="mb-provider-grid mb-cable-grid">
    {cables.map(c=><button type="button" key={c.name}
     className={"mb-provider "+(form.cable_name===c.name?"selected":"")}
     style={{"--brand":c.color,"--ink":"#fff"}}
     onClick={()=>{setCableName(c.name);set("cable_name",c.name);set("plan","");setVerified(null);loadCablePlans(c.name);}}>
     <span className="mb-provider-mark">{c.mark}</span><b>{c.name}</b>
     {form.cable_name===c.name&&<Check size={17}/>}
    </button>)}
   </div>
  </>}

  {service==="electricity"&&<>
   <div className="mb-step-title"><span>01</span><div><b>Choose distribution company</b><small>Select the DISCO for your meter</small></div></div>
   {selectField("Distribution company","company",catalog,"code","name")}
  </>}

  {service==="betting-funding"&&<>
   <div className="mb-step-title"><span>01</span><div><b>Select betting platform</b><small>Choose the account provider</small></div></div>
   {selectField("Betting platform","biller_code",catalog,"code","name")}
  </>}

  {service==="education-pins"&&<>
   <div className="mb-step-title"><span>01</span><div><b>Select education product</b><small>Available products from the live catalogue</small></div></div>
   {selectField("Education PIN product","plan",catalog,"id","name")}
  </>}

  {service==="data-bundles"&&<>
   <div className="mb-step-title"><span>02</span><div><b>Choose a data plan</b><small>Final customer price is displayed when supplied by the catalogue</small></div></div>
   {busy&&!catalog.length&&<div className="mb-skeleton"><i/><i/><i/></div>}
   <div className="mb-plan-grid">
    {plans.map((p,i)=>{
     const id=String(p.id??p.plan_id??p.code??i);
     const price=sellingPrice(p);
     return <button type="button" key={id} className={"mb-plan "+(String(form.plan)===id?"selected":"")} onClick={()=>set("plan",id)}>
      <span>{p.plan_type||p.type||"DATA PLAN"}</span>
      <b>{p.size||p.plan_name||p.name||labelOf(p)}</b>
      <small>{p.validity||p.duration||p.days||""}</small>
      <strong>{price!=null?money(price):"Price confirmed at checkout"}</strong>
     </button>;
    })}
   </div>
   {!busy&&!plans.length&&<div className="mb-empty">No plans are currently available for this network.</div>}
  </>}

  {service==="cable-tv"&&catalog.length>0&&<>
   <div className="mb-step-title"><span>02</span><div><b>Choose subscription package</b><small>Available packages for {form.cable_name}</small></div></div>
   <div className="mb-plan-grid">
    {catalog.map((p,i)=>{
     const id=String(p.id??p.plan_id??p.code??i);
     const price=sellingPrice(p);
     return <button type="button" key={id} className={"mb-plan "+(String(form.plan)===id?"selected":"")} onClick={()=>set("plan",id)}>
      <span>SUBSCRIPTION</span><b>{labelOf(p)}</b>
      <strong>{price!=null?money(price):"Price confirmed at checkout"}</strong>
     </button>;
    })}
   </div>
  </>}

  {busy&&!catalog.length&&<div className="mb-skeleton"><i/><i/><i/></div>}

  <form className="mb-form" onSubmit={purchase}>
   <div className="mb-step-title"><span>{service==="data-bundles"||service==="cable-tv"?"03":"02"}</span>
    <div><b>{service==="electricity"?"Meter details":service==="betting-funding"?"Account details":service==="cable-tv"?"Smartcard details":service==="education-pins"?"Delivery details":"Recipient details"}</b><small>Enter accurate recipient information</small></div>
   </div>

   {(service==="airtime"||service==="data-bundles")&&<>
    <div className="mb-toggle">
     <button type="button" className={entryMode==="single"?"active":""} onClick={()=>setEntryMode("single")}>Single</button>
     <button type="button" className={entryMode==="bulk"?"active":""} onClick={()=>setEntryMode("bulk")}>Bulk</button>
    </div>
    {entryMode==="single"?field("Phone number","phone_number","tel",{inputMode:"numeric",maxLength:11,placeholder:"08012345678"}):
     <div className="mb-notice info"><AlertCircle size={17}/> Bulk checkout is not enabled by the current backend. Switch to Single to continue.</div>}
    {service==="airtime"&&<>
     <div className="mb-step-title"><span>03</span><div><b>Recharge amount</b><small>Select an amount or enter a custom value</small></div></div>
     <div className="mb-chips">{[100,200,500,1000,2000].map(n=><button type="button" key={n} className={Number(form.amount)===n?"active":""} onClick={()=>set("amount",String(n))}>₦{n.toLocaleString("en-NG")}</button>)}</div>
     {field("Amount (₦)","amount","number",{min:25,step:1,placeholder:"Enter amount"})}
    </>}
   </>}

   {service==="electricity"&&<>
    {field("Meter number","meter_no","text",{inputMode:"numeric",minLength:10,maxLength:15,placeholder:"Enter meter number"})}
    <div className="mb-toggle">
     <button type="button" className={form.meter_type==="prepaid"?"active":""} onClick={()=>{set("meter_type","prepaid");setVerified(null);}}>Pre-paid</button>
     <button type="button" className={form.meter_type==="postpaid"?"active":""} onClick={()=>{set("meter_type","postpaid");setVerified(null);}}>Post-paid</button>
    </div>
    <button type="button" className="mb-secondary" disabled={busy||!form.company||!form.meter_no} onClick={verifyAccount}>Verify meter <ChevronRight size={16}/></button>
    {field("Amount (₦)","amount","number",{min:500,placeholder:"Minimum ₦500"})}
    {field("Phone number","phone_number","tel",{maxLength:11,placeholder:"08012345678"})}
   </>}

   {service==="betting-funding"&&<>
    {field("Customer ID / Username","customer_id","text",{placeholder:"Enter betting account ID"})}
    <button type="button" className="mb-secondary" disabled={busy||!form.biller_code||!form.customer_id} onClick={verifyAccount}>Verify account <ChevronRight size={16}/></button>
    {field("Amount (₦)","amount","number",{min:100,max:1000000,placeholder:"₦100 – ₦1,000,000"})}
   </>}

   {service==="cable-tv"&&<>
    {field("IUC / Smart Card number","smartcard_number","text",{inputMode:"numeric",placeholder:"Enter decoder number"})}
    <button type="button" className="mb-secondary" disabled={busy||!form.cable_name||!form.smartcard_number} onClick={verifyAccount}>Verify customer <ChevronRight size={16}/></button>
    {field("Phone number","phone_number","tel",{maxLength:11,placeholder:"08012345678"})}
   </>}

   {service==="education-pins"&&<>
    <label className="mb-field"><span>Quantity</span><input type="number" min="1" max="20" value={form.quantity} onChange={e=>set("quantity",e.target.value)} required/></label>
    {field("Email address","email","email",{placeholder:"name@example.com"})}
   </>}

   {verified&&<div className="mb-verified"><ShieldCheck size={18}/><div><b>Account verified</b><small>{verified.customer_name||verified.name||verified.account_name||"Customer details confirmed"}</small>{verified.address&&<small>{verified.address}</small>}</div></div>}

   {notice&&<div className={"mb-notice "+noticeType}>
    {noticeType==="error"?<AlertCircle size={17}/>:<ShieldCheck size={17}/>}<span>{notice}</span>
   </div>}

   <div className="mb-checklist">
    <b>Before you pay</b>
    <span><Check size={14}/> Check the service and recipient details</span>
    <span><Check size={14}/> Backend confirms the current selling price</span>
    <span><Check size={14}/> Backend validates wallet balance before debit</span>
   </div>

   <div className="mb-total">
    <span>Estimated total</span>
    <b>{estimatedPrice!=null&&Number.isFinite(Number(estimatedPrice))&&Number(estimatedPrice)>0?money(estimatedPrice):"Confirmed at checkout"}</b>
   </div>

   <button className="mb-submit" disabled={busy||mode!=="now"||entryMode==="bulk"||
    (service==="airtime"&&(!phoneValid||Number(form.amount)<25))||
    (service==="data-bundles"&&(!phoneValid||!form.plan))||
    (service==="electricity"&&(!verified||!amountValid))||
    (service==="betting-funding"&&(!verified||!amountValid))||
    (service==="cable-tv"&&(!verified||!form.plan||!phoneValid))||
    (service==="education-pins"&&(!form.plan||!form.email||Number(form.quantity)<1))}>
    {busy?"Processing securely…":"Continue to payment"} <ChevronRight size={18}/>
   </button>
   <p className="mb-footnote"><ShieldCheck size={14}/> MOSCAT checks the current selling price and wallet balance again on the server before processing.</p>
  </form>

  {result&&<div className="mb-receipt-backdrop">
   <section className="mb-receipt" role="dialog" aria-modal="true" aria-label="Transaction details">
    <button type="button" className="mb-receipt-close" onClick={()=>setResult(null)} aria-label="Close"><X/></button>
    <div className="mb-receipt-status">
     <span><Check size={25}/></span>
     <b>{String(result.status||"submitted").replaceAll("_"," ")}</b>
     <small>{result.message||"Your payment request has been recorded."}</small>
    </div>
    <div className="mb-receipt-rows">
     <div><small>Service</small><b>{titles[service]}</b></div>
     <div><small>Amount</small><b>{result.amount!=null?money(result.amount):estimatedPrice?money(estimatedPrice):"—"}</b></div>
     <div><small>Transaction ID</small><b className="mb-ref">{result.reference||result.transaction_id||"Processing"} <button type="button" onClick={copyReference}><Copy size={14}/></button></b></div>
     <div><small>Recipient</small><b>{form.phone_number||form.smartcard_number||form.customer_id||form.meter_no||"—"}</b></div>
     <div><small>Date</small><b>{new Date().toLocaleString("en-NG",{dateStyle:"medium",timeStyle:"short"})}</b></div>
     {result.result?.token&&<div><small>Electricity token</small><b>{result.result.token}</b></div>}
     {result.result?.units&&<div><small>Units</small><b>{result.result.units}</b></div>}
    </div>
    <p className="mb-receipt-note">{copied?"Transaction ID copied.":"Keep your transaction ID for support enquiries."}</p>
    <button type="button" className="mb-submit" onClick={()=>{setResult(null);notify("");}}>Done</button>
    <button type="button" className="mb-repeat" onClick={()=>{setResult(null);notify("");}}>Buy again</button>
   </section>
  </div>}
 </section>;
}
