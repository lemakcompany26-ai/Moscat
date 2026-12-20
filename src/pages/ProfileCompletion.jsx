
import React,{useEffect,useState} from "react";
import {useNavigate} from "react-router-dom";
import {supabase} from "../lib/supabase";
import "../components/AuthPage.css";

export default function ProfileCompletion(){
 const navigate=useNavigate();
 const [user,setUser]=useState(null);
 const [loaded,setLoaded]=useState(false);
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [promoState,setPromoState]=useState("");
 const [referralCode,setReferralCode]=useState("");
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

    const urlCode=
     new URLSearchParams(window.location.search)
      .get("ref")?.trim().toUpperCase()||"";

    let storedCode="";
    try{
     storedCode=window.sessionStorage.getItem(
      "moscat_pending_referral_code"
     )||"";
    }catch{}

    const code=(
     urlCode||
     storedCode||
     user.user_metadata?.referral_code||
     ""
    ).trim().toUpperCase();

    setReferralCode(code);

    const {data:profile,error:profileError}=await supabase
     .from("profiles")
     .select("full_name,username,profile_completed")
     .eq("id",user.id)
     .maybeSingle();

    if(profileError)throw profileError;
    if(!active)return;

    if(profile?.profile_completed){
     if(code)await attachReferral(user,code);
     navigate("/dashboard",{replace:true});
     return;
    }

    const meta=user.user_metadata||{};
    setForm({
     full_name:profile?.full_name&&profile.full_name!=="MOSCAT Member"
      ?profile.full_name:meta.full_name||meta.name||"",
     username:profile?.username||"",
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

 async function attachReferral(currentUser,code){
  if(!code)return;
  const {error:metaError}=await supabase.auth.updateUser({
   data:{referral_code:code}
  });
  if(metaError)throw metaError;

  const {data,error}=await supabase.rpc(
   "moscat_attach_referral",
   {p_referral_code:code}
  );
  if(error)throw error;

  try{
   window.sessionStorage.removeItem("moscat_pending_referral_code");
  }catch{}
  return data;
 }

 async function checkPromo(){
  const code=form.promo_code.trim().toUpperCase();
  if(!code){setPromoState("");return true;}

  setPromoState("checking");
  try{
   const {data,error}=await supabase.functions.invoke(
    "validate-promo-code",{body:{code}}
   );
   if(error)throw error;
   const valid=data?.valid===true||
    data?.is_valid===true||
    data?.result?.is_valid===true;
   setPromoState(valid?"valid":"invalid");
   return valid;
  }catch{
   setPromoState("invalid");
   return false;
  }
 }

 async function submit(e){
  e.preventDefault();
  if(!user)return;

  setBusy(true);
  setMessage("");

  try{
   const full_name=form.full_name.trim();
   const username=form.username.trim().toLowerCase();
   const promo_code=form.promo_code.trim().toUpperCase();

   if(full_name.length<3)throw Error("Enter your full name.");
   if(!/^[a-z0-9_]{3,30}$/.test(username))
    throw Error("Username must be 3–30 characters using letters, numbers or underscores.");

   if(promo_code&&!await checkPromo())
    throw Error("This promo code is invalid, expired or inactive.");

   const {error:saveError}=await supabase.from("profiles").upsert({
    id:user.id,
    full_name,
    username,
    email:user.email,
    profile_completed:true
   },{onConflict:"id"});

   if(saveError)throw saveError;

   const {error:metaError}=await supabase.auth.updateUser({
    data:{
     full_name,
     username,
     promo_code,
     ...(referralCode?{referral_code:referralCode}:{})
    }
   });
   if(metaError)throw metaError;

   if(referralCode){
    const {error:refError}=await supabase.rpc(
     "moscat_attach_referral",
     {p_referral_code:referralCode}
    );
    if(refError)throw refError;

    try{
     window.sessionStorage.removeItem("moscat_pending_referral_code");
    }catch{}
   }

   navigate("/dashboard",{
    replace:true,
    state:{welcome:true}
   });
  }catch(error){
   setMessage(error.message||"Unable to save your profile.");
  }finally{
   setBusy(false);
  }
 }

 if(!loaded)return <main className="mos-auth">
  <section className="mos-auth-card">Loading your account…</section>
 </main>;

 return <main className="mos-auth">
  <section className="mos-auth-card">
   <div className="mos-auth-welcome">
    <div className="mos-auth-avatar">M</div>
    <div><small>MOSCAT ACCOUNT</small><h1>Complete your profile</h1></div>
   </div>

   <p className="auth-intro">
    Complete your details before accessing your MOSCAT dashboard.
   </p>

   <form onSubmit={submit}>
    <label>FULL NAME
     <input value={form.full_name}
      onChange={e=>setForm({...form,full_name:e.target.value})}
      placeholder="Enter your real full name" required/>
    </label>

    <label>USERNAME
     <input value={form.username}
      onChange={e=>setForm({...form,username:e.target.value.toLowerCase()})}
      placeholder="Choose a username" minLength={3} required/>
    </label>

    <label>PROMO CODE <small>(OPTIONAL)</small>
     <input value={form.promo_code}
      onChange={e=>{
       setForm({...form,promo_code:e.target.value.toUpperCase()});
       setPromoState("");
      }}
      onBlur={()=>form.promo_code.trim()&&checkPromo()}
      placeholder="Enter an active promo code"/>
     {promoState==="checking"&&<small>Checking code…</small>}
     {promoState==="valid"&&<small style={{color:"#5cdb9b"}}>✓ Active promo code</small>}
     {promoState==="invalid"&&<small style={{color:"#ff8298"}}>Invalid or inactive code</small>}
    </label>

    <button className="mos-primary-btn" disabled={busy||!user}>
     {busy?"Saving your profile…":"Continue to dashboard →"}
    </button>
   </form>

   {message&&<p className="mos-message" role="status">{message}</p>}
  </section>
 </main>;
}
