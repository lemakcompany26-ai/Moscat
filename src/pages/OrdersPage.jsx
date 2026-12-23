
import React,{useCallback,useEffect,useMemo,useState} from "react";
import {useNavigate} from "react-router-dom";
import {
 RefreshCw,Mail,MessageSquare,Phone,Clock,CheckCircle2,
 Copy,ChevronRight,ShieldCheck,XCircle,Inbox,Send,
 Megaphone,Plane,Receipt,ExternalLink
} from "lucide-react";
import {supabase} from "../lib/supabase";
import InnerPage from "../components/InnerPage";
import "./OrdersPage.css";

const SECTIONS=[
 {id:"email",label:"Email OTP",icon:Mail},
 {id:"sms1",label:"SMS OTP · Server 1",icon:MessageSquare},
 {id:"sms2",label:"SMS OTP · Server 2",icon:MessageSquare},
 {id:"rent1",label:"Rentals · Server 1",icon:Phone},
 {id:"rent2",label:"Rentals · Server 2",icon:Phone},
 {id:"bulk",label:"Bulk SMS",icon:Send},
 {id:"smm",label:"SMM Panel",icon:Megaphone},
 {id:"travel",label:"Travel & Tickets",icon:Plane}
];

const money=v=>"₦"+Number(v||0).toLocaleString("en-NG",{
 minimumFractionDigits:2,maximumFractionDigits:2
});

const norm=v=>String(v||"").toLowerCase().replace(/_/g,"-");

function groupOTP(o){
 const s=norm(o.service_type);
 const server=norm(o.server_key).replace(/-/g,"_");
 if(s==="email"||s==="email-otp")return "email";
 if(s==="sms"||s==="sms-otp"){
  if(["server_1","server1","1"].includes(server))return "sms1";
  if(["server_2","server2","2"].includes(server))return "sms2";
 }
 if(["number-rentals","number-rental","rentals"].includes(s)){
  if(["server_1","server1","1"].includes(server))return "rent1";
  if(["server_2","server2","2"].includes(server))return "rent2";
 }
 return null;
}

const successful=o=>
 ["received","successful","success","completed"].includes(norm(o.status))||
 Boolean(o.otp_code);

const ongoing=o=>
 ["waiting","active","pending","processing","confirmation-pending"].includes(norm(o.status))&&
 !successful(o);

const statusText=o=>{
 if(successful(o))return "Successful";
 const s=norm(o.status);
 return ({
 waiting:"Ongoing",active:"Ongoing",pending:"Pending",
 processing:"Processing","confirmation-pending":"Confirming",
 cancelled:"Cancelled",canceled:"Cancelled",expired:"Expired",
 failed:"Failed",completed:"Completed",partial:"Partially completed",
 refunded:"Refunded",queued:"Queued"
 })[s]||o.status||"Unknown";
};

function OTPCard({order,onOpen}){
 const code=order.otp_code||"";
 const address=order.phone_number||order.email_address||"Address pending";
 const done=successful(order),active=ongoing(order);
 const expiry=order.session_expires_at||order.otp_expires_at||order.expires_at;

 return <article className="mos-order-card">
  <div className="mos-order-card-top">
   <div className="mos-order-card-icon">
    {order.email_address?<Mail size={19}/>:<Phone size={19}/>}
   </div>
   <div className="mos-order-card-title">
    <b>{order.service_name||order.service_type||"MOSCAT order"}</b>
    <small>{address}</small>
   </div>
   <span className={`mos-order-status ${active?"live":"final"}`}>{statusText(order)}</span>
  </div>
  <div className="mos-order-meta"><span>Amount paid</span><b>{money(order.amount)}</b></div>
  <div className="mos-order-meta"><span>Reference</span><b>{order.id}</b></div>
  <div className="mos-order-meta"><span>Created</span><b>{order.created_at?new Date(order.created_at).toLocaleString("en-NG"):"—"}</b></div>
  {active&&expiry&&<div className="mos-order-meta"><span>Session expiry</span><b>{new Date(expiry).toLocaleString("en-NG")}</b></div>}
  {done&&code&&<div className="mos-order-code">
   <div><small>RECEIVED CODE</small><strong>{code}</strong></div>
   <button type="button" onClick={()=>navigator.clipboard?.writeText(String(code))}><Copy size={15}/> Copy</button>
  </div>}
  {done&&!code&&<div className="mos-order-success-note"><CheckCircle2 size={17}/> Verification received.</div>}
  {active&&<button type="button" className="mos-order-open" onClick={()=>onOpen(order)}>
   <span><MessageSquare size={15}/> Resume live chat</span><ChevronRight size={17}/>
  </button>}
  {!active&&!done&&<div className="mos-order-ended-note"><XCircle size={15}/> {statusText(order)}</div>}
 </article>;
}

