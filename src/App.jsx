
import React, { useEffect } from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import AndroidBackButton from "./components/AndroidBackButton";
import NativeAuthRedirectHandler from "./components/NativeAuthRedirectHandler";
import { initializeNativePushListeners } from "./lib/nativePushNotifications";

import LandingPage from "./pages/LandingPage";
import ServicesPage from "./pages/ServicePage";
import Login from "./pages/Login";
import Register from "./pages/Register";
import ProfileCompletion from "./pages/ProfileCompletion";
import ForgotPassword from "./pages/ForgotPassword";

import Dashboard from "./pages/Dashboard";
import Wallet from "./pages/Wallet";
import Transactions from "./pages/Transactions";
import Profile from "./pages/Profile";
import Referrals from "./pages/Referrals";
import Notifications from "./pages/Notifications";
import Support from "./pages/Support";
import AffiliateApplication from "./pages/AffiliateApplication";
import LoginSettings from "./pages/LoginSettings";

import SmsOtp from "./pages/SmsOtp";
import OrdersPage from "./pages/OrdersPage";
import OtpChatPage from "./pages/OtpChatPage";
import NumberRentals from "./pages/NumberRentals";
import EmailOtp from "./pages/EmailOtp";
import Proxies from "./pages/Proxies";
import VirtualCards from "./pages/VirtualCards";

import Bills from "./pages/Bills";
import BillServicePage from "./pages/BillServicePage";

import BulkSMS from "./pages/BulkSMS";
import SMM from "./pages/SMM";
import TravelTickets from "./pages/TravelTickets";

import ApiDocs from "./pages/ApiDocs";
import DeveloperKeys from "./pages/DeveloperKeys";
import Reseller from "./pages/Reseller";
import ChildPanel from "./pages/ChildPanel";
import TravelEsim from "./pages/TravelEsim";

import Cookies from "./pages/Cookies";
import Privacy from "./pages/Privacy";
import Terms from "./pages/Terms";
import NotFound from "./pages/NotFound";

import AdminLogin from "./pages/AdminLogin";
import AdminDashboard from "./pages/AdminDashboard";
import AdminUsers from "./pages/AdminUsers";
import AdminTransactions from "./pages/AdminTransactions";
import AdminServices from "./pages/AdminServices";
import AdminSettings from "./pages/AdminSettings";
import AdminReviews from "./pages/AdminReviews";
import AdminSupport from "./pages/AdminSupport";
import AdminAnnouncements from "./pages/AdminAnnouncements";
import AdminAffiliateApplications from "./pages/AdminAffiliateApplications";

import AdminRoute from "./components/AdminRoute";
import ProtectedRoute from "./components/ProtectedRoute";
import ServiceAccessRoute from "./components/ServiceAccessRoute";

const Private = ({ children }) => (
  <ProtectedRoute>{children}</ProtectedRoute>
);

const Service = ({ name, children }) => (
  <Private>
    <ServiceAccessRoute service={name}>
      {children}
    </ServiceAccessRoute>
  </Private>
);

const Admin = ({ children }) => (
  <AdminRoute>{children}</AdminRoute>
);

