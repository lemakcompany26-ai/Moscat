
import React,{useCallback,useEffect,useMemo,useRef,useState} from "react";
import {Link,useLocation} from "react-router-dom";
import {supabase} from "../lib/supabase";
import {otpOrderAction} from "../lib/otpOrders";
import InnerPage from "../components/InnerPage";
import "./OtpOrders.css";

const FINAL=["received","cancelled","expired","failed"];
const money=n=>"₦"+Number(n||0).toLocaleString("en-NG",{minimumFractionDigits:2,maximumFractionDigits:2});
const date=v=>v?new Date(v).toLocaleString("en-NG"):"—";
const rental=o=>o?.service_type==="number-rentals";
const codeFrom=v=>String(v||"").match(/(?:^|\D)(\d{4,8})(?:\D|$)/)?.[1]||"";
const expiry=o=>{
 if(!o)return null;
 if(rental(o))return o.expires_at||null;
 if(o.service_type==="email-otp")return o.otp_expires_at||o.expires_at||o.session_expires_at||null;
 if(o.otp_expires_at||o.session_expires_at)return o.otp_expires_at||o.session_expires_at;
 const m=Number(o.session_minutes)||(o.server_key==="server_1"?3:10);
 return o.created_at?new Date(new Date(o.created_at).getTime()+m*60000).toISOString():null;
};
const status=s=>({waiting:"Waiting",active:"Active",pending:"Pending",confirmation_pending:"Confirming",received:"OTP received",cancelled:"Cancelled",expired:"Expired",failed:"Failed",processing:"Processing"}[s]||s||"Unknown");

function Timer({until,now}){
 if(!until)return <b>Provider timer pending</b>;
 const left=Math.max(0,Math.floor((new Date(until).getTime()-now)/1000));
 const h=Math.floor(left/3600),m=Math.floor(left%3600/60),s=left%60;
 return <b className={left?"mc-new-timer":"mc-new-expired"}>{h?String(h).padStart(2,"0")+":":""}{String(m).padStart(2,"0")}:{String(s).padStart(2,"0")}</b>;
}

function Typing({rental:rent}){
 return <div className="mc-new-typing">
  <span className="mc-new-bot">M</span>
  <div><b>{rent?"Monitoring rental inbox":"Waiting for verification message"}</b><span><i/><i/><i/></span></div>
 </div>;
}