function ServiceCard({order,kind}){
 const isSmm=kind==="smm";
 const isBulk=kind==="bulk";
 const isTravel=kind==="travel";
 const status=norm(order.status);
 const ok=["successful","success","completed"].includes(status);
 const failed=["failed","cancelled","canceled","refunded"].includes(status);
 const label=order.reference||order.id||"Order reference";
 const amount=order.amount_ngn??order.total_ngn??order.selling_price_ngn??order.amount??0;
 const title=isSmm?(order.service_name||"Social service"):
  isBulk?(order.sender_name||order.description||"SMS campaign"):
  (order.service_name||order.category||"Travel & Tickets");
 const detail=isSmm?
  `${Number(order.quantity||0).toLocaleString()} units · ${order.target_link||"Target link"}`:
  isBulk?
  `${order.recipient_count??order.total_recipients??order.recipient??"—"} recipients`:
  (order.recipient||order.description||"Travel booking");

 return <article className="mos-order-card">
  <div className="mos-order-card-top">
   <div className="mos-order-card-icon">
    {isSmm?<Megaphone size={19}/>:isBulk?<Send size={19}/>:<Plane size={19}/>}
   </div>
   <div className="mos-order-card-title">
    <b>{title}</b><small>{detail}</small>
   </div>
   <span className={`mos-order-status ${ok?"final":failed?"final":"live"}`}>{statusText(order)}</span>
  </div>
  <div className="mos-order-meta"><span>Amount</span><b>{money(amount)}</b></div>
  <div className="mos-order-meta"><span>Reference</span><b>{label}</b></div>
  <div className="mos-order-meta"><span>Date</span><b>{order.created_at?new Date(order.created_at).toLocaleString("en-NG"):"—"}</b></div>
  {isSmm&&order.remains!=null&&<div className="mos-order-meta"><span>Remaining</span><b>{Number(order.remains).toLocaleString()}</b></div>}
  {order.failure_reason&&<p className="mos-order-ended-note">{order.failure_reason}</p>}
  {isTravel&&<small style={{color:"#a99abb"}}>Booking availability depends on service activation.</small>}
  {isBulk&&order.receipt&&<a href={order.receipt} target="_blank" rel="noreferrer" className="mos-order-open"><span><Receipt size={15}/> View receipt</span><ExternalLink size={15}/></a>}
 </article>;
}

