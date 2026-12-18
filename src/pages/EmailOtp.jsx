
import React,{useEffect,useMemo,useState} from "react";
import {useNavigate} from "react-router-dom";
import {
  Mail,Search,RefreshCw,CheckCircle2,ShieldCheck,
  ArrowRight,Inbox,Loader2
} from "lucide-react";
import InnerPage from "../components/InnerPage";
import {otpCatalog,otpRows,otpName} from "../lib/otpApi";
import {otpOrderAction,newOtpRequestKey} from "../lib/otpOrders";

const money=n=>"₦"+Number(n||0).toLocaleString("en-NG",{
  minimumFractionDigits:0,maximumFractionDigits:2
});

const suggestions=[
 "WhatsApp","TikTok","Telegram","Facebook","Instagram","Google",
 "YouTube","X","Discord","Snapchat","LinkedIn","Reddit",
 "Pinterest","Microsoft","Apple","Amazon","Steam","Netflix",
 "Spotify","Uber","Yahoo","Outlook","Gmail","GitHub",
 "Vercel","Notion","Canva","OpenAI","ChatGPT","Other"
];

const platformName=x=>typeof x==="string"?x:
 x?.site||x?.name||x?.platform||x?.service||x?.title||otpName(x);

const listingName=x=>typeof x==="string"?x:
 x?.domain||x?.email||x?.email_address||x?.address||
 x?.name||x?.title||otpName(x);

const finalPrice=x=>{
 const n=Number(x?.selling_price_ngn??x?.selling_price);
 return Number.isFinite(n)&&n>0?n:null;
};

const providerPrice=x=>{
 const n=Number(x?.provider_price_ngn??x?.provider_cost??
   x?.provider_cost_ngn??x?.cost_ngn);
 return Number.isFinite(n)&&n>0?n:null;
};

const markupPrice=x=>{
 const n=Number(x?.markup_ngn??x?.markup_amount_ngn);
 if(Number.isFinite(n)&&n>=0)return n;
 const selling=finalPrice(x);
 const cost=providerPrice(x);
 return selling!==null&&cost!==null?Math.max(0,selling-cost):null;
};

