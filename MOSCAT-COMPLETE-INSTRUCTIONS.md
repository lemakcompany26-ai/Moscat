
# MOSCAT Complete Installation and Deployment Checklist

## 1. Frontend files
- Replace each supplied JSX file at its matching path.
- Add `src/moscat-refresh.css`.
- Add `src/styles/otp-flow.css`.
- Import both stylesheets once in the app entry point, if they are not already imported:

```js
import "./moscat-refresh.css";
import "./styles/otp-flow.css";
```

Do not create a second router or replace the existing application entry point unnecessarily.

## 2. Supabase
Confirm that:
- The frontend uses the correct Supabase project URL.
- The public anon/publishable key is configured.
- Authentication is working.
- Required database tables exist.
- Row Level Security policies protect user data.
- Edge Functions are deployed and return the expected response format.

## 3. Provider secrets
Store provider credentials only in Supabase Edge Function secrets.

Required integrations depend on the services enabled in the project:
- Bigisub for supported bill services.
- Fleexa and SMSPool for OTP and number services.
- SMM Africa for social services.
- Paystack and Korapay for wallet payments.

Never paste secret keys into React components or public environment variables.

## 4. Payment verification
- Configure the correct webhook URL for each payment provider.
- Verify webhook signatures on the server.
- Verify payment status directly with the provider.
- Use unique transaction references.
- Prevent duplicate wallet credits.
- Never credit a wallet from a frontend success redirect alone.

## 5. Order and wallet security
- Recalculate prices on the backend.
- Check the user's balance on the server.
- Use database transactions or equivalent safe operations for wallet debits.
- Prevent duplicate order submissions.
- Refund only after confirming provider cancellation or failure.
- Keep an auditable transaction and order history.

## 6. Test before production
Test with a non-production account:
1. Sign in and view the profile.
2. Open each bill category.
3. Load provider prices.
4. Validate a bill customer.
5. Test SMS OTP listings.
6. Test Email OTP listings.
7. Test number rental durations.
8. Test a wallet checkout.
9. Verify payment and wallet credit.
10. Test failed and cancelled orders.
11. Check mobile layouts.

## 7. Build and deploy

```bash
npm install
npm run build
```

Resolve all build errors before deploying to Vercel.

## Important
These instructions and CSS files do not deploy backend functions or configure provider credentials automatically. A successful frontend build does not prove that provider purchases, OTP delivery, or payment settlement are operational. Test each integration against its live backend before announcing it as ready.