export default function App() {
  useEffect(() => {
    initializeNativePushListeners().catch(error => {
      console.warn(
        "MOSCAT native notification listeners could not start:",
        error
      );
    });
  }, []);

  return (
    <>
      <AndroidBackButton />
      <NativeAuthRedirectHandler />

      <Routes>
        <Route
          path="/"
          element={
            import.meta.env.MODE === "mobile"
              ? <Navigate to="/login" replace />
              : <LandingPage />
          }
        />

        <Route path="/services" element={<ServicesPage />} />

        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route
          path="/complete-profile"
          element={<ProfileCompletion />}
        />
        <Route
          path="/forgot-password"
          element={<ForgotPassword />}
        />

        <Route path="/cookies" element={<Cookies />} />
        <Route path="/privacy" element={<Privacy />} />
        <Route path="/terms" element={<Terms />} />
        <Route path="/support" element={<Support />} />

        <Route path="/api-docs" element={<ApiDocs />} />
        <Route path="/developer" element={<ApiDocs />} />
        <Route
          path="/services/developer-api"
          element={<ApiDocs />}
        />

        <Route path="/reseller" element={<Reseller />} />
        <Route
          path="/services/reseller-panels"
          element={<Reseller />}
        />
        <Route path="/child-panel" element={<ChildPanel />} />
        <Route
          path="/services/child-panel"
          element={<ChildPanel />}
        />
        <Route
          path="/services/travel-esims"
          element={<TravelEsim />}
        />

        <Route
          path="/dashboard"
          element={<Private><Dashboard /></Private>}
        />
        <Route
          path="/dashboard/wallet"
          element={<Private><Wallet /></Private>}
        />
        <Route
          path="/dashboard/transactions"
          element={<Private><Transactions /></Private>}
        />
        <Route
          path="/dashboard/profile"
          element={<Private><Profile /></Private>}
        />
        <Route
          path="/dashboard/referrals"
          element={<Private><Referrals /></Private>}
        />
        <Route
          path="/dashboard/notifications"
          element={<Private><Notifications /></Private>}
        />
        <Route
          path="/dashboard/support"
          element={<Private><Support /></Private>}
        />
        <Route
          path="/dashboard/api-keys"
          element={<Private><DeveloperKeys /></Private>}
        />

        <Route
          path="/dashboard/affiliate-application"
          element={<Private><AffiliateApplication /></Private>}
        />
        <Route
          path="/dashboard/login-settings"
          element={<Private><LoginSettings /></Private>}
        />

        <Route
          path="/dashboard/orders"
          element={<Private><OrdersPage /></Private>}
        />
        <Route
          path="/dashboard/otp-chat/:orderId"
          element={<Private><OtpChatPage /></Private>}
        />
        <Route
          path="/dashboard/otp-orders"
          element={<Private><OrdersPage /></Private>}
        />

        <Route
          path="/services/sms-otp"
          element={
            <Service name="sms-otp">
              <SmsOtp />
            </Service>
          }
        />
        <Route
          path="/services/email-otp"
          element={
            <Service name="email-otp">
              <EmailOtp />
            </Service>
          }
        />
        <Route
          path="/services/number-rentals"
          element={
            <Service name="number-rentals">
              <NumberRentals />
            </Service>
          }
        />
        <Route
          path="/services/residential-proxies"
          element={
            <Service name="residential-proxies">
              <Proxies />
            </Service>
          }
        />
        <Route
          path="/services/virtual-usd-cards"
          element={
            <Service name="virtual-usd-cards">
              <VirtualCards />
            </Service>
          }
        />

        <Route
          path="/services/bills"
          element={<Private><Bills /></Private>}
        />
        <Route
          path="/services/airtime"
          element={
            <Service name="airtime">
              <BillServicePage />
            </Service>
          }
        />
        <Route
          path="/services/data-bundles"
          element={
            <Service name="data-bundles">
              <BillServicePage />
            </Service>
          }
        />
        <Route
          path="/services/electricity"
          element={
            <Service name="electricity">
              <BillServicePage />
            </Service>
          }
        />
        <Route
          path="/services/cable-tv"
          element={
            <Service name="cable-tv">
              <BillServicePage />
            </Service>
          }
        />
        <Route
          path="/services/betting-funding"
          element={
            <Service name="betting-funding">
              <BillServicePage />
            </Service>
          }
        />
        <Route
          path="/services/education-pins"
          element={
            <Service name="education-pins">
              <BillServicePage />
            </Service>
          }
        />

        <Route
          path="/services/bulk-sms"
          element={
            <Service name="bulk-sms">
              <BulkSMS />
            </Service>
          }
        />
        <Route
          path="/services/smm"
          element={
            <Service name="smm">
              <SMM />
            </Service>
          }
        />
        <Route
          path="/services/travel-tickets"
          element={<Private><TravelTickets /></Private>}
        />

        <Route path="/admin/login" element={<AdminLogin />} />
        <Route
          path="/admin"
          element={<Admin><AdminDashboard /></Admin>}
        />
        <Route
          path="/admin/support"
          element={<Admin><AdminSupport /></Admin>}
        />
        <Route
          path="/admin/users"
          element={<Admin><AdminUsers /></Admin>}
        />
        <Route
          path="/admin/transactions"
          element={<Admin><AdminTransactions /></Admin>}
        />
        <Route
          path="/admin/services"
          element={<Admin><AdminServices /></Admin>}
        />
        <Route
          path="/admin/settings"
          element={<Admin><AdminSettings /></Admin>}
        />
        <Route
          path="/admin/manual-deposits"
          element={
            <Admin>
              <Navigate to="/admin" replace />
            </Admin>
          }
        />
        <Route
          path="/admin/reviews"
          element={<Admin><AdminReviews /></Admin>}
        />
        <Route
          path="/admin/announcements"
          element={<Admin><AdminAnnouncements /></Admin>}
        />
        <Route
          path="/admin/affiliates"
          element={<Admin><AdminAffiliateApplications /></Admin>}
        />

        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
}
