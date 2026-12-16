# MOSCAT — Digital Services Platform

> A mobile-first digital-services marketplace inspired by the broad service categories and customer experience of Fleexa. MOSCAT is an independent product with its own branding, codebase, pricing, providers, policies and customer data.

**Project:** MOSCAT  
**Repository:** `moscat`  
**Frontend:** React + Vite + Tailwind CSS  
**Backend plan:** Supabase (to be integrated after the frontend)  
**Primary market:** Nigeria, with international service availability where supported  
**Currency:** NGN for Nigerian customers; additional currencies may be enabled by market and provider configuration.

---

## 1. Project Overview

MOSCAT is a unified digital-services platform where customers can create an account, fund a wallet, purchase digital products, monitor orders and manage their account from one dashboard.

The project is being developed in two phases:

1. **Frontend phase:** Build the responsive website, customer dashboard, service catalogues, order flows, wallet screens, account pages and admin interface.
2. **Backend phase:** Connect Supabase authentication, database, secure server-side service integrations, wallet ledger, payment verification, provider webhooks, admin permissions and the developer API.

The frontend must not pretend that a transaction has succeeded when no backend/provider confirmation exists. Until integrations are completed, purchase controls and balances must be clearly marked as demo or unavailable.

## 2. Design and Brand Direction

- Product name: **MOSCAT**
- Visual direction: black/dark interface with purple highlights.
- Main background: `#080808`
- Panel background: `#111111`
- Primary purple: `#A783FF`
- Muted text: `#92909B`
- Border: `#242329`
- Success state: green.
- Error state: red.
- Typography: DM Sans or a comparable readable sans-serif.
- Layout: mobile-first, responsive on tablet and desktop.
- Navigation: compact mobile bottom navigation and a desktop sidebar/top navigation.
- Use original MOSCAT logos, icons, copy and assets. Do not copy Fleexa's logo, proprietary source code, private assets or represent MOSCAT as affiliated with Fleexa.

## 3. Service Catalogue

Service availability, countries, inventory, prices, durations and features must come from live provider/catalogue responses or admin-managed configuration. Do not hardcode sample prices or promise stock.

### 3.1 SMS OTP / Virtual SMS

Customers can purchase a temporary phone number to receive an SMS verification code for a supported service.

Frontend features:
- Search supported apps/services (for example WhatsApp, Telegram, Google, Instagram, TikTok and other provider-listed services).
- Select a service and country.
- Show live availability and price.
- Show supported number type/provider where available.
- Confirm the price and wallet debit before ordering.
- Display the purchased number and order reference.
- Display incoming OTP messages in a live or periodically refreshed inbox.
- Copy the number and code.
- Show order states such as `PENDING`, `WAITING`, `RECEIVED`, `CANCELLED`, `EXPIRED` and `FAILED`.
- Show cancellation eligibility and refund result.
- Show purchase history and provider status.
- Support reuse/reactivation only when the selected provider and product explicitly allow it.

### 3.2 Email OTP / Temporary Email

Customers can purchase a temporary email inbox for supported email-verification workflows.

Frontend features:
- Search for a supported website/app.
- Select the website or service.
- List available email domains.
- Show live stock/availability and price for each domain.
- Purchase an inbox.
- Display the email address and copy action.
- Display incoming messages and verification codes.
- Refresh/check inbox status.
- Show order history, expiry and cancellation/refund status where supported.
- Support bulk purchase only if enabled by the provider and admin.

### 3.3 Long-Term Number Rentals

Customers can rent a number for a longer period rather than purchasing a single-use verification.

Frontend features:
- Select country, service and available rental duration.
- Show price, renewal terms and availability.
- Purchase and display the assigned number.
- Display incoming SMS messages for the rental.
- Show start date, expiry date and remaining time.
- Renew manually or enable auto-renew where supported.
- Show rental status and renewal history.
- Allow cancellation only under the provider's rules.
- Display the refund/expiry policy before checkout.

### 3.4 Residential Proxies

Offer residential proxy products where provider inventory and applicable law permit.

