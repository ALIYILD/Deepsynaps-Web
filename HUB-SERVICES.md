# AI Hub service activation

Public catalogue and recorded experiments are independent of this integration. No credentials, paid SKU, model weights or deployment permissions are supplied by this commit. With no configuration, the account view offers an access enquiry. GET /.netlify/functions/hub-api?action=status reports configured features, not service health.

## Isolated acceptance environment

Use a dedicated Supabase project with email confirmation and OTP enabled, an SMTP sender, the numeric {{ .Token }} in its email template and appropriate signup limits. Apply supabase/migrations/20261220115500_hub.sql once after checking that its tables are unused. Keep row security on. Do not point previews at production data. Configure Netlify Functions variables per context and redeploy. Only use HUB_PREVIEW=isolated-test with dedicated test services in preview. Leave unset otherwise.

- HUB_AUTH_URL is the project origin without a trailing slash. HUB_PUBLIC_KEY is a publishable sb_publishable_ key. HUB_SERVICE_KEY is a secret sb_secret_ key.
- HUB_MODEL_URL is a fixed HTTPS POST endpoint for an independently released numeric sensor model. HUB_MODEL_TOKEN authenticates the endpoint. HUB_RELEASE and HUB_APPROVED_RELEASE must both equal that authorised release ID. HUB_COST is a positive integer credit cost. Do not point these at gated research projects. The endpoint receives JSON {release,requestId,samples} and must return {release,prediction} within 9 seconds with a finite numeric prediction. No clinical use.
- HUB_PAYMENTS=test, HUB_STRIPE_KEY, HUB_PRICE (one-time Stripe Price ID), HUB_CREDITS (positive integer per pack), HUB_WEBHOOK_SECRET. Use a dedicated test account and event destination https://<host>/.netlify/functions/hub-api?action=stripe for checkout.session.completed and checkout.session.async_payment_succeeded. Do not share a credit ledger between test and live. Keep price-to-credit mapping immutable while sessions or webhook retries are outstanding. Never put secrets in Vite variables or Git.
- Only enable HUB_PAYMENTS=live on the production domain after approval of pricing, tax, refunds, terms and service delivery. Use separate live credentials, price and destination. Live checkout is disabled without model configuration.

## Acceptance and operations

Run node --test tests/hub.test.mjs. These tests use provider doubles. Before activation verify two separate OTP accounts, sign out, rejected expired and revoked keys, cross-account isolation, concurrent credit reservations, insufficient funds, duplicate and delayed Stripe events, refund on inference timeout and one known-answer prediction against the approved service. Confirm payment credits only after a verified webhook. Returning from Stripe opens the account route and requires sign-in again. Refresh balance after the webhook. Use a new UUID for each prediction. A repeated request ID is rejected rather than charged again.

Before taking money implement and verify operational reconciliation for interrupted reservations, chargebacks and payment refunds, and monitor provider errors and rate limits. Successful predictions retain a reserve debit. Reconcile unresolved reservations against provider records by request ID before refunding. An interrupted function may fail before recording a compensating refund. Remove HUB_PAYMENTS to stop new purchases only after outstanding sessions are reconciled. For emergency shutdown disable the Hub function and reconcile pending events before replay. Do not remove ledger history.

## Passkey developer access (v16)

The passkey workspace uses /hub/#account directly. It is independent of the Supabase status endpoint. Keep the legacy project variables unset unless a migration is planned. Use a synced passkey. Registration creates a new pseudonymous account, with no email reset. Sign in with the same passkey to return.

The browser uses same-origin JSON POSTs to /.netlify/functions/member?action=me and the other workspace actions. Sessions last eight hours. A server client can issue a POST to /.netlify/functions/member?action=predict using the private dsm_ key as Bearer and JSON with samples (10–2,000 numbers) and optional rate. DS Signal is free. No other model is authorised by this path. Never place keys in query strings, client assets or source control.

The production stores are hub-members-1 and ds-blind-1. Preview stores end in -preview. The hourly maintenance function prunes expired tickets and prepares private, de-identified ds-review-v1 packets under neo-inbox/ for review. No running Neo worker or acceptance is implied. Server badges indicate a qualifying public setup and completion of synthetic evaluation. Do not convert them to money.

Optional Stripe sandbox settings are HUB_TEST_PRICE, HUB_TEST_SECRET (sk_test_), HUB_TEST_SIGNING_SECRET and HUB_TEST_CREDITS. Configure a sandbox webhook for checkout.session.completed and checkout.session.async_payment_succeeded on the same origin at /.netlify/functions/member?action=stripe. No live keys on this path. Use separate sandbox settings per context. Test purchases are non-spendable. Do not activate the legacy paid route for these accounts.

## Workspace

The public homepage links to /hub/#join and /hub/#login. Signed-in visitors opening /hub/ land on /hub/#workspace. Member actions save and clear operate on canonical synthetic configurations only. The account keeps at most 450 unique setups. Posted public scores are separate from personal records. Arena POST and blind evaluation require an active passkey session. Public leaderboard reads remain anonymous.

Browser aliases, team plans and receipts are scoped to the current member on the device. Legacy local runs are left untouched and never automatically attached to a new identity. No billing, payout or model deployment permissions change.

## Hub sign-in boundary

The bare Hub URL and workspace links require an active passkey session. The overview, sidebar, search and member tools remain hidden until session verification. Explicit public experiments and catalogue links use a separate visitor layout. After the Netlify build, run node scripts/check-hub-access.cjs with Playwright installed to exercise both layouts, logout, browser history and expiry at two viewport widths.

## Customer beta operations

Accounts support two independent passkeys. A signed-in member can add a backup within five minutes of a new login. Both passkeys open the same account. Global sign-out invalidates existing Hub sessions but preserves API keys. If a device is compromised, revoke its API keys too. There is no support override for lost credentials. A setup export is portable and intentionally cannot restore an identity, access keys, payment history or earned badges.

Authenticated DS Signal predictions count toward the optional daily account limit across keys and browser sessions. UTC daily totals contain request and sample counts only. A concurrent account edit can return 409. Retry with backoff. Contact support if conflicts persist. Public prediction examples remain free and separately rate limited.

The team board is a read-only sharing feature, separate from the local budget planner. Invite codes are bearer invitations for 24 hours. Use a trusted channel. Replacing the code revokes existing viewers. Closing the board, clearing setups or deleting the owner ends access. The latest 25 explicitly selected configurations are shared. No keys, balances or raw traces are shared. Public invitation links are untracked and do not earn money.

The existing hourly Netlify job checks four public services and stores up to 24 redacted observations. Inspect /status and the function logs after deployment. Confirm the first scheduled observation before relying on the history. Site checks cannot verify email delivery, payment settlement or passkey ceremonies. Test those separately. If an incident requires rollback, preserve session epoch checks, disable checkout, and avoid reverting to code that ignores session revocation or usage limits.

Run node --test tests/*.test.mjs scripts/check-workspace.mjs scripts/check-customer.mjs netlify/functions/_deepy/*.test.mjs and the Playwright Hub check before release. A separate sandbox, verified provider configuration, identity linking, a signed commercial agreement as appropriate, approved model endpoint and independently reconciled payment ledger remain prerequisites for paid service.
