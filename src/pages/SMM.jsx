
import React,{useCallback,useEffect,useMemo,useState} from "react";
import {Link} from "react-router-dom";
import {Search,RefreshCw,ShoppingBag,BarChart3,ArrowRight,CheckCircle2,AlertCircle,Copy,Wallet,Zap,ExternalLink,ShieldCheck,TrendingUp,Timer,Layers} from "lucide-react";
import InnerPage from "../components/InnerPage";
import PlatformLogo from "../components/PlatformLogo";
import {supabase} from "../lib/supabase";

const money=n=>"₦"+Number(n||0).toLocaleString("en-NG",{minimumFractionDigits:2,maximumFractionDigits:2});
const panel={background:"linear-gradient(145deg,#211638,#151024)",border:"1px solid #392653",borderRadius:17,padding:15,color:"#f8f4ff",minWidth:0};
const field={width:"100%",boxSizing:"border-box",padding:"12px 13px",borderRadius:11,border:"1px solid #493568",background:"#100c1c",color:"#fff",outline:"none",fontSize:13};
const button={border:0,borderRadius:11,padding:"12px 15px",background:"linear-gradient(110deg,#9333ea,#6d28d9)",color:"#fff",fontWeight:850,cursor:"pointer"};

const platforms=[
["Instagram","📸","#e879b8"],["TikTok","♪","#67e8f9"],["YouTube","▶","#fb7185"],["Facebook","f","#60a5fa"],["Telegram","➤","#38bdf8"],["WhatsApp","◉","#4ade80"],["X","𝕏","#e5e7eb"],["Snapchat","👻","#fde047"],["LinkedIn","in","#60a5fa"],["Spotify","♫","#4ade80"],["Discord","◈","#a5b4fc"],["Pinterest","P","#fb7185"],["Reddit","●","#fb923c"],["Twitch","▣","#c4b5fd"],["Threads","@","#e5e7eb"],["SoundCloud","☁","#fb923c"],["Quora","Q","#f87171"],["Kick","K","#4ade80"],["Google","G","#60a5fa"],["Apple Music","♫","#f9a8d4"]
];

function classify(s){
 const t=(String(s.name||"")+" "+String(s.category||"")+" "+String(s.description||"")).toLowerCase();
 const aliases=[
 ["Instagram",["instagram","ig "]],["TikTok",["tiktok"]],["YouTube",["youtube","youtu.be"]],["Facebook",["facebook","fb "]],["Telegram",["telegram"]],["WhatsApp",["whatsapp"]],["X",["twitter","x.com"]],["Snapchat",["snapchat"]],["LinkedIn",["linkedin"]],["Spotify",["spotify"]],["Discord",["discord"]],["Pinterest",["pinterest"]],["Reddit",["reddit"]],["Twitch",["twitch"]],["Threads",["threads"]],["SoundCloud",["soundcloud"]],["Quora",["quora"]],["Kick",["kick.com","kick followers"]],["Google",["google"]],["Apple Music",["apple music"]]
 ];
 for(const [name,keys] of aliases)if(keys.some(k=>t.includes(k)))return name;
 return "Uncategorized";
}

const categoryOf=s=>String(s.category||"Uncategorized").trim()||"Uncategorized";

async function errorMessage(error,data){
 if(data?.error||data?.message)return String(data.error||data.message);
 const c=error?.context;
 if(c&&typeof c.json==="function"){
  try{const b=await c.json();if(b?.error||b?.message)return String(b.error||b.message);}catch{}
 }
 return error?.message||"The request could not be completed.";
}

function rate(s,p){
 const base=Number(s?.rate_usd||0)*Number(p?.usd_ngn_rate||1600);
 const m=Number(p?.markup_value||0);
 return String(p?.markup_type||"percent").toLowerCase()==="fixed"?base+m:base*(1+m/100);
}

function estimate(s,q,p){
 if(!s||!Number(q))return 0;
 const base=Number(s.rate_usd||0)*Number(q)/1000*Number(p?.usd_ngn_rate||1600);
 const m=Number(p?.markup_value||0);
 return Math.max(0,String(p?.markup_type||"percent").toLowerCase()==="fixed"?base+m:base*(1+m/100));
}

