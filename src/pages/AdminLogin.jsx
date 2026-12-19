
import React,{useState} from "react";
import {Link,useNavigate} from "react-router-dom";
import {supabase} from "../lib/supabase";
import {ShieldCheck,ArrowRight,Lock,Mail} from "lucide-react";
import "../components/AuthPage.css";

const ADMIN_EMAIL="developer.mosco.dev@gmail.com";
const EXPIRY_KEY="moscat_admin_expires_at";
const SESSION_DURATION=20*60*1000;

export default function AdminLogin(){
 const navigate=useNavigate();
 const [email,setEmail]=useState(ADMIN_EMAIL);
 const [code,setCode]=useState("");
 const [step,setStep]=useState("email");
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");

 async function sendCode(e){
  e?.preventDefault();
  setBusy(true);
  setMessage("");
  try{
   if(email.trim().toLowerCase()!==ADMIN_EMAIL)
    throw Error("Only the registered administrator email is allowed.");

   const {error}=await supabase.auth.signInWithOtp({
    email:ADMIN_EMAIL,
    options:{shouldCreateUser:false}
   });
   if(error)throw error;
   setStep("code");
   setMessage("A six-digit sign-in code has been requested for "+ADMIN_EMAIL+". Check your inbox and spam folder.");
  }catch(error){
   setMessage(error.message||"Could not send admin verification code.");
  }finally{setBusy(false);}
 }

 async function verifyCode(e){
  e.preventDefault();
  setBusy(true);
  setMessage("");
  try{
   if(!/^\d{6}$/.test(code.trim()))
    throw Error("Enter the complete six-digit email code.");

   const {data,error}=await supabase.auth.verifyOtp({
    email:ADMIN_EMAIL,
    token:code.trim(),
    type:"email"
   });
   if(error)throw error;

   const user=data.user;
   if(user?.email?.toLowerCase()!==ADMIN_EMAIL||
      user?.app_metadata?.role!=="admin"){
    await supabase.auth.signOut();
    throw Error("This account does not have administrator permissions.");
   }

   sessionStorage.setItem(EXPIRY_KEY,String(Date.now()+SESSION_DURATION));
   navigate("/admin",{replace:true});
  }catch(error){
   setMessage(error.message||"Code verification failed.");
  }finally{setBusy(false);}
 }

 return (
  <main className="mos-auth">
   <Link to="/" className="mos-brand">
    <span className="mos-brand-symbol">M</span><b>MOSCAT</b>
   </Link>

   <section className="mos-auth-card">
    <div className="mos-auth-welcome">
     <div className="mos-auth-avatar"><ShieldCheck size={34}/></div>
     <div><small>RESTRICTED ACCESS</small><h1>Admin Login</h1></div>
    </div>

    <p className="auth-intro">
     Secure administrator access. A six-digit email verification code
     is required whenever your 20-minute admin session expires.
    </p>

    {step==="email"?(
     <form onSubmit={sendCode}>
      <label>ADMIN EMAIL
       <div className="mos-password">
        <Mail size={18}/>
        <input type="email" value={email}
         onChange={e=>setEmail(e.target.value)}
         autoComplete="email" required/>
       </div>
      </label>
      <button className="mos-primary-btn" type="submit" disabled={busy}>
       {busy?"Sending code…":"Send 6-Digit Code"} <ArrowRight size={18}/>
      </button>
     </form>
    ):(
     <form onSubmit={verifyCode}>
      <label>EMAIL VERIFICATION CODE
       <div className="mos-password">
        <Lock size={18}/>
        <input type="text" inputMode="numeric"
         autoComplete="one-time-code" maxLength={6}
         placeholder="Enter 6-digit code"
         value={code}
         onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,6))}
         required/>
       </div>
      </label>
      <button className="mos-primary-btn" type="submit" disabled={busy||code.length!==6}>
       {busy?"Verifying…":"Verify & Enter Dashboard"} <ArrowRight size={18}/>
      </button>
      <button type="button" className="auth-text-btn"
       disabled={busy} onClick={()=>{setCode("");sendCode();}}>
       Resend verification code
      </button>
      <button type="button" className="auth-text-btn"
       disabled={busy} onClick={()=>{setStep("email");setCode("");setMessage("");}}>
       Change email
      </button>
     </form>
    )}

    {message&&<p className="mos-message" role="status">{message}</p>}
    <Link to="/login" className="mos-back">← Return to customer login</Link>
   </section>
  </main>
 );
}
