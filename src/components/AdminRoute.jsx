
import React,{useEffect,useRef,useState} from "react";
import {Navigate} from "react-router-dom";
import {supabase} from "../lib/supabase";

const ADMIN_EMAIL="developer.mosco.dev@gmail.com";
const EXPIRY_KEY="moscat_admin_expires_at";
const PENDING_KEY="moscat_admin_reauth_pending";
const SESSION_DURATION=20*60*1000;

export default function AdminRoute({children}){
 const [status,setStatus]=useState("loading");
 const [message,setMessage]=useState("");
 const checkRef=useRef(null);

 useEffect(()=>{
  let active=true;
  let timer=null;
  let expiring=false;

  const show=(next,msg="")=>{
   if(active){
    setStatus(next);
    setMessage(msg);
   }
  };

  const expire=async()=>{
   if(expiring)return;
   expiring=true;
   clearTimeout(timer);

   try{
    await supabase.auth.signOut();

    sessionStorage.removeItem(EXPIRY_KEY);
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

    show("expired",
     "Your 20-minute admin session expired. A secure sign-in link was sent to "+
     ADMIN_EMAIL+". Open it to renew access."
    );
   }catch(error){
    sessionStorage.removeItem(PENDING_KEY);
    show("login",error.message||"Session expired. Sign in again.");
   }
  };

  const verify=()=>{
   if(checkRef.current)return checkRef.current;

   checkRef.current=(async()=>{
    try{
     const {data:{session},error}=await supabase.auth.getSession();
     if(error)throw error;

     if(!session){
      show("login");
      return;
     }

     const {data,error:userError}=await supabase.auth.getUser(
      session.access_token
     );
     if(userError)throw userError;

     const user=data.user;

     if(
      user?.email?.toLowerCase()!==ADMIN_EMAIL||
      user?.app_metadata?.role!=="admin"
     ){
      await supabase.auth.signOut();
      sessionStorage.removeItem(EXPIRY_KEY);
      show("login","This account is not authorized.");
      return;
     }

     let expires=Number(
      sessionStorage.getItem(EXPIRY_KEY)||0
     );

     if(!expires&&sessionStorage.getItem(PENDING_KEY)==="1"){
      expires=Date.now()+SESSION_DURATION;
      sessionStorage.setItem(EXPIRY_KEY,String(expires));
      sessionStorage.removeItem(PENDING_KEY);
      expiring=false;
     }

     if(!expires){
      show("login","Please sign in through the admin login page.");
      return;
     }

     if(Date.now()>=expires){
      await expire();
      return;
     }

     clearTimeout(timer);
     timer=window.setTimeout(
      expire,
      Math.max(0,expires-Date.now())
     );

     show("admin");
    }catch(error){
     show("error",error.message||"Could not verify admin access.");
    }
   })().finally(()=>{
    checkRef.current=null;
   });

   return checkRef.current;
  };

  verify();

  const {data:{subscription}}=
   supabase.auth.onAuthStateChange(event=>{
    // Run after the auth callback to avoid auth-lock problems.
    if(event==="SIGNED_IN"||event==="TOKEN_REFRESHED"){
     window.setTimeout(()=>{
      if(active)verify();
     },0);
    }

    if(event==="SIGNED_OUT"&&!expiring){
     show("login");
    }
   });

  return ()=>{
   active=false;
   clearTimeout(timer);
   subscription.unsubscribe();
  };
 },[]);

 if(status==="loading"){
  return <main style={{
   minHeight:"100vh",background:"#08080b",color:"#fff",
   display:"grid",placeItems:"center"
  }}>Verifying administrator session…</main>;
 }

 if(status==="login"){
  return <Navigate to="/admin/login" replace state={{message}}/>;
 }

 if(status==="expired"){
  return <main style={{
   minHeight:"100vh",background:"#08080b",color:"#fff",
   display:"grid",placeItems:"center",padding:24
  }}>
   <section style={{
    maxWidth:460,padding:28,background:"#15111e",
    border:"1px solid #493665",borderRadius:18
   }}>
    <h2>Admin session expired</h2>
    <p style={{color:"#c4b8d4",lineHeight:1.7}}>{message}</p>
    <a href="/admin/login" style={{color:"#c3a5ff"}}>
     Admin login
    </a>
   </section>
  </main>;
 }

 if(status==="error"){
  return <main style={{
   minHeight:"100vh",background:"#08080b",color:"#fff",
   display:"grid",placeItems:"center",padding:24
  }}>
   <p>{message} <a href="/admin/login">Admin login</a></p>
  </main>;
 }

 return children;
}
