import React from "react";
import { Routes, Route } from "react-router-dom";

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

import SmsOtp from "./pages/SmsOtp";
import OtpOrders from "./pages/OtpOrders";
import NumberRentals from "./pages/NumberRentals";
import EmailOtp from "./pages/EmailOtp";
import Proxies from "./pages/Proxies";
import VirtualCards from "./pages/VirtualCards";
import Bills from "./pages/Bills";
import BillServicePage from "./pages/BillServicePage";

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
import AdminManualDeposits from "./pages/AdminManualDeposits";
import AdminReviews from "./pages/AdminReviews";
import AdminSupport from "./pages/AdminSupport";
import AdminAnnouncements from "./pages/AdminAnnouncements";

import AdminRoute from "./components/AdminRoute";
import ProtectedRoute from "./components/ProtectedRoute";
import ServiceAccessRoute from "./components/ServiceAccessRoute";

const Private = ({ children }) => (
  <ProtectedRoute>{children}</ProtectedRoute>
);

const Admin = ({ children }) => (
  <AdminRoute>{children}</AdminRoute>
);

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<LandingPage />} />
      <Route path="/services" element={<ServicesPage />} />

      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/complete-profile" element={<ProfileCompletion />} />
      <Route path="/forgot-password" element={<ForgotPassword />} />

      <Route path="/cookies" element={<Cookies />} />
      <Route path="/privacy" element={<Privacy />} />
      <Route path="/terms" element={<Terms />} />

      <Route path="/support" element={<Support />} />

      <Route path="/api-docs" element={<ApiDocs />} />
      <Route path="/developer" element={<ApiDocs />} />
      <Route path="/services/developer-api" element={<ApiDocs />} />

      <Route path="/reseller" element={<Reseller />} />
      <Route path="/services/reseller-panels" element={<Reseller />} />

      <Route path="/child-panel" element={<ChildPanel />} />
      <Route path="/services/child-panel" element={<ChildPanel />} />

      <Route path="/services/travel-esims" element={<TravelEsim />} />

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
        path="/dashboard/otp-orders"
        element={<Private><OtpOrders /></Private>}
      />

      <Route
        path="/dashboard/api-keys"
        element={<Private><DeveloperKeys /></Private>}
      />

      <Route
        path="/services/sms-otp"
        element={
          <Private>
            <ServiceAccessRoute service="sms-otp">
              <SmsOtp />
            </ServiceAccessRoute>
          </Private>
        }
      />

      <Route
        path="/services/number-rentals"
        element={
          <Private>
            <ServiceAccessRoute service="number-rentals">
              <NumberRentals />
            </ServiceAccessRoute>
          </Private>
        }
      />

      <Route
        path="/services/email-otp"
        element={
          <Private>
            <ServiceAccessRoute service="email-otp">
              <EmailOtp />
            </ServiceAccessRoute>
          </Private>
        }
      />

      <Route
        path="/services/residential-proxies"
        element={
          <Private>
            <ServiceAccessRoute service="residential-proxies">
              <Proxies />
            </ServiceAccessRoute>
          </Private>
        }
      />

      <Route
        path="/services/virtual-usd-cards"
        element={
          <Private>
            <ServiceAccessRoute service="virtual-usd-cards">
              <VirtualCards />
            </ServiceAccessRoute>
          </Private>
        }
      />

      <Route
        path="/services/bills"
        element={<Private><Bills /></Private>}
      />

      <Route
        path="/services/airtime"
        element={
          <Private>
            <ServiceAccessRoute service="airtime">
              <BillServicePage />
            </ServiceAccessRoute>
          </Private>
        }
      />

      <Route
        path="/services/data-bundles"
        element={
          <Private>
            <ServiceAccessRoute service="data-bundles">
              <BillServicePage />
            </ServiceAccessRoute>
          </Private>
        }
      />

      <Route
        path="/services/electricity"
        element={
          <Private>
            <ServiceAccessRoute service="electricity">
              <BillServicePage />
            </ServiceAccessRoute>
          </Private>
        }
      />

      <Route
        path="/services/cable-tv"
        element={
          <Private>
            <ServiceAccessRoute service="cable-tv">
              <BillServicePage />
            </ServiceAccessRoute>
          </Private>
        }
      />

      <Route
        path="/services/betting-funding"
        element={
          <Private>
            <ServiceAccessRoute service="betting-funding">
              <BillServicePage />
            </ServiceAccessRoute>
          </Private>
        }
      />

      <Route
        path="/services/education-pins"
        element={
          <Private>
            <ServiceAccessRoute service="education-pins">
              <BillServicePage />
            </ServiceAccessRoute>
          </Private>
        }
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
        element={<Admin><AdminManualDeposits /></Admin>}
      />

      <Route
        path="/admin/reviews"
        element={<Admin><AdminReviews /></Admin>}
      />
      
      <Route
  path="/admin/announcements"
  element={<Admin><AdminAnnouncements /></Admin>}
/>

      <Route path="*" element={<NotFound />} />
    </Routes>
  );
}
