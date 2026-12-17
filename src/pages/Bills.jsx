
import React from "react";
import {Link} from "react-router-dom";
import InnerPage from "../components/InnerPage";

const bills=[
 ["📞","Airtime","Recharge Nigerian mobile networks","/services/airtime"],
 ["🎯","Betting Funding","Fund supported betting accounts","/services/betting-funding"],
 ["📶","Data Bundles","Purchase mobile data plans","/services/data-bundles"],
 ["💡","Electricity","Pay supported electricity bills","/services/electricity"]
];

export default function Bills(){
 return <InnerPage title="Bills & Payments"
  desc="Choose a bill payment service.">
  <div className="mos-bills-grid">
   {bills.map(([icon,name,desc,url])=><Link
    to={url} className="mos-quick-card" key={url}>
    <span>{icon}</span>
    <strong>{name}</strong>
    <small>{desc}</small>
    <small>Continue ↗</small>
   </Link>)}
  </div>
 </InnerPage>;
}