Frontend features:
- Browse available countries/locations.
- Choose protocol: HTTP, HTTPS or SOCKS5 where offered.
- Choose plan, duration, traffic/usage limit and rotation type where offered.
- Display live price and availability.
- Purchase and display proxy connection details securely.
- Provide copy controls for host, port, username and password.
- Show expiry, usage and renewal information where supplied.
- Allow replacement or cancellation only according to provider rules.
- Never expose proxy credentials in public pages, analytics or client-side logs.

### 3.5 Travel eSIMs

Customers can browse and purchase digital SIM data plans for travel.

Frontend features:
- Browse country, regional and global destinations.
- Search countries and plans.
- Filter by continent, plan type and data allowance.
- Show data allowance, validity, supported network and price.
- Distinguish data-only plans from plans with calls/SMS when available.
- Purchase an eSIM plan.
- Show order/provisioning status.
- Display ICCID and installation information when provided.
- Display QR code or installation instructions securely.
- Show activation guidance, usage and top-up options where supported.
- Clearly explain device compatibility and that eSIM availability depends on the device and destination.

### 3.6 Virtual USD Cards

Virtual cards are a market- and issuer-dependent feature. Enable this service only after an authorised card issuer/provider, compliance process and supported country have been configured.

Potential frontend features:
- Card eligibility and identity-verification information.
- Supported card networks and currencies.
- Card creation fee and funding fees.
- Create a card after required verification and confirmation.
- Display masked card details by default.
- Secure reveal/copy flow if permitted by issuer.
- Fund card from an eligible wallet balance.
- Show card balance and transaction history.
- Freeze/unfreeze or close a card if issuer APIs support those actions.
- Show card status, limits, fees and issuer terms.
- Show close-card refund rules where applicable.

Never store or display full card credentials in ordinary application logs. Do not claim that a card is available in a country until the issuer confirms it.

### 3.7 Airtime Top-Up (Nigeria)

Allow customers to buy airtime for supported Nigerian mobile networks.

Frontend features:
- Select network (for example MTN, Airtel, Glo or 9mobile, subject to provider support).
- Enter and validate recipient phone number.
- Select or enter amount within provider limits.
- Display network, recipient and amount for final confirmation.
- Debit wallet only through a secure server-side transaction.
- Show provider reference and delivery status.
- Support transaction status checks and reversal/refund handling.
- Display airtime purchase history.

### 3.8 Mobile Data Bundles (Nigeria)

Allow customers to purchase data plans for supported networks.

Frontend features:
- Select network.
- Enter recipient phone number.
- Load current data plans from the provider.
- Display plan size, validity, price and eligibility.
- Confirm recipient and plan before purchase.
- Show processing, successful, failed or reversed status.
- Display transaction reference and history.
- Never rely on stale hardcoded data-plan prices.

### 3.9 Bill Payments and Other Utility Services

A configurable bill-payment area may support provider-approved services such as:
- Electricity tokens or bills.
- Cable TV subscriptions.
- Internet/broadband subscriptions.
- Supported betting-wallet funding or other approved account top-ups.

For each biller, the frontend should:
- Load available providers and products dynamically.
- Collect the required customer/meter/smart-card/account identifier.
- Validate the identifier through the provider before payment when supported.
- Display customer name or validation details when returned.
- Show amount, fees and final confirmation.
- Display provider reference, token or fulfilment details after success.
- Handle pending, failed, reversed and refunded transactions.
- Make service availability configurable by country and provider.

Only implement bill categories that have an authorised provider integration and are legally supported.

### 3.10 Reseller / Child Panels

Offer a reseller programme only after the admin has enabled it and the commercial terms have been defined.

Potential features:
- Reseller application and approval.
- Separate reseller dashboard.
- Reseller wallet or credit allocation.
- Reseller-specific pricing/margins.
- Customer management.
- Reseller order and transaction history.
- API access where approved.
- White-label storefront or child panel configuration.
- Branding, domain and support settings where supported.
- Admin control over reseller status, limits, pricing and commissions.

