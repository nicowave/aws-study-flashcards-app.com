# Level Up Study Hub — Serverless Backend (CDK)

The AWS-native replacement for the Firebase backend, built to run *on the
services the site teaches*: Cognito, DynamoDB, Lambda, API Gateway. Deploys
alongside Firebase with zero disruption; the frontends switch over in later
phases.

## Architecture (Phase 1)

```
Browser (S3/CloudFront SPAs)
   │  JWT (Cognito)
   ▼
API Gateway (HTTP API) ── JWT authorizer ──► Lambda (api)
   │                                            │
   │   Cognito User Pool                        ▼
   │      └─ pre-token-generation Lambda ──► DynamoDB (single table)
   ▼                                            PK=USER#<sub>
Hosted UI (Cognito domain)                      SK=PROFILE | PROGRESS#<cert> | ENTITLEMENTS
```

- **Entitlements** live in DynamoDB (`SK=ENTITLEMENTS`, `certs: [...]`) and
  are injected into every JWT by the pre-token Lambda — same tamper-proof
  model as Firebase custom claims. The Stripe webhook writes them (Phase 3).
- **Table** is `RemovalPolicy.RETAIN` + point-in-time recovery: customer
  data survives stack mistakes.

## Deploy

```bash
cd aws-backend
npm install
npx cdk bootstrap        # once per account/region
npm run deploy
```

Run `npm install` again after every `git pull` that changes `package.json`,
and `(cd lambda/callables && npm ci)` too: the payments Lambda is uploaded
with its own `node_modules` (Stripe, aws-jwt-verify), and without them it
crashes on every request. `cdk deploy` now refuses to run if any are missing.
`cdk.json` runs the project's own `node_modules/.bin/ts-node` (TypeScript 5),
so without it the deploy stops with "ts-node: No such file or directory".
It used to say `npx ts-node`, which quietly downloaded the newest ts-node and
TypeScript 7 when `node_modules` was missing; TypeScript 7 has no JavaScript
API, and ts-node crashed with "Cannot read properties of undefined (reading
'fileExists')".

Outputs to note for Phase 2: `UserPoolId`, `UserPoolClientId`,
`HostedUiBaseUrl`, `ApiUrl`.

If the Cognito domain prefix `aws-study-hub-auth` is taken, pass another:
`npx cdk deploy -c cognitoDomainPrefix=<something-unique>`.

## Smoke test after deploy

```bash
curl <ApiUrl>/v1/health          # → {"ok":true,...}
curl <ApiUrl>/v1/me              # → 401 (authorizer works)
```

## Billing (Stripe, `lambda/callables/`)

- **Every product is a subscription**, monthly or yearly: the four exam games
  and the nine courses. Pro (`all-access`) is yearly only, unlocks all thirteen,
  and is the only plan with the 14-day free trial (people who never had Pro).
- **Prices** come from `aws-backend/.env` (untracked):
  `STRIPE_PRICE_<X>_MONTHLY` and `STRIPE_PRICE_<X>_YEARLY` for X in
  `CLOUD_PRACTITIONER`, `AI_PRACTITIONER`, `SOLUTIONS_ARCHITECT`,
  `DEVELOPER_ASSOCIATE`, `BASH_COURSE`, `PYTHON_COURSE`, `JAVASCRIPT_COURSE`,
  `TYPESCRIPT_COURSE`, `TECH_SPANISH_COURSE`, `REACT_COURSE`,
  `UNDERSTANDING_GIS_COURSE`, `DATA_ANALYTICS_BASICS_COURSE`, `TECH_BASICS_COURSE`, plus
  `STRIPE_PRICE_ALL_ACCESS_YEARLY`. An empty value switches that choice off.
  The old names (`STRIPE_PRICE_ALL_ACCESS`, the $39/yr Pro;
  `STRIPE_PRICE_DEVELOPER_PATH`; the one-time `STRIPE_PRICE_<X>`) are only
  read so old subscriptions and purchases keep counting. They are never sold.
- **`createCheckoutSession`** takes `{ plan, interval: 'month' | 'year', returnUrl }`.
  It answers `{ url }` (Checkout), `{ url, alreadyOwned: true }` (the account
  already has it: one-time purchase, Developer Path bundle, Pro, or the same
  subscription) or `{ url, switchInterval: true }` (an active monthly
  subscription asking for yearly: a billing-portal page that confirms the
  switch, so nobody pays twice). The Developer Path bundle is no longer sold;
  its owners keep everything in it.
- **One-time buyers keep access for good**: `PURCHASE#<plan>` rows are never
  removed. ENTITLEMENTS `certs` means "owned one by one"; the pre-token Lambda
  lists all thirteen products in the `certs` claim for Pro members.
- **Webhook events**: `checkout.session.completed`,
  `customer.subscription.created`, `.updated`, `.deleted`.
- **Deleting an account** (`DELETE /v1/me`) answers 409 while a subscription
  still bills: cancel it in Manage billing first.
- Tests: `npm test` (fake Stripe and table; needs `(cd lambda/callables && npm ci)`).

## Phase plan

1. **This stack** — Cognito + DynamoDB + API skeleton. ✅
2. **Auth swap** — replace `sharedAuth.js` with Cognito in the three apps;
   custom auth domain; **Google federation** (owner creates the Google
   OAuth client in Google Cloud console and adds the IdP — the client
   secret must not go in this repo); JIT user migration from Firebase.
3. **Data + billing** — Firestore→DynamoDB progress migration; port the
   three Stripe functions to Lambda (webhook writes ENTITLEMENTS items).
   Product subscriptions map to `certs: ['cloud-practitioner', ...]` (see Billing).
4. **Content API + paywall** — question banks into DynamoDB, served per
   entitlement; first quiz free for any signed-in user.
5. **Cutover** — decommission Firebase.
