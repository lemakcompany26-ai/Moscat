import React,{useCallback,useEffect,useMemo,useState} from "react";
import {Link} from "react-router-dom";
import {Copy,Gift,Users,Wallet,CheckCircle2,Clock,ArrowLeft,RefreshCw} from "lucide-react";
import {supabase} from "../lib/supabase";
import InnerPage from "../components/InnerPage";

const money=n=>"₦"+Number(n||0).toLocaleString("en-NG",{minimumFractionDigits:2,maximumFractionDigits:2});

export default function Referrals(){
 const [userId,setUserId]=useState("");
 const [code,setCode]=useState("");
 const [rows,setRows]=useState([]);
 const [loading,setLoading]=useState(true);
 const [copied,setCopied]=useState(false);
 const [notice,setNotice]=useState("");

 const load=useCallback(async(silent=false)=>{
  if(!silent)setLoading(true);
  try{
   const {data:{user},error:authError}=await supabase.auth.getUser();
   if(authError)throw authError;
   if(!user)throw Error("Please sign in again.");
   setUserId(user.id);

   const [{data:profile,error:profileError},{data:referrals,error:refError}]=await Promise.all([
    supabase.from("profiles").select("referral_code").eq("id",user.id).maybeSingle(),
    supabase.from("referrals")
     .select("id,status,reward_amount,created_at,first_deposit_at,rewarded_at")
     .eq("referrer_id",user.id)
     .order("created_at",{ascending:false})
   ]);
   if(profileError)throw profileError;
   if(refError)throw refError;
   setCode(profile?.referral_code||"");
   setRows(referrals||[]);
   setNotice("");
  }catch(e){
   setNotice(e.message||"Unable to load referral information.");
  }finally{
   setLoading(false);
  }
 },[]);

 useEffect(()=>{
  load();
  let channel;
  let active=true;
  (async()=>{
   const {data:{user}}=await supabase.auth.getUser();
   if(!active||!user)return;
   channel=supabase.channel("moscat-referral-live-"+user.id)
    .on("postgres_changes",{event:"*",schema:"public",table:"referrals",filter:"referrer_id=eq."+user.id},()=>load(true))
    .on("postgres_changes",{event:"*",schema:"public",table:"wallet_transactions",filter:"user_id=eq."+user.id},()=>load(true))
    .subscribe();
  })();
  return ()=>{active=false;if(channel)supabase.removeChannel(channel);};
 },[load]);

 const link=code?`${window.location.origin}/register?ref=${encodeURIComponent(code)}`:"";
 const rewarded=useMemo(()=>rows.filter(x=>x.status==="rewarded"),[rows]);
 const pending=useMemo(()=>rows.filter(x=>x.status==="pending"),[rows]);
 const earned=rewarded.reduce((sum,x)=>sum+Number(x.reward_amount||50),0);

 async function copy(value){
  if(!value)return;
  try{
   await navigator.clipboard.writeText(value);
   setCopied(true);
   setTimeout(()=>setCopied(false),1800);
  }catch{setNotice("Copy failed. Select and copy the text manually.");}
 }

 async function share(){
  if(!link)return;
  const message=`Join me on MOSCAT. Register using my referral link: ${link}`;
  if(navigator.share){
   try{await navigator.share({title:"Join MOSCAT",text:message,url:link});}
   catch(e){if(e.name!=="AbortError")setNotice(e.message);}
  }else copy(message);
 }

 return <InnerPage title="Refer & Earn" desc="Invite friends and earn wallet rewards">
  <Link to="/dashboard/profile" className="mos-ref-back"><ArrowLeft size={16}/> Back to Settings</Link>

  <section className="mos-ref-hero">
   <span className="mos-ref-gift"><Gift size={28}/></span>
   <small>MOSCAT REFERRAL REWARDS</small>
   <h2>Earn ₦50 for every friend</h2>
   <p>Your friend must make their first successful wallet deposit before your reward is credited.</p>
   <strong>₦50 <small>PER QUALIFIED REFERRAL</small></strong>
  </section>

  <section className="mos-ref-code-card">
   <small>YOUR PERSONAL REFERRAL CODE</small>
   <div className="mos-ref-code">{loading?"Loading…":code||"Not available"}</div>
   <button type="button" disabled={!code} onClick={()=>copy(code)}>
    <Copy size={16}/>{copied?"Copied":"Copy code"}
   </button>
   <small className="mos-ref-link-label">YOUR INVITE LINK</small>
   <div className="mos-ref-link">
    <span>{link||"Loading referral link…"}</span>
    <button type="button" disabled={!link} onClick={()=>copy(link)} aria-label="Copy referral link"><Copy size={16}/></button>
   </div>
   <button className="mos-ref-share" type="button" disabled={!link} onClick={share}>Share invitation</button>
  </section>

  <section className="mos-ref-stats">
   <article><Users/><small>Total referrals</small><b>{rows.length}</b></article>
   <article><Clock/><small>Awaiting deposit</small><b>{pending.length}</b></article>
   <article><CheckCircle2/><small>Successful referrals</small><b>{rewarded.length}</b></article>
   <article><Wallet/><small>Total earned</small><b>{money(earned)}</b></article>
  </section>

  <section className="mos-ref-history">
   <div className="mos-ref-history-head">
    <h3>REFERRAL HISTORY</h3>
    <button type="button" onClick={()=>load()} disabled={loading}><RefreshCw size={15}/> Refresh</button>
   </div>
   {loading?<p className="mos-ref-empty">Loading referral history…</p>:
    !rows.length?<p className="mos-ref-empty">No referrals yet. Share your link to invite your first friend.</p>:
    rows.map(r=><article className="mos-ref-row" key={r.id}>
     <span className="mos-ref-person"><Users size={19}/></span>
     <div><b>Referred user</b>
      <small>{new Date(r.created_at).toLocaleDateString()}</small>
      <small>{r.status==="rewarded"?"First deposit completed":r.status==="pending"?"Waiting for first successful deposit":r.status}</small>
     </div>
     <strong className={r.status==="rewarded"?"earned":""}>
      {r.status==="rewarded"?"+"+money(r.reward_amount||50):"₦50 pending"}
     </strong>
    </article>)}
  </section>
  {notice&&<p className="mos-message" role="status">{notice}</p>}
  <p className="mos-ref-terms">Referral rewards are credited once per referred account after its first verified successful deposit. Self-referrals and duplicate accounts are not eligible.</p>
 </InnerPage>;
}