Each reseller must only see their own customers, orders, balances and API credentials.

### 3.11 Developer API

Provide a documented, authenticated API for approved developers and resellers.

Potential API capabilities:
- Read account/profile and wallet balance.
- List supported services, countries, products and prices.
- Create supported SMS OTP orders.
- Check order status and retrieve OTP messages.
- Cancel eligible orders.
- Purchase/check email OTP inboxes.
- Create and manage supported number rentals.
- Browse and order eSIM plans.
- Browse and order proxy plans.
- Check order history.
- Receive signed webhook notifications where supported.

Developer portal features:
- API key creation, revocation and rotation.
- Test/live environment labels where available.
- Copyable examples and request/response documentation.
- Usage and rate-limit display.
- Webhook URL configuration and delivery logs.
- API error reference.
- Clear rules for idempotency, retries and polling.

API keys must be hashed or securely stored, shown only at creation when appropriate, and never embedded in public frontend code. All provider API calls must run server-side.

---

## 4. Wallet and Payment System

MOSCAT should use one customer wallet for supported services, with a complete auditable transaction ledger.

### Wallet features
- Available balance.
- Pending balance or holds if required.
- Wallet funding.
- Service purchase debits.
- Refunds and reversals.
- Admin-approved adjustments with an audit trail.
- Transaction history with filters and references.
- Downloadable receipts where supported.

### Funding methods

Payment methods must be configurable and enabled only after merchant accounts and webhooks are configured. Possible methods include:
- Dedicated virtual bank account / bank transfer.
- Payment gateway checkout for cards and bank transfer.
- USSD or bank-app payment where supported.
- Other locally available payment rails.
- Cryptocurrency only if the business has approved the legal, compliance and provider requirements for the target market.

For the Nigerian launch, evaluate payment gateway options such as Korapay and Paystack. These are integration candidates, not claims that an account is already connected or approved.

### Payment safety rules
- Verify payment status on the server using the gateway API and/or a verified webhook.
- Verify webhook signatures.
- Use idempotency keys and unique transaction references.
- Never credit a wallet from a browser redirect alone.
- Prevent duplicate credits and duplicate debits.
- Store gateway references and reconciliation status.
- Do not store raw card numbers, CVV or payment passwords.
- Show pending payments as pending until verified.

---

## 5. Customer Account and Authentication

Customer-facing account pages should include:
- Sign up.
- Sign in.
- Sign out.
- Email verification.
- Forgot password and password reset.
- Google sign-in if configured.
- Profile details.
- Username and contact details.
- Password change.
- Active sessions and sign-out controls where supported.
- Optional PIN or biometric unlock on supported devices.
- Notification preferences.
- Account closure/request support.

Authentication and authorisation will be implemented with Supabase Auth. Sensitive actions must be verified server-side.

## 6. Customer Dashboard and Navigation

### Dashboard
- Greeting and profile/avatar.
- Wallet balance.
- Fund wallet action.
- Quick service shortcuts.
- Active orders and rentals.
- Recent transactions.
- Notifications and support shortcut.
- Service availability notices.

### Main navigation
- Home.
- History.
- Services / central action.
- Orders.
- Settings.

### Customer pages
- SMS OTP.
- Email OTP.
- My Numbers.
- Number Rentals.
- Residential Proxies.
- Travel eSIMs.
- Virtual Cards.
- Airtime.
- Data Bundles.
- Bill Payments.
- Wallet / Fund Wallet.
- Transaction History.
- Orders.
- Notifications.
- Help and Support.
- Developer API.
- Reseller dashboard (eligible users only).

## 7. Admin Dashboard

The admin dashboard must be protected by server-verified roles and must never rely only on hiding a frontend link.

### Admin overview
- Total users.
- New registrations.
- Wallet funding totals.
- Service sales and order totals.
- Pending transactions.
- Failed transactions.
- Provider status/health.
- Refund and dispute overview.

### User management
- Search and view users.
- View account status and verification state.
- Suspend/restore accounts with reason and audit trail.
- View permitted wallet and transaction records.
- Manage support cases.
- Never expose passwords, authentication secrets or full payment credentials.

