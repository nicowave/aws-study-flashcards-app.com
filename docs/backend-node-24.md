# Move the payments Lambda (CallablesFn) to Node.js 24

Plan for moving the backend's last Node.js 22 function to Node.js 24. It closes the backend half of the open owner item in `docs/courses-roadmap.md` ("Still on Node.js 22, outside the courses"). CI's half is the `node-version: 24` change in `.github/workflows/node.js.yml`.

- **How to update this file:** tick each box when it is done and add the date and what you saw.
- Everything here runs on the Mac, from the repo root (`~/dev/sites/my-sites/aws-study-flashcards.com`), with the DEFAULT AWS profile. Never `nico-aws`.

Legend: `[ ]` to do · `[x]` done.

## Why

- `CallablesFn` (checkout, billing portal, `billingStatus`, `proTrialStatus`, `redeemAccessCode` and the Stripe webhook) is the only function in `aws-backend/lib/study-hub-stack.ts` still on `NODEJS_22_X` (line 471). The other five are already on `NODEJS_24_X` (lines 146, 158, 319, 384, 418).
- Lambda deprecates `nodejs22.x` on **May 30, 2027**. Updates are blocked from **Aug 31, 2027**, and after that a rollback to 22 is no longer possible. Moving now keeps 22 as a full fallback for months.
- It was left on 22 by history, not for a technical reason. The Firebase functions moved to Node 22 in commit 924e6a8 (2026-10-22). CallablesFn came over from Firebase still on 22 (6835ef7, 2026-10-29), while the new functions were created on 24.

## What changes

Two small edits. No handler code changes, no new routes, no IAM, table or Cognito change, and no data migration.

1. `aws-backend/lib/study-hub-stack.ts` line 471, inside `new lambda.Function(this, 'CallablesFn', {`: `lambda.Runtime.NODEJS_22_X` becomes `lambda.Runtime.NODEJS_24_X`.
2. `"engines": { "node": "22" }` becomes `"24"` in `aws-backend/lambda/callables/package.json` (lines 6-8) and in the root `""` entry of `aws-backend/lambda/callables/package-lock.json` (lines 15-17). Otherwise `npm ci` on Node 24 warns `EBADENGINE`, and the field would be wrong.

Why the code needs nothing:

- The handler is already async (`exports.handler = async (event) =>`, `lambda/callables/index.js:1012`). Starting with Node.js 24, Lambda supports only async handlers, not callback ones. Neither `index.js` nor `coverage.js` uses `callback`, `context` or `callbackWaitsForEmptyEventLoop`.
- The function ships its own dependencies (`Code.fromAsset(lambda/callables)`, node_modules included): stripe 18.5.0, the AWS SDK v3 (3.11xx, needs Node >= 20) and aws-jwt-verify 5.2.1 (>= 18). All are plain JavaScript with no install scripts and no os/cpu pins. A search of the installed packages for APIs removed or deprecated in recent Node releases (`url.parse(`, `punycode`, `SlowBuffer`, `new Buffer(`, `util._extend`, `util.isArray` and similar, `process.binding`, `createCipher(`, `tls.createSecurePair`) found nothing.

## What has been checked already (2026-12-01, in a cloud session)

- The backend's offline tests (`node --test test/*.test.js`, fake Stripe and fake table) pass 227/227 on Node 22.23.5. The reviewer reported 227/227 on Node 24.22.3 too, but that run could not be reproduced in the session (installing Node 24 there was not allowed), so treat Node 24 as **not yet tested**: step 3 runs the suite on the Mac's Node 24, and the CI change in the same pull request runs it on every push.
- Those tests **do not load the real `stripe` package**: Stripe and the webhook signature check are faked. So they prove our code runs on 24, not that stripe 18.5.0 does. Step 3b below covers that offline on the Mac.
- Nothing under `aws-backend/` was edited, synthesized or deployed.

## Where the research and the review disagreed (and what this plan does)

| Point | Research said | Review said | This plan |
|---|---|---|---|
| Tests on Node 24 | could not run them | reported 227/227 | Not reproduced, so not counted. Run them on the Mac (step 3); CI on Node 24 runs them too. |
| Real stripe on 24 | covered by the tests | not covered | Not covered: checked `test/`, nothing requires `stripe`. Added step 3b. |
| Lockfile edit | `npm install --package-lock-only` or by hand | by hand | By hand: the Mac's npm could rewrite other lockfile lines or move a dependency within its `^` range. |
| Resend a recent webhook event | optional check | don't: it rewrites a customer's entitlements | Don't. Watch the next real delivery. |
| Order | deploy, then commit and PR | merge first, deploy from `main` | Merge first. A later deploy from a `main` without the change would silently put the function back on 22. |
| `npm install` vs `npm ci` before deploy | not said | `npm ci` | `npm ci`: the deploy ships whatever node_modules is on disk. |

## Steps

### 0. Get ready

```sh
git switch main && git pull
git switch -c backend-callables-node-24
node --version
aws sts get-caller-identity
```

