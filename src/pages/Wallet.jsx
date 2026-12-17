
import React,{useEffect,useState} from "react";
import {supabase} from "../lib/supabase";
import InnerPage from "../components/InnerPage";
import {Wallet as WalletIcon,ArrowDownLeft,RefreshCw} from "lucide-react";

const money=n=>new Intl.NumberFormat("en-NG",{
 style:"currency",currency:"NGN"
}).format(Number(n||0));

export default function Wallet(){
 const [amount,setAmount]=useState("");
 const [balance,setBalance]=useState(0);
 const [history,setHistory]=useState([]);
 const [loading,setLoading]=useState(true);
 const [paying,setPaying]=useState(false);
 const [notice,setNotice]=useState("");

 async function load(){
  const {data:{user}}=await supabase.auth.getUser();
  if(!user){setLoading(false);return;}
  const [w,t]=await Promise.all([
   supabase.from("wallets").select("balance").eq("user_id",user.id).maybeSingle(),
   supabase.from("wallet_transactions")
    .select("id,type,amount,description,status,created_at,reference")
    .eq("user_id",user.id).order("created_at",{ascending:false}).limit(20)
  ]);
  if(w.error)setNotice(w.error.message);
  else setBalance(Number(w.data?.balance||0));
  if(!t.error)setHistory(t.data||[]);
  setLoading(false);
 }

 useEffect(()=>{
  load();
  const params=new URLSearchParams(window.location.search);
  const reference=params.get("reference");
  if(reference){
   setNotice("Checking your Korapay payment...");
   supabase.functions.invoke("korapay-wallet",{
    body:{action:"verify",reference}
   }).then(async({data,error})=>{
    if(error)setNotice("Payment verification is still pending. Refresh shortly.");
    else if(data?.status==="successful"){
     setNotice("Payment confirmed. Your wallet has been credited.");
     await load();
    }else setNotice("Payment status: "+(data?.status||"pending"));
    window.history.replaceState({},document.title,window.location.pathname);
   });
  }
 },[]);

 async function fund(e){
  e.preventDefault();
  setNotice("");
  const value=Number(amount);
  if(!Number.isFinite(value)||value<100){
   setNotice("Minimum wallet funding is ₦100.");return;
  }
  setPaying(true);
  try{
   const {data,error}=await supabase.functions.invoke("korapay-wallet",{
    body:{action:"init",amount:value}
   });
   if(error)throw error;
   if(!data?.checkout_url)throw new Error(data?.error||"Could not start payment.");
   window.location.assign(data.checkout_url);
  }catch(e){
   setNotice(e.message||"Payment initialization failed.");
   setPaying(false);
  }
 }

 return <InnerPage title="My Wallet" desc="Fund your MOSCAT wallet and track your verified transactions.">
  <div className="mos-wallet-balance">
   <div>
    <small>AVAILABLE WALLET BALANCE</small>
    <h2>{loading?"Loading...":money(balance)}</h2>
    <p>Your balance updates after confirmed payments.</p>
   </div>
   <WalletIcon size={35}/>
  </div>

  <form className="mos-content-card" onSubmit={fund}>
   <span className="mos-eyebrow">ADD MONEY</span>
   <h2>Fund your wallet</h2>
   <label>Amount in naira
    <input type="number" min="100" max="5000000" step="1"
     value={amount} onChange={e=>setAmount(e.target.value)}
     placeholder="Enter amount (minimum ₦100)" required/>
   </label>
   <p className="mos-form-note">Payments are credited only after Korapay confirms the transaction.</p>
   <button className="mos-kora-pay" disabled={paying||!amount||Number(amount)<100}>
    {paying?"Connecting to Korapay...":"Continue with Korapay"}
   </button>
  </form>

  <section className="mos-payment-section">
   <span className="mos-eyebrow">OTHER PAYMENT OPTION</span>
   <h2>Direct bank transfer</h2>
   <div className="mos-bank-card">
    <div className="mos-bank-heading"><strong>OPay / PalmPay</strong><span>Manual transfer</span></div>
    <small>ACCOUNT NUMBER</small>
    <div className="mos-account-number">9022143559</div>
    <small>ACCOUNT NAME</small>
    <strong className="mos-account-name">Moscat intl</strong>
    <p className="mos-form-note">Manual transfers are not automatically credited. Contact support with your receipt for verification.</p>
   </div>
  </section>

  <section className="mos-payment-section">
   <div className="mos-wallet-history-head">
    <div><span className="mos-eyebrow">YOUR RECORDS</span><h2>Wallet history</h2></div>
    <button type="button" onClick={()=>{setLoading(true);load();}}><RefreshCw size={17}/> Refresh</button>
   </div>
   {history.length===0?<div className="mos-content-card">No wallet transactions yet.</div>:
    history.map(t=><article className="mos-wallet-history" key={t.id}>
     <span className={t.type==="credit"||t.type==="refund"?"positive":""}><ArrowDownLeft/></span>
     <div><b>{t.description||"Wallet transaction"}</b><small>{new Date(t.created_at).toLocaleString()}</small></div>
     <strong className={t.type==="credit"||t.type==="refund"?"positive":""}>
      {t.type==="credit"||t.type==="refund"?"+":"-"}{money(t.amount)}
     </strong>
    </article>)
   }
  </section>
  {notice&&<p className="mos-message" role="status">{notice}</p>}
 </InnerPage>;
}
