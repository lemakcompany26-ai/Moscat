
import React,{useEffect,useState} from "react";
import {Link} from "react-router-dom";
import InnerPage from "../components/InnerPage";
import {supabase} from "../lib/supabase";

export default function Profile(){
  const [user,setUser]=useState(null);
  const [form,setForm]=useState({full_name:"",username:"",phone:""});
  const [loading,setLoading]=useState(true);
  const [saving,setSaving]=useState(false);
  const [notice,setNotice]=useState("");

  useEffect(()=>{
    let active=true;
    async function load(){
      try{
        const {data,error}=await supabase.auth.getUser();
        if(error)throw error;
        if(!data.user)throw new Error("Please sign in to view your profile.");
        const u=data.user;
        const {data:profile,error:profileError}=await supabase
          .from("profiles")
          .select("full_name,username,email")
          .eq("id",u.id)
          .maybeSingle();
        if(profileError)throw profileError;
        if(active){
          setUser(u);
          setForm({
            full_name:profile?.full_name||u.user_metadata?.full_name||"",
            username:profile?.username||u.user_metadata?.username||u.email?.split("@")[0]||"",
            phone:u.user_metadata?.phone_number||""
          });
        }
      }catch(e){if(active)setNotice(e.message);}
      finally{if(active)setLoading(false);}
    }
    load();
    return ()=>{active=false;};
  },[]);

  const change=(key,value)=>setForm(old=>({...old,[key]:value}));

  async function save(e){
    e.preventDefault();
    setSaving(true);setNotice("");
    try{
      if(!user)throw new Error("Please sign in again.");
      const full_name=form.full_name.trim();
      const username=form.username.trim().toLowerCase();
      if(!full_name||username.length<3)throw new Error("Enter your full name and a username with at least 3 characters.");

      const {error}=await supabase.from("profiles").update({
        full_name,username,updated_at:new Date().toISOString()
      }).eq("id",user.id);
      if(error)throw error;

      const {error:authError}=await supabase.auth.updateUser({
        data:{full_name,username,phone_number:form.phone.trim()}
      });
      if(authError)throw authError;

      setNotice("Your profile has been updated successfully.");
    }catch(e){setNotice(e.message||"Could not update your profile.");}
    finally{setSaving(false);}
  }

  async function logout(){
    const {error}=await supabase.auth.signOut();
    if(error)setNotice(error.message);
    else window.location.href="/login";
  }

  return <InnerPage title="My Profile" desc="Manage your MOSCAT personal information and account settings.">
    {loading?<div className="mos-content-card">Loading your profile…</div>:<>
      <div className="mos-profile-heading">
        <div className="mos-profile-avatar">{(form.full_name||user?.email||"M").charAt(0).toUpperCase()}</div>
        <div><strong>{form.full_name||"MOSCAT customer"}</strong><small>{user?.email}</small></div>
      </div>
      <form className="mos-content-card mos-profile-form" onSubmit={save}>
        <h2>Personal information</h2>
        <label>Full name
          <input required value={form.full_name} onChange={e=>change("full_name",e.target.value)} placeholder="Enter your full name"/>
        </label>
        <label>Username
          <input required minLength="3" value={form.username} onChange={e=>change("username",e.target.value)} placeholder="Choose a username"/>
        </label>
        <label>Email address
          <input type="email" value={user?.email||""} readOnly/>
        </label>
        <label>Phone number
          <input type="tel" value={form.phone} onChange={e=>change("phone",e.target.value)} placeholder="+234..."/>
        </label>
        {notice&&<p className="mos-message" role="status">{notice}</p>}
        <button className="mos-primary-btn" disabled={saving}>{saving?"Saving…":"Save profile changes"}</button>
      </form>
      <div className="mos-content-card">
        <h2>Account security</h2>
        <p>Your account is protected by MOSCAT sign-in.</p>
        <Link className="mos-secondary-btn" to="/forgot-password">Change password</Link>
        <button className="mos-danger-btn" type="button" onClick={logout}>Sign out</button>
      </div>
    </>}
  </InnerPage>;
}
