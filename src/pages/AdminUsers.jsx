
import React,{useCallback,useEffect,useState} from "react";
import {supabase} from "../lib/supabase";
import InnerPage from "../components/InnerPage";

const money=n=>"₦"+Number(n||0).toLocaleString("en-NG",{minimumFractionDigits:2,maximumFractionDigits:2});

export default function AdminUsers(){
 const [users,setUsers]=useState([]);
 const [query,setQuery]=useState("");
 const [loading,setLoading]=useState(true);
 const [busy,setBusy]=useState("");
 const [message,setMessage]=useState("");

 const load=useCallback(async()=>{
  setLoading(true);setMessage("");
  try{
   const {data,error}=await supabase.from("profiles")
    .select("id,full_name,username,email,phone,created_at,referral_code")
    .order("created_at",{ascending:false}).limit(500);
   if(error)throw error;

   const ids=(data||[]).map(x=>x.id);
   let wallets=[];
   if(ids.length){
    const result=await supabase.from("wallets")
     .select("user_id,balance,currency").in("user_id",ids);
    if(result.error)throw result.error;
    wallets=result.data||[];
   }

   const map=Object.fromEntries(wallets.map(x=>[x.user_id,x]));
   setUsers((data||[]).map(x=>({...x,wallet:map[x.id]||null})));
  }catch(e){
   setMessage(e.message||"Unable to load customers.");
  }finally{setLoading(false);}
 },[]);

 useEffect(()=>{load();},[load]);

 const filtered=users.filter(u=>
  [u.full_name,u.username,u.email,u.phone,u.id]
   .some(v=>String(v||"").toLowerCase().includes(query.toLowerCase()))
 );

 async function resetPassword(user){
  if(!user.email)return setMessage("This customer has no email address.");
  setBusy(user.id);setMessage("");
  try{
   const {error}=await supabase.auth.resetPasswordForEmail(user.email,{
    redirectTo:window.location.origin+"/login?mode=recovery"
   });
   if(error)throw error;
   setMessage("Password recovery email requested for "+user.email);
  }catch(e){setMessage(e.message||"Could not send recovery email.");}
  finally{setBusy("");}
 }

 return <InnerPage title="Customers" desc="Registered MOSCAT accounts and wallet overview.">
  <section className="mos-content-card">
   <div style={{display:"flex",justifyContent:"space-between",gap:12,flexWrap:"wrap",alignItems:"center"}}>
    <div><h2>Customer directory</h2><p>{users.length} customer profiles loaded</p></div>
    <button onClick={load} disabled={loading}>{loading?"Loading…":"↻ Refresh"}</button>
   </div>

   <input value={query} onChange={e=>setQuery(e.target.value)}
    placeholder="Search name, username, email or phone…"
    style={{width:"100%",padding:14,margin:"14px 0",borderRadius:12,background:"#09090d",border:"1px solid #302b39",color:"#fff"}}/>

   {message&&<p className="mos-message" role="status">{message}</p>}
   {loading?<p>Loading customers…</p>:!filtered.length?<p>No matching customers.</p>:
    <div style={{overflowX:"auto"}}>
     <table style={{width:"100%",borderCollapse:"collapse",minWidth:650,textAlign:"left"}}>
      <thead><tr>{["Customer","Email / phone","Wallet balance","Joined","Action"].map(x=><th key={x} style={{padding:12,color:"#a783ff",fontSize:11}}>{x}</th>)}</tr></thead>
      <tbody>
       {filtered.map(u=><tr key={u.id} style={{borderTop:"1px solid #292630"}}>
        <td style={{padding:12}}>
         <b>{u.full_name||"MOSCAT customer"}</b>
         <small style={{display:"block",color:"#999",marginTop:5}}>@{u.username||"no-username"}</small>
        </td>
        <td style={{padding:12,fontSize:12}}>
         {u.email||"—"}<small style={{display:"block",color:"#999",marginTop:5}}>{u.phone||"No phone"}</small>
        </td>
        <td style={{padding:12,fontWeight:800}}>{money(u.wallet?.balance)}</td>
        <td style={{padding:12,fontSize:11}}>{u.created_at?new Date(u.created_at).toLocaleDateString():"—"}</td>
        <td style={{padding:12}}>
         <button disabled={busy===u.id} onClick={()=>resetPassword(u)}>
          {busy===u.id?"Sending…":"Send reset email"}
         </button>
        </td>
       </tr>)}
      </tbody>
     </table>
    </div>
   }
  </section>
 </InnerPage>;
}
