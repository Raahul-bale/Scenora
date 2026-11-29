# Scenora

Scenora is an event booking site focused on Hyderabad, starting with the December 31, 2026 New Year’s Eve event. It includes a public event page, single group pass checkout, Razorpay payment verification, private QR ticket pages, and an organizer dashboard for bookings and one-time door check-in.

## Current behavior

- General, VIP, and VVIP passes are priced at ₹900, ₹1,200, and ₹1,800.
- Each booking creates one pass and one QR for a group of 1–30 people.
- Inventory is reserved in Postgres while a 10-minute payment window is open.
- Razorpay orders are created on the server. Payment signatures are checked on the server; Razorpay webhooks provide a second confirmation path.
- Admin sign-in uses Supabase Auth. Only user IDs listed in `public.organizers` can see bookings or check guests in.
- Sales remain **closed** until pass capacities and credentials are configured.

## Configure the backend

1. Create a Supabase project and run [`supabase/schema.sql`](supabase/schema.sql) in its SQL Editor. The schema seeds the event and three pass types with `sales_enabled=false` and no capacities.
2. Create a Supabase Auth user for each organizer, then add the user UUID in SQL: `insert into public.organizers(user_id) values ('AUTH_USER_UUID');`.
3. In Razorpay, create API keys and a webhook pointing to `https://YOUR_SITE/.netlify/functions/razorpay-webhook`. Subscribe to `payment.captured`; set a webhook secret.
4. Create a Resend account, verify the sender domain, and select a sender address. Configure the ticket email variables below in Netlify. Sales stay closed until confirmation email delivery is configured.
5. In Netlify Site configuration → Environment variables, set:

   - `SUPABASE_URL`
   - `SUPABASE_PUBLISHABLE_KEY` (public client key for organizer sign-in)
   - `SUPABASE_SECRET_KEY` (private; server functions only)
   - `RAZORPAY_KEY_ID`
   - `RAZORPAY_KEY_SECRET` (private; server functions only)
   - `RAZORPAY_WEBHOOK_SECRET` (private; server functions only)
   - `RESEND_API_KEY` (private; server functions only)
   - `TICKET_EMAIL_FROM` (verified sender name and address)
   - `PUBLIC_SITE_URL` (final HTTPS Netlify or custom domain URL)

   For local development, copy `.env.example` to `.env` and fill in the values. The local `.env` is ignored by Git. Netlify does not receive that local file when you push; add the same values in Netlify’s environment-variable settings. The server uses built-in `fetch` and `crypto`, so no Razorpay SDK package is required.

6. Set each pass capacity and open the event only after the venue allotment is confirmed. For example, replace the capacities below with the actual amounts before running:

   ```sql
   update public.pass_types set capacity = 100 where id = 'general';
   update public.pass_types set capacity = 30 where id = 'vip';
   update public.pass_types set capacity = 10 where id = 'vvip';
   update public.events set sales_enabled = true where id = 'year-end';
   ```

   The amounts shown above are examples only. Keep `sales_enabled=false` until every tier has an approved capacity and Razorpay is ready to accept payments.

7. Deploy the repository to Netlify. `netlify.toml` publishes the site and maps `/api/*` to server functions. Use `netlify dev` for local development; opening `index.html` directly will not run APIs.
8. Organizer operations are at `/admin.html`. Use the Supabase Auth login account that was added to `public.organizers`. The device camera needs HTTPS permission for QR scanning; manual ticket token entry is available if scanning is unavailable.

## Important setup details

- Netlify Functions use the Supabase secret key, which bypasses row-level security. Keep it only in Netlify environment variables. Never put it in browser JavaScript. The older `SUPABASE_SERVICE_ROLE_KEY` and `SUPABASE_ANON_KEY` names are accepted for compatibility.
- The Supabase publishable key is public and used only to sign organizers in. Organizer authorization is checked again by server functions.
- Configure Razorpay webhook delivery after deploying so delayed payment confirmation still issues a valid ticket.
- Customers receive a booking reference and QR link in checkout and an email confirmation through Resend. Resend idempotency keys prevent the payment callback and webhook from sending duplicate ticket emails. Refunds, customer accounts, and multi-event administration are not included yet.
- Before live sales, review event rules, cancellation/refund terms, privacy copy, age restrictions, local event permissions, GST/tax handling, and Razorpay account onboarding for the organizer.
- Test payments created with an `rzp_test_` key are tagged in `payment_events`, excluded from paid/guest totals in the organizer dashboard, and rejected by door check-in. Before live launch, run [`supabase/cleanup-test-bookings.sql`](supabase/cleanup-test-bookings.sql), configure real tier capacities and live credentials, and keep sales closed until ready.

## Main files

- `index.html`, `styles.css`, `app.js` — public event discovery and checkout.
- `netlify/functions/` — server checkout, payment verification, ticket lookup, and organizer endpoints.
- `supabase/schema.sql` — database schema, seeded event, stock reservation and check-in transactions.
- `ticket.html`, `ticket.js` — mobile-friendly QR ticket.
- `admin.html`, `admin.js` — organizer bookings and entrance check-in.