### Service management
- Enable/disable service categories.
- Manage service display names and descriptions.
- Configure country availability.
- Configure provider mappings.
- Configure margins/markup within business rules.
- Set minimum/maximum purchase amounts where supported.
- Control maintenance mode.
- View provider catalogue refresh status.

### Provider management
- Configure provider connections through secure server-side secrets.
- Enable/disable a provider.
- Monitor API health and error rates.
- View safe request metadata and provider references.
- Configure timeouts, retry rules and status polling.
- Never display secret keys in the admin browser.

### Wallet and transactions
- Search deposits, purchases, refunds and reversals.
- Review payment gateway references.
- Reconcile webhook and provider status.
- Make manual adjustments only with strict permission, reason and audit log.
- Prevent administrators from silently changing ledger history.

### Orders and fulfilment
- Search and filter orders.
- View provider status and fulfilment references.
- Review pending/failed orders.
- Trigger safe status refreshes.
- Apply refund or cancellation only under defined rules.
- Record every admin action.

### Reseller management
- Approve or reject applications.
- Configure reseller pricing and limits.
- Suspend/reactivate reseller access.
- View reseller orders and commissions.
- Manage child-panel settings and API access.

### Content and support management
- Manage FAQs and announcements.
- Manage service notices and maintenance messages.
- View and respond to support tickets.
- Configure support contact details.
- Manage notification templates.

### Admin roles
Use role-based access such as:
- Super Admin.
- Operations Admin.
- Finance Admin.
- Support Agent.
- Reseller Manager.

Grant only the permissions required for each role.

---

## 8. Suggested Frontend Routes

| Route | Page |
|---|---|
| `/` | Landing page / dashboard entry |
| `/login` | Sign in |
| `/register` | Create account |
| `/forgot-password` | Password recovery |
| `/dashboard` | Customer dashboard |
| `/services` | Service catalogue |
| `/sms` | SMS OTP services |
| `/sms/:service` | SMS service details |
| `/sms/:service/:country` | Country/stock selection |
| `/my-numbers` | Purchased numbers and OTP inbox |
| `/email-otp` | Email OTP catalogue |
| `/my-emails` | Purchased email inboxes |
| `/rentals` | Long-term number rentals |
| `/proxies` | Residential proxy catalogue |
| `/esim` | Travel eSIM catalogue |
| `/esim/:destination` | Destination plans |
| `/cards` | Virtual cards |
| `/airtime` | Airtime purchase |
| `/data` | Data bundle purchase |
| `/bills` | Bill payment catalogue |
| `/wallet` | Wallet overview |
| `/wallet/fund` | Add funds |
| `/wallet/fund/:method` | Funding method |
| `/history` | Transaction history |
| `/orders` | Orders |
| `/notifications` | Notifications |
| `/settings` | Account settings |
| `/support` | Customer support |
| `/developer` | Developer portal |
| `/reseller` | Reseller dashboard |
| `/admin` | Admin overview |
| `/admin/users` | User management |
| `/admin/services` | Service management |
| `/admin/providers` | Provider configuration |
| `/admin/transactions` | Finance and transactions |
| `/admin/orders` | Order management |
| `/admin/resellers` | Reseller management |
| `/admin/support` | Support management |
| `/admin/settings` | Platform settings |

Routes are a proposed MOSCAT structure and may be adjusted as implementation progresses.

## 9. Proposed Technology Architecture

### Frontend
- React.
- Vite.
- Tailwind CSS.
- React Router.
- Lucide React icons.
- Reusable components and responsive layouts.

### Backend (next phase)
- Supabase Auth for authentication.
- Supabase PostgreSQL for application data.
- Supabase Row Level Security (RLS).
- Supabase Edge Functions or another trusted server runtime for privileged operations.
- Supabase Storage for approved uploads.
- Scheduled jobs/queues for provider polling and reconciliation where needed.

