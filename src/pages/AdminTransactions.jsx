
import React,{useCallback,useEffect,useState} from "react";
import { adminSupabase as supabase } from "../lib/adminSupabase";
import InnerPage from "../components/InnerPage";

const money=n=>"₦"+Number(n||0).toLocaleString("en-NG",{minimumFractionDigits:2,maximumFractionDigits:2});

export default function AdminTransactions(){
 const [rows,setRows]=useState([]);
 const [filter,setFilter]=useState("all");
 const [search,setSearch]=useState("");
 const [loading,setLoading]=useState(true);
 const [message,setMessage]=useState("");

 const load=useCallback(async()=>{
  setLoading(true);setMessage("");
  try{
   const [wallet,bills,otp]=await Promise.all([
    supabase.from("wallet_transactions")
     .select("id,user_id,type,amount,currency,reference,description,status,created_at")
     .order("created_at",{ascending:false}).limit(300),
    supabase.from("bill_orders")
     .select("id,user_id,reference,service_slug,amount,status,recipient,created_at")
     .order("created_at",{ascending:false}).limit(300),
    supabase.from("otp_orders")
     .select("id,user_id,provider_name,service_type,service_name,amount,provider_cost,status,phone_number,email_address,created_at")
     .order("created_at",{ascending:false}).limit(300)
   ]);

   const error=wallet.error||bills.error||otp.error;
   if(error)throw error;

   const merged=[
    ...(wallet.data||[]).map(x=>({...x,kind:"Wallet",label:x.description||x.type,ref:x.reference})),
    ...(bills.data||[]).map(x=>({...x,kind:"Bill",label:x.service_slug,ref:x.reference})),
    ...(otp.data||[]).map(x=>({...x,kind:"OTP",label:x.service_name||x.service_type,ref:x.id,recipient:x.phone_number||x.email_address}))
   ].sort((a,b)=>new Date(b.created_at)-new Date(a.created_at));

   const ids=[...new Set(merged.map(x=>x.user_id).filter(Boolean))];
   let profiles=[];
   if(ids.length){
    const p=await supabase.from("profiles").select("id,full_name,email,username").in("id",ids);
    if(p.error)throw p.error;
    profiles=p.data||[];
   }
   const map=Object.fromEntries(profiles.map(x=>[x.id,x]));
   setRows(merged.map(x=>({...x,customer:map[x.user_id]?.full_name||map[x.user_id]?.username||map[x.user_id]?.email||"Customer"})));
  }catch(e){setMessage(e.message||"Could not load transaction records.");}
  finally{setLoading(false);}
 },[]);

 useEffect(()=>{load();},[load]);

 const visible=rows.filter(x=>{
  const typeOk=filter==="all"||x.kind.toLowerCase()===filter;
  const term=search.toLowerCase();
  const searchOk=[x.customer,x.ref,x.label,x.status,x.recipient,x.user_id]
   .some(v=>String(v||"").toLowerCase().includes(term));
  return typeOk&&searchOk;
 });

 return <InnerPage title="Transactions" desc="Unified wallet, bill and OTP transaction ledger.">
  <section className="mos-content-card">
   <div style={{display:"flex",justifyContent:"space-between",gap:12,alignItems:"center",flexWrap:"wrap"}}>
    <div><h2>Financial ledger</h2><p>{rows.length} records loaded</p></div>
    <button onClick={load} disabled={loading}>{loading?"Loading…":"↻ Refresh"}</button>
   </div>

   <input value={search} onChange={e=>setSearch(e.target.value)}
    placeholder="Search customer, reference, service…"
    style={{width:"100%",padding:14,margin:"14px 0",borderRadius:12,background:"#09090d",border:"1px solid #302b39",color:"#fff"}}/>

   <div style={{display:"flex",gap:8,flexWrap:"wrap",marginBottom:16}}>
    {["all","wallet","bill","otp"].map(x=><button key={x} onClick={()=>setFilter(x)}
     style={{padding:"9px 14px",borderRadius:20,border:"1px solid #40364e",background:filter===x?"#a783ff":"#111116",color:filter===x?"#10091e":"#fff"}}>
     {x==="all"?"All":x.toUpperCase()}
    </button>)}
   </div>

   {message&&<p className="mos-message" role="status">{message}</p>}
   {loading?<p>Loading transactions…</p>:!visible.length?<p>No matching transactions found.</p>:
    <div style={{overflowX:"auto"}}>
     <table style={{width:"100%",borderCollapse:"collapse",minWidth:760,textAlign:"left"}}>
      <thead><tr>{["Type","Customer","Service / description","Amount","Status","Reference","Date"].map(x=><th key={x} style={{padding:11,color:"#a783ff",fontSize:10}}>{x}</th>)}</tr></thead>
      <tbody>
       {visible.map((x,i)=><tr key={x.kind+"-"+x.id+"-"+i} style={{borderTop:"1px solid #292630"}}>
        <td style={{padding:11}}>{x.kind}</td>
        <td style={{padding:11}}>{x.customer}</td>
        <td style={{padding:11}}>{x.label||"—"}<small style={{display:"block",color:"#999",marginTop:4}}>{x.recipient||""}</small></td>
        <td style={{padding:11,fontWeight:800}}>{money(x.amount)}</td>
        <td style={{padding:11}}><span className={"ma-status "+String(x.status||"pending").toLowerCase()}>{x.status||"pending"}</span></td>
        <td style={{padding:11,fontSize:10}}>{x.ref||"—"}</td>
        <td style={{padding:11,fontSize:10}}>{x.created_at?new Date(x.created_at).toLocaleString():"—"}</td>
       </tr>)}
      </tbody>
     </table>
    </div>
   }
  </section>
 </InnerPage>;
}
