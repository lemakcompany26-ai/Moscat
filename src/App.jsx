
import React, {
  Suspense,
  lazy,
  useEffect,
  Component
} from "react";

import {
  Routes,
  Route,
  Navigate
} from "react-router-dom";

import AndroidBackButton from "./components/AndroidBackButton";
import NativeAuthRedirectHandler from "./components/NativeAuthRedirectHandler";
import { initializeNativePushListeners } from "./lib/nativePushNotifications";

import LandingPage from "./pages/LandingPage";

import AdminRoute from "./components/AdminRoute";
import ProtectedRoute from "./components/ProtectedRoute";
import ServiceAccessRoute from "./components/ServiceAccessRoute";

const ServicesPage = lazy(() => import("./pages/ServicePage"));
const Login = lazy(() => import("./pages/Login"));
const Register = lazy(() => import("./pages/Register"));
const ProfileCompletion = lazy(() => import("./pages/ProfileCompletion"));
const ForgotPassword = lazy(() => import("./pages/ForgotPassword"));

const Dashboard = lazy(() => import("./pages/Dashboard"));
const Wallet = lazy(() => import("./pages/Wallet"));
const Transactions = lazy(() => import("./pages/Transactions"));
const Profile = lazy(() => import("./pages/Profile"));
const ProfileSettings = lazy(() => import("./pages/ProfileSettings"));
const Referrals = lazy(() => import("./pages/Referrals"));
const Notifications = lazy(() => import("./pages/Notifications"));
const Support = lazy(() => import("./pages/Support"));
const AffiliateApplication = lazy(() => import("./pages/AffiliateApplication"));
const LoginSettings = lazy(() => import("./pages/LoginSettings"));
const AffiliateDashboard = lazy(() => import("./pages/AffiliateDashboard"));

const SmsOtp = lazy(() => import("./pages/SmsOtp"));
const OrdersPage = lazy(() => import("./pages/OrdersPage"));
const OtpChatPage = lazy(() => import("./pages/OtpChatPage"));
const NumberRentals = lazy(() => import("./pages/NumberRentals"));
const EmailOtp = lazy(() => import("./pages/EmailOtp"));
const Proxies = lazy(() => import("./pages/Proxies"));
const VirtualCards = lazy(() => import("./pages/VirtualCards"));

const Bills = lazy(() => import("./pages/Bills"));
const BillServicePage = lazy(() => import("./pages/BillServicePage"));

const BulkSMS = lazy(() => import("./pages/BulkSMS"));
const SMM = lazy(() => import("./pages/SMM"));
const TravelTickets = lazy(() => import("./pages/TravelTickets"));

const ApiDocs = lazy(() => import("./pages/ApiDocs"));
const DeveloperKeys = lazy(() => import("./pages/DeveloperKeys"));
const Reseller = lazy(() => import("./pages/Reseller"));
const ChildPanel = lazy(() => import("./pages/ChildPanel"));
const TravelEsim = lazy(() => import("./pages/TravelEsim"));

const Cookies = lazy(() => import("./pages/Cookies"));
const Privacy = lazy(() => import("./pages/Privacy"));
const Terms = lazy(() => import("./pages/Terms"));
const NotFound = lazy(() => import("./pages/NotFound"));

const AdminLogin = lazy(() => import("./pages/AdminLogin"));
const AdminDashboard = lazy(() => import("./pages/AdminDashboard"));
const AdminUsers = lazy(() => import("./pages/AdminUsers"));
const AdminTransactions = lazy(() => import("./pages/AdminTransactions"));
const AdminServices = lazy(() => import("./pages/AdminServices"));
const AdminSettings = lazy(() => import("./pages/AdminSettings"));
const AdminReviews = lazy(() => import("./pages/AdminReviews"));
const AdminSupport = lazy(() => import("./pages/AdminSupport"));
const AdminAnnouncements = lazy(() => import("./pages/AdminAnnouncements"));
const AdminAffiliateApplications = lazy(
  () => import("./pages/AdminAffiliateApplications")
);

class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = {
      hasError: false,
      message: ""
    };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      message: error?.message || "An unexpected application error occurred."
    };
  }

  componentDidCatch(error, info) {
    console.error("MOSCAT application error:", error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <main style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: 24,
          background: "#0b0711",
          color: "#fff",
          fontFamily: "Arial, sans-serif"
        }}>
          <section style={{
            width: "100%",
            maxWidth: 440,
            padding: 25,
            borderRadius: 18,
            background: "#171020",
            border: "1px solid #49345e"
          }}>
            <div style={{
              color: "#bd91ff",
              fontSize: 13,
              fontWeight: 800,
              letterSpacing: 2
            }}>
              MOSCAT
            </div>

            <h2>Something went wrong</h2>

            <p style={{
              color: "#c6b9d3",
              fontSize: 13,
              lineHeight: 1.7,
              overflowWrap: "anywhere"
            }}>
              {this.state.message}
            </p>

            <button
              type="button"
              onClick={() => window.location.reload()}
              style={{
                width: "100%",
                padding: 13,
                border: 0,
                borderRadius: 10,
                background: "#9861d6",
                color: "#fff",
                fontWeight: 800,
                cursor: "pointer"
              }}
            >
              Reload MOSCAT
            </button>
          </section>
        </main>
      );
    }

    return this.props.children;
  }
}

function PageLoader() {
  return (
    <div
      role="status"
      aria-live="polite"
      style={{
        minHeight: "45vh",
        display: "grid",
        placeItems: "center",
        background: "#0b0711",
        color: "#d7c1f2",
        fontSize: 14
      }}
    >
      Loading MOSCAT…
    </div>
  );
}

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

function AppRoutes() {
  useEffect(() => {
    initializeNativePushListeners().catch(error => {
      console.warn(
        "MOSCAT notification setup could not start:",
        error
      );
    });
  }, []);

  return (
    <>
      <AndroidBackButton />
      <NativeAuthRedirectHandler />

      <Suspense fallback={<PageLoader />}>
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
            path="/dashboard/profile-settings"
            element={<Private><ProfileSettings /></Private>}
          />
          <Route
            path="/dashboard/referrals"
            element={<Private><Referrals /></Private>}
          />
          <Route
  path="/dashboard/affiliate"
  element={<Private><AffiliateDashboard /></Private>}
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
      </Suspense>
    </>
  );
}

export default function App() {
  return (
    <AppErrorBoundary>
      <AppRoutes />
    </AppErrorBoundary>
  );
}