### External integrations
Integrations are selected and configured independently. Possible categories:
- SMS OTP provider(s).
- Email OTP provider(s).
- Number-rental provider(s).
- Residential proxy provider(s).
- eSIM provider(s).
- Virtual card issuer.
- Nigerian VTU/airtime/data/bill provider.
- Payment gateway(s).
- Email delivery service.
- Support/notification channels.

No provider is considered connected until its credentials, endpoint, account permissions and live test have been verified.

---

## 10. Proposed Database Modules

Final table design will be confirmed during backend implementation. Expected modules include:

- `profiles` — public customer profile and account metadata.
- `user_roles` — server-controlled roles and permissions.
- `wallets` — wallet account and currency.
- `wallet_ledger` — immutable credit/debit/refund entries.
- `deposits` — funding attempts and gateway references.
- `services` — service categories and configuration.
- `service_products` — provider-sourced products/catalogue items.
- `countries` — supported country metadata.
- `providers` — provider configuration metadata (never public secrets).
- `orders` — customer purchase records.
- `order_events` — order status history.
- `otp_messages` — permitted SMS/email message metadata and code delivery state; apply strict access and retention controls.
- `number_rentals` — rental periods, renewals and status.
- `proxy_orders` — proxy order metadata; credentials must be protected.
- `esim_orders` — eSIM order and activation metadata.
- `virtual_cards` — issuer token/reference and masked card metadata only.
- `airtime_orders` — airtime fulfilment records.
- `data_orders` — data bundle fulfilment records.
- `bill_orders` — bill payment records and fulfilment references.
- `reseller_accounts` — reseller approval and configuration.
- `reseller_customers` — reseller/customer relationships.
- `api_keys` — hashed API credentials and metadata.
- `webhook_events` — verified incoming webhook event records.
- `notifications` — customer notifications.
- `support_tickets` — support conversations.
- `admin_audit_logs` — privileged action history.
- `platform_settings` — non-secret configuration.

Use foreign keys, unique provider references, indexes, timestamps and appropriate retention policies. Use database constraints and server-side transactions for financial correctness.

---

## 11. Security, Privacy and Financial Integrity

- Enable RLS on all user-accessible tables.
- Users can only read their own private records.
- Admin access must be checked using trusted server-side roles.
- Never put Supabase service-role keys, provider API keys or payment secrets in Vite environment variables exposed to the browser.
- Keep privileged provider calls on the server.
- Validate all amounts, currencies, user IDs and provider responses server-side.
- Use idempotency for deposits and purchases.
- Use an immutable wallet ledger; do not treat a client-side balance value as authoritative.
- Verify payment and provider webhooks cryptographically.
- Rate-limit login, API and purchase endpoints.
- Protect against replay, duplicate requests and race conditions.
- Redact OTPs, proxy credentials, card data and personal data from logs.
- Use HTTPS in production.
- Apply data minimisation, access controls and retention rules.
- Provide clear terms, privacy information, refund rules and acceptable-use policies.
- Do not facilitate unauthorised access to accounts or bypass another service's security controls. Customers must use services only where they are authorised and where provider/platform terms permit it.

## 12. Order and Wallet Lifecycle

A typical purchase should follow this flow:

1. Customer signs in.
2. Frontend requests the current catalogue and price from the trusted backend.
3. Customer selects a product and reviews the final amount.
4. Backend checks account status, wallet funds, product availability and purchase limits.
5. Backend creates an idempotent order and reserves/debits funds atomically.
6. Backend calls the configured provider.
7. Provider response and reference are recorded.
8. Frontend displays the real order state.
9. Backend checks/polls or receives webhooks for fulfilment.
10. If successful, mark the order complete.
11. If provider failure qualifies for a refund, create a separate ledger refund entry.
12. Reconcile unresolved orders and payments.

A browser response or a button click is never proof of successful fulfilment.

---

## 13. Development Setup

### Requirements
- Node.js 20 or later.
- npm.
- Git.
- GitHub account.
- Vercel account (for deployment).

### Install

```bash
git clone YOUR_MOSCAT_REPOSITORY_URL
cd moscat
npm install
npm run de
