# YaquiQuote

UI-UPDATE review copy: the public site now has Home (`/`), About Us & Services
(`/about`), Quote (`/quote`), and Contact (`/contact`). Confirm Quote reveals an
inline contact form while retaining the estimate. Form entries survive editing
and navigation within the app, but are not persisted after a browser refresh.
The calculator still prices apartment turnovers only. Other commercial services
use the contact page for a custom quote. Pricing now uses $0.35 per square foot
per unit, or the original unit-type minimum, whichever is higher; extras are
added afterward. Suggested sizes are editable (500/700/900/1,000/1,150 sq ft).
Four-bedroom units require actual size. Display and email amounts retain cents.
The API contract and email delivery mechanism are unchanged.

This copy does not include the parallel V1.1.0 admin update in DEV. Reconcile that
work before any later production promotion. Local images live in `public/images`;
asset provenance and the approved plan are outside this program in `../VREFS/REFDOCS`.

React quote site with a Cloudflare Worker API and Gmail SMTP delivery.
Pricing remains in `src/config/pricing.js`; email templates remain in
`server/quoteEmail.js`. Quote requests are emailed, not stored.

## Local development

Use Node 24 (see `.node-version`), then `npm ci`.
Copy `.env.example` to `.dev.vars` and supply the Gmail app password and recipient(s).
Existing local credentials have already been migrated on the original workstation.
Restart development after changing these settings.

```sh
npm run dev
npm test
npm run build
npm run preview
```

Development and preview run the API in the Workers runtime. Submitting a valid
quote sends real email using `.dev.vars`. Tests mock SMTP and do not send email.
Never commit `.dev.vars`, `.env.local`, or real credentials. Do not prefix these
settings with `VITE_`, which would expose them to the browser.

The Cloudflare Vite plugin builds browser assets into `dist/client` and the Worker
into `dist/worker`, generating its deployment configuration automatically.
`wrangler deploy` uses that generated configuration after `npm run build`.
The optional `npm run deploy` command performs both steps.

## Manual Cloudflare setup

1. Open **Workers & Pages → Create application**, choose the GitHub repository
   import flow, and authorize access to the private
   `2zddd47nqq-creator/yaquifresh-quote` repository.
2. Create a **Worker** named **yaquifresh-quote** (must match `wrangler.jsonc`).
   Select branch `main`, repository root `/`, build command `npm run build`,
   and deploy command `npx wrangler deploy`. The committed `.node-version`
   selects Node 24. Save and deploy. No separate asset output directory is needed.
3. Open the Worker's **Settings → Variables and Secrets** and add runtime settings:

   | Name | Type | Value |
   | --- | --- | --- |
   | `GMAIL_USER` | Text | `yaquiquote@gmail.com` |
   | `GMAIL_APP_PASSWORD` | Secret | The Gmail app password from your local settings |
   | `QUOTE_TO` | Text | Your recipient address(es), separated by commas |

   Save/deploy those settings. These belong in Worker runtime settings, not
   **Build variables and secrets**. `keep_vars: true` preserves dashboard text
   variables on future Git deployments. Secrets are not stored in source.
   The initial site can deploy before these are added; email is unavailable until
   the settings are saved.
4. Open **Settings → Domains & Routes → Add → Custom Domain**, enter the domain
   or subdomain you own, and confirm. Cloudflare creates the DNS record and TLS
   certificate. Add the apex and `www` separately if you want both. If an existing
   CNAME conflicts, resolve it in DNS before adding that hostname.
5. Open the deployed site, submit a test quote, check receipt and the customer
   Reply-To, and open a nested URL to verify the SPA fallback. Subsequent pushes
   to `main` are deployed by the Git integration.

Cloudflare setup and real Gmail delivery are manual follow-up checks; neither is
performed by the unit tests or production build.

Documentation: [Git builds](https://developers.cloudflare.com/workers/ci-cd/builds/),
[build settings](https://developers.cloudflare.com/workers/ci-cd/builds/configuration/),
[runtime secrets](https://developers.cloudflare.com/workers/configuration/secrets/),
[custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/).

## Server structure and future additions

- `worker/index.js`: routing and static assets fallback.
- `worker/quoteRequest.js`: request validation and email delivery orchestration.
- `server/sendQuoteEmail.js`: `worker-mailer` transport using TLS to
  `smtp.gmail.com:465`, fixed sender and configured recipients, customer Reply-To.
- `server/quoteEmail.js`: unchanged pure text/HTML/subject templates.

Future D1 work should add a `DB` binding in `wrangler.jsonc`, SQL migrations under
`server/db/migrations/`, and a persistence service separate from the email transport.
No database or schema is created now. Submitted amounts currently remain the
customer's estimate snapshot; pricing is confirmed before service.

`/admin`, `/admin/*`, and unknown `/api/*` paths currently return JSON 404s.
Before implementing an admin page or `/api/admin/*`, create Cloudflare Access
applications and allow policies for both route families. Verify Access JWTs in
the Worker before reading D1. Protect or disable alternate `workers.dev` and preview
hostnames so they cannot bypass Access. Worker-first routing is already reserved
for these paths; there is no admin UI or authentication implementation yet.