- `node --version`: must print v24.x
- `aws sts get-caller-identity`: DEFAULT profile, account 418272768335

### 1. Runtime line

Edit `aws-backend/lib/study-hub-stack.ts` line 471: `runtime: lambda.Runtime.NODEJS_22_X,` to `runtime: lambda.Runtime.NODEJS_24_X,`. Do not add `runtimeManagementMode`.

```sh
grep -n NODEJS_ aws-backend/lib/study-hub-stack.ts
```

- `grep -n NODEJS_ aws-backend/lib/study-hub-stack.ts`: six lines, all NODEJS_24_X

### 2. engines field (by hand, two files)

In `aws-backend/lambda/callables/package.json` and in the root `""` entry of `aws-backend/lambda/callables/package-lock.json`, change `"node": "22"` to `"node": "24"`.

```sh
git diff --stat
git diff
```

- `git diff --stat`: only study-hub-stack.ts, package.json, package-lock.json
- `git diff`: one line in each

### 3. Offline tests on Node 24

```sh
(cd aws-backend/lambda/callables && npm ci) && (cd aws-backend && npm install && npm test && npx tsc --noEmit)
```

Expect 227 pass, 0 fail, no `EBADENGINE`, no deprecation warnings, no type errors.

### 3b. The real stripe library on Node 24 (offline, dummy values)

From `aws-backend/lambda/callables`. No network call is made; the key and secret are dummies.

```sh
cd aws-backend/lambda/callables
node -e 'const s=require("stripe")("sk_test_dummy");const p=JSON.stringify({id:"evt_x",object:"event"});const h=s.webhooks.generateTestHeaderString({payload:p,secret:"whsec_dummy"});console.log(s.webhooks.constructEvent(p,h,"whsec_dummy").id)'
cd -
```

It must print `evt_x` and nothing else. This exercises client construction and the webhook signature check (HMAC through `node:crypto`), which is what the webhook route does on every delivery.

### 4. Merge first

Commit, open the PR, let CI pass (on Node 24 once the workflow change is in), merge. Then:

```sh
git switch main && git pull
(cd aws-backend/lambda/callables && npm ci)
```

- `(cd aws-backend/lambda/callables && npm ci)`: node_modules exactly as the lockfile says

Don't touch `lambda/callables/node_modules` between here and the deploy.

### 5. cdk diff

```sh
cd aws-backend && npx cdk diff StudyHubBackend
```

`cdk` refuses to run without `aws-backend/.env`; that is expected (see CLAUDE.md, Stripe price IDs).

What it should show, and nothing else:

- `[~] AWS::Lambda::Function CallablesFn…`
  - `Runtime`: `nodejs22.x` to `nodejs24.x`
  - `Code` `S3Key` (the asset hash): changed, because `package.json` and the lockfile are inside the asset folder.

**Stop** if anything else appears: IAM, routes, the table, Cognito, other functions' code, or `Environment` on CallablesFn (a different local `.env` would change the price variables). Find out why before deploying.

### 6. Deploy at a quiet hour

Not Tuesday around 9:00 Eastern (newsletter), not during a `PROMOTIONS` window, not right after a free-pass announcement (`redeemAccessCode` runs on this function; the December pass runs until 2027-01-08).

```sh
npx cdk deploy StudyHubBackend
cd ..
```

The function has no alias or published version, so `$LATEST` switches at once and new execution environments start cold on Node 24.

### 7. Check the runtime

```sh
aws lambda list-functions --query "Functions[?contains(FunctionName,'CallablesFn')].[FunctionName,Runtime,LastUpdateStatus]" --output table
```

Expect `nodejs24.x` and `Successful`. Note the function name for step 8.

### 8. Check the logs and a live read-only call

```sh
aws logs tail /aws/lambda/<function name from step 7> --since 15m --follow
```

While that runs:

- Sign in on the hub, open **Settings → Plan & Billing**. That calls `billingStatus`: the handler first runs `init()` (loads the `study-hub/billing` secret and `require('stripe')`), then reads the table only. No Stripe API call.
- Look at the Pro card's trial line: `proTrialStatus` makes a read-only Stripe API call.

Expect `INIT_START` with a `nodejs24.x` runtime version ARN, 200 responses, and no `[billingStatus] error`, `[proTrialStatus] error`, `Runtime.` or deprecation lines.

### 9. Webhook

Stripe Dashboard → Developers → Webhooks → the endpoint at the `StripeWebhookUrl` output → Event deliveries: the next real delivery after the deploy returns 200.

- Don't resend customers' events as a test: a resend makes the function re-read Stripe and rewrite that customer's `ENTITLEMENTS` row, a live write. Resend only an event of your own account, if at all.
- Don't make a live purchase to test.

### 10. Afterwards

- Tick the backend half of the Node.js 22 item in `docs/courses-roadmap.md`.
- After any later backend deploy, re-run step 7: the runtime must still say `nodejs24.x`.

## Rollback

On `main`:

