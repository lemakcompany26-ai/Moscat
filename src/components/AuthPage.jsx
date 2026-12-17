
import React,{useState} from "react";
import {Link,useNavigate} from "react-router-dom";
import {supabase} from "../lib/supabase";
import "./AuthPage.css";

export default function AuthPage({type="login"}){
 const nav=useNavigate();
 const [show,setShow]=useState(false),[busy,setBusy]=useState(false),[message,setMessage]=useState(""),[promo,setPromo]=useState(""),[promoState,setPromoState]=useState("");
 const [recovery]=useState(type==="login"&&new URLSearchParams(window.location.search).get("mode")==="recovery");
 const register=type==="register",forgot=type==="forgot";
 const [form,setForm]=useState({fullName:"",username:"",email:"",password:""});
 const change=e=>setForm(p=>({...p,[e.target.name]:e.target.value}));
 async function validatePromo(){
  if(!promo.trim()){setPromoState("");return false}
  setPromoState("checking");
  const {data,error}=await supabase.functions.invoke("validate-promo-code",{body:{code:promo}});
  const valid=!error&&data?.valid===true;
  setPromoState(valid?"valid":"invalid");
  return valid;
 }
 async function submit(e){
  e.preventDefault();setBusy(true);setMessage("");
  try{
   if(register){
    if(promo.trim()&&!await validatePromo()){setMessage("This promo code is inactive, expired or invalid.");return}
    const {data,error}=await supabase.auth.signUp({
     email:form.email.trim(),password:form.password,
     options:{data:{full_name:form.fullName.trim(),username:form.username.trim(),promo_code:promo.trim().toUpperCase()}}
    });
    if(error)throw error;
    setMessage(data.session?"Account created successfully.":"Registration received. Check your email to confirm your account.");
   }else if(forgot){
    const {error}=await supabase.auth.resetPasswordForEmail(form.email.trim(),{redirectTo:window.location.origin+"/login?mode=recovery"});
    if(error)throw error;
    setMessage("Password recovery email sent. Check your inbox.");
   }else if(recovery){
    const {error}=await supabase.auth.updateUser({password:form.password});
    if(error)throw error;
    setMessage("Password updated. You can now sign in.");
    nav("/login",{replace:true});
   }else{
    const {error}=await supabase.auth.signInWithPassword({email:form.email.trim(),password:form.password});
    if(error)throw error;
    nav("/dashboard");
   }
  }catch(e){setMessage(e.message||"Something went wrong. Please try again.")}
  finally{setBusy(false)}
 }
 async function google(){
  setBusy(true);setMessage("");
  const {error}=await supabase.auth.signInWithOAuth({provider:"google",options:{redirectTo:window.location.origin+"/dashboard"}});
  if(error){setMessage(error.message);setBusy(false)}
 }
 return <main className="mos-auth">
  <Link to="/" className="mos-brand">MOSCAT<span>.</span></Link>
  <form className="mos-auth-card" onSubmit={submit}>
   <small className="auth-eyebrow">MOSCAT ACCOUNT</small>
   <h1>{register?"Create your account":recovery?"Choose a new password":forgot?"Reset password":"Welcome back"}</h1>
   <p>{register?"Create your MOSCAT account to access digital services.":forgot?"Enter your email to receive a password recovery link.":recovery?"Set a new password for your account.":"Sign in with your email and password to continue."}</p>
   {register&&<>
    <label>Full name<input name="fullName" value={form.fullName} onChange={change} autoComplete="name" required placeholder="Your full name"/></label>
    <label>Username<input name="username" value={form.username} onChange={change} autoComplete="username" minLength={3} required placeholder="Choose a username"/></label>
   </>}
   {!recovery&&<label>Email address<input name="email" type="email" value={form.email} onChange={change} autoComplete="email" required placeholder="you@example.com"/></label>}
   {register&&<label>Promo code <span className="auth-optional">(optional)</span>
    <div className="promo-input-wrap">
     <input value={promo} onChange={e=>{setPromo(e.target.value);setPromoState("")}} onBlur={validatePromo} placeholder="Enter promo code"/>
     {promoState==="valid"&&<span className="promo-valid">✓ Active</span>}
     {promoState==="invalid"&&<span className="promo-invalid">Invalid</span>}
     {promoState==="checking"&&<span className="promo-checking">Checking…</span>}
    </div>
   </label>}
   {(!forgot)&&<label>{recovery?"New password":"Password"}
    <div className="mos-password">
     <input name="password" value={form.password} onChange={change} autoComplete={register||recovery?"new-password":"current-password"} required minLength={8} type={show?"text":"password"} placeholder="At least 8 characters"/>
     <button type="button" onClick={()=>setShow(!show)}>{show?"Hide":"Show"}</button>
    </div>
   </label>}
   <button className="mos-primary-btn" disabled={busy} type="submit">{busy?"Please wait…":register?"Create account":recovery?"Update password":forgot?"Send recovery email":"Sign in"}</button>
   {!forgot&&!recovery&&<>
    <div className="auth-divider"><span>OR</span></div>
    <button className="auth-google-btn" disabled={busy} type="button" onClick={google}><b>G</b> Continue with Google</button>
   </>}
   {message&&<p className="mos-message" role="status">{message}</p>}
   <div className="mos-auth-links">
    {!register&&!forgot&&!recovery&&<Link to="/forgot-password">Forgot password?</Link>}
    {register?<span>Already registered? <Link to="/login">Sign in</Link></span>:<span>New to MOSCAT? <Link to="/register">Create account</Link></span>}
   </div>
   <Link to="/" className="mos-back">← Back to home</Link>
  </form>
 </main>;
}
