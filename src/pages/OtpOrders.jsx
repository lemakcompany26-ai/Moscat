
import React,{useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {supabase} from "../lib/supabase";
import InnerPage from "../components/InnerPage";

const money=n=>"₦"+Number(n||0).toLocaleString("en-NG",{minimumFractionDigits:2});
const date=d=>d?new Date(d).toLocaleString("en-NG"):"—";
const getCode=body=>{
 const match=String(body||"").match(/(?:^|\D)(\d{4,8})(?:\D|$)/);
 return match?match[1]:"";
};

export default function OtpOrders(){
 const [orders,setOrders]=useState([]);
 const [messages,setMessages]=useState({});
 const [loading,setLoading]=useState(true);
 const [error,setError]=useState("");

 async function load(){
  setLoading(true);setError("");
  const {data:{user},error:authError}=await supabase.auth.getUser();
  if(authError||!user){setError("Please sign in to view your OTP orders.");setLoading(false);return;}

  const {data:rows,error:orderError}=await supabase
   .from("otp_orders")
   .select("id,provider,phone_number,service_name,status,amount,can_cancel,refund_amount,created_at,expires_at")
   .eq("user_id",user.id)
   .order("created_at",{ascending:false});

  if(orderError){setError(orderError.message);setLoading(false);return;}

  setOrders(rows||[]);
  if(rows?.length){
   const ids=rows.map(o=>o.id);
   const {data:msgs,error:msgError}=await supabase
    .from("otp_order_messages")
    .select("id,order_id,sender,body,kind,created_at")
    .in("order_id",ids)
    .order("created_at",{ascending:true});

   if(msgError)setError("Orders loaded, but OTP messages could not be loaded.");
   const grouped={};
   (msgs||[]).forEach(m=>{
    if(!grouped[m.order_id])grouped[m.order_id]=[];
    grouped[m.order_id].push(m);
   });
   setMessages(grouped);
  }else setMessages({});
  setLoading(false);
 }

 useEffect(()=>{load();},[]);

 return <InnerPage title="OTP Orders" desc="Your purchased numbers, verification codes and order history.">
  <div className="mos-order-toolbar">
   <span>{orders.length} total orders</span>
   <button className="mos-secondary-btn" onClick={load}>↻ Refresh</button>
  </div>

  {loading&&<div className="mos-content-card">Loading your orders...</div>}
  {error&&<div className="mos-message">{error}</div>}
  {!loading&&!orders.length&&!error&&
   <div className="mos-content-card">
    <h3>No OTP orders yet</h3>
    <p>Your purchased numbers and verification messages will appear here.</p>
    <Link to="/services/sms-otp" className="mos-primary-btn">Buy an SMS number</Link>
   </div>
  }

  {orders.map(order=>{
   const msgs=messages[order.id]||[];
   const incoming=msgs.filter(m=>m.sender!=="user");
   const codes=incoming.map(m=>getCode(m.body)).filter(Boolean);
   const latestCode=codes[codes.length-1];

   return <article className="mos-order-card" key={order.id}>
    <div className="mos-order-heading">
     <div>
      <strong>{order.service_name||"SMS Verification"}</strong>
      <small>{order.provider||"Provider"} · {date(order.created_at)}</small>
     </div>
     <span className={`mos-order-status ${String(order.status).toLowerCase()}`}>
      {order.status||"Pending"}
     </span>
    </div>

    <div className="mos-order-details">
     <div><small>Phone number</small><strong>{order.phone_number||"Awaiting number"}</strong></div>
     <div><small>Purchase price</small><strong>{money(order.amount)}</strong></div>
     <div><small>Purchase date</small><strong>{date(order.created_at)}</strong></div>
     <div><small>Expiry</small><strong>{date(order.expires_at)}</strong></div>
    </div>

    <div className="mos-otp-code">
     <small>Received OTP code</small>
     <strong>{latestCode||"Waiting for OTP..."}</strong>
     {latestCode&&<button onClick={()=>navigator.clipboard?.writeText(latestCode)}>Copy code</button>}
    </div>

    {incoming.length>0&&<div className="mos-order-messages">
     <strong>Received SMS messages</strong>
     {incoming.map(m=><div key={m.id}>
      <p>{m.body}</p><small>{date(m.created_at)}</small>
     </div>)}
    </div>}

    <small className="mos-form-note">Order ID: {order.id}</small>
   </article>;
  })}
 </InnerPage>;
}
