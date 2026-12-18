import React,{useEffect,useState} from "react";
import {Link} from "react-router-dom";
import {
 UserRound,Bell,Shield,Globe,ChevronRight,Gift,
 Headphones,LogOut,Lock,Fingerprint,FileText,
 HelpCircle,CheckCircle2
} from "lucide-react";
import {supabase} from "../lib/supabase";
import {moscatAvatar} from "../lib/avatar";
import InnerPage from "../components/InnerPage";

export default function Profile(){
 const [user,setUser]=useState(null);
 const [profile,setProfile]=useState({});
 const [form,setForm]=useState({
  full_name:"",username:"",phone:""
 });
 const [loading,setLoading]=useState(true);
 const [saving,setSaving]=useState(false);
 const [passkeyBusy,setPasskeyBusy]=useState(false);
 const [notice,setNotice]=useState("");

 useEffect(()=>{
  let alive=true;

  (async()=>{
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
  })();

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
    throw Error("Enter your name and a username of at least 3 characters.");

   const {error}=await supabase
    .from("profiles")
    .update({
     full_name,
     username,
     updated_at:new Date().toISOString()
    })
    .eq("id",user.id);

   if(error)throw error;

   const {error:ae}=await supabase.auth.updateUser({
    data:{
     full_name,
     username,
     phone_number:form.phone.trim()
    }
   });

   if(ae)throw ae;

   setNotice("Your profile has been updated.");

  }catch(e){
   setNotice(e.message||"Could not save profile.");
  }finally{
   setSaving(false);
  }
 }

 async function enablePasskey(){
  setPasskeyBusy(true);
  setNotice("");

  try{
   if(!window.PublicKeyCredential)
    throw Error("This browser or device does not support passkeys.");

   const {error}=await supabase.auth.registerPasskey();
   if(error)throw error;

   setNotice(
    "Passkey registered. You can now use fingerprint, face unlock or device PIN to sign in."
   );

  }catch(e){
   setNotice(e.message||"Could not register a passkey.");
  }finally{
   setPasskeyBusy(false);
  }
 }

 async function logout(){
  setSaving(true);

  const {error}=await supabase.auth.signOut();

  if(error){
   setNotice(error.message);
   setSaving(false);
  }else{
   window.location.replace("/login");
  }
 }

 const name=
  form.full_name||
  user?.user_metadata?.full_name||
  user?.email?.split("@")[0]||
  "MOSCAT Member";

 const avatar=
  user?.user_metadata?.avatar_url||
  user?.user_metadata?.picture||
  moscatAvatar(name);
 
 <div className="mos-avatar-wrap">
  <img src={avatar} alt={name+" avatar"}/>
  <span className="mos-pro-badge">PRO</span>
</div>
  
 const item=(Icon,title,desc,to)=>(
  <Link to={to} className="mos-settings-row">
   <span className="mos-settings-icon">
    <Icon size={21}/>
   </span>
   <span className="mos-settings-copy">
    <b>{title}</b>
    <small>{desc}</small>
   </span>
   <ChevronRight size={21}/>
  </Link>
 );

 return (
  <InnerPage
   title="Settings"
   desc="Manage your MOSCAT account"
  >
   {loading?
    <div className="mc-setting-card">
     Loading your account…
    </div>
   :
    <>
     <section className="mos-settings-profile">
      <img src={avatar} alt={name+" avatar"}/>

      <div>
       <b>{name}</b>
       <small>{user?.email}</small>
      </div>

      <a href="#mos-personal" className="mos-profile-pill">
       PROFILE ›
      </a>
     </section>

     <Link
      to="/dashboard/referrals"
      className="mos-settings-referral"
     >
      <span><Gift size={25}/></span>

      <div>
       <b>Refer & Earn</b>
       <small>
        Earn ₦50 after your friend's first successful deposit.
       </small>
      </div>

      <strong>♧ Invite</strong>
     </Link>

     <section className="mos-settings-group">
      <h3>ACCOUNT SETTINGS</h3>

      {item(
       Bell,
       "Notifications",
       "Push, email and alerts",
       "/dashboard/notifications"
      )}

      <a href="#mos-security" className="mos-settings-row">
       <span className="mos-settings-icon">
        <Shield size={21}/>
       </span>
       <span className="mos-settings-copy">
        <b>Security</b>
        <small>Password, transaction PIN and biometrics</small>
       </span>
       <ChevronRight size={21}/>
      </a>

      <a href="#mos-country" className="mos-settings-row">
       <span className="mos-settings-icon">
        <Globe size={21}/>
       </span>
       <span className="mos-settings-copy">
        <b>Country & Currency</b>
        <small>Market and payment preferences</small>
       </span>
       <ChevronRight size={21}/>
      </a>
     </section>

     <form
      id="mos-personal"
      className="mos-settings-panel"
      onSubmit={save}
     >
      <h3>PERSONAL INFORMATION</h3>

      <label>
       Full name
       <input
        value={form.full_name}
        onChange={e=>setForm({
         ...form,full_name:e.target.value
        })}
        autoComplete="name"
        required
       />
      </label>

      <label>
       Username
       <input
        value={form.username}
        onChange={e=>setForm({
         ...form,username:e.target.value
        })}
        minLength={3}
        required
       />
      </label>

      <label>
       Email address
       <input value={user?.email||""} readOnly/>
      </label>

      <label>
       Phone number
       <input
        type="tel"
        value={form.phone}
        onChange={e=>setForm({
         ...form,phone:e.target.value
        })}
        placeholder="+234…"
       />
      </label>

      <button
       className="mos-settings-primary"
       disabled={saving}
      >
       {saving?"Saving…":"Save profile changes"}
      </button>
     </form>

     <section
      id="mos-security"
      className="mos-settings-panel"
     >
      <h3>SECURITY & PRIVACY</h3>

      <div className="mos-security-feature">
       <span className="mos-settings-icon">
        <Fingerprint size={22}/>
       </span>

       <div>
        <b>Biometric / Passkey sign-in</b>
        <small>
         Use your device fingerprint, face unlock or screen-lock PIN.
         Your biometric data stays on your device.
        </small>
       </div>
      </div>

      <button
       type="button"
       className="mos-settings-primary"
       onClick={enablePasskey}
       disabled={passkeyBusy}
      >
       {passkeyBusy?
        "Registering secure passkey…":
        "Enable biometrics on this device"}
      </button>

      <p className="mos-settings-note">
       Passkeys require HTTPS and Supabase Authentication
       → Passkeys enabled with the MOSCAT domain configured.
      </p>

      <div className="mos-settings-divider"/>

      <div className="mos-security-feature">
       <span className="mos-settings-icon">
        <Lock size={22}/>
       </span>

       <div>
        <b>Transaction PIN</b>
        <small>
         Protect wallet payments and bill purchases with a separate
         4–6 digit PIN.
        </small>
       </div>
      </div>

      <p className="mos-settings-note">
       Transaction PIN setup requires a secure server-side
       verification endpoint. It must not be saved as plain text
       in a user profile.
      </p>

      <Link
       to="/forgot-password"
       className="mos-settings-text-link"
      >
       Change account password
       <ChevronRight size={16}/>
      </Link>
     </section>

     <section
      id="mos-country"
      className="mos-settings-panel"
     >
      <h3>COUNTRY & CURRENCY</h3>

      <div className="mos-security-feature">
       <span className="mos-settings-icon">
        <Globe size={22}/>
       </span>

       <div>
        <b>Nigeria · NGN (₦)</b>
        <small>
         Your current wallet and checkout currency.
        </small>
       </div>
      </div>
     </section>

     <section className="mos-settings-group">
      <h3>MANAGEMENT & SUPPORT</h3>

      {item(
       Headphones,
       "Customer Support",
       "Contact the MOSCAT support team",
       "/dashboard/support"
      )}

      {item(
       HelpCircle,
       "Help Centre",
       "Get help using MOSCAT",
       "/support"
      )}

      {item(
       FileText,
       "Privacy Policy",
       "How MOSCAT handles your information",
       "/privacy"
      )}

      {item(
       FileText,
       "Terms & Conditions",
       "Read the MOSCAT service terms",
       "/terms"
      )}
     </section>

     <button
      className="mos-settings-logout"
      onClick={logout}
      disabled={saving}
     >
      <LogOut size={19}/>
      Sign out of MOSCAT
     </button>

     <p className="mos-settings-version">
      MOSCAT · Secure account settings
     </p>

     {notice&&
      <p className="mos-message" role="status">
       {notice}
      </p>
     }
    </>
   }
  </InnerPage>
 );
    }
