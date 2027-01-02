# ABTalksOnAI podcast website

React, TypeScript, Vite, Tailwind CSS and Motion. Requires Node.js 22 LTS or later.

## Run locally

```sh
npm ci
npm run dev
```

Open http://127.0.0.1:4173.

## Build

```sh
npx tsc --noEmit
npm run build
```

Deploy `dist/` as static output with the supplied Vercel configuration. The default site has Home, The Show, Conversations, Our Guests, Meet Anil and Campus pages. The alternate editorial layout remains available at `/editorial`. Production: https://www.abtalks.in/.

The website includes the current episode catalogue, 51 searchable guests, topic filters, duration sorting, video/audio dialogs, campus photography, a horizontal story, responsive layouts and reduced-motion support. The guest suggestion, Join Us and campus workshop forms save to the database for the admin and email the team.

Legacy section links resolve to their corresponding pages. The podcast site has no external platform redirects.

### Automatic episode updates

The deployed Vercel site reads `/api/episodes`. This checks the official ABTalksOnAI YouTube Videos tab and public feed on a daily India-time cycle. A Vercel Cron Job targets midnight IST (18:30 UTC) every night, so visitors do not need to keep the website open. Open browser tabs pick up the nightly catalogue at 12:05 AM IST and when becoming visible again. During the day, requests reuse that day’s cached result. Vercel Hobby scheduling may invoke the job within the following hour; a visitor request after midnight also refreshes an outdated result. No YouTube API key or manual deployment is required for a new eligible upload to appear.

Eligible uploads must have a known duration of at least ten minutes. Shorts, videos labelled as trailers/teasers/previews/highlights, live streams, upcoming premieres and future publication dates are excluded. A channel-identity check prevents unrelated videos from entering the catalogue. `server/youtube.js` supports both current and older YouTube metadata formats.

The homepage, episode archive, editorial view and latest-episode buttons share the live catalogue. Verified guest names, designations, descriptions and portraits take precedence over automatic metadata. New guest identities and companies are not guessed. Add verified details to `src/episodes.ts` and `src/guests.ts` as needed.

The Vercel Runtime Cache retains a last-successful catalogue; the bundled `src/auto-episodes.json` and curated archive remain available if the source or cache is unavailable. Cache retention is best effort, not a permanent database. YouTube public page formats and access policies can change; `/api/episodes` exposes `status` and `checkedAt` for diagnostics. `npm run dev` uses the bundled catalogue if a local API is not running; deploy to Vercel for live syncing.

Run `npm test` for filtering, merge, cache and outage tests, then `npx tsc --noEmit` and `npm run build` before deploying. Include `api/` and `server/` when sharing or deploying the source project.

## ABTalksOnAI Studio

The standalone Studio experience is available at `/studio`, with assets served from `/studio/images/`.

### Studio booking and payment

Customers pick a package, set, date and hour on `/studio`, enter their details and pay through Razorpay Checkout, branded "ABTalks Studio". Bookings live in the Neon project `abtalks-studio`, table `studio_bookings` (`db/migrations/`).

- `GET /api/studio/slots`: taken and held times for the next 14 days.
- `POST /api/studio/order`: checks the slot and price on the server, holds the slot for 15 minutes, creates the Razorpay order (`receipt: abt-studio-…`, `notes.brand: abtalks`).
- `POST /api/studio/verify`: checks the checkout signature and marks the booking paid.
- `POST /api/razorpay/webhook`: Razorpay's confirmation and refunds. The Razorpay account is shared with Klymb; orders that are not Studio bookings are ignored.

The database refuses two live bookings that overlap in the same room. A payment that arrives after its hold ran out, when someone else has taken the slot, is kept and marked `conflict`: refund it from the Razorpay dashboard.

Prices, hours and the 14-day window are in `server/studio.js` (the page's `PKGS` must show the same prices).

Environment variables (Vercel): `DATABASE_URL`, `RAZORPAY_KEY_ID`, `RAZORPAY_KEY_SECRET`, `RAZORPAY_WEBHOOK_SECRET`. Test keys (`rzp_test_…`) mark bookings `is_test`. Apply migrations with `node --env-file=.env.local scripts/migrate.mjs`.

Webhook: Razorpay Dashboard → Webhooks → `https://www.abtalks.in/api/razorpay/webhook`, events `payment.captured`, `order.paid`, `refund.processed`.

### Event registration

`/event` (`public/event/index.html`) takes registrations itself: the form posts to `/api/event/register` and rows are saved in `event_registrations`, one per email address. The event's name, times and form rules are in `src/event-rules.js`; the page and `roundtable.ics` repeat the times, and `tests/event.test.ts` fails if they differ.

People get a confirmation at once, a reminder at 6 PM India time the day before, and the Zoom link at 6 PM on the day. The team saves the Zoom link, opens or closes registration and downloads the list in `/admin`, under Event. If the link is missing the day before or on the day, the team is emailed. `/event/admin` goes to `/admin`.

The screen on `/event` asks `/api/event/join` for the Zoom link. Registering sets a signed cookie (`server/event-pass.js`, signed with `ADMIN_SESSION_SECRET`), and only a browser holding one for an active registration gets the link. On another device, registering again with the same email adds the cookie there. The screen picture, with the date and time drawn into it, is `public/event/screen.webp`.

Super admins (`SUPER_ADMIN_EMAILS`, each also in `ADMIN_EMAILS`) get an "Event page" tab in `/admin` to edit guests, pictures and Startups Fair cards, and only they can change the Zoom link. Likes are saved in `event_startup_likes` (one per browser per company). Run `db/migrations/007_event_startup_likes.sql` and `008_event_page_content.sql` with `scripts/migrate.mjs` before this goes live. Startup videos are YouTube links and play for at most 5 minutes. Registering sets a password (email is the username) and `/api/event/login` signs in; run `db/migrations/009_event_login.sql` before this goes live.

### Admin and automatic emails

While `STUDIO_PAYMENTS` is not `on`, the Studio page takes booking requests instead of payment: the customer gets a "we will reach out" email, the team gets an alert, and requests appear in the admin. Set `STUDIO_PAYMENTS=on` in Vercel (and redeploy) once Razorpay approves abtalks.in.

`/admin` lists Studio requests, Studio bookings, guest suggestions, Join Us requests and campus workshop enquiries, with status changes and team notes. Sign-in is by a 6-digit code emailed to addresses in `ADMIN_EMAILS`; the session lasts 7 days.

Emails go through ABTalks' own ABT-Mailer (`https://abt-mailer.vercel.app`) from `team@abtalks.in` (override with `MAIL_FROM_EMAIL`), replies to `team@abtalks.in`:
- booking confirmed (customer) and new booking (team), when a payment is verified
- reminder (customer), the day before the session, by the daily job `/api/cron/daily` at 6 PM India time
- thank-you (suggester) and new suggestion (team), when the guest form is sent
- new Join Us request and new campus workshop enquiry (team only: those forms ask for no email)

Each email is sent once (`*_sent_at` columns plus ABT-Mailer's own de-duplication). A failed send is retried by the next webhook or the daily job for up to 3 days.

Extra environment variables: `ABT_MAILER_URL`, `ABT_MAILER_HMAC_SECRET`, `ADMIN_EMAILS`, `ADMIN_SESSION_SECRET` (32+ random characters), `CRON_SECRET`, and optionally `TEAM_ALERT_EMAILS` (defaults to team@abtalks.in).
