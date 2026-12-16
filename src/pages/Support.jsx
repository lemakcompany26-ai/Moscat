
import React from "react";
import InnerPage from "../components/InnerPage";
export default function Support(){return <InnerPage title="Customer Support" desc="Contact the MOSCAT support team."><form className="mos-content-card" onSubmit={e=>{e.preventDefault();alert("Support ticket submission will be enabled after backend integration.")}}><label>Subject<input required placeholder="How can we help?"/></label><label>Category<select><option>Account</option><option>Wallet</option><option>Service order</option><option>Technical issue</option></select></label><label>Message<textarea required rows="5" placeholder="Describe your issue"/></label><button className="mos-primary-btn">Submit support request</button></form></InnerPage>}
