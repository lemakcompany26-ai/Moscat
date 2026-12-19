import React,{useCallback,useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {MessageCircle,Phone,Mail,Send,RefreshCw,ArrowLeft,Headphones} from "lucide-react";
import {supabase} from "../lib/supabase";
import "./SupportInbox.css";

export default function Support(){
 const [userId,setUserId]=useState("");
 const [messages,setMessages]=useState([]);
 const [quickReplies,setQuickReplies]=useState([]);
 const [draft,setDraft]=useState("");
 const [busy,setBusy]=useState(false);
 const [notice,setNotice]=useState("");

 const load=useCallback(async()=>{
  try{
   const {data:{user},error}=await supabase.auth.getUser();
   if(error)throw error;
   if(!user)throw Error("Please sign in to message support.");
   setUserId(user.id);
   const [m,r]=await Promise.all([
    supabase.from("moscat_support_messages").select("id,user_id,sender_role,body,status,parent_id,created_at").eq("user_id",user.id).order("created_at"),
    supabase.from("moscat_support_auto_replies").select("id,slot,label,body").eq("is_active",true).order("slot")
   ]);
   if(m.error)throw m.error;
   if(r.error)throw r.error;
   setMessages(m.data||[]);
   setQuickReplies(r.data||[]);
   setNotice("");
  }catch(e){setNotice(e.message||"Support is temporarily unavailable.");}
 },[]);

 useEffect(()=>{
  load();
  let channel;
  let alive=true;
  (async()=>{
   const {data:{user}}=await supabase.auth.getUser();
   if(!alive||!user)return;
   channel=supabase.channel("moscat-customer-support-"+user.id)
    .on("postgres_changes",{event:"*",schema:"public",table:"moscat_support_messages",filter:"user_id=eq."+user.id},load)
    .on("postgres_changes",{event:"*",schema:"public",table:"moscat_support_auto_replies"},load)
    .subscribe();
  })();
  return ()=>{alive=false;if(channel)supabase.removeChannel(channel);};
 },[load]);

 async function send(text=draft){
  const body=String(text||"").trim();
  if(!body||busy||!userId)return;
  setBusy(true);setNotice("");
  try{
   const {error}=await supabase.from("moscat_support_messages").insert({
    user_id:userId,sender_role:"user",body,status:"open"
   });
   if(error)throw error;
   setDraft("");
   await load();
  }catch(e){setNotice(e.message||"Your message could not be sent.");}
  finally{setBusy(false);}
 }

 const whatsapp="https://wa.me/2349030108446?text="+encodeURIComponent("Hello MOSCAT Support, I need assistance with my account.");
 const email="mailto:support@moscat.com.ng?subject="+encodeURIComponent("MOSCAT Support Request");
 const phone="tel:+2349022143559";

 return <main className="mos-support-inbox">
  <header className="msi-header">
   <Link to="/dashboard" aria-label="Back to dashboard"><ArrowLeft/></Link>
   <div><small>MOSCAT CUSTOMER CARE</small><h1>Website Support</h1><p>Send a message and our team will respond here.</p></div>
   <span className="msi-live"><i/> LIVE</span>
  </header>

  <section className="msi-chat-card">
   <div className="msi-chat-title"><span><Headphones/></span><div><b>MOSCAT Support Team</b><small>Messages are saved to your support inbox</small></div></div>
   <div className="msi-messages">
    {!messages.length&&<div className="msi-empty">Welcome to MOSCAT Support. Send us a message if you need help.</div>}
    {messages.map(m=><article key={m.id} className={"msi-message "+(m.sender_role==="user"?"mine":"theirs")}>
     <small>{m.sender_role==="user"?"You":"MOSCAT Support"}</small>
     <p>{m.body}</p>
     <time>{new Date(m.created_at).toLocaleString()}</time>
    </article>)}
   </div>

   {quickReplies.length>0&&<div className="msi-quick">
    <small>QUICK HELP</small>
    <div>{quickReplies.slice(0,5).map(r=><button key={r.id} type="button" disabled={busy} onClick={()=>send(r.body)}>{r.label}</button>)}</div>
   </div>}

   <form className="msi-compose" onSubmit={e=>{e.preventDefault();send();}}>
    <textarea value={draft} onChange={e=>setDraft(e.target.value)} placeholder="Type your message…" rows={3}/>
    <button type="submit" disabled={busy||!draft.trim()}><Send size={17}/>{busy?"Sending…":"Send message"}</button>
   </form>
   {notice&&<p className="msi-notice" role="status">{notice}</p>}
   <button type="button" className="msi-refresh" onClick={load}><RefreshCw size={15}/> Refresh messages</button>
  </section>

  <section className="msi-contact">
   <h2>Other ways to contact us</h2>
   <a href={whatsapp} target="_blank" rel="noreferrer"><MessageCircle/><span><b>WhatsApp support</b><small>+234 903 010 8446</small></span></a>
   <a href={phone}><Phone/><span><b>Call support</b><small>+234 902 214 3559</small></span></a>
   <a href={email}><Mail/><span><b>Email support</b><small>support@moscat.com.ng</small></span></a>
  </section>

  <nav className="msi-bottom-nav">
   <Link to="/dashboard">Home</Link>
   <Link to="/dashboard/transactions">History</Link>
   <Link to="/services">Services</Link>
   <Link to="/dashboard/profile">Settings</Link>
  </nav>
 </main>;
}
