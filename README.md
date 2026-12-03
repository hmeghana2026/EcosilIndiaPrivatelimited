# Ecosil India — Website

Static site (`index.html`) with a Razorpay **Standard Checkout** "Make a Payment" form, backed by two Vercel serverless functions.

## Structure

| Path | Purpose |
|---|---|
| `index.html` | Website. The payment form is in the Contact section, under the quote form. |
| `api/create-order.js` | `POST /api/create-order`. Body `{ amount (paise), currency, receipt }`. Creates a Razorpay order (minimum 100 paise). |
| `api/verify-payment.js` | `POST /api/verify-payment`. Body `{ razorpay_order_id, razorpay_payment_id, razorpay_signature }`. Checks HMAC-SHA256 signature. |

## Environment variables

Set these in **Vercel → Project → Settings → Environment Variables** (Preview and Production):

```
RAZORPAY_KEY_ID=rzp_test_...
RAZORPAY_KEY_SECRET=...
```

- Never commit real keys. `.env` is git-ignored and is only for local development.
- `RAZORPAY_KEY_SECRET` is read only by the `api/` functions and never sent to the browser.
- After changing environment variables, redeploy so the new values take effect.

## Local development

```bash
npm install
```

Create `.env` with the two variables above, then run with the Vercel CLI (`vercel dev`), which serves both `index.html` and `/api/*`. Opening `index.html` directly from disk will not work, because the `/api` endpoints won't exist.

## Testing a payment (test mode)

1. Open the deployment (a Vercel preview URL or production).
2. Go to **Make a Payment**, enter an amount (minimum ₹1) and an optional invoice/quote reference.
3. Click **Pay Securely** and pay using a test card, UPI or netbanking listed on Razorpay's "Test Card Details" docs page (https://razorpay.com/docs/)
4. Expected: a green "Payment successful" message with the Payment ID, and the payment listed in Razorpay Dashboard (Test mode).
5. Also check: closing the popup shows "Payment cancelled"; a failing test card shows the failure reason.

## Go-live checklist

- [ ] Test payment succeeds on a Vercel preview.
- [ ] Generate **live** keys in Razorpay Dashboard and set them in Vercel (Production only). Keep test keys for Preview.
- [ ] Merge to `main` and confirm the production deployment.
- [ ] Point `ecosil.org` DNS to Vercel and remove the custom domain from GitHub Pages. Until then, the Pay button on the GitHub Pages site will fail, because GitHub Pages cannot run `/api`.
- [ ] Customers enter their own amount, so reconcile each payment against its invoice using the reference saved in the payment's notes in the Razorpay Dashboard.
