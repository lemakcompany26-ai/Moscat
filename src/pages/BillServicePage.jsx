
import React from "react";
import {useLocation,Navigate} from "react-router-dom";
import InnerPage from "../components/InnerPage";
import BillServicePanel from "../components/BillServicePanel";

const services={
 "/services/airtime":{
  slug:"airtime",title:"Buy Airtime",
  desc:"Enter your phone number and airtime amount."
 },
 "/services/data-bundles":{
  slug:"data-bundles",title:"Buy Data",
  desc:"Select your network, data plan and recipient number."
 },
 "/services/electricity":{
  slug:"electricity",title:"Electricity Payment",
  desc:"Verify your meter and enter your payment details."
 },
 "/services/cable-tv":{
  slug:"cable-tv",title:"Cable TV Subscription",
  desc:"Verify your decoder and select your subscription."
 },
 "/services/betting-funding":{
  slug:"betting-funding",title:"Betting Account Funding",
  desc:"Verify your account and enter the funding amount."
 },
 "/services/education-pins":{
  slug:"education-pins",title:"Education PINs",
  desc:"Select your examination product and quantity."
 }
};

export default function BillServicePage(){
 const location=useLocation();
 const service=services[location.pathname];

 if(!service){
  return <Navigate to="/services/bills" replace/>;
 }

 return (
  <InnerPage title={service.title} desc={service.desc}>
   <BillServicePanel service={service.slug}/>
  </InnerPage>
 );
}
