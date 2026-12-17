
import React,{useEffect,useState} from "react";
import InnerPage from "../components/InnerPage";
import {supabase} from "../lib/supabase";

const APPLICATION_FEE=800;
const DEFAULT_USD_PRICE=3000;

export default function VirtualCards(){
 const [type,setType]=useState("USD");
 const [products,setProducts]=useState([]);
 const [applications,setApplications]=useState([]);
 const [form,setForm]=useState({
  full_name:"",email:"",phone:"",address:"",purpose:""
 });
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [notice,setNotice]=useState("");
 const [user,setUser]=useState(null);

 useEffect(()=>{
  let active=true;
  async function load(){
   try{
    const [{data:{user:u},error:authError},{data:p,error:productError}]=
     await Promise.all([
      supabase.auth.getUser(),
      supabase.from("virtual_card_products").select("*").eq("is_active",true)
     ]);
    if(authError)throw authError;
    if(productError)throw productError;
    if(!u)throw new Error("Please sign in first.");
    const {data:a,error:applicationError}=await supabase
     .from("virtual_card_applications")
     .select("id,card_type,status,created_at")
     .eq("user_id",u.id)
     .order("created_at",{ascending:false});
    if(applicationError)throw applicationError;
    if(active){
     setUser(u);
     setProducts(p||[]);
     setApplications(a||[]);
     setForm(v=>({...v,email:u.email||""}));
    }
   }catch(e){if(active)setNotice(e.message);}
   finally{if(active)setLoading(false);}
  }
  load();
  return()=>{active=false;};
 },[]);

 const product=products.find(p=>
  String(p.card_type||p.currency||"").toUpperCase()===type
 );
 const issuePrice=Number(
  product?.card_issue_price??product?.price??
  (type==="USD"?DEFAULT_USD_PRICE:0)
 );
 const total=APPLICATION_FEE+issuePrice;

 async function submit(e){
  e.preventDefault();
  setSaving(true);setNotice("");
  try{
   if(!user)throw new Error("Please sign in again.");
   if(!product)throw new Error("This card type is not configured by MOSCAT administration yet.");
   if(!Number.isFinite(issuePrice)||issuePrice<=0)
    throw new Error("Card issuance price is not configured.");
   const {error}=await supabase.from("virtual_card_applications").insert({
    user_id:user.id,
    card_type:type,
    full_name:form.full_name.trim(),
    email:form.email.trim(),
    phone:form.phone.trim(),
    purpose:form.purpose.trim(),
    status:"pending"
   });
   if(error)throw error;
   setNotice("Application submitted for review. No payment has been taken and no card has been issued yet.");
   const {data}=await supabase.from("virtual_card_applications")
    .select("id,card_type,status,created_at")
    .eq("user_id",user.id).order("created_at",{ascending:false});
   setApplications(data||[]);
  }catch(e){setNotice(e.message||"Application failed.");}
  finally{setSaving(false);}
 }

 return <InnerPage title="Virtual Cards" desc="Apply for a MOSCAT USD or NGN virtual card.">
  <div className="mc-card-page">
   {notice&&<p className="mos-message">{notice}</p>}

   <section className="mc-card-hero">
    <small>MOSCAT VIRTUAL CARDS</small>
    <h2>Your digital card, your control.</h2>
    <p>Apply for a virtual card and manage its settings after successful issuance.</p>
   </section>

   <section className="mc-otp-panel">
    <h3>CHOOSE CARD CURRENCY</h3>
    <div className="mc-card-types">
     <button className={type==="USD"?"chosen":""}
      onClick={()=>setType("USD")}>
      <span>🇺🇸</span><b>USD CARD</b><small>Dollar virtual card</small>
     </button>
     <button className={type==="NGN"?"chosen":""}
      onClick={()=>setType("NGN")}>
      <span>🇳🇬</span><b>NGN CARD</b><small>Naira virtual card</small>
     </button>
    </div>
   </section>

   <section className="mc-otp-panel">
    <h3>APPLICATION FEES</h3>
    <div className="mc-fee-row"><span>One-time application fee</span><b>₦800</b></div>
    <div className="mc-fee-row"><span>{type} card issuance reference</span>
     <b>{issuePrice>0?`₦${issuePrice.toLocaleString()}`:"Admin price pending"}</b>
    </div>
    <div className="mc-fee-total"><span>Total reference cost</span>
     <b>₦{total.toLocaleString()}</b>
    </div>
    <p className="mc-muted">Final charges are subject to administrator pricing and confirmation before payment.</p>
   </section>

   <form className="mc-otp-panel" onSubmit={submit}>
    <h3>CARD APPLICATION FORM</h3>
    <label>Full legal name
     <input required value={form.full_name}
      onChange={e=>setForm({...form,full_name:e.target.value})}
      placeholder="Enter your full name"/>
    </label>
    <label>Email address
     <input type="email" required value={form.email}
      onChange={e=>setForm({...form,email:e.target.value})}
      placeholder="Your email"/>
    </label>
    <label>Phone number
     <input type="tel" required value={form.phone}
      onChange={e=>setForm({...form,phone:e.target.value})}
      placeholder="+234..."/>
    </label>
    <label>Residential address
     <input required value={form.address}
      onChange={e=>setForm({...form,address:e.target.value})}
      placeholder="Your address"/>
    </label>
    <label>Purpose of card
     <select required value={form.purpose}
      onChange={e=>setForm({...form,purpose:e.target.value})}>
      <option value="">Select purpose</option>
      <option>Online shopping</option>
      <option>Subscriptions</option>
      <option>Travel</option>
      <option>Freelancing and business</option>
      <option>Other</option>
     </select>
    </label>
    <button className="mc-email-buy" disabled={saving||loading}>
     {saving?"Submitting…":"Submit card application"}
    </button>
    <p className="mc-muted">Submitting an application does not charge your wallet. Payment will be requested only through a verified checkout process.</p>
   </form>

   <section className="mc-otp-panel">
    <h3>MY CARD APPLICATIONS</h3>
    {loading?<p className="mc-muted">Loading applications…</p>:
     applications.length?applications.map(a=><div className="mc-live-row" key={a.id}>
      <div><b>{a.card_type} card</b><small>{new Date(a.created_at).toLocaleString()}</small></div>
      <span className="mc-card-status">{a.status}</span>
     </div>):<p className="mc-muted">Your applications will appear here.</p>}
   </section>

   <section className="mc-otp-panel">
    <h3>CARD SETTINGS</h3>
    <p className="mc-muted">Card details, freeze/unfreeze, renewal and spending controls will appear here after the issuer confirms card creation.</p>
   </section>
  </div>
 </InnerPage>;
}
