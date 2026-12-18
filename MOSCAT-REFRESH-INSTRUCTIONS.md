
# MOSCAT Refresh Instructions

This refresh package contains frontend pages, components, and supporting styles for MOSCAT.

## Included areas
- Privacy and Terms pages
- Bills and service purchasing
- SMS OTP and Email OTP
- Number rentals
- Wallet and checkout
- Profile and API documentation

## Installation
1. Replace each application file using its matching path.
2. Add the supplied CSS files to the `src` directory.
3. Import the CSS files once in the application's entry point.
4. Keep existing routing and authentication configuration.
5. Confirm all required Supabase Edge Functions are deployed.

## Important
Never put provider API keys, Supabase service-role keys, or payment secret keys in frontend code.

Run the production build before deploying:

```bash
npm install
npm run build
```

Fix any build errors before deployment.
