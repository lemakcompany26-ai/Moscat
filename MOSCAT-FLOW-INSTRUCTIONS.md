
# MOSCAT Service Flow Instructions

## 1. SMS OTP

- Server 1 is reserved for United States numbers.
- Server 2 lists international countries and excludes the United States.
- Show country flags and names.
- After country selection, display available platforms.
- Load current provider listings and prices.
- Display the price before purchase.
- On successful purchase, create an order and open the OTP chat.
- Show the number, order status, countdown, and received OTP.
- Cancellation and refunds must be confirmed by the backend.

## 2. Email OTP

- Allow the user to select or enter a platform.
- Load available domains and live prices.
- Display available listings.
- Deduct wallet funds only after a confirmed successful order.
- Show the purchased email and received OTP in the order interface.

## 3. Number Rentals

- Display supported countries and platforms.
- Allow rental durations from one to six months.
- Display the current price for the selected duration.
- Create the rental through the backend.
- Display rental history and expiry information.

## 4. Bills

Supported service categories include:
- Airtime
- Data
- Electricity
- Cable TV
- Betting
- Broadband
- Electronic PINs

Load provider catalogues from the backend. Validate customer details before submitting a purchase.

## 5. Wallet

- Allow users to fund their wallet through configured payment gateways.
- Verify payment status on the server.
- Credit the wallet only after verified payment.
- Prevent duplicate credits with transaction references and idempotency checks.
- Keep a transaction history.

## Backend requirements

The frontend must call authenticated Supabase Edge Functions.

Provider API credentials must remain server-side. Validate every purchase, price, account balance, and order status on the backend.

Do not trust a price or successful-payment message supplied by the browser.
