
import React,{useEffect,useState} from "react";
import {Navigate} from "react-router-dom";
import {supabase} from "../lib/supabase";

export default function ProtectedRoute({children}){
 const [status,setStatus]=useState("loading");

 useEffect(()=>{
  let active=true;

  supabase.auth.getSession().then(({data,error})=>{
   if(!active)return;
   setStatus(!error&&data.session?.user?"ready":"login");
  });

  const {data:{subscription}}=supabase.auth.onAuthStateChange((_event,session)=>{
   if(!active)return;
   setStatus(session?.user?"ready":"login");
  });

  return ()=>{
   active=false;
   subscription.unsubscribe();
  };
 },[]);

 if(status==="loading")
  return <p className="mos-loading">Checking your MOSCAT session…</p>;

 if(status==="login")
  return <Navigate to="/login" replace/>;

 return children;
}
