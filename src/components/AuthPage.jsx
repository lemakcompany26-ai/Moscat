
import React,{useState} from "react";
import {Link,useNavigate,useLocation} from "react-router-dom";
import {supabase} from "../lib/supabase";
import {
 Eye,EyeOff,Lock,Fingerprint,CheckCircle2,ArrowRight
} from "lucide-react";
import "./AuthPage.css";

const ADMIN_EMAIL="developer.mosco.dev@gmail.com";

const rules=[
 ["length",p=>p.length>=8,"At least 8 characters"],
 ["number",p=>/[0-9]/.test(p),"At least one number"],
 ["lower",p=>/[a-z]/.test(p),"One lowercase letter"],
 ["upper",p=>/[A-Z]/.test(p),"One uppercase letter"]
];

function destinationFor(user,requested){
 const isAdmin=
  user?.app_metadata?.role==="admin"||
  user?.email?.toLowerCase()===ADMIN_EMAIL;
 if(isAdmin)return "/admin";
 if(requested==="/admin")return "/dashboard";
 return requested||"/dashboard";
}

export default function AuthPage({type="login"}){
 const nav=useNavigate();
 const location=useLocation();
 const requested=location.state?.from||"/dashboard";
 const register=type==="register";
 const forgot=type==="forgot";

 const [step,setStep]=useState("form");
 const [busy,setBusy]=useState(false);
 const [message,setMessage]=useState("");
 const [show,setShow]=useState(false);
 const [promo,setPromo]=useState("");
 const [promoState,setPromoState]=useState("");
 const [form,setForm]=useState({
  fullName:"",username:"",email:"",
  password:"",confirm:"",token:""
 });

 const email=form.email.trim().toLowerCase();
 const password=form.password;
 const validPassword=
  rules.every(([,fn])=>fn(password))&&password===form.confirm;

 const change=e=>setForm(p=>({...p,[e.target.name]:e.target.value}));

 async function validatePromo(){
  if(!promo.trim()){setPromoState("");return true;}
  setPromoState("checking");
  try{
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
  }catch{
   setPromoState("invalid");
   return false;
  }
 }

 async function submit(e){
  e.preventDefault();
  setBusy(true);
  setMessage("");
  try{
   if(!email)throw Error("Enter your email address.");

   if(register){
    if(!form.fullName.trim())throw Error("Enter your full name.");
    if(form.username.trim().length<3)
     throw Error("Username must contain at least 3 characters.");
    if(!validPassword)
     throw Error("Complete the password checks and confirm your password.");
    if(promo.trim()&&!await validatePromo())
     throw Error("The promo code is invalid or inactive.");

    const referralCode=
     new URLSearchParams(window.location.search)
      .get("ref")?.trim().toUpperCase()||"";

    const {error}=await supabase.auth.signUp({
     email,
     password,
     options:{
      data:{
       full_name:form.fullName.trim(),
       username:form.username.trim().toLowerCase(),
       promo_code:promo.trim().toUpperCase(),
       referral_code:referralCode
      },
      emailRedirectTo:window.location.origin+"/login"
     }
    });
    if(error)throw error;
    setStep("verify-register");
    setMessage("Enter the 6-digit verification code sent to your email.");

   }else if(forgot){
    const {error}=await supabase.auth.resetPasswordForEmail(email,{
     redirectTo:window.location.origin+"/login?mode=recovery"
    });
    if(error)throw error;
    setStep("verify-recovery");
    setMessage("Enter the password recovery code sent to your email.");

   }else{
    const {data,error}=await supabase.auth.signInWithPassword({
     email,password
    });
    if(error)throw error;
    const target=destinationFor(data.user,requested);
    if(email===ADMIN_EMAIL&&data.user?.app_metadata?.role!=="admin"){
     await supabase.auth.signOut();
     throw Error("This email does not currently have the administrator role in Supabase.");
    }
    nav(target,{replace:true,state:{welcome:true}});
   }
  }catch(err){
   setMessage(err.message||"Unable to continue.");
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
   const recovery=step==="verify-recovery";
   const {data,error}=await supabase.auth.verifyOtp({
    email,token,type:recovery?"recovery":"signup"
   });
   if(error)throw error;
   if(recovery){
    setStep("new-password");
    setForm(p=>({...p,token:"",password:"",confirm:""}));
    setMessage("Email verified. Create your new password.");
   }else{
    const target=destinationFor(data.user,"/dashboard");
    nav(target,{replace:true,state:{welcome:true}});
   }
  }catch(err){
   setMessage(err.message||"Invalid or expired code.");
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
      redirectTo:window.location.origin+"/login?mode=recovery"
     })
    :await supabase.auth.resend({type:"signup",email});
   if(result.error)throw result.error;
   setMessage("A new verification code has been requested.");
  }catch(err){
   setMessage(err.message||"Unable to resend code.");
  }finally{
   setBusy(false);
  }
 }

 async function savePassword(e){
  e.preventDefault();
  setBusy(true);
  setMessage("");
  try{
   if(!validPassword)
    throw Error("Complete all password checks and confirm your password.");
   const {error}=await supabase.auth.updateUser({password});
   if(error)throw error;
   await supabase.auth.signOut();
   nav("/login",{replace:true});
  }catch(err){
   setMessage(err.message||"Password update failed.");
  }finally{
   setBusy(false);
  }
 }

 async function google(){
  setBusy(true);
  setMessage("");
  try{
   // Preserve the referral code while Google OAuth redirects away and back.
   const referralCode=
    new URLSearchParams(window.location.search)
     .get("ref")?.trim().toUpperCase()||"";
   if(referralCode){
    window.sessionStorage.setItem(
     "moscat_pending_referral_code",referralCode
    );
   }

   const {error}=await supabase.auth.signInWithOAuth({
    provider:"google",
    options:{
     redirectTo:window.location.origin+"/complete-profile",
     queryParams:{prompt:"select_account"}
    }
   });
   if(error)throw error;
  }catch(err){
   setMessage(err.message||"Google sign-in failed.");
   setBusy(false);
  }
 }

 async function biometric(){
  setBusy(true);
  setMessage("");
  try{
   if(!supabase.auth.signInWithPasskey)
    throw Error("Passkey sign-in is not available in this Supabase client.");
   const {error}=await supabase.auth.signInWithPasskey();
   if(error)throw error;
   const {data:{user}}=await supabase.auth.getUser();
   nav(destinationFor(user,requested),{
    replace:true,state:{welcome:true}
   });
  }catch(err){
   setMessage(err.message||"Passkey sign-in failed.");
  }finally{
   setBusy(false);
  }
 }

 const verifying=step.startsWith("verify");
 const heading=verifying?"Verify your email":
  step==="new-password"?"Create a new password":
  register?"Create your account":
  forgot?"Reset password":"Welcome Back";

 return(
  <main className="mos-auth">
   <Link to="/" className="mos-brand">
    <span className="mos-brand-mark">M</span><b>MOSCAT</b>
   </Link>
   <section className="mos-auth-card">
    <div className="mos-auth-welcome">
     <div className="mos-auth-avatar">
      {register?(form.fullName||"M").charAt(0).toUpperCase():"M"}
     </div>
     <div>
      <small>
       {register?"JOIN MOSCAT":
        forgot?"ACCOUNT RECOVERY":
        verifying?"EMAIL VERIFICATION":"WELCOME BACK"}
      </small>
      <h1>{heading}</h1>
     </div>
    </div>

    <p className="auth-intro">
     {verifying?
      <>Enter the 6-digit code sent to <b>{email}</b>.</>:
      step==="new-password"?
       "Your email is verified. Choose a new password.":
      register?
       "Create your MOSCAT account and access all services.":
      forgot?
       "We will send a one-time recovery code to your email.":
       "Sign in securely using your email and password."}
    </p>

    {step==="form"&&(
     <form onSubmit={submit}>
      {register&&<>
       <label>FULL NAME
        <input name="fullName" value={form.fullName}
         onChange={change} autoComplete="name"
         placeholder="Your full name" required/>
       </label>
       <label>USERNAME
        <input name="username" value={form.username}
         onChange={change} minLength={3}
         placeholder="Choose a username" required/>
       </label>
      </>}

      <label>EMAIL ADDRESS
       <input name="email" type="email" value={form.email}
        onChange={change} autoComplete="email"
        placeholder="you@example.com" required/>
      </label>

      {!forgot&&<label>
       <span className="auth-label-row">
        PASSWORD {!register&&<Link to="/forgot-password">FORGOT?</Link>}
       </span>
       <div className="mos-password">
        <Lock size={18}/>
        <input name="password" value={password}
         onChange={change} type={show?"text":"password"}
         autoComplete={register?"new-password":"current-password"}
         placeholder="Enter password" required/>
        <button type="button" onClick={()=>setShow(!show)}>
         {show?<EyeOff/>:<Eye/>}
        </button>
       </div>
      </label>}

      {register&&<>
       <label>CONFIRM PASSWORD
        <div className="mos-password">
         <Lock size={18}/>
         <input name="confirm" value={form.confirm}
          onChange={change} type={show?"text":"password"}
          autoComplete="new-password"
          placeholder="Confirm password" required/>
        </div>
       </label>

       <div className="mos-password-checks">
        {rules.map(([id,fn,label])=>(
         <span key={id} className={fn(password)?"passed":""}>
          <CheckCircle2 size={14}/>{label}
         </span>
        ))}
        <span className={form.confirm&&form.confirm===password?"passed":""}>
         <CheckCircle2 size={14}/>Passwords match
        </span>
       </div>

       <label>PROMO CODE <small>(OPTIONAL)</small>
        <div className="promo-input-wrap">
         <input value={promo}
          onChange={e=>{
           setPromo(e.target.value.toUpperCase());
           setPromoState("");
          }}
          onBlur={()=>promo.trim()&&validatePromo()}
          placeholder="Enter promo code"/>
         {promoState==="valid"&&<b className="promo-valid">✓ Active</b>}
         {promoState==="invalid"&&<b className="promo-invalid">Invalid</b>}
         {promoState==="checking"&&<b className="promo-checking">Checking…</b>}
        </div>
       </label>
      </>}

      <button className="mos-primary-btn" disabled={busy}>
       {busy?"Please wait…":
        register?"Create Account":
        forgot?"Send Recovery Code":"Sign In"}
       <ArrowRight size={18}/>
      </button>

      {!forgot&&<>
       <div className="auth-divider"><span>OR CONTINUE WITH</span></div>
       <button type="button" className="auth-google-btn"
        onClick={google} disabled={busy}>
        <b className="google-g">G</b>Continue with Google
       </button>
      </>}

      {!register&&!forgot&&
       <button type="button" className="auth-biometric-btn"
        onClick={biometric} disabled={busy}>
        <Fingerprint size={22}/> Sign in with biometrics
       </button>}
     </form>
    )}

    {verifying&&(
     <form onSubmit={verify}>
      <label>6-DIGIT EMAIL CODE
       <input className="otp-code-input" value={form.token}
        onChange={e=>setForm(p=>({
         ...p,token:e.target.value.replace(/\D/g,"").slice(0,6)
        }))}
        inputMode="numeric" autoComplete="one-time-code"
        maxLength={6} placeholder="000000" required/>
      </label>
      <button className="mos-primary-btn" disabled={busy}>
       {busy?"Verifying…":"Verify Code"}
      </button>
      <button type="button" className="auth-text-btn"
       onClick={resend} disabled={busy}>Resend code</button>
     </form>
    )}

    {step==="new-password"&&(
     <form onSubmit={savePassword}>
      <label>NEW PASSWORD
       <div className="mos-password">
        <Lock size={18}/>
        <input name="password" value={password}
         onChange={change} type={show?"text":"password"}
         placeholder="Create new password" required/>
        <button type="button" onClick={()=>setShow(!show)}>
         {show?<EyeOff/>:<Eye/>}
        </button>
       </div>
      </label>
      <label>CONFIRM NEW PASSWORD
       <input name="confirm" value={form.confirm}
        onChange={change} type="password"
        placeholder="Confirm new password" required/>
      </label>
      <div className="mos-password-checks">
       {rules.map(([id,fn,label])=>(
        <span key={id} className={fn(password)?"passed":""}>
         <CheckCircle2 size={14}/>{label}
        </span>
       ))}
       <span className={form.confirm&&form.confirm===password?"passed":""}>
        <CheckCircle2 size={14}/>Passwords match
       </span>
      </div>
      <button className="mos-primary-btn" disabled={busy}>
       {busy?"Updating…":"Update Password"}
      </button>
     </form>
    )}

    {message&&<p className="mos-message" role="status">{message}</p>}

    {step==="form"&&(
     <div className="mos-auth-links">
      {register?
       <span>Already have an account? <Link to="/login">Sign in</Link></span>:
       <span>Don't have an account? <Link to="/register">Sign up</Link></span>}
     </div>
    )}
    <Link to="/" className="mos-back">← Back to MOSCAT</Link>
   </section>
  </main>
 );
}
