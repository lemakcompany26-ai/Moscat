import React,{useEffect,useState} from "react";
import {supabase} from "../lib/supabase";
import InnerPage from "../components/InnerPage";
import {Copy,KeyRound,Plus,ShieldCheck,Trash2,RefreshCw,Webhook,LockKeyhole} from "lucide-react";
import "./DeveloperPages.css";

export default function DeveloperKeys(){
 const [keys,setKeys]=useState([]),[label,setLabel]=useState("My application"),[secret,setSecret]=useState("");
 const [loading,setLoading]=useState(true),[working,setWorking]=useState(false),[notice,setNotice]=useState("");
 const [password,setPassword]=useState(""),[passwordAction,setPasswordAction]=useState(null),[webhooks,setWebhooks]=useState({});

 async function callApi(body){
  const {data,error}=await supabase.functions.invoke("moscat-developer-api",{body});
  if(error)throw new Error(error.message||"Developer API request failed.");
  if(!data?.success)throw new Error(data?.message||"Request failed.");
  return data;
 }

 async function loadKeys(){
  setLoading(true);
  try{
   const d=await callApi({action:"list_keys"});
   setKeys(d.keys||[]);
   setWebhooks(Object.fromEntries((d.keys||[]).map(k=>[k.id,k.webhook_url||""])));
  }catch(e){setNotice(e.message);}
  finally{setLoading(false);}
 }

 useEffect(()=>{loadKeys();},[]);

 function requestCreate(){
  setSecret("");
  setPassword("");
  setPasswordAction({type:"create"});
 }

 function requestRegenerate(key){
  setSecret("");
  setPassword("");
  setPasswordAction({type:"regenerate",key});
 }

 async function confirmPassword(e){
  e.preventDefault();
  if(!passwordAction||!password)return;
  setWorking(true);
  setNotice("");
  try{
   const b=passwordAction.type==="create"
    ?{action:"create_key",label:label.trim(),password}
    :{action:"regenerate_key",key_id:passwordAction.key.id,password};

   const d=await callApi(b);
   setSecret(d.secret||"");
   setNotice(d.message||"API key generated.");
   setPasswordAction(null);
   setPassword("");
   await loadKeys();
  }catch(e){setNotice(e.message);}
  finally{setWorking(false);}
 }

 async function saveWebhook(id){
  setWorking(true);
  setNotice("");
  try{
   const d=await callApi({
    action:"save_webhook",
    key_id:id,
    webhook_url:webhooks[id]||""
   });
   setNotice(d.message||"Webhook URL saved.");
   await loadKeys();
  }catch(e){setNotice(e.message);}
  finally{setWorking(false);}
 }

 async function revokeKey(id){
  if(!window.confirm("Revoke this API key? Applications using it will stop working."))return;
  setWorking(true);
  setNotice("");
  try{
   const d=await callApi({action:"revoke_key",key_id:id});
   setNotice(d.message||"API key revoked.");
   await loadKeys();
  }catch(e){setNotice(e.message);}
  finally{setWorking(false);}
 }

 async function copySecret(){
  try{
   await navigator.clipboard.writeText(secret);
   setNotice("API key copied.");
  }catch{
   window.prompt("Copy your API key:",secret);
  }
 }

 return (
  <InnerPage
   title="Developer API keys"
   desc="Generate, protect and manage your MOSCAT API credentials."
  >
   <div className="mkeys-page">

    <div className="mkeys-intro">
     <span><KeyRound/></span>
     <div>
      <h2>Your developer credentials</h2>
      <p>API secrets are shown once. If lost, verify your password and regenerate.</p>
     </div>
    </div>

    <form
     className="mkeys-create"
     onSubmit={e=>{
      e.preventDefault();
      requestCreate();
     }}
    >
     <label htmlFor="mkeys-label">Application name</label>
     <input
      id="mkeys-label"
      value={label}
      maxLength={60}
      onChange={e=>setLabel(e.target.value)}
      placeholder="e.g. My website"
     />

     <button disabled={working||!label.trim()}>
      <Plus size={17}/>
      Generate API key
     </button>

     <p style={{fontSize:11,color:"#aaa6b9",marginBottom:0}}>
      Your MOSCAT account password is required to confirm generation.
     </p>
    </form>

    {passwordAction&&(
     <form
      className="mkeys-create"
      style={{marginTop:14}}
      onSubmit={confirmPassword}
     >
      <label htmlFor="mkeys-password">
       <LockKeyhole
        size={14}
        style={{verticalAlign:"middle",marginRight:6}}
       />
       {passwordAction.type==="create"
        ?"Confirm your password to generate a key"
        :"Confirm your password to regenerate this key"}
      </label>

      <input
       id="mkeys-password"
       type="password"
       autoComplete="current-password"
       value={password}
       onChange={e=>setPassword(e.target.value)}
       placeholder="MOSCAT account password"
       required
      />

      <div style={{display:"flex",gap:9,flexWrap:"wrap"}}>
       <button type="submit" disabled={working||!password}>
        {working?"Verifying…":"Verify and continue"}
       </button>

       <button
        type="button"
        onClick={()=>{
         setPasswordAction(null);
         setPassword("");
        }}
        style={{background:"#ffffff12",color:"#fff"}}
       >
        Cancel
       </button>
      </div>
     </form>
    )}

    {secret&&(
     <section className="mkeys-secret">
      <h3>
       <ShieldCheck size={18}/>
       Your new API key
      </h3>

      <p>
       Copy and store this secret in your private server environment.
       It cannot be displayed again.
      </p>

      <div className="mkeys-secret-value">
       <code>{secret}</code>
       <button type="button" onClick={copySecret}>
        <Copy size={15}/>
        Copy key
       </button>
      </div>

      <strong>
       Do not paste this key into public frontend code, GitHub,
       screenshots or support chats.
      </strong>
     </section>
    )}

    {notice&&(
     <div className="mkeys-notice" role="status">
      {notice}
     </div>
    )}

    <div className="mkeys-list-head">
     <h3>Your API keys</h3>
     <button type="button" onClick={loadKeys}>Refresh</button>
    </div>

    {loading?(
     <p className="mkeys-empty">Loading your API keys…</p>
    ):keys.length===0?(
     <p className="mkeys-empty">
      You have not generated an API key yet.
     </p>
    ):(
     <div className="mkeys-list">
      {keys.map(key=>(
       <article className="mkeys-item" key={key.id}>

        <div className="mkeys-item-icon">
         <KeyRound size={19}/>
        </div>

        <div className="mkeys-item-info">
         <b>{key.label}</b>
         <code>{key.key_prefix}••••••••</code>
         <small>
          Created {new Date(key.created_at).toLocaleDateString()}
          {key.last_used_at
           ?" · Last used "+new Date(key.last_used_at).toLocaleString()
           :" · Not used yet"}
         </small>
        </div>

        {key.revoked_at?(
         <span className="mkeys-revoked">Revoked</span>
        ):(
         <div style={{display:"flex",gap:7,flexWrap:"wrap"}}>
          <button
           type="button"
           className="mkeys-revoke"
           disabled={working}
           onClick={()=>requestRegenerate(key)}
          >
           <RefreshCw size={14}/>
           Regenerate
          </button>

          <button
           type="button"
           className="mkeys-revoke"
           disabled={working}
           onClick={()=>revokeKey(key.id)}
          >
           <Trash2 size={14}/>
           Revoke
          </button>
         </div>
        )}

        {!key.revoked_at&&(
         <div
          style={{
           flexBasis:"100%",
           padding:"13px 0 0",
           borderTop:"1px solid #ffffff12",
           marginTop:5
          }}
         >
          <label
           style={{
            display:"flex",
            alignItems:"center",
            gap:7,
            fontSize:12,
            color:"#c7b7f5",
            marginBottom:8
           }}
          >
           <Webhook size={15}/>
           Webhook URL
          </label>

          <input
           type="url"
           value={webhooks[key.id]??""}
           onChange={e=>
            setWebhooks(v=>({...v,[key.id]:e.target.value}))
           }
           placeholder="https://yourdomain.com/webhooks/moscat"
           style={{
            width:"100%",
            boxSizing:"border-box",
            padding:11,
            borderRadius:9,
            border:"1px solid #ffffff22",
            background:"#090b13",
            color:"#fff"
           }}
          />

          <div
           style={{
            display:"flex",
            alignItems:"center",
            gap:10,
            flexWrap:"wrap",
            marginTop:8
           }}
          >
           <button
            type="button"
            className="mkeys-list-head"
            style={{margin:0,padding:"8px 11px"}}
            disabled={working}
            onClick={()=>saveWebhook(key.id)}
           >
            Save webhook URL
           </button>

           <small style={{color:"#aaa6b9"}}>
            HTTPS only. Event delivery is not enabled yet.
           </small>
          </div>
         </div>
        )}

       </article>
      ))}
     </div>
    )}

    <div className="mkeys-security">
     <ShieldCheck size={19}/>
     <p>
      MOSCAT stores a SHA-256 hash of each API key, not the original
      secret. Regenerating immediately revokes the previous key.
      Never expose API secrets in browser code.
     </p>
    </div>

   </div>
  </InnerPage>
 );
}
