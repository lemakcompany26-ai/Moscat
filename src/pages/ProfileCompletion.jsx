
import React,{useEffect,useState} from "react";
import {useNavigate} from "react-router-dom";
import {supabase} from "../lib/supabase";

export default function ProfileCompletion(){
 const navigate=useNavigate();
 const [user,setUser]=useState(null);
 const [loaded,setLoaded]=useState(false);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [form,setForm]=useState({
  full_name:"",username:"",promo_code:""
 });

 useEffect(()=>{
  let active=true;

  async function load(){
   try{
    const {data:{user},error}=await supabase.auth.getUser();
    if(error||!user){
     navigate("/login",{replace:true});
     return;
    }
    if(!active)return;

    setUser(user);

    const {data:profile}=await supabase
     .from("profiles")
     .select("full_name,username")
     .eq("id",user.id)
     .maybeSingle();

    if(!active)return;

    const meta=user.user_metadata||{};
    setForm({
     full_name:profile?.full_name||meta.full_name||meta.name||"",
     username:profile?.username||meta.username||"",
     promo_code:meta.promo_code||""
    });
   }catch(error){
    if(active)setMessage(error.message||"Could not load your profile.");
   }finally{
    if(active)setLoaded(true);
   }
  }

  load();
  return()=>{active=false;};
 },[navigate]);

 async function submit(e){
  e.preventDefault();
  if(!user)return;

  setBusy(true);setMessage("");

  try{
   const full_name=form.full_name.trim();
   const username=form.username.trim().toLowerCase();
   const promo_code=form.promo_code.trim().toUpperCase();

   if(full_name.length<3)
    throw Error("Enter your full name.");

   if(!/^[a-z0-9_]{3,20}$/.test(username))
    throw Error("Username must be 3–20 characters using letters, numbers or underscores.");

   if(promo_code){
    const {data,error}=await supabase.functions.invoke(
     "validate-promo-code",
     {body:{code:promo_code}}
    );
    if(error||data?.valid!==true)
     throw Error("This promo code is invalid or inactive.");
   }

   const {error:profileError}=await supabase
    .from("profiles")
    .upsert({
     id:user.id,
     full_name,
     username,
     email:user.email
    },{onConflict:"id"});

   if(profileError)throw profileError;

   const {error:metaError}=await supabase.auth.updateUser({
    data:{full_name,username,promo_code}
   });

   if(metaError)throw metaError;

   navigate(
    user.app_metadata?.role==="admin"?"/admin":"/dashboard",
    {replace:true}
   );
  }catch(error){
   setMessage(error.message||"Unable to save your profile.");
  }finally{
   setBusy(false);
  }
 }

 if(!loaded){
  return <main className="mos-auth">
   <section className="mos-auth-card">
    Loading your Google profile…
   </section>
  </main>;
 }

 return <main className="mos-auth">
  <section className="mos-auth-card">
   <div className="mos-auth-welcome">
    <div className="mos-auth-avatar">M</div>
    <div>
     <small>MOSCAT ACCOUNT</small>
     <h1>Complete your profile</h1>
    </div>
   </div>

   <p className="auth-intro">
    Your Google email is verified. Complete these details
    before continuing to your MOSCAT dashboard.
   </p>

   <form onSubmit={submit}>
    <label>FULL NAME
     <input value={form.full_name}
      onChange={e=>setForm({...form,full_name:e.target.value})}
      placeholder="Enter your full name" required/>
    </label>

    <label>USERNAME
     <input value={form.username}
      onChange={e=>setForm({...form,username:e.target.value})}
      placeholder="Choose a username" required/>
    </label>

    <label>PROMO CODE (OPTIONAL)
     <input value={form.promo_code}
      onChange={e=>setForm({...form,promo_code:e.target.value.toUpperCase()})}
      placeholder="Enter promo code"/>
    </label>

    <button className="mos-primary-btn" disabled={busy||!user}>
     {busy?"Saving profile…":"Continue to dashboard →"}
    </button>
   </form>

   {message&&<p className="mos-message" role="status">{message}</p>}
  </section>
 </main>;
}
