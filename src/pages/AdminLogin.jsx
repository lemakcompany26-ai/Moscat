
import React,{useEffect,useState} from "react";
import {Link,useLocation,useNavigate} from "react-router-dom";
import {supabase} from "../lib/supabase";
import {Lock,ShieldCheck,ArrowRight} from "lucide-react";
import "../components/AuthPage.css";

const ADMIN_EMAIL="developer.mosco.dev@gmail.com";
const EXPIRY_KEY="moscat_admin_expires_at";
const PENDING_KEY="moscat_admin_reauth_pending";
const SESSION_DURATION=20*60*1000;

export default function AdminLogin(){
 const navigate=useNavigate();
 const location=useLocation();

 const [email,setEmail]=useState(ADMIN_EMAIL);
 const [password,setPassword]=useState("");
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState(
  location.state?.message||""
 );

 useEffect(()=>{
  if(new URLSearchParams(window.location.search).get("renew")!=="1")
   return;

  let active=true;

  const renew=async()=>{
   try{
    const {data:{session},error}=await supabase.auth.getSession();
    if(error)throw error;
    if(!session)return;

    const {data,error:userError}=await supabase.auth.getUser(
     session.access_token
    );
    if(userError)throw userError;

    if(
     data.user?.email?.toLowerCase()!==ADMIN_EMAIL||
     data.user?.app_metadata?.role!=="admin"
    ){
     await supabase.auth.signOut();
     if(active)setMessage("This account is not authorized.");
     return;
    }

    sessionStorage.setItem(
     EXPIRY_KEY,
     String(Date.now()+SESSION_DURATION)
    );
    sessionStorage.removeItem(PENDING_KEY);

    if(active)navigate("/admin",{replace:true});
   }catch(error){
    if(active)setMessage(error.message||"Could not renew admin access.");
   }
  };

  const {data:{subscription}}=
   supabase.auth.onAuthStateChange(event=>{
    if(event==="SIGNED_IN"){
     window.setTimeout(()=>{
      if(active)renew();
     },0);
    }
   });

  // Handles a session already restored by Supabase.
  window.setTimeout(()=>{
   if(active)renew();
  },300);

  return ()=>{
   active=false;
   subscription.unsubscribe();
  };
 },[navigate]);

 async function login(e){
  e.preventDefault();
  setBusy(true);
  setMessage("");

  try{
   if(email.trim().toLowerCase()!==ADMIN_EMAIL){
    throw Error("Only the registered administrator email is allowed.");
   }

   const {data,error}=await supabase.auth.signInWithPassword({
    email:ADMIN_EMAIL,
    password
   });

   if(error)throw error;

   if(
    data.user?.email?.toLowerCase()!==ADMIN_EMAIL||
    data.user?.app_metadata?.role!=="admin"
   ){
    await supabase.auth.signOut();
    throw Error("This account does not have administrator permissions.");
   }

   sessionStorage.setItem(
    EXPIRY_KEY,
    String(Date.now()+SESSION_DURATION)
   );
   sessionStorage.removeItem(PENDING_KEY);

   navigate("/admin",{replace:true});
  }catch(error){
   setMessage(error.message||"Admin login failed.");
  }finally{
   setBusy(false);
  }
 }

 async function sendConfirmation(){
  setBusy(true);
  setMessage("");

  try{
   sessionStorage.setItem(PENDING_KEY,"1");

   const {error}=await supabase.auth.signInWithOtp({
    email:ADMIN_EMAIL,
    options:{
     shouldCreateUser:false,
     emailRedirectTo:
      window.location.origin+"/admin/login?renew=1"
    }
   });

   if(error)throw error;

   setMessage(
    "Admin sign-in link sent to "+ADMIN_EMAIL+
    ". Open the link to renew your dashboard session."
   );
  }catch(error){
   sessionStorage.removeItem(PENDING_KEY);
   setMessage(error.message||"Could not send confirmation email.");
  }finally{
   setBusy(false);
  }
 }

 return (
  <main className="mos-auth">
   <Link to="/" className="mos-brand">
    <span className="mos-brand-symbol">M</span>
    <b>MOSCAT</b>
   </Link>

   <section className="mos-auth-card">
    <div className="mos-auth-welcome">
     <div className="mos-auth-avatar">
      <ShieldCheck size={34}/>
     </div>
     <div>
      <small>RESTRICTED ACCESS</small>
      <h1>Admin Login</h1>
     </div>
    </div>

    <p className="auth-intro">
     Access the MOSCAT administration dashboard.
     Only the registered administrator can enter.
     Sessions expire after 20 minutes.
    </p>

    <form onSubmit={login}>
     <label>
      ADMIN EMAIL
      <input
       type="email"
       value={email}
       onChange={e=>setEmail(e.target.value)}
       autoComplete="username"
       required
      />
     </label>

     <label>
      ADMIN PASSWORD
      <div className="mos-password">
       <Lock size={18}/>
       <input
        type="password"
        value={password}
        onChange={e=>setPassword(e.target.value)}
        placeholder="Enter admin password"
        autoComplete="current-password"
        required
       />
      </div>
     </label>

     <button
      className="mos-primary-btn"
      type="submit"
      disabled={busy}
     >
      {busy?"Verifying…":"Enter Admin Dashboard"}
      <ArrowRight size={18}/>
     </button>
    </form>

    <button
     type="button"
     className="auth-text-btn"
     onClick={sendConfirmation}
     disabled={busy}
    >
     Send admin confirmation link
    </button>

    {message&&(
     <p className="mos-message" role="status">{message}</p>
    )}

    <Link to="/login" className="mos-back">
     ← Return to customer login
    </Link>
   </section>
  </main>
 );
}