export default function SMM(){
 const [services,setServices]=useState([]);
 const [pricing,setPricing]=useState({usd_ngn_rate:1600,markup_type:"percent",markup_value:0});
 const [platform,setPlatform]=useState("All");
 const [category,setCategory]=useState("All categories");
 const [selectedId,setSelectedId]=useState("");
 const [search,setSearch]=useState("");
 const [link,setLink]=useState("");
 const [quantity,setQuantity]=useState("");
 const [orders,setOrders]=useState([]);
 const [balance,setBalance]=useState(null);
 const [tab,setTab]=useState("New Order");
 const [loading,setLoading]=useState(true);
 const [placing,setPlacing]=useState(false);
 const [notice,setNotice]=useState("");
 const [isError,setIsError]=useState(false);

 const call=useCallback(async(action,payload={})=>{
  const r=await supabase.functions.invoke("moscat-smm-africa",{body:{action,...payload}});
  if(r.error)throw new Error(await errorMessage(r.error,r.data));
  if(r.data?.error||r.data?.success===false)throw new Error(r.data.error||r.data.message||"Request failed.");
  return r.data||{};
 },[]);

 const loadCatalog=useCallback(async()=>{
  setLoading(true);setNotice("");setIsError(false);
  try{
   const d=await call("catalog");
   const list=Array.isArray(d.services)?d.services:[];
   setServices(list);
   setPricing(d.pricing||{usd_ngn_rate:1600,markup_type:"percent",markup_value:0});
   if(!list.length){
    setIsError(true);
    setNotice("The live catalogue returned no services. Please refresh or contact support.");
   }else{
    setSelectedId(old=>list.some(x=>String(x.service_id)===old)?old:"");
   }
  }catch(e){setIsError(true);setNotice(e.message);}
  finally{setLoading(false);}
 },[call]);

 const loadWallet=useCallback(async()=>{
  const a=await supabase.auth.getUser();
  if(!a.data?.user)return;
  const r=await supabase.from("wallets").select("balance").eq("user_id",a.data.user.id).maybeSingle();
  if(!r.error&&r.data)setBalance(Number(r.data.balance||0));
 },[]);

 const loadOrders=useCallback(async()=>{
  const a=await supabase.auth.getUser();
  if(!a.data?.user)return;
  const r=await supabase.from("smm_orders").select("*").eq("user_id",a.data.user.id).order("created_at",{ascending:false}).limit(30);
  if(!r.error)setOrders(r.data||[]);
 },[]);

 useEffect(()=>{
  loadCatalog();loadWallet();loadOrders();
 },[loadCatalog,loadWallet,loadOrders]);

 const scoped=useMemo(()=>services.filter(s=>platform==="All"||classify(s)===platform),[services,platform]);
 const categories=useMemo(()=>["All categories",...new Set(scoped.map(categoryOf))],[scoped]);
 const visible=useMemo(()=>scoped.filter(s=>
  (category==="All categories"||categoryOf(s)===category)&&
  (`${s.name} ${s.category} ${s.service_id}`).toLowerCase().includes(search.toLowerCase())
 ),[scoped,category,search]);

 const selected=services.find(s=>String(s.service_id)===String(selectedId))||null;
 const total=estimate(selected,quantity,pricing);
 const packages=visible.filter(s=>String(s.type||"Default").toLowerCase()==="package");

 function notify(message,error=false){setNotice(message);setIsError(error);}
 function choosePlatform(n){setPlatform(n);setCategory("All categories");setSelectedId("");setQuantity("");setLink("");}
 function chooseCategory(v){setCategory(v);setSelectedId("");setQuantity("");}
 function chooseService(id){
  setSelectedId(id);
  const s=services.find(x=>String(x.service_id)===String(id));
  setQuantity(s?.min_quantity?String(s.min_quantity):"");
  setLink("");setNotice("");
 }

 async function placeOrder(){
  setPlacing(true);setNotice("");setIsError(false);
  try{
   if(!selected)throw new Error("Select a service first.");
   if(String(selected.type||"Default").toLowerCase()!=="default")throw new Error("This service type is not enabled for wallet checkout.");
   if(!/^https?:\/\/\S+/i.test(link.trim()))throw new Error("Enter a valid public link beginning with https://");
   const q=Number(quantity);
   const min=Number(selected.min_quantity||1);
   const max=Number(selected.max_quantity||1000000);
   if(!Number.isSafeInteger(q)||q<min||q>max)throw new Error(`Quantity must be between ${min} and ${max}.`);

   const key="MSC-SMM-"+crypto.randomUUID().replace(/-/g,"");
   const d=await call("order",{
    service_id:String(selected.service_id),
    link:link.trim(),
    quantity:q,
    idempotency_key:key
   });
   notify(d.message||"Your order has been submitted.");
   setSelectedId("");setLink("");setQuantity("");
   await Promise.all([loadOrders(),loadWallet()]);
  }catch(e){notify(e.message,true);}
  finally{setPlacing(false);}
 }

 async function checkStatus(o){
  try{
   const d=await call("status",{order_id:o.id});
   notify("Order status: "+(d.order?.status||d.status||"updated"));
   await loadOrders();
  }catch(e){notify(e.message,true);}
 }

 async function copy(v){
  try{await navigator.clipboard.writeText(String(v||""));notify("Copied to clipboard.");}
  catch{notify("Copy is unavailable in this browser.",true);}
 }

 const kpis=[
 [Wallet,"Wallet balance",balance===null?"—":money(balance),"#a78bfa"],
 [Layers,"Live services",services.length.toLocaleString(),"#4ade80"],
 [ShoppingBag,"Total orders",orders.length.toLocaleString(),"#f472b6"],
 [TrendingUp,"Active orders",orders.filter(o=>["pending","processing","in progress"].includes(String(o.status).toLowerCase())).length.toLocaleString(),"#67e8f9"]
 ];

 return <InnerPage title="SMM Panel" desc="Explore social media services, clear pricing and order tracking.">
 <div style={{display:"grid",gap:14,color:"#f8f4ff"}}>

  <section style={{...panel,background:"linear-gradient(120deg,#3b0764,#4c1d95 58%,#111827)",display:"flex",alignItems:"center",gap:12}}>
   <div style={{padding:13,borderRadius:15,background:"#ffffff18"}}><BarChart3 size={28} color="#d8b4fe"/></div>
   <div style={{flex:1,minWidth:0}}>
    <b style={{fontSize:18}}>MOSCAT Social Growth</b>
    <p style={{margin:"5px 0 0",fontSize:12,color:"#e9d5ff"}}>One workspace for social campaigns, pricing and order tracking.</p>
   </div>
   <Zap color="#a3e635" size={23}/>
  </section>

  <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:8}}>
   {kpis.map(([Icon,label,value,color])=><div key={label} style={{...panel,padding:11}}>
    <Icon size={18} color={color}/>
    <b style={{display:"block",fontSize:15,marginTop:7}}>{value}</b>
    <small style={{color:"#bcaed0"}}>{label}</small>
   </div>)}
  </div>

  <Link to="/wallet" style={{...button,display:"flex",justifyContent:"center",alignItems:"center",gap:8,textDecoration:"none",background:"linear-gradient(110deg,#65a30d,#16a34a)"}}>
   <Wallet size={16}/> Deposit funds <ArrowRight size={15}/>
  </Link>

  <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:6}}>
   {["New Order","Search","Packages","Recent Orders"].map(t=><button key={t} onClick={()=>setTab(t)} style={{...button,padding:"10px 4px",fontSize:10,background:tab===t?"linear-gradient(110deg,#9333ea,#6d28d9)":"#191228",border:tab===t?"1px solid #c084fc":"1px solid #392653"}}>{t}</button>)}
  </div>

  {(tab==="New Order"||tab==="Search"||tab==="Packages")&&<>
   <section style={panel}>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",gap:8}}>
     <h3 style={{margin:0,fontSize:15}}>1. Select platform</h3>
     <button onClick={loadCatalog} disabled={loading} style={{...button,padding:"8px 10px",fontSize:10}}><RefreshCw size={13}/> Refresh</button>
    </div>

    <div style={{display:"grid",gridTemplateColumns:"repeat(4,minmax(0,1fr))",gap:7,marginTop:12}}>
     <button onClick={()=>choosePlatform("All")} style={{border:platform==="All"?"1px solid #c084fc":"1px solid #392653",background:platform==="All"?"#49236c":"#191228",borderRadius:12,padding:"10px 3px",color:"#fff",fontSize:10}}>🌐<b style={{display:"block",marginTop:5}}>All</b></button>
     {platforms.map(([name,emoji,color])=><button key={name} onClick={()=>choosePlatform(name)} style={{border:platform===name?"1px solid "+color:"1px solid #392653",background:platform===name?"#342047":"#191228",borderRadius:12,padding:"8px 3px",color:"#fff",minWidth:0}}>
      <span style={{display:"inline-flex",alignItems:"center",justifyContent:"center",width:27,height:27,borderRadius:9,background:color+"22",color,fontSize:17,fontWeight:900}}>{emoji}</span>
      <b style={{display:"block",fontSize:9,marginTop:4,overflowWrap:"anywhere"}}>{name}</b>
     </button>)}
    </div>

    {tab==="Search"&&<div style={{position:"relative",marginTop:13}}>
     <Search size={15} color="#a99abb" style={{position:"absolute",left:12,top:13}}/>
     <input value={search} onChange={e=>setSearch(e.target.value)} placeholder="Search service name, platform or ID…" style={{...field,paddingLeft:36}}/>
    </div>}

    <label style={{display:"block",fontSize:11,color:"#cbbce2",margin:"13px 0 6px"}}>2. Category</label>
    <select value={category} onChange={e=>chooseCategory(e.target.value)} style={field}>
     <option>All categories</option>
     {categories.filter(c=>c!=="All categories").map(c=><option key={c} value={c}>{c}</option>)}
    </select>

    <label style={{display:"block",fontSize:11,color:"#cbbce2",margin:"13px 0 6px"}}>3. Service · ID · Rate per 1,000</label>
    <select value={selectedId} onChange={e=>chooseService(e.target.value)} style={field}>
     <option value="">{loading?"Loading live services…":"Choose a service ("+visible.length+")"}</option>
     {visible.map(s=><option key={s.service_id} value={s.service_id}>#{s.service_id} · {s.name} · {money(rate(s,pricing))}/1,000 · {s.refill_supported?"Refill":"No refill"}</option>)}
    </select>

    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:9,fontSize:10,color:"#bcaed0"}}>
     <span>{visible.length} matching services</span><span>{services.length} live listings</span>
    </div>
   </section>

   {tab==="Packages"&&<section style={panel}>
    <h3 style={{margin:"0 0 8px",fontSize:14}}>Packages</h3>
    <p style={{fontSize:11,color:"#bcaed0"}}>Package-type listings from the live catalogue.</p>
    {packages.length?packages.map(s=><div key={s.service_id} style={{padding:10,border:"1px solid #493568",borderRadius:11,marginTop:7}}>
     <b style={{fontSize:12}}>{s.name}</b>
     <small style={{display:"block",color:"#bcaed0",marginTop:4}}>ID {s.service_id} · {money(rate(s,pricing))}</small>
    </div>):<p style={{fontSize:11,color:"#a99abb"}}>No package-type services are listed for this selection.</p>}
   </section>}

   {loading&&<section style={panel}><p style={{textAlign:"center",color:"#cbbce2"}}>Loading live catalogue…</p></section>}
   {!loading&&!services.length&&<section style={{...panel,borderColor:"#a855f7"}}>
    <AlertCircle size={19} color="#fda4af"/>
    <p style={{fontSize:12,lineHeight:1.6}}>{notice||"Live services are not available right now."}</p>
   </section>}

   {selected&&tab!=="Packages"&&<section style={{...panel,borderColor:"#a855f7"}}>
    <div style={{display:"flex",alignItems:"center",gap:10,marginBottom:12}}>
     <PlatformLogo name={classify(selected)} size={43}/>
     <div style={{minWidth:0,flex:1}}>
      <b style={{fontSize:14,color:"#e9d5ff"}}>{selected.name}</b>
      <small style={{display:"block",color:"#bcaed0",marginTop:4}}>Service ID {selected.service_id} · {selected.type||"Default"}</small>
     </div>
     <span style={{fontSize:10,color:selected.refill_supported?"#86efac":"#c4b5fd",border:"1px solid #493568",padding:"5px 7px",borderRadius:20}}>{selected.refill_supported?"Refill":"Standard"}</span>
    </div>

    <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:7}}>
     {[[Timer,"Start",selected.start_time||"Check service details"],[Zap,"Speed",selected.speed||"Varies by service"],[RefreshCw,"Refill",selected.refill_supported?"Available":"Not supported"],[Layers,"Category",categoryOf(selected)]].map(([Icon,label,value])=><div key={label} style={{padding:10,borderRadius:11,background:"#100c1c",border:"1px solid #342447"}}>
      <small style={{color:"#a99abb"}}><Icon size={12} style={{verticalAlign:"middle",marginRight:4}}/>{label}</small>
      <b style={{display:"block",fontSize:11,marginTop:5}}>{value}</b>
     </div>)}
    </div>

    <div style={{padding:11,background:"#100c1c",borderRadius:11,marginTop:9,fontSize:11,color:"#cbbce2",lineHeight:1.6}}>
     <b style={{color:"#fff"}}>Link format & service notes</b>
     <div style={{display:"flex",gap:6,alignItems:"center",marginTop:5}}>
      <span style={{flex:1,overflowWrap:"anywhere"}}>Public profile, post or channel URL beginning with https://</span>
      <button onClick={()=>copy("https://")} style={{...button,padding:"6px 8px",fontSize:9}}><Copy size={12}/> Copy</button>
     </div>
     <p style={{margin:"8px 0 0"}}>{selected.description||"Use a public URL that matches the selected platform."}</p>
    </div>

    <h3 style={{fontSize:14,margin:"15px 0 9px"}}>4. Order details</h3>
    <label style={{display:"block",fontSize:11,color:"#cbbce2",marginBottom:6}}>Target link</label>
    <input value={link} onChange={e=>setLink(e.target.value)} placeholder="https://…" style={field}/>

    <div style={{display:"flex",justifyContent:"space-between",fontSize:10,color:"#a99abb",margin:"7px 0 5px"}}>
     <span>Quantity</span><span>Min {Number(selected.min_quantity||1).toLocaleString()} · Max {Number(selected.max_quantity||1000000).toLocaleString()}</span>
    </div>
    <input type="number" min={selected.min_quantity} max={selected.max_quantity} value={quantity} onChange={e=>setQuantity(e.target.value)} placeholder="Enter quantity" style={field}/>

    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",padding:13,margin:"12px 0",background:"#100c1c",borderRadius:12}}>
     <span style={{fontSize:12,color:"#bcaed0"}}>Estimated total</span><b style={{fontSize:18,color:"#a3e635"}}>{money(total)}</b>
    </div>

    <button onClick={placeOrder} disabled={placing||String(selected.type||"Default").toLowerCase()!=="default"} style={{...button,width:"100%",opacity:String(selected.type||"Default").toLowerCase()==="default"?1:.5,background:"linear-gradient(110deg,#65a30d,#16a34a)"}}>
     {placing?"Submitting order…":"Place Order"}
    </button>
    <small style={{display:"block",color:"#a99abb",fontSize:10,lineHeight:1.5,marginTop:9}}>
     <ShieldCheck size={12} style={{verticalAlign:"middle",marginRight:4}}/>Final price, quantity limits and wallet balance must be revalidated securely before checkout.
    </small>
   </section>}
  </>}

  {tab==="Recent Orders"&&<section style={panel}>
   <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
    <h3 style={{margin:0,fontSize:15}}>Recent Orders</h3>
    <button onClick={loadOrders} style={{...button,padding:"8px 10px",fontSize:10}}><RefreshCw size={13}/> Refresh</button>
   </div>
   {orders.length?orders.map(o=><div key={o.id} style={{padding:"13px 0",borderBottom:"1px solid #ffffff14"}}>
    <div style={{display:"flex",justifyContent:"space-between",gap:8}}>
     <b style={{fontSize:12}}>{o.service_name||"Social service"}</b>
     <small style={{color:"#a3e635",textTransform:"uppercase"}}>{o.status}</small>
    </div>
    <small style={{display:"block",color:"#bcaed0",marginTop:5}}>Ref {o.id} · {Number(o.quantity||0).toLocaleString()} units</small>
    <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginTop:8}}>
     <b style={{fontSize:12,color:"#d8b4fe"}}>{money(o.selling_price_ngn)}</b>
     <button onClick={()=>checkStatus(o)} style={{...button,padding:"7px 10px",fontSize:10}}>Check status</button>
    </div>
   </div>):<p style={{fontSize:12,color:"#a99abb",textAlign:"center",padding:15}}>Your SMM orders will appear here.</p>}
  </section>}

  <div style={{display:"grid",gridTemplateColumns:"repeat(2,minmax(0,1fr))",gap:8}}>
   <section style={{...panel,padding:12}}>
    <h4 style={{margin:"0 0 7px",fontSize:12}}>Community & Support</h4>
    <p style={{fontSize:10,color:"#bcaed0",lineHeight:1.5}}>Need help with a service or order? Our support team can assist.</p>
    <a href="mailto:Support@moscat.com.ng" style={{color:"#c4b5fd",fontSize:10,textDecoration:"none"}}>Email support <ExternalLink size={11}/></a>
   </section>
   <section style={{...panel,padding:12}}>
    <h4 style={{margin:"0 0 7px",fontSize:12}}>MOSCAT Updates</h4>
    <p style={{fontSize:10,color:"#bcaed0",lineHeight:1.5}}>Live prices and availability may change. Refresh the catalogue before ordering.</p>
    <span style={{color:"#a3e635",fontSize:10}}>Live catalogue</span>
   </section>
  </div>

  {notice&&<div style={{...panel,padding:12,borderColor:isError?"#be4565":"#16865a",color:isError?"#fda4af":"#86efac",fontSize:12}}>
   {isError?<AlertCircle size={15} style={{verticalAlign:"middle",marginRight:6}}/>:<CheckCircle2 size={15} style={{verticalAlign:"middle",marginRight:6}}/>}
   {notice}
  </div>}

  <Link to="/dashboard" style={{color:"#c4b5fd",textDecoration:"none",fontSize:12}}>← Back to dashboard</Link>
 </div>
 </InnerPage>;
}
