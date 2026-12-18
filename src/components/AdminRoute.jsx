
import React,{useEffect,useState} from "react";
import {Navigate} from "react-router-dom";
import {supabase} from "../lib/supabase";

export default function AdminRoute({children}){
 const [status,setStatus]=useState("loading");
 const [message,setMessage]=useState("");

 useEffect(()=>{
  let active=true;

  async function check(){
   try{
    const {data:{session},error:sessionError}=
     await supabase.auth.getSession();

    if(sessionError)throw sessionError;

    if(!session){
     if(active)setStatus("login");
     return;
    }

    const {data,error}=await supabase.auth.getUser(
     session.access_token
    );

    if(error)throw error;

    if(!data.user){
     if(active)setStatus("login");
     return;
    }

    const role=data.user.app_metadata?.role;

    if(role!=="admin"){
     if(active){
      setMessage(
       "Your account does not have the administrator role. Please configure app_metadata.role = admin in Supabase."
      );
      setStatus("denied");
     }
     return;
    }

    if(active)setStatus("admin");

   }catch(error){
    if(active){
     setMessage(error.message||"Could not verify administrator session.");
     setStatus("error");
    }
   }
  }

  check();

  const {data:{subscription}}=
   supabase.auth.onAuthStateChange((event)=>{
    if(event==="SIGNED_OUT"){
     if(active)setStatus("login");
    }
   });

  return()=>{
   active=false;
   subscription.unsubscribe();
  };
 },[]);

 if(status==="loading"){
  return <main style={{
   minHeight:"100vh",background:"#08080b",color:"#fff",
   display:"grid",placeItems:"center",fontFamily:"sans-serif"
  }}>
   Restoring secure administrator session…
  </main>;
 }

 if(status==="login"){
  return <Navigate to="/login" replace state={{from:"/admin"}}/>;
 }

 if(status==="denied"||status==="error"){
  return <main style={{
   minHeight:"100vh",background:"#08080b",color:"#fff",
   display:"grid",placeItems:"center",padding:24,
   fontFamily:"sans-serif"
  }}>
   <section style={{
    maxWidth:440,padding:28,background:"#15111e",
    border:"1px solid #493665",borderRadius:18
   }}>
    <h2>Administrator access unavailable</h2>
    <p style={{color:"#c4b8d4",lineHeight:1.7}}>{message}</p>
    <button
     onClick={()=>window.location.reload()}
     style={{
      background:"#a783ff",color:"#10091e",
      border:0,borderRadius:10,padding:"12px 20px",
      fontWeight:800
     }}
    >
     Retry
    </button>
   </section>
  </main>;
 }

 return children;
}
