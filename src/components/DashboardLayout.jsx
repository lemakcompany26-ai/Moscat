
import React from "react";
import {Link,useLocation} from "react-router-dom";
const links=[["Overview","/dashboard"],["Wallet","/dashboard/wallet"],["Transactions","/dashboard/transactions"],["Profile","/dashboard/profile"],["Notifications","/dashboard/notifications"],["Support","/dashboard/support"],["Services","/services"],["Developer API","/developer"],["Reseller","/reseller"]];
export default function DashboardLayout({title,children}){const loc=useLocation();return <div className="mos-panel"><aside><Link to="/" className="mos-brand">MOSCAT<span>.</span></Link><small>YOUR WORKSPACE</small>{links.map(([n,u])=><Link key={u} className={loc.pathname===u?"active":""} to={u}>{n}</Link>)}<Link to="/login">Sign out</Link></aside><main><header><strong>{title}</strong><Link to="/dashboard/profile">My account</Link></header><section>{children}</section></main></div>}
