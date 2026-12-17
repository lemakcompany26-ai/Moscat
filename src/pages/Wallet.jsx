
import React,{useState} from "react";
import InnerPage from "../components/InnerPage";

const account="9022143559";
const accountName="Moscat intl";

export default function Wallet(){
 const [amount,setAmount]=useState("");
 const [notice,setNotice]=useState("");

 async function copy(text){
  try{await navigator.clipboard.writeText(text);setNotice("Copied successfully.");}
  catch{setNotice("Copy failed. Please select and copy the details manually.");}
 }

 const valid=Number(amount)>=100&&Number.isFinite(Number(amount));

 return <InnerPage title="My Wallet" desc="Fund your MOSCAT wallet securely using an online payment gateway or direct bank transfer.">
  <div className="mos-wallet-balance">
   <div><small>AVAILABLE WALLET BALANCE</small><h2>Not connected yet</h2><p>Your verified balance will appear here when the wallet ledger is enabled.</p></div>
   <span>◈</span>
  </div>

  <div className="mos-content-card">
   <span className="mos-eyebrow">ADD MONEY</span>
   <h2>Enter funding amount</h2>
   <label>Amount in naira
    <input type="number" min="100" step="1" value={amount} onChange={e=>setAmount(e.target.value)} placeholder="Minimum ₦100"/>
   </label>
   <p className="mos-form-note">Enter the amount you want to add. Your wallet should only be credited after payment verification.</p>
  </div>

  <section className="mos-payment-section">
   <span className="mos-eyebrow">ONLINE PAYMENT</span>
   <h2>Pay with a gateway</h2>
   <div className="mos-payment-grid">
    <article className="mos-payment-card">
     <div className="mos-payment-logo korapay">K</div>
     <h3>Korapay</h3><p>Pay securely using the Korapay checkout.</p>
     <button disabled={!valid} onClick={()=>setNotice("Korapay checkout is awaiting the MOSCAT payment initialization Edge Function.")}>Pay with Korapay</button>
     <small>Gateway connection pending</small>
    </article>
    <article className="mos-payment-card">
     <div className="mos-payment-logo paystack">P</div>
     <h3>Paystack</h3><p>Pay securely using the Paystack checkout.</p>
     <button disabled={!valid} onClick={()=>setNotice("Paystack checkout is awaiting the MOSCAT payment initialization Edge Function.")}>Pay with Paystack</button>
     <small>Gateway connection pending</small>
    </article>
   </div>
  </section>

  <section className="mos-payment-section">
   <span className="mos-eyebrow">DIRECT BANK TRANSFER</span>
   <h2>Transfer to MOSCAT</h2>
   <p className="mos-form-note">Use either of the following accounts. The account number and account name are the same for both payment apps.</p>
   <div className="mos-bank-card">
    <div className="mos-bank-heading"><strong>OPay</strong><span>Direct transfer</span></div>
    <small>ACCOUNT NUMBER</small>
    <div className="mos-account-number">{account}<button onClick={()=>copy(account)}>Copy</button></div>
    <small>ACCOUNT NAME</small><strong className="mos-account-name">{accountName}</strong>
   </div>
   <div className="mos-bank-card">
    <div className="mos-bank-heading"><strong>PalmPay</strong><span>Direct transfer</span></div>
    <small>ACCOUNT NUMBER</small>
    <div className="mos-account-number">{account}<button onClick={()=>copy(account)}>Copy</button></div>
    <small>ACCOUNT NAME</small><strong className="mos-account-name">{accountName}</strong>
   </div>
   <div className="mos-content-card">
    <h3>Transfer instructions</h3>
    <ol>
     <li>Enter the amount you want to fund above.</li>
     <li>Open OPay or PalmPay and transfer to the displayed account.</li>
     <li>Confirm the recipient name is Moscat intl before sending.</li>
     <li>Keep your transfer receipt and transaction reference.</li>
    </ol>
    <p className="mos-form-note">Direct transfers will only reflect after MOSCAT's payment verification and wallet-crediting backend is connected. Do not send money if the recipient details shown by your banking app do not match.</p>
   </div>
  </section>
  {notice&&<p className="mos-message" role="status">{notice}</p>}
 </InnerPage>;
}
