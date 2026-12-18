import React from "react";
import {useParams,Navigate} from "react-router-dom";
import InnerPage from "../components/InnerPage";
import BillServicePanel from "../components/BillServicePanel";

const names={
 airtime:"Airtime",
 "data-bundles":"Data Bundles",
 electricity:"Electricity",
 "cable-tv":"Cable TV",
 "betting-funding":"Betting Funding",
 "education-pins":"Education PINs"
};

export default function BillServicePage(){
 const {slug}=useParams();
 if(!names[slug])return <Navigate to="/services/bills" replace/>;
 return <InnerPage title={names[slug]} desc="Live Bigisub catalogue and secure MOSCAT wallet checkout.">
  <BillServicePanel service={slug}/>
 </InnerPage>;
}