export default function OrdersPage(){
 const navigate=useNavigate();
 const [groups,setGroups]=useState({});
 const [section,setSection]=useState("email");
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");

 const load=useCallback(async()=>{
  setLoading(true);setError("");
  try{
   const {data:auth,error:authError}=await supabase.auth.getUser();
   if(authError)throw authError;
   const user=auth?.user;
   if(!user)throw new Error("Please sign in to view your orders.");

   const results=await Promise.allSettled([
    supabase.from("otp_orders").select("*").eq("user_id",user.id).order("created_at",{ascending:false}).limit(150),
    supabase.from("smm_orders").select("*").eq("user_id",user.id).order("created_at",{ascending:false}).limit(100),
    supabase.functions.invoke("moscat-bulk-sms",{body:{action:"history"}}),
    supabase.functions.invoke("moscat-travel-tickets",{body:{action:"history"}})
   ]);

   const get=i=>results[i].status==="fulfilled"?results[i].value:null;
   const otp=get(0),smm=get(1),bulk=get(2),travel=get(3);

   if(otp?.error)throw otp.error;
   if(smm?.error)console.warn("SMM order history:",smm.error.message);

   const next=Object.fromEntries(SECTIONS.map(x=>[x.id,[]]));
   (otp?.data||[]).forEach(o=>{
    const key=groupOTP(o);
    if(key)next[key].push(o);
   });

   next.smm=smm?.error?[]:(smm?.data||[]);
   if(!bulk?.error&&!bulk?.data?.error){
    next.bulk=Array.isArray(bulk?.data?.orders)?bulk.data.orders:[];
   }
   if(!travel?.error&&!travel?.data?.error){
    next.travel=Array.isArray(travel?.data?.orders)?travel.data.orders:[];
   }

   setGroups(next);
   const errors=[];
   if(bulk?.error||bulk?.data?.error)errors.push("Bulk SMS history unavailable");
   if(travel?.error||travel?.data?.error)errors.push("Travel history unavailable");
   if(smm?.error)errors.push("SMM history unavailable");
   if(errors.length)setError(errors.join(" · "));
  }catch(e){
   setError(e?.message||"Could not load your orders.");
  }finally{setLoading(false);}
 },[]);

 useEffect(()=>{load();},[load]);

 useEffect(()=>{
  const channel=supabase.channel("moscat-orders-live")
   .on("postgres_changes",{event:"*",schema:"public",table:"otp_orders"},load)
   .on("postgres_changes",{event:"*",schema:"public",table:"smm_orders"},load)
   .subscribe();
  return()=>supabase.removeChannel(channel);
 },[load]);

 const current=groups[section]||[];
 const active=SECTIONS.find(x=>x.id===section);
 const total=Object.values(groups).reduce((n,a)=>n+a.length,0);
 const otpGroups=["email","sms1","sms2","rent1","rent2"];
 const ongoing=otpGroups.reduce((n,k)=>n+(groups[k]||[]).filter(ongoingOrder=>ongoing(ongoingOrder)).length,0);
 const successCount=otpGroups.reduce((n,k)=>n+(groups[k]||[]).filter(successful).length,0);

 function openOrder(order){
  if(ongoing(order))navigate(`/dashboard/otp-chat/${encodeURIComponent(order.id)}`);
 }

 return <InnerPage title="My Orders" desc="Track your MOSCAT service orders and verification inboxes.">
  <div className="mos-orders-page">
   <header className="mos-orders-heading">
    <div><span className="mos-orders-eyebrow">MOSCAT ORDER CENTRE</span>
     <h2>My Orders</h2>
     <p>View purchases, track progress and reopen active verification chats.</p>
    </div>
    <button type="button" onClick={load} disabled={loading}>
     <RefreshCw size={16} className={loading?"mos-orders-spinning":""}/>
     {loading?"Loading":"Refresh"}
    </button>
   </header>

   <div className="mos-orders-summary">
    <div><span>Total orders</span><strong>{total}</strong><small>Across all services</small></div>
    <div><span>Ongoing OTP</span><strong>{ongoing}</strong><small>Chats available to reopen</small></div>
    <div><span>Successful OTP</span><strong>{successCount}</strong><small>Codes received</small></div>
   </div>

   <nav className="mos-orders-tabs">
    {SECTIONS.map(item=>{
     const Icon=item.icon;
     return <button type="button" key={item.id} className={section===item.id?"active":""} onClick={()=>setSection(item.id)}>
      <Icon size={17}/><span>{item.label}</span><b>{groups[item.id]?.length||0}</b>
     </button>;
    })}
   </nav>

   {error&&<div className="mos-orders-error">{error}</div>}

   {loading?<div className="mos-orders-empty"><Clock size={26}/><b>Loading your orders…</b><p>Retrieving your latest order records.</p></div>:
    current.length?<section className="mos-orders-list">
     <div className="mos-orders-list-heading"><h3>{active?.label}</h3><span>{current.length} order(s)</span></div>
     {current.map((order,i)=>otpGroups.includes(section)?
      <OTPCard key={order.id||i} order={order} onOpen={openOrder}/>:
      <ServiceCard key={order.id||order.reference||i} order={order} kind={section}/>)}
    </section>:
    <div className="mos-orders-empty"><Inbox size={27}/><b>No orders in this section</b><p>Purchases in this category will appear here automatically.</p></div>
   }

   <div className="mos-orders-security"><ShieldCheck size={18}/><span>Your order history is linked to your MOSCAT account.</span></div>
  </div>
 </InnerPage>;
}
