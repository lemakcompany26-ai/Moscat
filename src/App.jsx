
import React from "react";
import {Routes,Route} from "react-router-dom";
import LandingPage from "./pages/LandingPage";
import ServicesPage from "./pages/ServicesPage";
import ServicePage from "./pages/ServicePage";
import Dashboard from "./pages/Dashboard";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ForgotPassword from "./pages/ForgotPassword";
import Wallet from "./pages/Wallet";
import Transactions from "./pages/Transactions";
import Profile from "./pages/Profile";
import Support from "./pages/Support";
import Notifications from "./pages/Notifications";
import ApiDocs from "./pages/ApiDocs";
import Reseller from "./pages/Reseller";
import AdminDashboard from "./pages/AdminDashboard";
import AdminUsers from "./pages/AdminUsers";
import AdminTransactions from "./pages/AdminTransactions";
import AdminServices from "./pages/AdminServices";
import AdminRoute from "./components/AdminRoute";
import AdminSettings from "./pages/AdminSettings";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import NotFound from "./pages/NotFound";

export default function App(){return <Routes>
<Route path="/" element={<LandingPage/>}/>
<Route path="/services" element={<ServicesPage/>}/>
<Route path="/services/:slug" element={<ServicePage/>}/>
<Route path="/dashboard" element={<Dashboard/>}/>
<Route path="/login" element={<Login/>}/>
<Route path="/register" element={<Register/>}/>
<Route path="/forgot-password" element={<ForgotPassword/>}/>
<Route path="/dashboard/wallet" element={<Wallet/>}/>
<Route path="/dashboard/transactions" element={<Transactions/>}/>
<Route path="/dashboard/profile" element={<Profile/>}/>
<Route path="/dashboard/support" element={<Support/>}/>
<Route path="/dashboard/notifications" element={<Notifications/>}/>
<Route path="/developer" element={<ApiDocs/>}/>
<Route path="/reseller" element={<Reseller/>}/>
<Route path="/admin" element={<AdminDashboard/>}/>
<Route path="/admin/users" element={<AdminUsers/>}/>
<Route path="/admin/transactions" element={<AdminTransactions/>}/>
<Route path="/admin/services" element={<AdminServices/>}/>
<Route path="/admin/route" element={<AdminRoute/>}/>
<Route path="/admin/settings" element={<AdminSettings/>}/>
<Route path="/support" element={<Support/>}/>
<Route path="/privacy" element={<Privacy/>}/>
<Route path="/terms" element={<Terms/>}/>
<Route path="*" element={<NotFound/>}/>
</Routes>}