export default function OtpOrders(){
 const location=useLocation();
 const [orders,setOrders]=useState([]);
 const [messages,setMessages]=useState([]);
 const [selected,setSelected]=useState(location.state?.orderId||"");
 const [closedUntil,setClosedUntil]=useState(0);
 const [now,setNow]=useState(Date.now());
 const [loading,setLoading]=useState(true);
 const [checking,setChecking]=useState(false);
 const [busy,setBusy]=useState(false);
 const [error,setError]=useState("");
 const [notice,setNotice]=useState("");
 const [lastUpdate,setLastUpdate]=useState(null);
 const [expiryBusy,setExpiryBusy]=useState(false);
 const expiryStarted=useRef(new Set());
 const requestLock=useRef(false);
 const mounted=useRef(true);

 const order=useMemo(()=>orders.find(x=>String(x.id)===String(selected))||orders[0]||null,[orders,selected]);
 const hidden=closedUntil>now;
 const active=hidden?null:order;
 const rent=rental(order);
 const incoming=messages.filter(m=>m.sender!=="user");
 const latestCode=[...incoming].reverse().map(m=>codeFrom(m.body)).find(Boolean)||"";
 const end=expiry(order);
 const mins=Number(order?.session_minutes)||(order?.server_key==="server_1"?3:10);
 const final=!order||FINAL.includes(order.status);
 const address=order?.phone_number||order?.email_address||"";
 const remainingClose=Math.max(0,Math.ceil((closedUntil-now)/1000));

 useEffect(()=>{
  mounted.current=true;
  return()=>{mounted.current=false};
 },[]);

 useEffect(()=>{
  const id=location.state?.orderId;
  if(id){setSelected(id);setClosedUntil(0);setNotice("");setError("")}
 },[location.state?.orderId]);

 const loadOrders=useCallback(async()=>{
  const {data:auth}=await supabase.auth.getUser();
  if(!auth?.user){setError("Please sign in to view your OTP orders.");setLoading(false);return []}
  const {data,error:e}=await supabase.from("otp_orders").select("*").eq("user_id",auth.user.id).order("created_at",{ascending:false});
  if(e){setError(e.message);setLoading(false);return []}
  const rows=data||[];
  if(mounted.current){
   setOrders(rows);
   setSelected(old=>rows.some(x=>String(x.id)===String(old))?old:rows[0]?.id||"");
   setLoading(false);
  }
  return rows;
 },[]);

 const loadMessages=useCallback(async id=>{
  if(!id)return [];
  const {data,error:e}=await supabase.from("otp_order_messages").select("*").eq("order_id",id).order("created_at",{ascending:true});
  if(!e&&mounted.current){setMessages(data||[]);setLastUpdate(new Date())}
  return data||[];
 },[]);

 const refreshOrder=useCallback(async(o,quiet=false)=>{
  if(!o||FINAL.includes(o.status)||requestLock.current)return;
  if(o.status==="confirmation_pending"&&!o.provider_order_id)return;
  requestLock.current=true;
  if(!quiet)setChecking(true);
  try{
   const result=await otpOrderAction(rental(o)?"rental_messages":"check",{order_id:o.id});
   if(!mounted.current)return;
   if(result.status)setOrders(old=>old.map(x=>String(x.id)===String(o.id)?{...x,...result}:x));
   await loadMessages(o.id);
   await loadOrders();
  }catch(e){if(!quiet)setError(e.message||"Could not check incoming messages.")}
  finally{requestLock.current=false;if(mounted.current)setChecking(false)}
 },[loadMessages,loadOrders]);

 useEffect(()=>{loadOrders()},[loadOrders]);

 useEffect(()=>{
  const id=window.setInterval(()=>setNow(Date.now()),1000);
  return()=>window.clearInterval(id);
 },[]);

 // Continue polling even while the chat is temporarily hidden.
 useEffect(()=>{
  if(!order?.id)return;
  let live=true;
  loadMessages(order.id);
  const channel=supabase.channel("moscat-otp-"+order.id)
   .on("postgres_changes",{event:"*",schema:"public",table:"otp_order_messages",filter:`order_id=eq.${order.id}`},()=>{if(live)loadMessages(order.id)})
   .subscribe();
  const poll=window.setInterval(()=>{if(live)refreshOrder(order,true)},12000);
  return()=>{
   live=false;
   window.clearInterval(poll);
   supabase.removeChannel(channel);
  };
 },[order?.id,loadMessages,refreshOrder]);

 // Automatically reopen after the temporary 10-minute close.
 useEffect(()=>{
  if(closedUntil&&now>=closedUntil){
   setClosedUntil(0);
   setNotice("Your chat has reopened. Incoming messages have been checked.");
  }
 },[closedUntil,now]);

 // Keep the order expiry/refund check active even while the chat is hidden.
 useEffect(()=>{
  if(!order||rent||latestCode||FINAL.includes(order.status)||!end)return;
  if(new Date(end).getTime()>now)return;
  const key=String(order.id);
  if(expiryStarted.current.has(key))return;
  expiryStarted.current.add(key);
  setExpiryBusy(true);
  otpOrderAction("expire",{order_id:order.id}).then(async result=>{
   if(!mounted.current)return;
   if(result.status)setOrders(old=>old.map(x=>String(x.id)===key?{...x,status:result.status}:x));
   setNotice(result.refund?.refunded===true?"Session expired. Your wallet refund was processed.":result.message||"Session expiry checked.");
   await loadOrders();
  }).catch(e=>{
   expiryStarted.current.delete(key);
   if(mounted.current)setError(e.message||"Could not confirm session expiry.");
  }).finally(()=>{if(mounted.current)setExpiryBusy(false)});
 },[order,end,latestCode,now,rent,loadOrders]);

 async function copy(value,label){
  if(!value)return;
  try{await navigator.clipboard.writeText(String(value));setNotice(label+" copied.");setError("")}
  catch{setError("Could not copy "+label.toLowerCase()+".")}
 }

 async function cancel(){
  if(!order||rent||final||busy)return;
  if(!window.confirm("Cancel this order? A refund is only made after the provider confirms cancellation."))return;
  setBusy(true);setError("");setNotice("");
  try{
   const result=await otpOrderAction("cancel",{order_id:order.id});
   if(result.status)setOrders(old=>old.map(x=>String(x.id)===String(order.id)?{...x,status:result.status}:x));
   if(result.status==="cancelled"){
    setClosedUntil(0);
    setNotice(result.refund?.refunded===true?"Order cancelled. Wallet refund processed.":"Order cancelled by provider. Please verify your wallet transaction.");
   }else setNotice(result.message||"Cancellation is not yet confirmed.");
   await loadOrders();
   await loadMessages(order.id);
  }catch(e){setError(e.message||"Cancellation failed.")}
  finally{setBusy(false)}
 }

 async function manualCheck(){
  if(!order)return;
  setError("");
  await refreshOrder(order);
 }

 async function refreshAll(){
  setLoading(true);
  const rows=await loadOrders();
  const current=rows.find(x=>String(x.id)===String(selected));
  if(current)await refreshOrder(current);
 }

 function closeTemporarily(){
  setClosedUntil(Date.now()+10*60*1000);
  setNotice("Chat temporarily closed. We will continue checking for incoming messages.");
 }

 function openChat(o){
  setSelected(o.id);
  setClosedUntil(0);
  setNotice("");
  setError("");
 }

 return <InnerPage title="Live OTP Chat" desc="Your private verification inbox.">
  <div className="mc-new-page">
   <div className="mc-new-toolbar">
    <span><i/> {orders.length} OTP order(s)</span>
    <button onClick={refreshAll} disabled={loading||checking}>↻ Refresh</button>
   </div>

   {error&&<div className="mc-new-alert">{error}</div>}
   {notice&&<div className="mc-new-notice">{notice}</div>}

   {loading?<div className="mc-new-empty">Loading your secure inbox…</div>:!orders.length?
    <div className="mc-new-empty">
     <div className="mc-new-empty-icon">✉</div>
     <h2>Your OTP inbox is ready</h2>
     <p>Purchase an SMS number or email inbox to see your verification messages here.</p>
     <Link to="/services/sms-otp">Get an SMS number</Link>
    </div>:
    <div className="mc-new-layout">
     <aside className="mc-new-orders">
      <h3>My orders</h3>
      {orders.map(o=><button key={o.id} className={String(o.id)===String(selected)?"chosen":""} onClick={()=>openChat(o)}>
       <span className="mc-new-order-icon">{o.email_address?"✉":"☎"}</span>
       <span><b>{o.service_name||o.service_type}</b><small>{o.phone_number||o.email_address||"Address pending"}</small><small>{date(o.created_at)}</small></span>
       <em>{status(o.status)}</em>
      </button>)}
     </aside>

     <main className="mc-new-chat">
      {hidden?
       <section className="mc-new-temporary">
        <div className="mc-new-empty-icon">◷</div>
        <h2>Chat temporarily closed</h2>
        <p>Your inbox is still being checked in the background. Incoming verification messages are being saved.</p>
        <div className="mc-new-close-count">{String(Math.floor(remainingClose/60)).padStart(2,"0")}:{String(remainingClose%60).padStart(2,"0")}</div>
        <small>Automatic reopening countdown</small>
        <button onClick={()=>setClosedUntil(0)}>Reopen chat now</button>
       </section>:
       !order?
       <section className="mc-new-temporary"><h2>Select an order</h2><p>Choose an order to open its live chat.</p></section>:
       <>
        <header className="mc-new-header">
         <div className="mc-new-brand">M</div>
         <div><small>MOSCAT SECURE INBOX</small><h2>{order.service_name||"Verification chat"}</h2><p>{status(order.status)} · Live message monitoring</p></div>
         <span className="mc-new-live"><i/> LIVE</span>
        </header>

        <div className="mc-new-address">
         <div><small>{order.email_address?"YOUR EMAIL ADDRESS":"YOUR TEMPORARY NUMBER"}</small><b>{address||"Waiting for provider address…"}</b></div>
         {address&&<button onClick={()=>copy(address,order.email_address?"Email address":"Phone number")}>▢ Copy</button>}
        </div>

        <div className="mc-new-stats">
         <div><small>WALLET DEBIT</small><b>{money(order.amount)}</b></div>
         <div><small>{rent?"RENTAL DURATION":"SESSION"}</small><b>{rent?`${order.duration_months||"—"} month(s)`:mins+" minutes"}</b></div>
         <div><small>{rent?"RENTAL EXPIRY":"TIME LEFT"}</small><Timer until={end} now={now}/></div>
        </div>

        {order.status==="confirmation_pending"&&<div className="mc-new-pending">Provider confirmation is pending. Please wait; do not purchase the same order again.</div>}

        <div className="mc-new-code">
         <div><small>YOUR VERIFICATION CODE</small><strong>{latestCode||"— — — — — —"}</strong></div>
         {latestCode&&<button onClick={()=>copy(latestCode,"OTP code")}>Copy OTP</button>}
        </div>

        <div className="mc-new-messages">
         {!messages.length&&<div className="mc-new-welcome"><span>✉</span><b>{rent?"Your rental inbox is ready":"Waiting for your verification message"}</b><p>Incoming messages and verification codes will appear here automatically.</p></div>}
         {messages.map(m=>{
          const code=codeFrom(m.body);
          return <article key={m.id} className={"mc-new-bubble "+(m.sender==="user"?"mine":"")}>
           <small>{m.sender==="user"?"You":"Incoming verification message"}</small>
           <p>{m.body}</p>
           {code&&<button onClick={()=>copy(code,"OTP code")}>Copy code</button>}
           <time>{date(m.created_at)}</time>
          </article>;
         })}
         {!latestCode&&!FINAL.includes(order.status)&&<Typing rental={rent}/>}
        </div>

        <footer className="mc-new-actions">
         <button disabled={checking||final||busy||expiryBusy} onClick={manualCheck}>{checking?"Checking…":"↻ Check inbox"}</button>
         {!rent&&!final&&<button className="danger" disabled={busy||expiryBusy||!!latestCode} onClick={cancel}>{busy?"Cancelling…":"Cancel & refund"}</button>}
         <button className="close" disabled={busy||expiryBusy} onClick={closeTemporarily}>Close chat for 10 minutes</button>
         <small>{lastUpdate?"Last checked "+lastUpdate.toLocaleTimeString():"Automatic checks every 12 seconds"}</small>
        </footer>

        {rent&&<p className="mc-new-footnote">Closing this chat does not cancel your rental or refund its purchase price.</p>}
        {latestCode&&<p className="mc-new-success">✓ Verification code received. Copy your code above.</p>}
        {order.status==="cancelled"&&<p className="mc-new-success">This order has been cancelled.</p>}
       </>
      }
     </main>
    </div>
   }
  </div>
 </InnerPage>;
}
