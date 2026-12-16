
import React,{useState} from "react";
import {Link} from "react-router-dom";
import "./AuthPage.css";

export default function AuthPage({type="login"}){
 const[show,setShow]=useState(false),[message,setMessage]=useState("");
 const register=type==="register",forgot=type==="forgot";
 const google=()=>setMessage("Google sign-in is not connected yet. Configure Google OAuth to enable it.");

 return <main className="mos-auth">
  <Link to="/" className="mos-brand">MOSCAT<span>.</span></Link>
  <form className="mos-auth-card" onSubmit={e=>{
   e.preventDefault();
   setMessage("Authentication is not connected yet. Your details have not been submitted.");
  }}>
   <small className="auth-eyebrow">MOSCAT ACCOUNT</small>
   <h1>{register?"Create your account":forgot?"Reset password":"Welcome back"}</h1>
   <p>{register?"Create your MOSCAT account to access digital services.":forgot?"Enter your email to begin password recovery.":"Sign in with your email and password to continue."}</p>

   {register&&<>
    <label>Full name<input name="fullName" autoComplete="name" required placeholder="Your full name"/></label>
    <label>Username<input name="username" autoComplete="username" required placeholder="Choose a username"/></label>
   </>}

   <label>Email address<input name="email" type="email" autoComplete="email" required placeholder="you@example.com"/></label>

   {register&&<label>Promo code <span className="auth-optional">(optional)</span><input name="promoCode" placeholder="Enter promo code"/></label>}

   {!forgot&&<label>Password
    <div className="mos-password">
     <input name="password" autoComplete={register?"new-password":"current-password"} required minLength={8} type={show?"text":"password"} placeholder="Enter password"/>
     <button type="button" onClick={()=>setShow(!show)}>{show?"Hide":"Show"}</button>
    </div>
   </label>}

   <button className="mos-primary-btn" type="submit">{register?"Create account":forgot?"Continue":"Sign in"}</button>

   {!forgot&&<>
    <div className="auth-divider"><span>OR</span></div>
    <button className="auth-google-btn" type="button" onClick={google}><b>G</b> Continue with Google</button>
   </>}

   {message&&<p className="mos-message" role="status">{message}</p>}

   <div className="mos-auth-links">
    {!register&&!forgot&&<Link to="/forgot-password">Forgot password?</Link>}
    {register?<span>Already registered? <Link to="/login">Sign in</Link></span>:<span>New to MOSCAT? <Link to="/register">Create account</Link></span>}
   </div>
   <Link to="/" className="mos-back">← Back to home</Link>
  </form>
 </main>;
}