export default function EmailOtp(){
 const navigate=useNavigate();

 const [products,setProducts]=useState([]);
 const [platform,setPlatform]=useState("");
 const [custom,setCustom]=useState("");
 const [search,setSearch]=useState("");
 const [domains,setDomains]=useState([]);
 const [selected,setSelected]=useState(null);
 const [loading,setLoading]=useState(true);
 const [loadingDomains,setLoadingDomains]=useState(false);
 const [buying,setBuying]=useState(false);
 const [notice,setNotice]=useState("");
 const [noticeError,setNoticeError]=useState(false);

 const chosenPlatform=custom.trim()||platform;

 const showNotice=(message,error=false)=>{
  setNotice(message);
  setNoticeError(error);
 };

 const loadProducts=async()=>{
  setLoading(true);
  showNotice("");
  try{
   const data=await otpCatalog("server_1","email-otp");
   setProducts(otpRows(data.products||data.items||data.data||data));
  }catch(e){
   showNotice(e.message||"Could not load the Fleexa email catalogue.",true);
  }finally{
   setLoading(false);
  }
 };

 useEffect(()=>{
  loadProducts();
 },[]);

 const visiblePlatforms=useMemo(()=>{
  const live=products.map(platformName).filter(Boolean);
  return [...new Set([...live,...suggestions])]
   .filter(x=>String(x).toLowerCase().includes(search.toLowerCase()));
 },[products,search]);

 async function loadListings(){
  const site=chosenPlatform.trim();
  if(!site)return showNotice("Enter or select a platform first.",true);

  setLoadingDomains(true);
  setDomains([]);
  setSelected(null);
  showNotice("");

  try{
   const data=await otpCatalog("server_1","email-otp",{site});
   const rows=otpRows(data.domains||data.products||data.items||data.data||data);
   setDomains(rows);
   if(!rows.length){
    showNotice("No live email listings are available for this platform right now.");
   }
  }catch(e){
   showNotice(e.message||"Could not load live email listings.",true);
  }finally{
   setLoadingDomains(false);
  }
 }

 async function buy(){
  if(!selected||buying)return;

  const domain=typeof selected==="string"?selected:
   selected.domain||selected.email||selected.email_address||
   selected.address||selected.name;

  if(!domain)return showNotice("The selected listing has no valid email domain.",true);

  setBuying(true);
  showNotice("");

  try{
   const result=await otpOrderAction("purchase",{
    server_key:"server_1",
    service_type:"email-otp",
    request_key:newOtpRequestKey(),
    site:chosenPlatform.trim(),
    platform_key:chosenPlatform.trim(),
    service_name:chosenPlatform.trim(),
    domain
   });

   if(result.order_id){
    navigate("/dashboard/otp-orders",{
     replace:false,
     state:{
      orderId:result.order_id,
      openChat:true
     }
    });
   }else{
    showNotice(result.message||"The provider has not confirmed this order.",true);
   }
  }catch(e){
   showNotice(e.message||"Email purchase failed. Your wallet has not been charged unless the backend confirms the reservation.",true);
  }finally{
   setBuying(false);
  }
 }

 const selectedPrice=selected?finalPrice(selected):null;
 const selectedCost=selected?providerPrice(selected):null;
 const selectedMarkup=selected?markupPrice(selected):null;

 return(
  <InnerPage
   title="Email OTP"
   desc="Choose a platform, reserve a live email inbox and receive your verification code."
  >
   <div className="mc-otp-page mc-email-page">

    {notice&&(
     <div className="mos-message" role="status"
      style={{borderColor:noticeError?"#a74747":"#287c55"}}>
      {notice}
     </div>
    )}

    <section className="mc-otp-panel mc-email-platform">
     <div className="mc-otp-heading">
      <h3><Mail size={18}/> CHOOSE YOUR PLATFORM</h3>
      <span>FLEEXA · SERVER 1</span>
     </div>

     <label className="mc-email-search">
      <Search size={18}/>
      <input
       value={custom}
       onChange={e=>setCustom(e.target.value)}
       placeholder="Enter platform name, e.g. WhatsApp..."
      />
     </label>

     <label className="mc-email-search">
      <Search size={18}/>
      <input
       value={search}
       onChange={e=>setSearch(e.target.value)}
       placeholder="Search available platforms..."
      />
     </label>

     <div className="mc-platform-grid">
      {visiblePlatforms.map(item=>(
       <button type="button" key={item}
        className={!custom&&platform===item?"chosen":""}
        onClick={()=>{
         setCustom("");
         setPlatform(item);
         setSelected(null);
         setDomains([]);
        }}>
        {item}
       </button>
      ))}
     </div>

     <button
      type="button"
      className="mos-primary-btn"
      disabled={!chosenPlatform.trim()||loadingDomains}
      onClick={loadListings}
     >
      {loadingDomains?"Loading live listings…":"Show live email listings"}
      <ArrowRight size={17}/>
     </button>

     {loading&&(
      <p className="mc-muted">
       <Loader2 size={15}/> Connecting to Fleexa…
      </p>
     )}
    </section>

    <section className="mc-otp-panel mc-email-listings">
     <div className="mc-otp-heading">
      <h3><Inbox size={18}/> LIVE EMAIL LISTINGS</h3>
      <button type="button" className="mc-email-refresh"
       onClick={loadListings}
       disabled={!chosenPlatform.trim()||loadingDomains}>
       <RefreshCw size={15}/>
       Refresh
      </button>
     </div>

     <p className="mc-muted">
      Platform: <b>{chosenPlatform||"Not selected"}</b>
      {" "}· Live Fleexa availability and prices.
     </p>

     {loadingDomains&&(
      <div className="mc-email-loading">
       <Loader2 size={22}/> Checking live provider listings and prices…
      </div>
     )}

     {!loadingDomains&&domains.map((item,i)=>{
      const name=listingName(item);
      const price=finalPrice(item);
      const cost=providerPrice(item);
      const markup=markupPrice(item);
      const chosen=selected===item;

      return(
       <button type="button"
        key={item.id||item.domain||item.email||i}
        className={`mc-live-row mc-email-listing ${chosen?"chosen":""}`}
        onClick={()=>setSelected(item)}>
        <span className="mc-email-listing-main">
         <b>{name}</b>
         <small>{item.status||item.availability||"Provider listing"}</small>
         {cost!==null&&<small>Provider cost: {money(cost)}</small>}
         {markup!==null&&<small>Admin markup: {money(markup)}</small>}
        </span>

        <span className="mc-email-listing-price">
         <strong>{price!==null?money(price):"Price unavailable"}</strong>
         <small>{price!==null?"Final customer price":"Cannot purchase yet"}</small>
         {chosen&&<CheckCircle2 size={18}/>}
        </span>
       </button>
      );
     })}

     {!loadingDomains&&!domains.length&&(
      <div className="mc-email-empty">
       <Inbox size={28}/>
       <b>No listings loaded</b>
       <p>Enter or select a platform, then load its live listings.</p>
      </div>
     )}
    </section>

    {selected&&(
     <section className="mc-otp-panel mc-rental-summary mc-email-confirm">
      <h3>CONFIRM EMAIL PURCHASE</h3>

      <p><span>Platform</span><b>{chosenPlatform}</b></p>
      <p><span>Email listing</span><b>{listingName(selected)}</b></p>
      <p><span>Provider</span><b>Fleexa Server 1</b></p>
      <p><span>Provider cost</span><b>{selectedCost!==null?money(selectedCost):"Price not supplied"}</b></p>
      <p><span>Admin markup</span><b>{selectedMarkup!==null?money(selectedMarkup):"Not supplied"}</b></p>
      <p className="mc-email-final-price">
       <span>You pay</span>
       <b>{selectedPrice!==null?money(selectedPrice):"Unavailable"}</b>
      </p>

      <button
       type="button"
       className="mos-primary-btn"
       disabled={buying||selectedPrice===null}
       onClick={buy}
      >
       {buying?"Reserving inbox and charging wallet…":"Buy now"}
       <ArrowRight size={18}/>
      </button>

      <small className="mc-muted">
       Your wallet is reserved securely by the backend. The provider price
       is checked again before the order is confirmed. On success, your
       private OTP chat opens with the purchased email address.
      </small>
     </section>
    )}

    <section className="mc-otp-panel mc-email-security">
     <ShieldCheck size={20}/>
     <div>
      <b>Secure email verification</b>
      <p className="mc-muted">
       Your purchased inbox and incoming verification messages are
       available in OTP Orders. Do not purchase again while an order
       is awaiting provider confirmation.
      </p>
     </div>
    </section>
   </div>
  </InnerPage>
 );
}
