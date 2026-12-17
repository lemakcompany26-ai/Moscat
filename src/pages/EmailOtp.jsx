import React,{useEffect,useState} from "react";
import InnerPage from "../components/InnerPage";
import {fleexa,getProviderRows} from "../lib/providerApi";

export default function EmailOtp(){
 const [products,setProducts]=useState([]);
 const [domains,setDomains]=useState([]);
 const [site,setSite]=useState("");
 const [loading,setLoading]=useState(true);
 const [notice,setNotice]=useState("");

 useEffect(()=>{
  fleexa.emailProducts().then(x=>setProducts(getProviderRows(x)))
   .catch(e=>setNotice(e.message)).finally(()=>setLoading(false));
 },[]);

 async function loadDomains(value){
  setSite(value);setDomains([]);
  if(!value)return;
  try{setDomains(getProviderRows(await fleexa.emailDomains(value)));}
  catch(e){setNotice(e.message);}
 }

 return <InnerPage title="Email OTP" desc="Browse supported email verification products and domains.">
  {notice&&<p className="mos-message">{notice}</p>}
  <div className="mos-content-card">
   <h2>Available products</h2>
   {loading?<p>Loading products…</p>:products.length?
    products.map((p,i)=><button key={i} className="mos-secondary-btn" onClick={()=>loadDomains(p.site||p.name||p.id)}>
     {p.name||p.site||p.title||"Email product"}
    </button>):<p>No products returned by provider.</p>}
  </div>
  {site&&<div className="mos-content-card"><h2>Available domains</h2>
   {domains.length?domains.map((d,i)=><div key={i} className="mos-admin-service">
    <strong>{d.name||d.domain||d.title||"Email domain"}</strong>
    <small>{d.price?`₦${d.price}`:"Provider price"}</small>
   </div>):<p>No domains available for this product.</p>}
  </div>}
  <p className="mos-form-note">Email purchases will be enabled after the secure provider order and wallet ledger are ready.</p>
 </InnerPage>;
                          }
