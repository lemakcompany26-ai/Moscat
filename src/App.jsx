
import React from "react";
import { Routes, Route } from "react-router-dom";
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
import AdminSettings from "./pages/AdminSettings";
import AdminRoute from "./components/AdminRoute";
import ProtectedRoute from "./components/ProtectedRoute";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import NotFound from "./pages/NotFound";

const Private = ({ children }) => <ProtectedRoute>{children}</ProtectedRoute>;
const Admin = ({ children }) => <AdminRoute>{children}</AdminRoute>;

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/services" element={<ServicesPage />} />
      <Route path="/services/:slug" element={<ServicePage />} />
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      <Route path="/dashboard" element={<Private><Dashboard /></Private>} />
      <Route path="/dashboard/wallet" element={<Private><Wallet /></Private>} />
      <Route path="/dashboard/transactions" element={<Private><Transactions /></Private>} />
      <Route path="/dashboard/profile" element={<Private><Profile /></Private>} />
      <Route path="/dashboard/support" element={<Private><Support /></Private>} />
      <Route path="/dashboard/notifications" element={<Private><Notifications /></Private>} />

      <Route path="/developer" element={<ApiDocs />} />
      <Route path="/reseller" element={<Private><Reseller /></Private>} />

      <Route path="/admin" element={<Admin><AdminDashboard /></Admin>} />
      <Route path="/admin/users" element={<Admin><AdminUsers /></Admin>} />
      <Route path="/admin/transactions" element={<Admin><AdminTransactions /></Admin>} />
      <Route path="/admin/services" element={<Admin><AdminServices /></Admin>} />
      <Route path="/admin/settings" element={<Admin><AdminSettings /></Admin>} />

      <Route path="/support" element={<Support />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