```sh
git revert <the merge or commit>
git push
(cd aws-backend/lambda/callables && npm ci)
cd aws-backend && npx cdk diff StudyHubBackend
npx cdk deploy StudyHubBackend
```

- `cd aws-backend && npx cdk diff StudyHubBackend`: Runtime nodejs24.x to nodejs22.x, Code hash

- Works until Lambda blocks updates to `nodejs22.x` on Aug 31, 2027.
- A webhook delivery that failed in between is retried by Stripe in live mode for up to three days, so it recovers once the function works again.
- Never "fix" a problem by setting Manual runtime mode (`runtimeManagementMode`): AWS calls it a temporary mitigation, and it stops runtime security updates.

## Risks

| Risk | What lowers it |
|---|---|
| stripe 18.5.0 (an older major that gets no more updates) behaves differently on Node 24 | Stripe lists Node 24 as supported. No removed Node API found in the package. Step 3b runs it on 24 offline; steps 8 and 9 check it live. Upgrading stripe is a separate change. |
| Payments down after the switch (checkout, portal, webhook and pass codes all use this one function) | Quiet hour, checks right after (steps 7-9), rollback in one deploy, Stripe retries failed webhooks for up to 3 days. |
| The deploy ships node_modules that differ from the lockfile (`Code.fromAsset` takes the folder as it is; `assertLambdaDepsInstalled` only checks folders exist) | `npm ci` right before `cdk diff`, and the diff must show only the expected change. |
| `cdk diff` shows more than this change (local `.env`, drift) | Stop and investigate before deploying (step 5). |
| A later deploy from a branch without the change puts the function back on 22 | Merge before deploying; re-check the runtime after every backend deploy. |
| Waiting too long | From May 30, 2027 the 22 runtime may get no security patches; after Aug 31, 2027 rollback to 22 is blocked. Do it now. |

## Facts (read 2026-12-01)

- Lambda runtimes table: Node.js 24, `nodejs24.x`, Amazon Linux 2023, deprecated Apr 30, 2028, create blocked Jun 1, 2028, update blocked Jul 1, 2028. Node.js 22, `nodejs22.x`, deprecated May 30, 2027, create blocked Jul 29, 2027, update blocked Aug 31, 2027. Node.js 26 (`nodejs26.x`) also exists, deprecated Apr 30, 2029. https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtimes.html
- "Callback-based function handlers are only supported up to Node.js 22. Starting from Node.js 24, asynchronous tasks should be implemented using async function handlers." https://docs.aws.amazon.com/lambda/latest/dg/nodejs-handler.html
- On Node 22 and 24 Lambda turns off `require(esm)` and module-type detection; each runtime includes an AWS SDK v3 (CallablesFn ships its own). https://docs.aws.amazon.com/lambda/latest/dg/lambda-nodejs.html
- After deprecation functions can still be invoked; once updates are blocked "You will not be able to revert to the deprecated runtime". https://docs.aws.amazon.com/lambda/latest/dg/runtime-support-policy.html
- Runtime update modes: Auto (default; the stack sets none), Function update, Manual. Manual "is designed as a temporary mitigation to enable runtime version rollback in the rare event that a runtime version is incompatible". https://docs.aws.amazon.com/lambda/latest/dg/runtimes-update.html
- Stripe SDK support schedule: Node 24 supported, Node 22 supported, Node 20 deprecated. https://docs.stripe.com/sdks/versioning?lang=node
- stripe-node README: supports "all LTS versions of Node.js 20+"; older major versions get no further updates. https://github.com/stripe/stripe-node/blob/master/README.md
- Stripe webhooks: in live mode a failed delivery is retried for up to three days with exponential backoff; Dashboard resend works up to 15 days after the event. https://docs.stripe.com/webhooks
- Node.js releases: v24 "Krypton" is LTS (latest v24.23.0); v22 "Jod" is LTS (latest v22.23.5). https://nodejs.org/en/about/previous-releases

## Checklist

- [ ] 0. On `main`, pulled, new branch; `node --version` is v24.x; DEFAULT profile
- [ ] 1. `NODEJS_22_X` → `NODEJS_24_X` on CallablesFn; `grep` shows six `NODEJS_24_X`
- [ ] 2. engines `"22"` → `"24"` by hand in `package.json` and `package-lock.json`; `git diff` shows only those lines
- [ ] 3. `npm ci` + `npm test` (227/227) + `tsc --noEmit` on Node 24, no warnings
- [ ] 3b. Real stripe offline check prints `evt_x`
- [ ] 4. PR merged, CI green; `main` pulled; `npm ci` in `lambda/callables`
- [ ] 5. `cdk diff` shows only Runtime and Code on CallablesFn
- [ ] 6. `cdk deploy StudyHubBackend` at a quiet hour (date/time: )
- [ ] 7. `list-functions` says `nodejs24.x`, `Successful`
- [ ] 8. Logs clean; Plan & Billing and the Pro trial line load
- [ ] 9. Next real webhook delivery returns 200
- [ ] 10. Backend half ticked in `docs/courses-roadmap.md`
