
import React from "react";
import {Routes,Route,Navigate} from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import ServicesPage from "./pages/ServicesPage";
import ServicePage from "./pages/ServicePage";
import Dashboard from "./pages/Dashboard";
import ComingSoon from "./pages/ComingSoon";

const soon=(name)=><ComingSoon name={name}/>;

export default function App(){return <Routes>
<Route path="/" element={<LandingPage/>}/>
<Route path="/services" element={<ServicesPage/>}/>
<Route path="/services/:slug" element={<ServicePage/>}/>
<Route path="/dashboard" element={<Dashboard/>}/>
<Route path="/login" element={soon("Login")}/>
<Route path="/register" element={soon("Create Account")}/>
<Route path="/forgot-password" element={soon("Forgot Password")}/>
<Route path="/dashboard/wallet" element={soon("Wallet")}/>
<Route path="/dashboard/transactions" element={soon("Transactions")}/>
<Route path="/dashboard/profile" element={soon("My Profile")}/>
<Route path="/dashboard/support" element={soon("Help & Support")}/>
<Route path="/dashboard/notifications" element={soon("Notifications")}/>
<Route path="/developer" element={soon("Developer API")}/>
<Route path="/reseller" element={soon("Reseller Panel")}/>
<Route path="/support" element={soon("Customer Support")}/>
<Route path="/privacy" element={soon("Privacy Policy")}/>
<Route path="/terms" element={soon("Terms of Service")}/>
<Route path="/admin" element={soon("Admin Dashboard")}/>
<Route path="/admin/*" element={soon("Admin Management")}/>
<Route path="*" element={soon("Page Not Found")}/>
</Routes>}
