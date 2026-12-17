import React,{useEffect,useState} from "react";
import InnerPage from "../components/InnerPage";
import {supabase} from "../lib/supabase";

export default function VirtualCards(){
 const [products,setProducts]=useState([]);
 const [form,setForm]=useState({card_type:"USD",full_name:"",email:"",phone:"",purpose:""});
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [notice,setNotice]=useState("");

 useEffect(()=>{
  supabase.from("virtual_card_products").select("*").eq("is_active",true)
   .then(({data,error})=>{
    if(error)setNotice(error.message);
    else setProducts(data||[]);
    setLoading(false);
   });
 },[]);

 async function submit(e){
  e.preventDefault();setSaving(true);setNotice("");
  try{
   const {data:{user},error:authError}=await supabase.auth.getUser();
   if(authError)throw authError;
   if(!user)throw new Error("Please sign in first.");
   const {error}=await supabase.from("virtual_card_applications").insert({
    user_id:user.id,card_type:form.card_type,full_name:form.full_name,
    email:form.email,phone:form.phone,purpose:form.purpose,status:"pending"
   });
   if(error)throw error;
   setNotice("Application submitted. Wait for administrator review.");
   setForm({card_type:"USD",full_name:"",email:"",phone:"",purpose:""});
  }catch(e){setNotice(e.message);}
  finally{setSaving(false);}
 }

 return <InnerPage title="Virtual Cards" desc="Apply for a virtual USD or naira card.">
  {notice&&<p className="mos-message">{notice}</p>}
  <div className="mos-content-card">
   <h2>Available card products</h2>
   {loading?<p>Loading card products…</p>:products.length?
    products.map(p=><div className="mos-admin-service" key={p.id}>
     <strong>{p.name||p.card_type||"Virtual card"}</strong>
     <small>{p.description||"Application subject to approval."}</small>
    </div>):<p>Card products are awaiting administrator setup.</p>}
  </div>
  <form className="mos-content-card" onSubmit={submit}>
   <h2>Card application</h2>
   <label>Card type<select value={form.card_type} onChange={e=>setForm({...form,card_type:e.target.value})}>
    <option value="USD">USD card</option><option value="NGN">Naira card</option>
   </select></label>
   {["full_name","email","phone","purpose"].map(k=><label key={k}>{k==="full_name"?"Full name":k==="email"?"Email":k==="phone"?"Phone number":"Purpose"}
    <input required value={form[k]} onChange={e=>setForm({...form,[k]:e.target.value})}/>
   </label>)}
   <p className="mos-form-note">The application fee and issuance price must be confirmed from the current administrator settings before payment. Submitting this form does not issue a card.</p>
   <button className="mos-primary-btn" disabled={saving}>{saving?"Submitting…":"Submit application"}</button>
  </form>
 </InnerPage>;
}
