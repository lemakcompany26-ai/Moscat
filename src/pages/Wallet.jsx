
import React, {useEffect,useState} from "react";
import {supabase} from "../lib/supabase";
import InnerPage from "../components/InnerPage";
import ManualDepositPanel from "../components/ManualDepositPanel";
import {
 Wallet as WalletIcon,ArrowDownLeft,RefreshCw,Copy,
 ShieldCheck,Clock,CheckCircle2,ArrowUpRight
} from "lucide-react";

const money=n=>new Intl.NumberFormat("en-NG",{
 style:"currency",currency:"NGN",maximumFractionDigits:2
}).format(Number(n||0));

const videos={
 korapay:"/wallet-korapay.mp4",
 paystack:"/wallet-paystack.mp4",
 palmpay:"/wallet-palmpay.mp4",
 opay:"/wallet-opay.mp4"
};

function Guide({title,src}){
 return <div className="mw-guide">
  <div className="mw-guide-heading">
   <span>10-SECOND PAYMENT GUIDE</span>
   <strong>{title}</strong>
  </div>
  <video controls playsInline preload="metadata">
   <source src={src} type="video/mp4"/>
   Your browser does not support video.
  </video>
 </div>;
}

export default function Wallet(){
 const [amount,setAmount]=useState("");
 const [balance,setBalance]=useState(0);
 const [history,setHistory]=useState([]);
 const [loading,setLoading]=useState(true);
 const [paying,setPaying]=useState("");
 const [notice,setNotice]=useState("");
 const [paystackReady,setPaystackReady]=useState(false);
 const [copied,setCopied]=useState("");

 async function load(){
  const {data:{user}}=await supabase.auth.getUser();
  if(!user){setLoading(false);return;}

  const [w,t]=await Promise.all([
   supabase.from("wallets").select("balance")
    .eq("user_id",user.id).maybeSingle(),
   supabase.from("wallet_transactions")
    .select("id,type,amount,description,status,created_at,reference")
    .eq("user_id",user.id)
    .order("created_at",{ascending:false}).limit(25)
  ]);

  if(w.error)setNotice(w.error.message);
  else setBalance(Number(w.data?.balance||0));

  if(!t.error)setHistory(t.data||[]);
  setLoading(false);
 }

 async function checkPaystack(){
  const {data,error}=await supabase.functions.invoke(
   "paystack-wallet",{body:{action:"health"}}
  );
  setPaystackReady(!error&&data?.configured===true);
 }

 async function verifyPayment(provider,reference){
  setNotice("Verifying your payment securely...");
  const fn=provider==="paystack"?"paystack-wallet":"korapay-wallet";

  try{
   const {data,error}=await supabase.functions.invoke(fn,{
    body:{action:"verify",reference}
   });
   if(error)throw error;

   if(data?.status==="successful"){
    setNotice("Payment confirmed. Your MOSCAT wallet has been credited.");
    await load();
   }else{
    setNotice("Payment status: "+(data?.status||"pending")+
     ". Your wallet will update after confirmation.");
   }
  }catch(e){
   setNotice(e.message||"Verification is pending. Please refresh shortly.");
  }
 }

 useEffect(()=>{
  load();
  checkPaystack();

  const params=new URLSearchParams(window.location.search);
  const paystackRef=params.get("paystack_reference");
  const koraRef=params.get("reference");

  if(paystackRef)verifyPayment("paystack",paystackRef);
  else if(koraRef)verifyPayment("korapay",koraRef);

  if(paystackRef||koraRef){
   window.history.replaceState({},document.title,window.location.pathname);
  }
 },[]);

 async function fund(provider){
  const value=Number(amount);
  if(!Number.isFinite(value)||value<100||value>5000000){
   setNotice("Enter an amount between ₦100 and ₦5,000,000.");
   return;
  }
  if(provider==="paystack"&&!paystackReady){
   setNotice("Paystack is not activated yet. Add PAYSTACK_SECRET_KEY in Supabase.");
   return;
  }

  setPaying(provider);
  setNotice("");

  try{
   const fn=provider==="paystack"?"paystack-wallet":"korapay-wallet";
   const {data,error}=await supabase.functions.invoke(fn,{
    body:{action:"init",amount:value}
   });
   if(error)throw error;
   if(!data?.checkout_url)throw new Error(
    data?.error||"Could not initialize payment."
   );
   window.location.assign(data.checkout_url);
  }catch(e){
   setNotice(e.message||"Payment initialization failed.");
   setPaying("");
  }
 }

 async function copyAccount(bank){
  try{
   await navigator.clipboard.writeText("9022143559");
   setCopied(bank);
   setTimeout(()=>setCopied(""),2200);
  }catch{
   setNotice("Please copy the account number manually: 9022143559");
  }
 }

 return <InnerPage
  title="My Wallet"
  desc="Fund your MOSCAT wallet and manage your payment history."
 >
  <div className="mw-balance">
   <div>
    <small>AVAILABLE WALLET BALANCE</small>
    <h2>{loading?"Loading...":money(balance)}</h2>
    <p><ShieldCheck size={14}/> Verified wallet balance</p>
   </div>
   <WalletIcon size={38}/>
  </div>

  <section className="mw-fund">
   <div className="mw-section-heading">
    <span>WALLET FUNDING</span>
    <h2>Add money to your wallet</h2>
    <p>Choose your preferred payment method.</p>
   </div>

   <label className="mw-amount">
    <span>Amount in naira (₦)</span>
    <input
     type="number"
     min="100"
     max="5000000"
     step="1"
     value={amount}
     onChange={e=>setAmount(e.target.value)}
     placeholder="Enter amount e.g. 5000"
    />
    <small>Minimum ₦100 · Maximum ₦5,000,000</small>
   </label>

   <div className="mw-method-grid">
    <article className="mw-method">
     <div className="mw-method-top">
      <div className="mw-logo mw-kora">K</div>
      <span className="mw-status mw-active">Online checkout</span>
     </div>
     <h3>Korapay</h3>
     <p>Pay securely through the Korapay checkout page.</p>
     <button
      className="mw-primary"
      disabled={!!paying||!amount}
      onClick={()=>fund("korapay")}
     >
      {paying==="korapay"?"Connecting...":"Continue with Korapay"}
      <ArrowUpRight size={17}/>
     </button>
     <Guide title="How to pay with Korapay" src={videos.korapay}/>
    </article>

    <article className="mw-method">
     <div className="mw-method-top">
      <div className="mw-logo mw-stack">P</div>
      <span className={"mw-status "+(paystackReady?"mw-active":"mw-pending")}>
       {paystackReady?"Available":"Not configured"}
      </span>
     </div>
     <h3>Paystack</h3>
     <p>Secure Paystack checkout. Activation requires your secret key.</p>
     <button
      className="mw-primary"
      disabled={!!paying||!amount||!paystackReady}
      onClick={()=>fund("paystack")}
     >
      {paystackReady?"Continue with Paystack":"Coming soon"}
      <ArrowUpRight size={17}/>
     </button>
     {!paystackReady&&
      <small className="mw-hint">
       Add PAYSTACK_SECRET_KEY in Supabase Edge Function secrets to activate.
      </small>
     }
     <Guide title="How to pay with Paystack" src={videos.paystack}/>
    </article>
   </div>
  </section>

  <section className="mw-direct">
   <div className="mw-section-heading">
    <span>DIRECT TRANSFER</span>
    <h2>Pay with OPay or PalmPay</h2>
    <p>Transfer directly to the MOSCAT account below.</p>
   </div>

   <div className="mw-direct-grid">
    {["OPay","PalmPay"].map(bank=>(
     <article className="mw-bank" key={bank}>
      <div className="mw-bank-head">
       <div className={"mw-logo "+(bank==="OPay"?"mw-opay":"mw-palm")}>
        {bank==="OPay"?"O":"P"}
       </div>
       <div>
        <h3>{bank}</h3>
        <small>Direct bank transfer</small>
       </div>
      </div>

      <span className="mw-label">ACCOUNT NUMBER</span>
      <strong className="mw-account">9022143559</strong>
      <button className="mw-copy" onClick={()=>copyAccount(bank)}>
       <Copy size={15}/>
       {copied===bank?"Copied":"Copy account number"}
      </button>

      <span className="mw-label">ACCOUNT NAME</span>
      <strong className="mw-account-name">Moscat intl</strong>

      <p className="mw-transfer-note">
       Transfer the amount you entered above. Keep your receipt and submit
       it through MOSCAT support for manual verification.
      </p>
      <Guide
       title={"How to pay with "+bank}
       src={bank==="OPay"?videos.opay:videos.palmpay}
      />
     </article>
    ))}
   </div>

   <div className="mw-warning">
    <Clock size={18}/>
    <p>
     <strong>Important:</strong> OPay and PalmPay transfers are manually
     verified. They do not automatically credit your wallet. Do not
     transfer twice if your first payment is still being checked.
    </p>
   </div>
  </section>
  <ManualDepositPanel />

  <section className="mw-history">
   <div className="mw-history-head">
    <div>
     <span>ACCOUNT ACTIVITY</span>
     <h2>Wallet history</h2>
    </div>
    <button onClick={()=>{setLoading(true);load();}}>
     <RefreshCw size={16}/> Refresh
    </button>
   </div>

   {!history.length?
    <div className="mw-empty">No wallet transactions yet.</div>:
    history.map(t=>{
     const credit=["credit","refund"].includes(String(t.type).toLowerCase());
     return <article className="mw-transaction" key={t.id}>
      <div className={"mw-tx-icon "+(credit?"mw-positive":"")}>
       {credit?<ArrowDownLeft size={19}/>:<ArrowUpRight size={19}/>}
      </div>
      <div className="mw-tx-info">
       <strong>{t.description||"Wallet transaction"}</strong>
       <small>{new Date(t.created_at).toLocaleString()}</small>
       <small>{t.status||"successful"}</small>
      </div>
      <strong className={credit?"mw-green":""}>
       {credit?"+":"-"}{money(t.amount)}
      </strong>
     </article>;
    })
   }
  </section>

  {notice&&<div className="mw-notice" role="status">
   <CheckCircle2 size={17}/>{notice}
  </div>}
 </InnerPage>;
}
