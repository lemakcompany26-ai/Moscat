import React,{useEffect,useState} from "react";
import InnerPage from "../components/InnerPage";
import {fleexa,getProviderRows} from "../lib/providerApi";

export default function NumberRentals(){
 const [areas,setAreas]=useState([]);
 const [durations,setDurations]=useState([]);
 const [loading,setLoading]=useState(true);
 const [notice,setNotice]=useState("");

 useEffect(()=>{
  Promise.all([fleexa.rentalAreas(),fleexa.rental4Durations()])
   .then(([a,d])=>{
    setAreas(getProviderRows(a));
    setDurations(getProviderRows(d));
   }).catch(e=>setNotice(e.message))
   .finally(()=>setLoading(false));
 },[]);

 return <InnerPage title="Number Rentals" desc="Browse available long-term virtual number rental options.">
  {notice&&<p className="mos-message">{notice}</p>}
  {loading?<p>Loading provider catalogue…</p>:<>
   <div className="mos-content-card"><h2>Available areas</h2>
    {areas.length?areas.map((x,i)=><div className="mos-admin-service" key={i}>
     <strong>{x.name||x.country||x.area||x.title||"Available area"}</strong>
     <small>{x.price?`₦${x.price}`:"Price supplied by provider"}</small>
    </div>):<p>No rental areas returned by provider.</p>}
   </div>
   <div className="mos-content-card"><h2>Rental durations</h2>
    {durations.length?durations.map((x,i)=><div className="mos-admin-service" key={i}>
     <strong>{x.name||x.duration||x.days||x.title||"Rental duration"}</strong>
     <small>{x.price?`₦${x.price}`:"Provider price"}</small>
    </div>):<p>No durations returned.</p>}
   </div>
  </>}
  <p className="mos-form-note">Purchases are not enabled on this page until the secure order and wallet backend is connected.</p>
 </InnerPage>;
}
