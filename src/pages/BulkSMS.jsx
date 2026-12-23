
import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  MessageSquare, Send, Users, Wallet, RefreshCw, ShieldCheck,
  Clock3, CheckCircle2, AlertCircle, Zap, Smartphone,
  FileUp, Copy, Trash2, BookOpen, History, ArrowLeft
} from "lucide-react";
import InnerPage from "../components/InnerPage";
import { supabase } from "../lib/supabase";

const money = n => "₦" + Number(n || 0).toLocaleString("en-NG", {
  minimumFractionDigits:2, maximumFractionDigits:2
});
const panel = {
  background:"linear-gradient(145deg,#211638,#151024)",
  border:"1px solid #392653",borderRadius:18,padding:15,
  color:"#f8f4ff",minWidth:0
};
const field = {
  width:"100%",boxSizing:"border-box",padding:"13px 14px",
  borderRadius:12,border:"1px solid #493568",background:"#100c1c",
  color:"#fff",outline:"none",fontSize:14
};
const button = {
  border:0,borderRadius:12,padding:"12px 15px",
  background:"linear-gradient(110deg,#0891b2,#2563eb)",
  color:"#fff",fontWeight:850,cursor:"pointer"
};
const tabButton = active => ({
  ...button,flex:1,padding:"10px 5px",fontSize:11,
  background:active?"linear-gradient(110deg,#0891b2,#2563eb)":"#191228",
  border:active?"1px solid #67e8f9":"1px solid #392653"
});

function normalizeNumber(value) {
  let n=String(value||"").replace(/[^\d+]/g,"");
  if(n.startsWith("+")) n=n.slice(1);
  if(n.startsWith("0")) n="234"+n.slice(1);
  if(n.startsWith("234")) return n;
  return n;
}
function parseNumbers(text) {
  const raw=String(text||"").split(/[\s,;]+/).map(x=>x.trim()).filter(Boolean);
  const normalized=raw.map(normalizeNumber);
  return [...new Set(normalized)];
}
function Status({value}) {
  const s=String(value||"pending").toLowerCase();
  const good=["success","successful","sent","completed","delivered"].includes(s);
  const bad=["failed","rejected","cancelled"].includes(s);
  const color=good?"#4ade80":bad?"#fb7185":"#fbbf24";
  return <span style={{color,background:`${color}18`,border:`1px solid ${color}55`,padding:"5px 9px",borderRadius:20,fontSize:10,fontWeight:900,textTransform:"uppercase",whiteSpace:"nowrap"}}>{s}</span>;
}
async function readFunctionError(error,data) {
  if(data?.message||data?.error||data?.details)
    return String(data.message||data.error||data.details);
  const ctx=error?.context;
  if(ctx && typeof ctx.json==="function") {
    try {
      const body=await ctx.json();
      if(body?.message||body?.error||body?.details)
        return String(body.message||body.error||body.details);
    } catch {}
  }
  return error?.message||"The request failed. Please try again.";
}

const starterTemplates=[
  {name:"Welcome",text:"Hello {name}, welcome! Thank you for choosing us."},
  {name:"Promotion",text:"Hello {name}, we have an update for you. Reply to this message for details."},
  {name:"Reminder",text:"Hello {name}, this is a friendly reminder. Thank you."},
  {name:"Announcement",text:"Hello {name}, we have an important announcement to share with you."}
];

