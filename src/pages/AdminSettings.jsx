import "./AdminSettings.css";
import React,{useCallback,useEffect,useState} from "react";
import {RefreshCw,Send,CheckCircle2,Power,MessageSquare,Save} from "lucide-react";
import InnerPage from "../components/InnerPage";
import { adminSupabase as supabase } from "../lib/adminSupabase";

const moneyDate=v=>v?new Date(v).toLocaleString():"Not synced";

export default function AdminSettings(){
 const [tab,setTab]=useState("services");
 const [busy,setBusy]=useState("");
 const [message,setMessage]=useState("");
 const [services,setServices]=useState([]);
 const [replies,setReplies]=useState([]);
 const [threads,setThreads]=useState([]);
 const [selected,setSelected]=useState("");
 const [reply,setReply]=useState("");
 const [providerRows,setProviderRows]=useState([]);

 const notify=s=>setMessage(s);

 const loadServices=useCallback(async()=>{
  const [{data:catalog,error:a},{data:settings,error:b}]=await Promise.all([
   supabase.from("service_catalog").select("slug,name,category,description,is_active").order("display_order"),
   supabase.from("moscat_service_settings").select("service_slug,is_enabled,last_synced_at")
  ]);
  if(a)throw a;if(b)throw b;
  setServices((catalog||[]).map(s=>({...s,global_enabled:settings?.find(x=>x.service_slug===s.slug)?.is_enabled??true,last_synced_at:settings?.find(x=>x.service_slug===s.slug)?.last_synced_at})));
 },[]);

 const loadReplies=useCallback(async()=>{
  const {data,error}=await supabase.from("moscat_support_auto_replies").select("*").order("slot");
  if(error)throw error;
  setReplies(data||[]);
 },[]);

 const loadInbox=useCallback(async()=>{
  const {data,error}=await supabase.from("moscat_support_messages").select("*").order("created_at",{ascending:false}).limit(200);
  if(error)throw error;
  const ids=[...new Set((data||[]).map(x=>x.user_id))];
  let profiles=[];
  if(ids.length){
   const result=await supabase.from("profiles").select("id,full_name,email,username").in("id",ids);
   if(!result.error)profiles=result.data||[];
  }
  const map=new Map(profiles.map(p=>[p.id,p]));
  setThreads((data||[]).map(x=>({...x,profile:map.get(x.user_id)||{}})));
 },[]);

 const loadAll=useCallback(async()=>{
  setBusy("load");notify("");
  try{await Promise.all([loadServices(),loadReplies(),loadInbox()]);}
  catch(e){notify(e.message||"Could not load admin settings.");}
  finally{setBusy("");}
 },[loadServices,loadReplies,loadInbox]);

 useEffect(()=>{loadAll();},[loadAll]);

 useEffect(()=>{
  const channel=supabase.channel("moscat-admin-support-live")
   .on("postgres_changes",{event:"*",schema:"public",table:"moscat_support_messages"},()=>loadInbox())
   .subscribe();
  return ()=>supabase.removeChannel(channel);
 },[loadInbox]);

 async function toggleService(service){
  setBusy("service:"+service.slug);notify("");
  try{
   const next=!service.global_enabled;
   const {data:{user}}=await supabase.auth.getUser();
   const {error}=await supabase.from("moscat_service_settings").upsert({
    service_slug:service.slug,is_enabled:next,updated_by:user?.id,updated_at:new Date().toISOString()
   },{onConflict:"service_slug"});
   if(error)throw error;
   setServices(old=>old.map(x=>x.slug===service.slug?{...x,global_enabled:next}:x));
   notify(`${service.name} ${next?"enabled":"disabled"}.`);
  }catch(e){notify(e.message||"Could not update service.");}
  finally{setBusy("");}
 }

 async function saveAutoReply(item){
  setBusy("reply:"+item.slot);notify("");
  try{
   const {data:{user}}=await supabase.auth.getUser();
   const {error}=await supabase.from("moscat_support_auto_replies").upsert({
    id:item.id,slot:item.slot,label:item.label,body:item.body,is_active:item.is_active,updated_by:user?.id
   },{onConflict:"slot"});
   if(error)throw error;
   notify(`Auto-reply ${item.slot} saved.`);
  }catch(e){notify(e.message||"Could not save auto-reply.");}
  finally{setBusy("");}
 }

 async function sendReply(){
  if(!selected||!reply.trim())return;
  setBusy("send");notify("");
  try{
   const {data:{user}}=await supabase.auth.getUser();
   const {error}=await supabase.from("moscat_support_messages").insert({
    user_id:selected,sender_role:"admin",body:reply.trim(),status:"open"
   });
   if(error)throw error;
   setReply("");
   await loadInbox();
   notify("Reply sent.");
  }catch(e){notify(e.message||"Reply could not be sent.");}
  finally{setBusy("");}
 }

 async function resolveThread(userId){
  setBusy("resolve:"+userId);
  try{
   const {error}=await supabase.from("moscat_support_messages").update({status:"resolved",updated_at:new Date().toISOString()})
    .eq("user_id",userId).neq("status","resolved");
   if(error)throw error;
   await loadInbox();notify("Support conversation marked resolved.");
  }catch(e){notify(e.message||"Could not update support status.");}
  finally{setBusy("");}
 }

 async function testProviders(){
  setBusy("providers");notify("");
  try{
   const {data,error}=await supabase.functions.invoke("moscat-provider-health",{body:{providers:["bigisub","paystack","fleexa"]}});
   if(error)throw error;
   setProviderRows(data?.providers||data?.results||[]);
   notify("Provider health check completed.");
  }catch(e){notify(e.message||"Provider health check failed.");}
  finally{setBusy("");}
 }

 const conversations=[...new Set(threads.map(x=>x.user_id))];
 const messages=threads.filter(x=>x.user_id===selected).sort((a,b)=>new Date(a.created_at)-new Date(b.created_at));

 return <InnerPage title="Platform Settings" desc="Manage service availability, provider checks and website support.">
  <div className="mos-admin-settings">
   <nav className="mas-tabs">
    {[["services","Services"],["support","Website Support"],["replies","Auto-replies"],["providers","Providers"]].map(([key,label])=>
     <button key={key} className={tab===key?"active":""} onClick={()=>setTab(key)}>{label}</button>
    )}
   </nav>

   {message&&<div className="mas-notice" role="status">{message}</div>}

   {tab==="services"&&<section className="mas-panel">
    <div className="mas-heading"><div><small>PLATFORM CONTROL</small><h2>Global service controls</h2><p>Disabled services are blocked by the backend purchase checks.</p></div><button onClick={loadAll} disabled={!!busy}><RefreshCw size={15}/> Refresh</button></div>
    {services.map(s=><article className="mas-service" key={s.slug}>
     <div><b>{s.name}</b><small>{s.category} · {s.slug}</small><small>Last catalogue sync: {moneyDate(s.last_synced_at)}</small></div>
     <span className={s.global_enabled?"mas-on":"mas-off"}>{s.global_enabled?"ENABLED":"DISABLED"}</span>
     <button disabled={!!busy} onClick={()=>toggleService(s)}><Power size={15}/>{busy==="service:"+s.slug?"Saving…":s.global_enabled?"Disable":"Enable"}</button>
    </article>)}
   </section>}

   {tab==="support"&&<section className="mas-panel">
    <div className="mas-heading"><div><small>LIVE WEBSITE MESSAGES</small><h2>Support inbox</h2><p>Customer messages update automatically.</p></div><button onClick={loadInbox}><RefreshCw size={15}/> Refresh</button></div>
    <div className="mas-inbox">
     <aside className="mas-thread-list">
      {!conversations.length&&<p>No support messages yet.</p>}
      {conversations.map(id=>{
       const last=threads.find(x=>x.user_id===id);
       return <button key={id} className={selected===id?"active":""} onClick={()=>setSelected(id)}>
        <b>{last?.profile?.full_name||last?.profile?.email||"MOSCAT user"}</b>
        <small>{last?.body?.slice(0,65)}</small>
        <small>{last?.status||"open"}</small>
       </button>;
      })}
     </aside>
     <div className="mas-chat">
      {!selected?<p>Select a customer conversation.</p>:<>
       <div className="mas-chat-messages">{messages.map(m=><article key={m.id} className={m.sender_role==="admin"?"admin":"customer"}>
        <small>{m.sender_role==="admin"?"MOSCAT Support":"Customer"} · {moneyDate(m.created_at)}</small><p>{m.body}</p>
       </article>)}</div>
       <textarea value={reply} onChange={e=>setReply(e.target.value)} placeholder="Write a reply to this customer…"/>
       <div className="mas-chat-actions">
        <button disabled={!reply.trim()||!!busy} onClick={sendReply}><Send size={15}/>{busy==="send"?"Sending…":"Send reply"}</button>
        <button disabled={!!busy} onClick={()=>resolveThread(selected)}><CheckCircle2 size={15}/> Resolve</button>
       </div>
      </>}
     </div>
    </div>
   </section>}

   {tab==="replies"&&<section className="mas-panel">
    <small>USER SUPPORT QUICK RESPONSES</small><h2>Five configurable auto-replies</h2>
    <p>These responses appear as buttons beneath the support conversation on the customer website.</p>
    {replies.map(item=><article className="mas-reply-editor" key={item.slot}>
     <label>Button {item.slot} label<input value={item.label} onChange={e=>setReplies(old=>old.map(x=>x.slot===item.slot?{...x,label:e.target.value}:x))}/></label>
     <label>Reply text<textarea value={item.body} onChange={e=>setReplies(old=>old.map(x=>x.slot===item.slot?{...x,body:e.target.value}:x))}/></label>
     <label className="mas-check"><input type="checkbox" checked={item.is_active} onChange={e=>setReplies(old=>old.map(x=>x.slot===item.slot?{...x,is_active:e.target.checked}:x))}/> Active</label>
     <button disabled={!!busy} onClick={()=>saveAutoReply(item)}><Save size={15}/>{busy==="reply:"+item.slot?"Saving…":"Save reply"}</button>
    </article>)}
    {!replies.length&&<p>No auto-replies were returned by the database.</p>}
   </section>}

   {tab==="providers"&&<section className="mas-panel">
    <small>SERVER CONNECTION STATUS</small><h2>Provider connections</h2>
    <p>Run a read-only health check. Secret values are never displayed.</p>
    <button onClick={testProviders} disabled={!!busy}>{busy==="providers"?"Testing…":"Test provider connections"}</button>
    {providerRows.map((x,i)=><article className="mas-service" key={x.provider||i}>
     <b>{x.provider||x.name||"Provider"}</b><span>{x.message||x.status||"Check completed"}</span>
    </article>)}
    <p>Provider catalogue pricing must be fetched and verified by the server. This screen does not expose provider wholesale costs.</p>
   </section>}
  </div>
 </InnerPage>;
}
