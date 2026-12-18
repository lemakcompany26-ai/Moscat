import React,{useEffect,useState} from "react";
import {Navigate} from "react-router-dom";
import {supabase} from "../lib/supabase";

export default function ProtectedRoute({children}){
 const [status,setStatus]=useState("loading");

 useEffect(()=>{
  let active=true;
  let timer;

  const finish=(session)=>{
   if(!active)return;
   clearTimeout(timer);
   setStatus(session?.user?"ready":"login");
  };

  const {data:{subscription}}=supabase.auth.onAuthStateChange(
   (_event,session)=>finish(session)
  );

  timer=setTimeout(()=>{
   if(active)setStatus("login");
  },10000);

  supabase.auth.getSession()
   .then(({data,error})=>{
    if(active)finish(error?null:data?.session);
   })
   .catch(()=>finish(null));

  return ()=>{
   active=false;
   clearTimeout(timer);
   subscription.unsubscribe();
  };
 },[]);

 if(status==="loading"){
  return <main className="mos-loading">Restoring your MOSCAT session…</main>;
 }

 if(status==="login"){
  return <Navigate to="/login" replace state={{from:location.pathname}}/>;
 }

 return children;
}
