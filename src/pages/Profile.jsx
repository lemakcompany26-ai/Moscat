import React,{useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {
 UserRound,Bell,Shield,Globe,ChevronRight,Gift,
 Headphones,LogOut,Lock,Fingerprint,Copy,CheckCircle2
} from "lucide-react";
import {supabase} from "../lib/supabase";
import InnerPage from "../components/InnerPage";

export default function Profile(){
 const [user,setUser]=useState(null);
 const [profile,setProfile]=useState({});
 const [form,setForm]=useState({full_name:"",username:"",phone:""});
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [notice,setNotice]=useState("");
 const [passkeyBusy,setPasskeyBusy]=useState(false);
 const [copied,setCopied]=useState(false);

 useEffect(()=>{
  let alive=true;
  async function load(){
   try{
    const {data,error}=await supabase.auth.getUser();
    if(error)throw error;
    if(!data.user)throw Error("Please sign in again.");
    const u=data.user;

    const {data:p,error:pe}=await supabase
     .from("profiles")
     .select("full_name,username,email,referral_code")
     .eq("id",u.id)
     .maybeSingle();

    if(pe)throw pe;
    if(!alive)return;

    setUser(u);
    setProfile(p||{});
    setForm({
     full_name:p?.full_name||u.user_metadata?.full_name||"",
     username:p?.username||u.user_metadata?.username||"",
     phone:u.user_metadata?.phone_number||""
    });
   }catch(e){
    if(alive)setNotice(e.message);
   }finally{
    if(alive)setLoading(false);
   }
  }
  load();
  return ()=>{alive=false};
 },[]);

 async function save(e){
  e.preventDefault();
  setSaving(true);
  setNotice("");
  try{
   if(!user)throw Error("Please sign in again.");
   const full_name=form.full_name.trim();
   const username=form.username.trim().toLowerCase();
   if(!full_name||username.length<3)
    throw Error("Enter your full name and a username of at least 3 characters.");

   const {error}=await supabase.from("profiles").update({
    full_name,username,updated_at:new Date().toISOString()
   }).eq("id",user.id);
   if(error)throw error;

   const {error:ae}=await supabase.auth.updateUser({
    data:{full_name,username,phone_number:form.phone.trim()}
   });
   if(ae)throw ae;

   setNotice("Profile updated successfully.");
  }catch(e){
   setNotice(e.message||"Could not save profile.");
  }finally{
   setSaving(false);
  }
 }

 async function enableBiometrics(){
  setPasskeyBusy(true);
  setNotice("");
  try{
   const {data,error}=await supabase.auth.registerPasskey();
   if(error)throw error;
   setNotice("Biometric passkey registered successfully on this device.");
  }catch(e){
   setNotice(e.message||"Could not register a passkey.");
  }finally{
   setPasskeyBusy(false);
  }
 }

 async function copyReferral(){
  try{
   const link=window.location.origin+"/register?ref="+profile.referral_code;
   await navigator.clipboard.writeText(link);
   setCopied(true);
   window.setTimeout(()=>setCopied(false),2000);
  }catch{
   setNotice("Unable to copy referral link. Please copy it from the Referral page.");
  }
 }

 async function logout(){
  const {error}=await supabase.auth.signOut();
  if(error)setNotice(error.message);
  else window.location.assign("/login");
 }

 const avatar=user?.user_metadata?.avatar_url||
  user?.user_metadata?.picture||"";

 const item=(Icon,title,desc,to)=>(
  <Link to={to} className="mc-setting-row">
   <span className="mc-setting-icon"><Icon size={23}/></span>
   <span className="mc-setting-copy">
    <b>{title}</b><small>{desc}</small>
   </span>
   <ChevronRight size={22}/>
  </Link>
 );

 return <InnerPage title="Settings" desc="Manage your MOSCAT account">
  {loading?<div className="mc-setting-card">Loading your account…</div>:<>
   <section className="mc-profile-banner mos-profile-banner">
    <div className="mc-profile-avatar mos-profile-avatar">
     {avatar?<img src={avatar} alt="Profile avatar"/>:
      (form.full_name||user?.email||"M").charAt(0).toUpperCase()}
    </div>
    <div className="mc-profile-info">
     <b>{form.full_name||"MOSCAT Customer"}</b>
     <small>{user?.email}</small>
    </div>
    <a href="#profile-form" className="mc-profile-edit">PROFILE ›</a>
   </section>

   <Link to="/dashboard/referrals" className="mc-referral-card mos-referral-card">
    <span className="mc-setting-icon"><Gift size={25}/></span>
    <span className="mos-referral-copy">
     <b>Refer & Earn</b>
     <small>Earn ₦50 when a friend makes their first successful deposit.</small>
    </span>
    <span className="mos-invite-button">♧ Invite</span>
   </Link>

   <section className="mc-setting-section">
    <h3>ACCOUNT SETTINGS</h3>
    {item(Bell,"Notifications","Push, Email, Alerts","/dashboard/notifications")}
    {item(Shield,"Security","Password, PIN, Biometrics","#security")}
    {item(Globe,"Country & Currency","Switch market and payment methods","#country")}
   </section>

   <form id="profile-form" className="mc-setting-card" onSubmit={save}>
    <h3>PERSONAL INFORMATION</h3>
    <label>Full name
     <input value={form.full_name}
      onChange={e=>setForm({...form,full_name:e.target.value})} required/>
    </label>
    <label>Username
     <input value={form.username}
      onChange={e=>setForm({...form,username:e.target.value})}
      minLength="3" required/>
    </label>
    <label>Email address
     <input value={user?.email||""} readOnly/>
    </label>
    <label>Phone number
     <input type="tel" value={form.phone}
      onChange={e=>setForm({...form,phone:e.target.value})}
      placeholder="+234..."/>
    </label>
    <button className="mc-save-button" disabled={saving}>
     {saving?"Saving…":"Save changes"}
    </button>
   </form>

   <section id="security" className="mc-setting-card mos-security-card">
    <h3>SECURITY & BIOMETRICS</h3>
    <div className="mos-security-row">
     <span className="mc-setting-icon"><Fingerprint size={23}/></span>
     <div><b>Enable biometric sign-in</b>
      <small>Register this device with fingerprint, face unlock or device PIN.</small>
     </div>
    </div>
    <button type="button" className="mos-enable-passkey"
     onClick={enableBiometrics} disabled={passkeyBusy}>
     <Fingerprint size={18}/>
     {passkeyBusy?"Setting up…":"Enable biometrics on this device"}
    </button>
    <p className="mos-security-note">
     Your device stores the passkey. MOSCAT does not receive your fingerprint or face data.
    </p>
   </section>

   <section id="country" className="mc-setting-card">
    <h3>COUNTRY & CURRENCY</h3>
    <p className="mos-security-note">Your current wallet currency is NGN (₦).</p>
   </section>

   <section className="mc-setting-section">
    <h3>MANAGEMENT</h3>
    {item(Headphones,"Customer Support","Get help with your account","/dashboard/support")}
    {item(Lock,"Privacy & Terms","Read MOSCAT policies","/privacy")}
   </section>

   {notice&&<p className="mos-message" role="status">{notice}</p>}
   <button className="mc-logout-button" onClick={logout}>
    <LogOut size={19}/> Sign out
   </button>
  </>}
 </InnerPage>;
          }
