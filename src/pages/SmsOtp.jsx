
import React,{useEffect,useMemo,useState} from "react";
import InnerPage from "../components/InnerPage";
import {otpCatalog,otpName,otpId,otpRows,otpCountryName,otpCountryCode,otpCountryId,otpFlag,otpPrice} from "../lib/otpApi";

const money=n=>"₦"+Number(n).toLocaleString("en-NG");

export default function SmsOtp(){
 const [server,setServer]=useState("server_1");
 const [country,setCountry]=useState(null);
 const [countries,setCountries]=useState([]);
 const [services,setServices]=useState([]);
 const [prices,setPrices]=useState([]);
 const [stock,setStock]=useState([]);
 const [platform,setPlatform]=useState(null);
 const [search,setSearch]=useState("");
 const [loading,setLoading]=useState(false);
 const [notice,setNotice]=useState("");
 const [fx,setFx]=useState(null);

 async function load(params={}){
  setLoading(true);setNotice("");
  try{
   const data=await otpCatalog(server,"sms-otp",params);
   setCountries(otpRows(data.countries));
   setServices(otpRows(data.services));
   setPrices(otpRows(data.prices));
   setStock(otpRows(data.stock));
   setFx(data.fx_rate_configured?data.fx_rate:null);
   if(server==="server_1"){
    setCountry({name:"United States",code:"US",flag:"🇺🇸"});
   }
  }catch(e){setNotice(e.message);}
  finally{setLoading(false);}
 }

 useEffect(()=>{
  setCountry(null);setPlatform(null);setPrices([]);setStock([]);
  load();
 },[server]);

 const available=useMemo(()=>{
  const list=services.map(s=>({
   raw:s,id:otpId(s),name:otpName(s)
  })).filter(x=>x.name);
  list.sort((a,b)=>{
   if(a.name.toLowerCase().includes("whatsapp"))return -1;
   if(b.name.toLowerCase().includes("whatsapp"))return 1;
   return a.name.localeCompare(b.name);
  });
  return list;
 },[services]);

 const filtered=available.filter(s=>
  s.name.toLowerCase().includes(search.toLowerCase())
 );

 async function chooseCountry(c){
  setCountry(c);setPrices([]);setStock([]);
  if(platform){
   await load({
    country_code:otpCountryCode(c)||String(otpCountryId(c)),
    platform_key:String(platform.id)
   });
  }
 }

 async function choosePlatform(s){
  setPlatform(s);setPrices([]);setStock([]);
  const params={platform_key:String(s.id)};
  if(server==="server_2"&&country){
   params.country_code=otpCountryCode(country)||String(otpCountryId(country));
  }
  await load(params);
 }

 function priceFor(row){
  const value=otpPrice(row);
  if(value===null)return "Price unavailable";
  if(row.selling_price_ngn!=null)return money(row.selling_price_ngn);
  if(server==="server_2")return "$"+Number(value).toFixed(2);
  return money(value);
 }

 return <InnerPage title="SMS OTP" desc="Live SMS availability from our two provider servers.">
  <div className="mc-otp-page">
   {notice&&<p className="mos-message">{notice}</p>}

   <section className="mc-otp-panel">
    <h3>SELECT SERVER</h3>
    <div className="mc-server-grid">
     <button className={server==="server_1"?"active":""} onClick={()=>setServer("server_1")}>
      <b>SERVER 1</b><span>🇺🇸 United States · Fleexa</span>
     </button>
     <button className={server==="server_2"?"active":""} onClick={()=>setServer("server_2")}>
      <b>SERVER 2</b><span>🌍 Worldwide · International</span>
     </button>
    </div>
   </section>

   {server==="server_1"?<section className="mc-otp-panel">
    <h3>COUNTRY</h3>
    <div className="mc-us-country">
     <span>🇺🇸</span><b>United States</b><small>US only</small>
    </div>
   </section>:<section className="mc-otp-panel">
    <h3>SELECT COUNTRY</h3>
    <input className="mc-platform-search" placeholder="Search countries…" value={search} onChange={e=>setSearch(e.target.value)}/>
    <div className="mc-country-grid">
     {countries.filter(c=>
      otpCountryName(c).toLowerCase().includes(search.toLowerCase())||
      otpCountryCode(c).toLowerCase().includes(search.toLowerCase())
     ).map((c,i)=>
      <button type="button" key={otpCountryId(c)||i}
       className={String(otpCountryId(country))===String(otpCountryId(c))?"chosen":""}
       onClick={()=>chooseCountry(c)}>
       <span className="mc-country-flag">{otpFlag(c)}</span>
       <b>{otpCountryName(c)}</b>
       <small>{otpCountryCode(c)}</small>
      </button>
     )}
    </div>
   </section>}

   <section className="mc-otp-panel">
    <h3>SELECT PLATFORM</h3>
    <input className="mc-platform-search" placeholder="Search provider services…" value={search} onChange={e=>setSearch(e.target.value)}/>
    <div className="mc-platform-grid">
     {filtered.map(s=>
      <button type="button" key={s.id}
       className={String(platform?.id)===String(s.id)?"chosen":""}
       onClick={()=>choosePlatform(s)}>
       {s.name.toLowerCase().includes("whatsapp")?"🟢 ":""}{s.name}
      </button>
     )}
    </div>
    {!loading&&!services.length&&<p className="mc-muted">No provider services were returned.</p>}
   </section>

   <section className="mc-otp-panel">
    <div className="mc-otp-heading">
     <h3>LIVE NUMBER PRICES</h3>
     <span>{loading?"Updating…":`${prices.length} prices`}</span>
    </div>
    {server==="server_2"&&!fx&&
     <p className="mc-muted">Server 2 needs an admin-configured USD to NGN exchange rate before Naira selling prices can be displayed.</p>}
    {prices.length?prices.map((p,i)=><article className="mc-live-row" key={p.id||i}>
     <div>
      <b>{otpName(p)||platform?.name}</b>
      <small>{server==="server_1"?"United States":otpCountryName(country)}</small>
     </div>
     <div className="mc-live-price">
      <b>{priceFor(p)}</b>
      <button disabled>Buy</button>
     </div>
    </article>):<p className="mc-muted">{loading?"Loading live provider prices…":"Choose a country and platform to view current prices."}</p>}
    {stock.length>0&&<p className="mc-muted">{stock.length} stock entries returned by provider.</p>}
   </section>

   <section className="mc-rental-note">
    <b>Provider availability</b>
    <p>Prices and availability are retrieved from the provider. They can change before an order is placed.</p>
    <p>Purchasing is not enabled in this catalogue release. No customer wallet is charged by these listing requests.</p>
   </section>
  </div>
 </InnerPage>;
}
