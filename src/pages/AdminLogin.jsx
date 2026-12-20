
import React,{useState} from "react";
import {Link,useNavigate} from "react-router-dom";
import {supabase} from "../lib/supabase";
import {ShieldCheck,ArrowRight,Lock,Mail} from "lucide-react";
import {MoscatLogo,MoscatAvatar} from "../components/MoscatBrand";
import "../components/AuthPage.css";
import "../components/AuthExperience.css";

const ADMIN_EMAIL="developer.mosco.dev@gmail.com";
const EXPIRY_KEY="moscat_admin_expires_at";

export default function AdminLogin(){
 const navigate=useNavigate();
 const [email,setEmail]=useState(ADMIN_EMAIL);
 const [code,setCode]=useState("");
 const [step,setStep]=useState("email");
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");

 async function sendCode(e){
  e?.preventDefault();setBusy(true);setMessage("");
  try{
   if(email.trim().toLowerCase()!==ADMIN_EMAIL)throw Error("Only the registered administrator email is allowed.");
   const {error}=await supabase.auth.signInWithOtp({email:ADMIN_EMAIL,options:{shouldCreateUser:false}});
   if(error)throw error;
   setStep("code");
   setMessage("An eight-digit verification code was requested. Check your inbox.");
  }catch(error){setMessage(error.message||"Could not send verification code.");}
  finally{setBusy(false);}
 }

 async function verifyCode(e){
  e.preventDefault();setBusy(true);setMessage("");
  try{
   if(!/^\d{8}$/.test(code.trim()))throw Error("Enter the complete eight-digit code.");
   const {data,error}=await supabase.auth.verifyOtp({email:ADMIN_EMAIL,token:code.trim(),type:"email"});
   if(error)throw error;
   const user=data.user;
   if(user?.email?.toLowerCase()!==ADMIN_EMAIL||user?.app_metadata?.role!=="admin"){
    await supabase.auth.signOut();
    throw Error("This account does not have administrator permissions.");
   }
   sessionStorage.setItem(EXPIRY_KEY,String(Date.now()+20*60*1000));
   navigate("/admin",{replace:true});
  }catch(error){setMessage(error.message||"Code verification failed.");}
  finally{setBusy(false);}
 }

 return <main className="mos-auth">
  <MoscatLogo admin/>
  <section className="mos-auth-card">
   <div className="mos-auth-welcome">
    <MoscatAvatar name="MOSCAT Administrator" admin size={112}/>
    <div><small>RESTRICTED ACCESS</small><h1>Administrator Login</h1></div>
   </div>
   <p className="auth-intro">Secure access for authorised MOSCAT administrators.</p>
   {step==="email"?<form onSubmit={sendCode}>
    <label>ADMIN EMAIL<div className="mos-password"><Mail size={18}/><input type="email" value={email} onChange={e=>setEmail(e.target.value)} autoComplete="email" required/></div></label>
    <button className="mos-primary-btn" disabled={busy}>{busy?"Sending…":"Send 8-Digit Code"} <ArrowRight size={18}/></button>
   </form>:<form onSubmit={verifyCode}>
    <label>8-DIGIT VERIFICATION CODE<div className="mos-password"><Lock size={18}/><input type="text" inputMode="numeric" autoComplete="one-time-code" maxLength={8} placeholder="Enter 8-digit code" value={code} onChange={e=>setCode(e.target.value.replace(/\D/g,"").slice(0,8))} required/></div></label>
    <button className="mos-primary-btn" disabled={busy||code.length!==8}>{busy?"Verifying…":"Verify & Enter Admin Panel"} <ShieldCheck size={18}/></button>
    <button type="button" className="auth-text-btn" disabled={busy} onClick={()=>{setCode("");sendCode();}}>Resend code</button>
    <button type="button" className="auth-text-btn" disabled={busy} onClick={()=>{setStep("email");setCode("");setMessage("");}}>Change email</button>
   </form>}
   {message&&<p className="mos-message" role="status">{message}</p>}
   <Link to="/login" className="mos-back">← Customer login</Link>
  </section>
 </main>;
}
