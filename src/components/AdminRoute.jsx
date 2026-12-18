
import React,{useEffect,useState} from "react";
import {Navigate} from "react-router-dom";
import {supabase} from "../lib/supabase";

export default function AdminRoute({children}){
 const [status,setStatus]=useState("loading");

 useEffect(()=>{
  let active=true;
  let checking=false;

  async function check(){
   if(checking)return;
   checking=true;

   try{
    const {data:{session}}=await supabase.auth.getSession();

    if(!session){
     if(active)setStatus("login");
     return;
    }

    const {data,error}=await supabase.auth.getUser(
     session.access_token
    );

    if(!active)return;

    if(error||!data.user){
     setStatus("login");
     return;
    }

    setStatus(
     data.user.app_metadata?.role==="admin"
      ?"admin":"denied"
    );
   }catch{
    if(active)setStatus("login");
   }finally{
    checking=false;
   }
  }

  check();

  const {data:{subscription}}=
   supabase.auth.onAuthStateChange((_event,session)=>{
    if(!session){
     if(active)setStatus("login");
    }else{
     check();
    }
   });

  return ()=>{
   active=false;
   subscription.unsubscribe();
  };
 },[]);

 if(status==="loading")
  return <main className="mos-loading">
   Restoring secure admin session…
  </main>;

 if(status==="login")
  return <Navigate
   to="/login"
   replace
   state={{from:"/admin"}}
  />;

 if(status==="denied")
  return <main className="mos-service-page">
   <h1>Admin access required</h1>
   <p>This account does not have administrator permissions.</p>
  </main>;

 return children;
}