export default function BulkSMS() {
  const [tab,setTab]=useState("Send");
  const [sender,setSender]=useState("");
  const [recipients,setRecipients]=useState("");
  const [message,setMessage]=useState("");
  const [consent,setConsent]=useState(false);
  const [quote,setQuote]=useState(null);
  const [history,setHistory]=useState([]);
  const [contacts,setContacts]=useState([]);
  const [templates,setTemplates]=useState(starterTemplates);
  const [templateName,setTemplateName]=useState("");
  const [loading,setLoading]=useState(false);
  const [sending,setSending]=useState(false);
  const [notice,setNotice]=useState("");
  const [isError,setIsError]=useState(false);
  const fileRef=useRef(null);

  const numbers=useMemo(()=>parseNumbers(recipients),[recipients]);
  const rawCount=recipients.split(/[\s,;]+/).filter(Boolean).length;
  const duplicateCount=Math.max(0,rawCount-numbers.length);
  const count=numbers.length;
  const segments=message.length<=160?1:Math.ceil(message.length/153);
  const invalidNumbers=numbers.filter(n=>!/^234\d{10}$/.test(n));

  const call=async(action,payload={})=>{
    const {data,error}=await supabase.functions.invoke("moscat-bulk-sms",{
      body:{action,...payload}
    });
    if(error) throw new Error(await readFunctionError(error,data));
    if(data?.error||data?.success===false)
      throw new Error(data.message||data.error||"The request was not completed.");
    return data||{};
  };

  const loadHistory=useCallback(async()=>{
    try {
      const d=await call("history");
      setHistory(Array.isArray(d.history)?d.history:Array.isArray(d.orders)?d.orders:[]);
    } catch(e) { console.warn("Bulk SMS history:",e.message); }
  },[]);

  useEffect(()=>{loadHistory();},[loadHistory]);

  function updateRecipients(value) {
    setRecipients(value);setQuote(null);setNotice("");
  }
  function updateMessage(value) {
    setMessage(value.slice(0,905));setQuote(null);setNotice("");
  }
  function applyTemplate(item) {
    setMessage(item.text);setQuote(null);setTab("Send");
    setNotice(`Template "${item.name}" added to your message.`);setIsError(false);
  }
  function saveTemplate() {
    if(!templateName.trim()||!message.trim()) {
      setIsError(true);setNotice("Enter a template name and message first.");return;
    }
    setTemplates(old=>[{name:templateName.trim(),text:message},...old]);
    setTemplateName("");setIsError(false);setNotice("Template saved in this page session.");
  }
  function addContact() {
    const value=prompt("Enter contact name and phone number, separated by a comma.");
    if(!value)return;
    const parts=value.split(",");
    if(parts.length<2||!parts[1].trim()) {
      setIsError(true);setNotice("Use this format: Name, 08012345678");return;
    }
    const phone=normalizeNumber(parts.slice(1).join(","));
    if(!/^234\d{10}$/.test(phone)) {
      setIsError(true);setNotice("Enter a valid Nigerian mobile number.");return;
    }
    setContacts(old=>[...old,{id:`${Date.now()}`,name:parts[0].trim(),phone}]);
    setIsError(false);setNotice("Contact added for this page session.");
  }
  function importContacts() {
    if(!contacts.length) {
      setIsError(true);setNotice("Add or import contacts first.");return;
    }
    updateRecipients([...new Set([...numbers,...contacts.map(c=>c.phone)])].join("\n"));
    setIsError(false);setNotice("Contacts added to your recipient list.");
    setTab("Send");
  }
  async function importCSV(file) {
    if(!file)return;
    try {
      const content=await file.text();
      const lines=content.split(/\r?\n/).filter(Boolean);
      const rows=lines.slice(1).map(line=>line.split(","));
      const imported=rows.map(row=>({
        id:`${Date.now()}-${Math.random()}`,
        name:String(row[0]||"").trim(),
        phone:normalizeNumber(row[1]||row[0]||"")
      })).filter(c=>/^234\d{10}$/.test(c.phone));
      setContacts(old=>{
        const map=new Map([...old,...imported].map(c=>[c.phone,c]));
        return [...map.values()];
      });
      setIsError(false);setNotice(`${imported.length} valid contacts imported.`);
    } catch {
      setIsError(true);setNotice("Could not read this CSV file.");
    }
  }

  async function getQuote() {
    setLoading(true);setNotice("");setIsError(false);setQuote(null);
    try {
      if(!sender.trim())throw new Error("Enter a sender name.");
      if(sender.trim().length>11)throw new Error("Sender name must not exceed 11 characters.");
      if(!count)throw new Error("Enter at least one recipient number.");
      if(count>500)throw new Error("A campaign can contain no more than 500 unique recipients.");
      if(invalidNumbers.length)throw new Error(`There are ${invalidNumbers.length} invalid numbers. Use Nigerian numbers such as 08012345678 or 2348012345678.`);
      if(!message.trim())throw new Error("Enter your SMS message.");
      if(message.length>905)throw new Error("Message is too long. Maximum 905 characters.");
      const d=await call("pricing",{
        recipient_count:count,message:message.trim()
      });
      setQuote(d.quote||d.pricing||d);
      setNotice("Your latest quote has been loaded. Review it before sending.");
    } catch(e) {setIsError(true);setNotice(e.message);}
    finally {setLoading(false);}
  }

  async function sendSMS() {
    setSending(true);setNotice("");setIsError(false);
    try {
      if(!quote)throw new Error("Calculate a fresh quote before sending.");
      if(!consent)throw new Error("Confirm that recipients agreed to receive your messages.");
      const d=await call("send",{
        request_id:`MSC-BSMS-${Date.now()}`,
        recipients:numbers,
        message:message.trim(),
        sender_name:sender.trim(),
        recipients_consented:true
      });
      setNotice(d.message||"Your SMS campaign has been submitted.");
      setQuote(null);setConsent(false);setRecipients("");setMessage("");
      await loadHistory();setTab("History");
    } catch(e) {setIsError(true);setNotice(e.message);}
    finally {setSending(false);}
  }

  const copy=value=>{
    navigator.clipboard?.writeText(String(value||""))
      .then(()=>{setIsError(false);setNotice("Copied to clipboard.");})
      .catch(()=>{setIsError(true);setNotice("Copy is unavailable in this browser.");});
  };

  return (
    <InnerPage title="Bulk SMS" desc="Create, price and track SMS campaigns from one place.">
      <div style={{display:"grid",gap:14,color:"#f8f4ff"}}>
        <section style={{...panel,background:"linear-gradient(120deg,#164e63,#1e1b4b 65%,#31205a)",display:"flex",alignItems:"center",gap:13}}>
          <div style={{background:"#22d3ee22",color:"#67e8f9",padding:14,borderRadius:16}}><MessageSquare size={29}/></div>
          <div style={{flex:1,minWidth:0}}>
            <b style={{fontSize:18}}>MOSCAT Bulk Messaging</b>
            <p style={{color:"#cbd5e1",fontSize:12,margin:"5px 0 0"}}>Send organised updates to people who agreed to receive them.</p>
          </div>
          <Zap color="#67e8f9" size={22}/>
        </section>

        <div style={{display:"grid",gridTemplateColumns:"repeat(3,minmax(0,1fr))",gap:8}}>
          {[
            [Users,"Recipients",count,"#22d3ee"],
            [MessageSquare,"Characters",message.length,"#c084fc"],
            [Wallet,"Segments",segments,"#4ade80"]
          ].map(([Icon,label,value,color])=><div key={label} style={{...panel,padding:11}}>
            <Icon size={18} color={color}/>
            <b style={{display:"block",fontSize:18,marginTop:7}}>{Number(value).toLocaleString()}</b>
            <small style={{color:"#b8a9d1"}}>{label}</small>
          </div>)}
        </div>

        <div style={{display:"flex",gap:6}}>
          {[
            ["Send",Send],["Templates",BookOpen],["Contacts",Users],["History",History]
          ].map(([name,Icon])=><button key={name} onClick={()=>setTab(name)} style={tabButton(tab===name)}>
            <Icon size={14} style={{verticalAlign:"middle",marginRight:4}}/>{name}
          </button>)}
        </div>

        {tab==="Send" && <>
          <section style={panel}>
            <h3 style={{margin:"0 0 14px",display:"flex",gap:9,alignItems:"center"}}><Smartphone size={19} color="#67e8f9"/> Campaign details</h3>
            <label style={{display:"block",fontSize:12,color:"#cbbce2",marginBottom:7}}>Sender name · maximum 11 characters</label>
            <input value={sender} onChange={e=>{setSender(e.target.value.slice(0,11));setQuote(null);}} maxLength={11} placeholder="Your brand" style={field}/>
            <div style={{textAlign:"right",fontSize:10,color:"#a99abb",marginTop:4}}>{sender.length}/11 characters</div>

            <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",margin:"14px 0 7px"}}>
              <label style={{fontSize:12,color:"#cbbce2"}}>Recipients</label>
              <button onClick={()=>setTab("Contacts")} style={{...button,padding:"6px 9px",fontSize:10}}>Choose contacts</button>
            </div>
            <textarea value={recipients} onChange={e=>updateRecipients(e.target.value)} rows={5} placeholder={"08012345678\n08023456789\n08034567890"} style={{...field,resize:"vertical"}}/>
            <div style={{display:"flex",justifyContent:"space-between",gap:8,flexWrap:"wrap",marginTop:7,fontSize:10,color:"#a99abb"}}>
              <span>{count} unique recipient(s)</span><span>{duplicateCount} duplicate(s) removed from count</span>
            </div>
            {invalidNumbers.length>0&&<p style={{color:"#fda4af",fontSize:11}}>⚠ {invalidNumbers.length} invalid number(s) detected. Correct them before quoting.</p>}
            <div style={{display:"flex",gap:8,marginTop:10}}>
              <button onClick={()=>fileRef.current?.click()} style={{...button,flex:1,padding:10,fontSize:11}}><FileUp size={14}/> Import CSV</button>
              <button onClick={()=>updateRecipients("")} style={{...button,flex:1,padding:10,fontSize:11,background:"#38203f"}}><Trash2 size={14}/> Clear list</button>
              <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={e=>{importCSV(e.target.files?.[0]);e.target.value="";}}/>
            </div>
            <small style={{display:"block",color:"#a99abb",fontSize:10,marginTop:7}}>CSV format: first row is a header; columns should be Name, Phone. Maximum 500 recipients per campaign.</small>

            <label style={{display:"block",fontSize:12,color:"#cbbce2",margin:"15px 0 7px"}}>Message</label>
            <textarea value={message} onChange={e=>updateMessage(e.target.value)} rows={5} maxLength={905} placeholder="Type your SMS message here…" style={{...field,resize:"vertical"}}/>
            <div style={{display:"flex",justifyContent:"space-between",gap:8,color:"#a99abb",fontSize:10,marginTop:6}}>
              <span>{message.length}/905 characters</span><span>{segments} SMS segment(s) per recipient</span>
            </div>
            <div style={{display:"flex",gap:7,flexWrap:"wrap",marginTop:12}}>
              {templates.slice(0,4).map(t=><button key={t.name} onClick={()=>applyTemplate(t)} style={{border:"1px solid #3d3157",borderRadius:20,padding:"7px 10px",background:"#191228",color:"#d8c9eb",fontSize:10}}>{t.name}</button>)}
              <button onClick={()=>setTab("Templates")} style={{border:"1px solid #3d3157",borderRadius:20,padding:"7px 10px",background:"#191228",color:"#67e8f9",fontSize:10}}>All templates +</button>
            </div>
          </section>

          <section style={panel}>
            <h3 style={{margin:"0 0 10px",color:"#67e8f9"}}>Delivery timing</h3>
            <div style={{display:"flex",alignItems:"center",gap:10,padding:12,borderRadius:12,background:"#0e2734",border:"1px solid #155e75"}}>
              <Clock3 size={20} color="#67e8f9"/>
              <div><b style={{fontSize:12}}>Send as soon as submitted</b><small style={{display:"block",color:"#a5c6d3",marginTop:3}}>Your campaign will be submitted immediately after confirmation.</small></div>
            </div>
            <small style={{display:"block",color:"#a99abb",marginTop:8}}>Scheduled delivery is not enabled in this page because the connected backend schedule action has not been verified.</small>
            <button onClick={getQuote} disabled={loading||sending} style={{...button,width:"100%",marginTop:14}}>
              <RefreshCw size={15} style={{verticalAlign:"middle",marginRight:7}}/>{loading?"Calculating…":"Calculate live price"}
            </button>
          </section>

          {quote&&<section style={{...panel,borderColor:"#0e7490"}}>
            <h3 style={{margin:"0 0 12px",color:"#67e8f9"}}>Campaign quote</h3>
            {[
              ["Recipients",count],
              ["Message characters",message.length],
              ["SMS segments",segments],
              ["Estimated total",money(quote.total_ngn??quote.total??quote.amount_ngn??quote.price_ngn)]
            ].map(([k,v])=><div key={k} style={{display:"flex",justifyContent:"space-between",gap:10,padding:"10px 0",borderBottom:"1px solid #ffffff12",fontSize:12}}>
              <span style={{color:"#bcaed0"}}>{k}</span><b>{v}</b>
            </div>)}
            <label style={{display:"flex",gap:9,alignItems:"flex-start",margin:"15px 0",fontSize:11,lineHeight:1.5,color:"#d9cfee"}}>
              <input type="checkbox" checked={consent} onChange={e=>setConsent(e.target.checked)} style={{marginTop:3}}/>
              I confirm these recipients have agreed to receive this message and that this campaign complies with applicable messaging rules.
            </label>
            <button onClick={sendSMS} disabled={sending||!consent} style={{...button,width:"100%",opacity:!consent?.55:1}}>
              <Send size={15} style={{verticalAlign:"middle",marginRight:7}}/>{sending?"Submitting campaign…":"Send SMS campaign"}
            </button>
            <p style={{color:"#a99abb",fontSize:10,lineHeight:1.5}}>The secure backend validates the final amount and wallet balance before sending. This quote may expire; recalculate if your message or recipients change.</p>
          </section>}
        </>}

        {tab==="Templates"&&<section style={panel}>
          <h3 style={{margin:"0 0 12px"}}>Message templates</h3>
          <p style={{fontSize:11,color:"#a99abb"}}>Use {`{name}`} or {`{phone}`} as placeholders in your saved message text. Personalisation is applied only if supported by the sending backend.</p>
          <label style={{display:"block",fontSize:11,color:"#cbbce2",marginBottom:6}}>New template name</label>
          <input value={templateName} onChange={e=>setTemplateName(e.target.value)} placeholder="e.g. Monthly update" style={field}/>
          <button onClick={saveTemplate} style={{...button,width:"100%",marginTop:9}}>Save current message as template</button>
          {templates.map((t,i)=><div key={`${t.name}-${i}`} style={{padding:"13px 0",borderBottom:"1px solid #ffffff14"}}>
            <div style={{display:"flex",justifyContent:"space-between",gap:8}}>
              <b style={{fontSize:12}}>{t.name}</b>
              <button onClick={()=>applyTemplate(t)} style={{...button,padding:"6px 9px",fontSize:10}}>Use template</button>
            </div>
            <p style={{fontSize:11,color:"#bcaed0",lineHeight:1.5,margin:"8px 0"}}>{t.text}</p>
            <button onClick={()=>setTemplates(old=>old.filter((_,j)=>j!==i))} style={{background:"transparent",border:0,color:"#fb7185",fontSize:10}}>Remove</button>
          </div>)}
        </section>}

        {tab==="Contacts"&&<section style={panel}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}>
            <h3 style={{margin:0}}>Contacts</h3>
            <button onClick={addContact} style={{...button,padding:"8px 10px",fontSize:11}}>+ Add contact</button>
          </div>
          <p style={{color:"#a99abb",fontSize:11}}>Contacts are kept in this page session only. Import a CSV file or add a contact manually.</p>
          <button onClick={()=>fileRef.current?.click()} style={{...button,width:"100%",margin:"5px 0 12px"}}><FileUp size={15}/> Import contacts CSV</button>
          <input ref={fileRef} type="file" accept=".csv,text/csv" hidden onChange={e=>{importCSV(e.target.files?.[0]);e.target.value="";}}/>
          {contacts.map(c=><div key={c.id} style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:"11px 0",borderBottom:"1px solid #ffffff14"}}>
            <div><b style={{fontSize:12}}>{c.name||"Contact"}</b><small style={{display:"block",color:"#a99abb",marginTop:4}}>{c.phone}</small></div>
            <button onClick={()=>setContacts(old=>old.filter(x=>x.id!==c.id))} style={{background:"transparent",border:0,color:"#fb7185"}}><Trash2 size={16}/></button>
          </div>)}
          {!contacts.length&&<p style={{textAlign:"center",color:"#a99abb",fontSize:12,padding:18}}>No contacts added yet.</p>}
          <button onClick={importContacts} disabled={!contacts.length} style={{...button,width:"100%",marginTop:12,opacity:contacts.length?1:.5}}>Add contacts to campaign</button>
        </section>}

        {tab==="History"&&<section style={panel}>
          <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}>
            <h3 style={{margin:0,display:"flex",gap:8,alignItems:"center"}}><History size={18} color="#67e8f9"/> Campaign history</h3>
            <button onClick={loadHistory} style={{...button,padding:"8px 10px",fontSize:10}}><RefreshCw size={13}/> Refresh</button>
          </div>
          {history.length?history.map((item,i)=><div key={item.id||item.reference||i} style={{padding:"13px 0",borderBottom:"1px solid #ffffff14"}}>
            <div style={{display:"flex",justifyContent:"space-between",gap:8}}>
              <b style={{fontSize:12}}>{item.sender_name||"SMS campaign"}</b><Status value={item.status}/>
            </div>
            <div style={{fontSize:10,color:"#a99abb",marginTop:5}}>{item.recipient_count??item.total_recipients??"—"} recipients · {item.reference||item.id||"Campaign"}</div>
            <div style={{display:"flex",justifyContent:"space-between",gap:8,marginTop:8}}>
              <small style={{color:"#a99abb"}}>{item.created_at?new Date(item.created_at).toLocaleString():""}</small>
              <b style={{fontSize:12,color:"#67e8f9"}}>{money(item.amount_ngn??item.total_ngn??item.amount)}</b>
            </div>
          </div>):<p style={{color:"#a99abb",fontSize:12,textAlign:"center",padding:18}}>Your SMS campaigns will appear here.</p>}
        </section>}

        {notice&&<div style={{...panel,padding:12,borderColor:isError?"#be4565":"#16865a",color:isError?"#fda4af":"#86efac",fontSize:12}}>
          {isError?<AlertCircle size={16} style={{verticalAlign:"middle",marginRight:7}}/>:<CheckCircle2 size={16} style={{verticalAlign:"middle",marginRight:7}}/>}
          {notice}
        </div>}

        <div style={{...panel,display:"flex",gap:10,alignItems:"center",color:"#cbbce2",fontSize:11}}>
          <ShieldCheck color="#4ade80" size={22}/>
          <span>Only send messages to people who have agreed to receive them. Do not use bulk messaging for spam or unsolicited campaigns.</span>
        </div>
        <Link to="/dashboard" style={{color:"#c4b5fd",textDecoration:"none",fontSize:12}}>← Back to dashboard</Link>
      </div>
    </InnerPage>
  );
}
