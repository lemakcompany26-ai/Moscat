import React from "react";
import {Link} from "react-router-dom";
import InnerPage from "../components/InnerPage";

const bills=[
 {icon:"📞",name:"Airtime",desc:"Recharge supported Nigerian mobile networks.",slug:"airtime",tag:"Mobile"},
 {icon:"📶",name:"Data Bundles",desc:"Choose a live network data plan.",slug:"data-bundles",tag:"Internet"},
 {icon:"💡",name:"Electricity",desc:"Pay supported electricity distribution companies.",slug:"electricity",tag:"Utilities"},
 {icon:"📺",name:"Cable TV",desc:"Pay supported cable television subscriptions.",slug:"cable-tv",tag:"Entertainment"},
 {icon:"🎯",name:"Betting Funding",desc:"Fund a supported betting account.",slug:"betting-funding",tag:"Funding"},
 {icon:"🎓",name:"Education PINs",desc:"View and purchase available examination PINs.",slug:"education-pins",tag:"Education"}
];

export default function Bills(){
 return <InnerPage title="Bills & Payments" desc="Choose a bill service to load its live provider options.">
  <div className="mc-bills-hero">
   <span>EVERYDAY PAYMENTS</span>
   <h2>Pay bills in one place.</h2>
   <p>Choose a service to view its current provider catalogue and prices.</p>
  </div>
  <div className="mc-bills-heading">
   <h3>AVAILABLE SERVICES</h3>
   <small>6 categories</small>
  </div>
  <div className="mc-bills-grid">
   {bills.map(item=><Link to={`/services/${item.slug}`}
    className="mc-bill-card" key={item.slug}>
    <div className="mc-bill-card-top">
     <span className="mc-bill-icon">{item.icon}</span>
     <span className="mc-bill-tag">{item.tag}</span>
    </div>
    <h3>{item.name}</h3>
    <p>{item.desc}</p>
    <span className="mc-bill-open">Open service <b>↗</b></span>
   </Link>)}
  </div>
  <div className="mc-bills-note">
   <b>Secure wallet payments</b>
   <p>Prices are loaded from Bigisub and the active Admin Pricing rules. The backend checks the current provider price again when you confirm a purchase.</p>
  </div>
 </InnerPage>;
}
