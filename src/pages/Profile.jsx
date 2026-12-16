
import React from "react";
import InnerPage from "../components/InnerPage";
export default function Profile(){return <InnerPage title="My Profile" desc="Manage your personal account information."><form className="mos-content-card" onSubmit={e=>{e.preventDefault();alert("Profile saving will be enabled after backend integration.")}}><label>Full name<input placeholder="Your full name"/></label><label>Username<input placeholder="Your username"/></label><label>Email<input type="email" placeholder="Email address"/></label><label>Phone number<input type="tel" placeholder="+234"/></label><button className="mos-primary-btn">Save changes</button></form></InnerPage>}
