
import React,{useEffect,useMemo,useState} from "react";
import {Link} from "react-router-dom";
import {supabase} from "../lib/supabase";
import InnerPage from "../components/InnerPage";

const money=n=>"₦"+Number(n||0).toLocaleString("en-NG");
const date=d=>d?new Date(d).toLocaleString("en-NG"):"—";
const codeFrom=s=>{
 const m=String(s||"").match(/(?:^|\D)(\d{4,8})(?:\D|$)/);
 return m?m[1]:"";
};

function Countdown({expiry}){
 const [now,setNow]=useState(Date.now());
 useEffect(()=>{
  const t=setInterval(()=>setNow(Date.now()),1000);
  return()=>clearInterval(t);
 },[]);
 if(!expiry)return <span>Waiting for request timer</span>;
 const left=Math.max(0,Math.floor((new Date(expiry).getTime()-now)/1000));
 return <strong className={left===0?"mc-time-expired":""}>
  {String(Math.floor(left/60)).padStart(2,"0")}:{String(left%60).padStart(2,"0")}
 </strong>;
}

export default function OtpOrders(){
 const [orders,setOrders]=useState([]);
 const [messages,setMessages]=useState([]);
 const [selected,setSelected]=useState("");
 const [loading,setLoading]=useState(true);
 const [checking,setChecking]=useState(false);
 const [error,setError]=useState("");
 const [cancelBusy,setCancelBusy]=useState(false);

 const active=useMemo(()=>orders.find(x=>x.id===selected)||orders[0]||null,[orders,selected]);
 const incoming=messages.filter(m=>m.sender!=="user");
 const latestCode=[...incoming].reverse().map(m=>codeFrom(m.body)).find(Boolean)||"";

 async function loadOrders(){
  const {data:{user}}=await supabase.auth.getUser();
  if(!user){setError("Please sign in to view your OTP orders.");setLoading(false);return;}
  const {data,error:e}=await supabase.from("otp_orders")
   .select("*").eq("user_id",user.id)
   .order("created_at",{ascending:false});
  if(e){setError("OTP order storage is not ready yet. The secure order backend must be deployed.");setOrders([]);setLoading(false);return;}
  setOrders(data||[]);
  if(data?.length&&!selected)setSelected(data[0].id);
  setLoading(false);
 }

 async function loadMessages(orderId,quiet=false){
  if(!orderId)return;
  if(!quiet)setChecking(true);
  const {data,error:e}=await supabase.from("otp_order_messages")
   .select("*").eq("order_id",orderId)
   .order("created_at",{ascending:true});
  if(!e)setMessages(data||[]);
  else if(!quiet)setError("Messages are not available yet. Please try again.");
  setChecking(false);
 }

 useEffect(()=>{loadOrders();},[]);
 useEffect(()=>{
  if(!active)return;
  loadMessages(active.id);
  const channel=supabase.channel("moscat-otp-"+active.id)
   .on("postgres_changes",{event:"*",schema:"public",table:"otp_order_messages",filter:"order_id=eq."+active.id},()=>loadMessages(active.id,true))
   .subscribe();
  const poll=setInterval(()=>loadMessages(active.id,true),20000);
  return()=>{
   clearInterval(poll);
   supabase.removeChannel(channel);
  };
 },[active?.id]);

 const isServer1=active?.server_key==="server_1"||active?.server==="server_1";
 const timerExpiry=active?.otp_expires_at||
  (isServer1&&active?.created_at
   ?new Date(new Date(active.created_at).getTime()+180000).toISOString()
   :null);

 async function cancelOrder(){
  if(!active?.can_cancel||cancelBusy)return;
  setError("Cancellation is not connected yet. The secure provider cancellation endpoint must be deployed before this action can be enabled.");
 }

 return <InnerPage title="OTP Chat" desc="Your verification orders and incoming messages.">
  <div className="mc-chat-toolbar">
   <span>{orders.length} orders</span>
   <button className="mos-secondary-btn" onClick={()=>{setLoading(true);loadOrders();}}>↻ Refresh</button>
  </div>

  {error&&<div className="mos-message">{error}</div>}
  {loading&&<div className="mos-content-card">Loading your OTP chats…</div>}

  {!loading&&!orders.length&&<div className="mos-content-card mc-chat-empty">
   <div className="mc-chat-empty-icon">✉</div>
   <h2>No OTP chats yet</h2>
   <p>When you reserve a number, its private verification chat will appear here automatically.</p>
   <Link className="mos-primary-btn" to="/services/sms-otp">Get an SMS number</Link>
  </div>}

  {!!orders.length&&<div className="mc-chat-layout">
   <aside className="mc-chat-list">
    <h3>Your orders</h3>
    {orders.map(o=><button key={o.id}
     className={"mc-chat-order "+(active?.id===o.id?"selected":"")}
     onClick={()=>setSelected(o.id)}>
     <span className="mc-chat-avatar">✉</span>
     <span className="mc-chat-order-info">
      <b>{o.service_name||"Verification"}</b>
      <small>{o.phone_number||"Number pending"}</small>
      <small>{date(o.created_at)}</small>
     </span>
     <span className="mc-chat-order-status">{o.status||"Pending"}</span>
    </button>)}
   </aside>

   {active&&<section className="mc-chat-window">
    <header className="mc-chat-header">
     <div>
      <small>PRIVATE OTP CONVERSATION</small>
      <h2>{active.service_name||"SMS Verification"}</h2>
      <p>{active.phone_number||"Waiting for number"}</p>
     </div>
     <span className="mc-chat-live"><i/> {active.status||"Pending"}</span>
    </header>

    <div className="mc-chat-details">
     <div><small>Order amount</small><b>{money(active.amount)}</b></div>
     <div><small>OTP countdown</small><Countdown expiry={timerExpiry}/></div>
     <div><small>Rental expiry</small><b>{date(active.expires_at)}</b></div>
    </div>

    <div className="mc-chat-code">
     <small>YOUR VERIFICATION CODE</small>
     <strong>{latestCode||"------"}</strong>
     {latestCode&&<button onClick={()=>navigator.clipboard?.writeText(latestCode)}>Copy code</button>}
    </div>

    <div className="mc-chat-messages">
     {!messages.length&&<div className="mc-chat-welcome">
      <span>✉</span>
      <b>Waiting for your verification SMS</b>
      <p>Incoming messages for this number will appear here.</p>
     </div>}
     {messages.map(m=><article key={m.id}
      className={"mc-chat-bubble "+(m.sender==="user"?"mine":"")}>
      <small>{m.sender==="user"?"You":"Incoming SMS"}</small>
      <p>{m.body}</p>
      <time>{date(m.created_at)}</time>
     </article>)}
     {checking&&<div className="mc-chat-typing">
      <span>Checking for incoming SMS</span>
      <i/><i/><i/>
     </div>}
    </div>

    <footer className="mc-chat-footer">
     <button className="mos-secondary-btn" onClick={()=>loadMessages(active.id)}>
      ↻ Check messages
     </button>
     <button className="mos-danger-btn"
      disabled={!active.can_cancel||cancelBusy}
      onClick={cancelOrder}>
      {cancelBusy?"Cancelling…":"Cancel order"}
     </button>
     <small>Refunds are processed only after provider confirmation.</small>
    </footer>
   </section>}
  </div>}
 </InnerPage>;
}
