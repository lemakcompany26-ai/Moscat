
import React,{useState} from "react";
import {Link,useNavigate} from "react-router-dom";
import {supabase} from "../lib/supabase";
import "./AuthPage.css";

export default function AuthPage({type="login"}){
 const nav=useNavigate(),register=type==="register",forgot=type==="forgot";
 const [step,setStep]=useState("form"),[busy,setBusy]=useState(false),[message,setMessage]=useState("");
 const [show,setShow]=useState(false),[promo,setPromo]=useState(""),[promoState,setPromoState]=useState("");
 const [form,setForm]=useState({fullName:"",username:"",email:"",password:"",token:""});
 const email=form.email.trim().toLowerCase();
 const change=e=>setForm(p=>({...p,[e.target.name]:e.target.value}));

 async function validatePromo(){
  if(!promo.trim())return true;
  setPromoState("checking");
  const {data,error}=await supabase.functions.invoke(
   "validate-promo-code",
   {body:{code:promo.trim().toUpperCase()}}
  );
  const valid=!error&&(
   data?.valid===true||
   data?.is_valid===true||
   data?.result?.is_valid===true
  );
  setPromoState(valid?"valid":"invalid");
  return valid;
 }

 async function sendCode(e){
  e.preventDefault();
  setBusy(true);
  setMessage("");
  try{
   if(!email)throw Error("Enter your email address.");

   if(register){
    if(!form.fullName.trim()||!form.username.trim())
     throw Error("Enter your full name and username.");
    if(form.password.length<8)
     throw Error("Password must contain at least 8 characters.");
    if(promo.trim()&&!await validatePromo())
     throw Error("This promo code is invalid, expired or inactive.");

    const {error}=await supabase.auth.signUp({
     email,
     password:form.password,
     options:{
      data:{
       full_name:form.fullName.trim(),
       username:form.username.trim(),
       promo_code:promo.trim().toUpperCase()
      },
      emailRedirectTo:location.origin+"/login"
     }
    });
    if(error)throw error;
    setStep("verify-register");
    setMessage("A 6-digit verification code has been sent to your email.");

   }else if(forgot){
    const {error}=await supabase.auth.resetPasswordForEmail(email,{
     redirectTo:location.origin+"/login?mode=recovery"
    });
    if(error)throw error;
    setStep("verify-recovery");
    setMessage("A 6-digit recovery code has been sent to your email.");

   }else{
    const {error}=await supabase.auth.signInWithOtp({
     email,
     options:{shouldCreateUser:false}
    });
    if(error)throw error;
    setStep("verify-login");
    setMessage("A 6-digit sign-in code has been sent to your email.");
   }
  }catch(err){
   setMessage(err.message||"Unable to send the code.");
  }finally{
   setBusy(false);
  }
 }

 async function verify(e){
  e.preventDefault();
  setBusy(true);
  setMessage("");
  try{
   const token=form.token.replace(/\D/g,"").slice(0,6);
   if(token.length!==6)throw Error("Enter the complete 6-digit code.");

   const otpType=
    step==="verify-recovery"?"recovery":
    step==="verify-register"?"signup":"email";

   const {error}=await supabase.auth.verifyOtp({
    email,token,type:otpType
   });
   if(error)throw error;

   if(step==="verify-recovery"){
    setStep("new-password");
    setForm(p=>({...p,token:"",password:""}));
    setMessage("Email verified. Set your new password.");
   }else{
    nav("/dashboard",{replace:true});
   }
  }catch(err){
   setMessage(err.message||"Invalid or expired code.");
  }finally{
   setBusy(false);
  }
 }

 async function updatePassword(e){
  e.preventDefault();
  setBusy(true);
  setMessage("");
  try{
   if(form.password.length<8)
    throw Error("Password must contain at least 8 characters.");
   const {error}=await supabase.auth.updateUser({
    password:form.password
   });
   if(error)throw error;
   await supabase.auth.signOut();
   nav("/login",{replace:true});
  }catch(err){
   setMessage(err.message||"Password update failed.");
  }finally{
   setBusy(false);
  }
 }

 async function resend(){
  setBusy(true);
  setMessage("");
  try{
   const result=step==="verify-recovery"
    ?await supabase.auth.resetPasswordForEmail(email,{
      redirectTo:location.origin+"/login?mode=recovery"
     })
    :step==="verify-register"
     ?await supabase.auth.resend({type:"signup",email})
     :await supabase.auth.signInWithOtp({
       email,options:{shouldCreateUser:false}
      });

   if(result.error)throw result.error;
   setMessage("A new code has been sent.");
  }catch(err){
   setMessage(err.message||"Unable to resend code.");
  }finally{
   setBusy(false);
  }
 }

 async function google(){
  setBusy(true);
  setMessage("");

  try {
    const { error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: {
        redirectTo: `${window.location.origin}/dashboard`,
        queryParams: { prompt: "select_account" }
      }
    });

    if (error) throw error;
  } catch (err) {
    setMessage(err.message || "Google sign-in failed. Please try again.");
    setBusy(false);
  }
 }

 const verifying=step.startsWith("verify");

 return <main className="mos-auth">
  <Link to="/" className="mos-brand">
   MOSCAT<span>.</span>
  </Link>

  <section className="mos-auth-card">
   <small className="auth-eyebrow">MOSCAT SECURE ACCOUNT</small>

   <h1>
    {verifying?"Verify your email":
     step==="new-password"?"Create a new password":
     register?"Create your account":
     forgot?"Reset password":"Welcome back"}
   </h1>

   <p className="auth-intro">
    {verifying
     ?<>Enter the 6-digit code sent to <b>{email}</b>.</>
     :step==="new-password"
      ?"Your email is verified. Choose a new password."
      :register
       ?"Create an account to access MOSCAT digital services."
       :forgot
        ?"We will send a one-time recovery code to your email."
        :"Sign in securely with a one-time email code."}
   </p>

   {step==="form"&&<form onSubmit={sendCode}>
    {register&&<>
     <label>Full name
      <input name="fullName" value={form.fullName}
       onChange={change} autoComplete="name"
       required placeholder="Your full name"/>
     </label>

     <label>Username
      <input name="username" value={form.username}
       onChange={change} minLength={3}
       required placeholder="Choose a username"/>
     </label>
    </>}

    <label>Email address
     <input name="email" type="email" value={form.email}
      onChange={change} autoComplete="email"
      required placeholder="you@example.com"/>
    </label>

    {register&&<>
     <label>Password
      <div className="mos-password">
       <input name="password" value={form.password}
        onChange={change} minLength={8} required
        type={show?"text":"password"}
        placeholder="At least 8 characters"/>
       <button type="button" onClick={()=>setShow(!show)}>
        {show?"Hide":"Show"}
       </button>
      </div>
     </label>

     <label>Promo code <span className="auth-optional">(optional)</span>
      <div className="promo-input-wrap">
       <input value={promo}
        onChange={e=>{
         setPromo(e.target.value.toUpperCase());
         setPromoState("");
        }}
        onBlur={()=>promo.trim()&&validatePromo()}
        placeholder="Enter promo code"/>
       {promoState==="valid"&&
        <span className="promo-valid">✓ Active</span>}
       {promoState==="invalid"&&
        <span className="promo-invalid">Invalid</span>}
       {promoState==="checking"&&
        <span className="promo-checking">Checking…</span>}
      </div>
     </label>
    </>}

    <button className="mos-primary-btn" disabled={busy}>
     {busy?"Please wait…":
      register?"Create account & send code":
      forgot?"Send recovery code":"Send sign-in code"}
    </button>

    {!forgot&&<>
     <div className="auth-divider"><span>OR</span></div>
     <button type="button" className="auth-google-btn"
      onClick={google} disabled={busy}>
      <span className="google-g">G</span>
      Continue with Google
     </button>
    </>}
   </form>}

   {verifying&&<form onSubmit={verify}>
    <label>6-digit email code
     <input className="otp-code-input" name="token"
      value={form.token}
      onChange={e=>setForm(p=>({
       ...p,
       token:e.target.value.replace(/\D/g,"").slice(0,6)
      }))}
      inputMode="numeric" autoComplete="one-time-code"
      maxLength={6} required placeholder="000000"/>
    </label>

    <button className="mos-primary-btn" disabled={busy}>
     {busy?"Verifying…":"Verify code"}
    </button>

    <button type="button" className="auth-text-btn"
     onClick={resend} disabled={busy}>
     Resend code
    </button>
   </form>}

   {step==="new-password"&&<form onSubmit={updatePassword}>
    <label>New password
     <div className="mos-password">
      <input name="password" value={form.password}
       onChange={change} minLength={8} required
       type={show?"text":"password"}
       placeholder="At least 8 characters"/>
      <button type="button" onClick={()=>setShow(!show)}>
       {show?"Hide":"Show"}
      </button>
     </div>
    </label>

    <button className="mos-primary-btn" disabled={busy}>
     {busy?"Updating…":"Update password"}
    </button>
   </form>}

   {message&&<p className="mos-message" role="status">{message}</p>}

   {step==="form"&&<div className="mos-auth-links">
    {!register&&!forgot&&<Link to="/forgot-password">Forgot password?</Link>}
    {register
     ?<span>Already registered? <Link to="/login">Sign in</Link></span>
     :<span>New to MOSCAT? <Link to="/register">Create account</Link></span>}
   </div>}

   <Link to="/" className="mos-back">← Back to home</Link>

   <div className="mos-passkey-note">
    <b>Biometric sign-in</b>
    <span>Passkey enrollment is not enabled yet. No biometric data is collected by this page.</span>
   </div>
  </section>
 </main>;
}
