
import React,{useEffect,useState} from "react";
import {Navigate} from "react-router-dom";
import {supabase} from "../lib/supabase";

const ADMIN_EMAIL="developer.mosco.dev@gmail.com";
const EXPIRY_KEY="moscat_admin_expires_at";
const PENDING_KEY="moscat_admin_reauth_pending";
const SESSION_DURATION=20*60*1000;

export default function AdminRoute({children}){
 const [status,setStatus]=useState("loading");
 const [message,setMessage]=useState("");

 useEffect(()=>{
  let active=true;
  let timer=null;
  let checking=false;
  let expiring=false;

  function update(value,msg=""){
   if(active){
    setStatus(value);
    setMessage(msg);
   }
  }

  async function expireSession(){
   if(expiring)return;
   expiring=true;

   try{
    await supabase.auth.signOut();

    sessionStorage.removeItem(EXPIRY_KEY);
    sessionStorage.setItem(PENDING_KEY,"1");

    const {error}=await supabase.auth.signInWithOtp({
     email:ADMIN_EMAIL,
     options:{
      shouldCreateUser:false,
      emailRedirectTo:window.location.origin+"/admin"
     }
    });

    if(error)throw error;

    update(
     "expired",
     "Your 20-minute administrator session has expired. A confirmation link has been sent to "+ADMIN_EMAIL+". Open the link in this browser to continue."
    );

   }catch(error){
    sessionStorage.removeItem(PENDING_KEY);
    update("login",error.message||"Session expired. Sign in again.");
   }
  }

  async function verifySession(){
   if(checking)return;
   checking=true;

   try{
    const {data:{session},error}=await supabase.auth.getSession();

    if(error)throw error;

    if(!session){
     update("login");
     return;
    }

    const {data,error:userError}=await supabase.auth.getUser(
     session.access_token
    );

    if(userError)throw userError;

    const user=data.user;

    if(
     user?.email?.toLowerCase()!==ADMIN_EMAIL ||
     user?.app_metadata?.role!=="admin"
    ){
     await supabase.auth.signOut();
     sessionStorage.removeItem(EXPIRY_KEY);
     update("login","This account is not authorized.");
     return;
    }

    let expires=Number(
     sessionStorage.getItem(EXPIRY_KEY)||0
    );

    // A valid email confirmation can renew the session.
    if(
     !expires &&
     sessionStorage.getItem(PENDING_KEY)==="1"
    ){
     expires=Date.now()+SESSION_DURATION;

     sessionStorage.setItem(
      EXPIRY_KEY,
      String(expires)
     );

     sessionStorage.removeItem(PENDING_KEY);
     expiring=false;
    }

    if(!expires){
     update("login","Please sign in through the admin login page.");
     return;
    }

    if(Date.now()>=expires){
     await expireSession();
     return;
    }

    clearTimeout(timer);

    timer=setTimeout(
     expireSession,
     expires-Date.now()
    );

    update("admin");

   }catch(error){
    update("error",error.message||"Could not verify admin access.");
   }finally{
    checking=false;
   }
  }

  verifySession();

  const {data:{subscription}}=
   supabase.auth.onAuthStateChange(event=>{
    if(event==="SIGNED_IN"||event==="TOKEN_REFRESHED"){
     verifySession();
    }

    if(event==="SIGNED_OUT"&&!expiring){
     update("login");
    }
   });

  return ()=>{
   active=false;
   clearTimeout(timer);
   subscription.unsubscribe();
  };
 },[]);

 if(status==="loading"){
  return (
   <main style={{
    minHeight:"100vh",
    background:"#08080b",
    color:"#fff",
    display:"grid",
    placeItems:"center"
   }}>
    Verifying administrator session…
   </main>
  );
 }

 if(status==="login"){
  return (
   <Navigate
    to="/admin/login"
    replace
    state={{message}}
   />
  );
 }

 if(status==="expired"){
  return (
   <main style={{
    minHeight:"100vh",
    background:"#08080b",
    color:"#fff",
    display:"grid",
    placeItems:"center",
    padding:24
   }}>
    <section style={{
     maxWidth:460,
     padding:28,
     background:"#15111e",
     border:"1px solid #493665",
     borderRadius:18
    }}>
     <h2>Admin session expired</h2>
     <p style={{color:"#c4b8d4",lineHeight:1.7}}>
      {message}
     </p>
     <a href="/admin/login" style={{color:"#c3a5ff"}}>
      Admin login
     </a>
    </section>
   </main>
  );
 }

 if(status==="error"){
  return (
   <main style={{
    minHeight:"100vh",
    background:"#08080b",
    color:"#fff",
    display:"grid",
    placeItems:"center"
   }}>
    <p>{message} <a href="/admin/login">Admin login</a></p>
   </main>
  );
 }

 return children;
}
