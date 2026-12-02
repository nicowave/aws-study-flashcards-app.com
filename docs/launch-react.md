# Launch: React for AWS (react.)

The course site will answer at **react.aws-study-flashcards-app.com**. The code is ready for it: the backend lists the site (under both names) and the plan `react-for-aws`, `./deploy.sh react` deploys it once the site exists, and the hub and every course footer show it as "coming soon". What the code does **not** have yet is every lesson: today the course is Start here, the short free Tutorial 1 (a first component) and the paid Tutorials 2 (the flashcard page as components), 3 (data from an API) and 4 (forms, sign-in with Cognito and protected pages). Tutorial 5 (shipping it to AWS) is still to come (`docs/courses-roadmap.md`, "React for AWS"). Launch when it is written and merged.

The steps below need your AWS and Stripe accounts, in order. Run everything from the repo root on your Mac, with the **default** AWS profile.

**What is public, and when:**

- **Already, on the next routine deploy** (no step needed): the hub shows React for AWS as a "coming soon" card (no link, no tutorial count), the hub footer and every course site's "More courses" footer list it as coming soon, and the Pro card counts it ("All 7 coding courses included"). This is how Tech Spanish was shown before its launch. If you'd rather not show it yet, say so before the next `./deploy.sh hub` or course deploy.
- **After step 1:** every `./deploy.sh all` publishes the course site at react.aws-study-flashcards-app.com: Start here, the free Tutorial 1, and the paid Tutorials 2 to 4 (locked until bought). Nothing links to it until step 5, but anyone with the address can open it. Step 1 can be done before the lessons are finished.
- **After step 2:** the course **can be bought** ($11/month or $69/year, renewing) from that site. Do step 2 only once paid tutorials are merged and deployed: before that, a buyer would pay for a subscription with no paid content (the unlock card names the published tutorials, “The flashcard page, as components”, “Data from an API” and “Forms, sign-in and protected pages” so far, and promises "the next tutorials as each one is published").

## Decisions already made in the code

| What | Value | Why |
|---|---|---|
| Course folder and build name | `react` (`COURSE=react`, `npm run dev:react`, `./deploy.sh react`) | The short name, like `typescript` |
| Plan and cert id | `react-for-aws` | Same `<x>-for-aws` naming as the other four coding courses (the id in `certs`, Stripe metadata and `/v1/progress/<id>`) |
| Stripe env names | `STRIPE_PRICE_REACT_COURSE_MONTHLY`, `STRIPE_PRICE_REACT_COURSE_YEARLY` | `REACT_COURSE`, like `TYPESCRIPT_COURSE` |
| Address | `react.aws-study-flashcards-app.com`, old name only for now | `create-course-site.mjs` copies the TypeScript distribution, which answers to its old name only (see step 1) |
| Price | $11/month or $69/year, renews automatically, included in Pro | Same as every course; display prices come from each app's prices file |

## 1. Create the site (S3, CloudFront, DNS)

`scripts/create-course-site.mjs` copies the live TypeScript site: the bucket settings, the CloudFront distribution (certificate, cache policy, error pages) and the Route 53 records. Without `--apply` it only prints the plan.

```bash
node scripts/create-course-site.mjs --from typescript --to react
```

Read the plan. If it stops at **"No issued certificate covers…"**, it prints the `aws acm request-certificate` command. Run it, add the DNS validation records it asks for, wait for `ISSUED`, then plan again. When the plan looks right:

```bash
node scripts/create-course-site.mjs --from typescript --to react --apply
```

It prints the new CloudFront id. Put it in `deploy.sh`:

```
REACT_DIST_ID="E…"
```

Until you do, `deploy.sh` looks the id up by the site's name; `./deploy.sh all` skips React (and lists it as skipped) while no distribution answers to `react.aws-study-flashcards-app.com` or the lookup itself fails (no credentials, or no `cloudfront:ListDistributions` permission), and `./deploy.sh react` stops with the command above. A new distribution takes a few minutes to reach "Deployed". Also replace "not created yet" in the CLAUDE.md Apps table with the bucket and the id.

If it reports **"No Route 53 record to copy"** for a name, that domain's DNS lives somewhere else. Point the name at the CloudFront domain it prints.

**Only the old name for now.** Like Tech Spanish, the copy answers to `react.aws-study-flashcards-app.com` only. That's why `meta.json`, the hub card, the course footers and the share image use the old name, and why `react` is deliberately **not** in `SITE_SUBDOMAINS`: links to it stay on the old name even on levelupstudyhub.com pages. The backend already lists `react.levelupstudyhub.com` too, so nothing there changes when the new name comes.

## 2. Sell it (Stripe + backend)

Wait until paid tutorials exist (see "What is public, and when" above).

1. With the live secret key in the shell environment (never in a file), plan the prices. Every live product should say `ok`; React for AWS is new (a product and two prices, $11/month and $69/year). The script always works on every product: **if Tech Spanish's prices were never created** ([launch-tech-spanish.md](launch-tech-spanish.md) step 2 still open), its product and two prices show up as new too, and `--write-env` writes its `STRIPE_PRICE_TECH_SPANISH_COURSE_*` lines. That's expected; but if Tech Spanish isn't launching now, put a `#` in front of those two lines in `aws-backend/.env` after `--write-env` (sub-step 2), or the `cdk deploy` below opens its checkout too. Remove the `#` on Tech Spanish's launch day.
   ```bash
   node scripts/stripe-subscription-setup.mjs
   ```
   then, when the plan looks right:
   ```bash
   node scripts/stripe-subscription-setup.mjs --apply --write-env
   ```
2. Check `aws-backend/.env` has both lines (and, unless Tech Spanish is launching too, that its lines start with `#`):
   ```
   STRIPE_PRICE_REACT_COURSE_MONTHLY=price_...
   STRIPE_PRICE_REACT_COURSE_YEARLY=price_...
   ```
3. Install the payments function's packages (the stack refuses to build without them), then look at the backend change before deploying it:
   ```bash
   (cd aws-backend/lambda/callables && npm ci)
   ```
   ```bash
   (cd aws-backend && npx cdk diff)
   ```
   `cdk diff` compares with what is deployed now, so it also shows every backend change merged since your last `cdk deploy`. In particular, if `cdk deploy` hasn't run since [domain-switch.md](domain-switch.md) step 3, the levelupstudyhub.com origins and callback URLs of every site appear too, and if Tech Spanish's price lines are not commented out, its two `STRIPE_PRICE_TECH_SPANISH_COURSE_*` variables. Check those against their own docs. For React, the diff should show:
   - the payments function (`CallablesFn`): two new environment variables, `STRIPE_PRICE_REACT_COURSE_MONTHLY` and `STRIPE_PRICE_REACT_COURSE_YEARLY`, and new code (the plan `react-for-aws` and both react. names as return addresses);
   - the API and pre-token functions: new code (`react-for-aws` in `CERT_IDS` and `ALL_PRODUCTS`);
   - the HTTP API's CORS origins and the Cognito app client's callback and logout URLs: `https://react.aws-study-flashcards-app.com` and `https://react.levelupstudyhub.com` added (callbacks also with `/next/`, like every site).

   No table, user pool or bucket should be replaced or removed. If anything shows up that neither this list nor an undeployed change above explains, stop and ask.
4. Deploy the backend:
   ```bash
   (cd aws-backend && npx cdk deploy)
   ```

Until this step, the site works and the free tutorials open, but the unlock button says purchases open soon. If you deploy the backend for another reason before React's prices exist, `cdk deploy` warns that `aws-backend/.env` has no price for `STRIPE_PRICE_REACT_COURSE_*`. That warning is expected: React simply stays "not available".

## 3. The link preview image

`index.html` uses `https://levelupstudyhub.com/og/react.png`, which the hub serves. Build it (needs Google Chrome), then deploy the hub:

```bash
(cd aws-study-homepage && node scripts/build-share-images.mjs)
```

```bash
./deploy.sh hub
```

## 4. Deploy the course

```bash
./deploy.sh react
```

It runs the course tests, builds `COURSE=react` (the build ships the React practice runtime as two hashed files in `assets/`) and uploads it.

## 5. Show it

Before this step, update the course copy to the tutorials that exist: in `aws-coding-courses/src/courses/react/index.js` the outcomes, FAQ and `pricingLede`, and keep the `labels` override (`'unlock.allTutorials'`) until every planned tutorial is published (then remove it, and the default "All N tutorials, including ..." reads right); `hours` in `meta.json`; `tutorials` and `hours` on the hub card (step below).

Then switch the course from "coming soon" to a link, and deploy the hub and the course sites:

- `aws-study-homepage/src/data/courses.js`: `OTHER_COURSES` → React for AWS → `live: true`, plus `tutorials` and `hours`. `live` lists it in the hub footer, the search-engine tags and the crawler copy (`vite.config.js`); `tutorials` and `hours` give "N tutorials · about H hours" on the card and in the crawler copy (`courseSize()`; with either missing, both leave the line out). The search-engine tags use `hours` only.
- `aws-coding-courses/src/shared/courseSites.js`: React for AWS → `live: true` (the "More courses" footer on every course site).
- `aws-coding-courses/src/courses/courses.test.js`: the footer test expects React to be coming soon; change it with the flag.
- `aws-study-homepage/public/llms.txt`: add it under "Other courses" (the section Tech Spanish's launch adds; create it if Tech Spanish has not launched yet):
  ```
  - [React for AWS](https://react.aws-study-flashcards-app.com/): React components, state and data from an API, sign-in with Amazon Cognito and hosting on AWS, practised with React 19 in the browser. Start here and Tutorial 1 are free; $11/month or $69/year, renews automatically, or included in Pro.
  ```

```bash
./deploy.sh hub
```

```bash
./deploy.sh all
```

## 6. Check it

```bash
curl -sI https://react.aws-study-flashcards-app.com | head -1
```

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://react.aws-study-flashcards-app.com/first-component
```

```bash
curl -s https://react.aws-study-flashcards-app.com/first-component | grep -o 'assets/index-[^"]*\.js'
```

```bash
ls aws-coding-courses/dist/react/assets | grep react-19
```

- The site answers `200` (the levelupstudyhub.com name comes later, see "Later").
- A tutorial's address (`/first-component` for Tutorial 1, `/flashcard-components` for Tutorial 2, `/data-from-api` for Tutorial 3, `/forms-and-sign-in` for Tutorial 4) answers `200` (not `404`), and its page names the same bundle as `aws-coding-courses/dist/react/assets/`.
- The React runtime file listed by the last command answers `200` at `https://react.aws-study-flashcards-app.com/assets/<that file name>`.
- In a browser: Tutorial 1's practice step runs (the preview shows the page, and the answer passes), and signing in keeps you signed in on the other study sites.
- Tutorial 4's Build step, once on a real account (the lesson's claims there were read in the docs, not seen): an HTTP API's JWT authorizer refusing an **expired** token, for a request with an `Origin` header, answers 401 **with** `access-control-allow-origin` (the API Gateway CORS page only says the headers are added "to the response from an integration"). If the header is missing, the page's refresh-on-401 can't run in a browser: rewrite the lesson to refresh before `exp` as the main path (the checks already accept that style) and keep the 401 as the fallback. Also run the step's other boxes as written: `create-user-pool` with `AllowAdminCreateUserOnly=true`, `read -rs PW` in zsh and bash, and the console path (SPA app type, token expiration, self-registration off).
- Once paid tutorials exist (they must, before step 2): a Pro account opens them, and a test purchase (monthly) unlocks them. Refund it and cancel the subscription in the Stripe Dashboard afterwards.

## Checklist

- [ ] Lessons written and merged; course copy, `hours` and the hub card's counts updated (step 5)
- [ ] Site created with `create-course-site.mjs --apply`; `REACT_DIST_ID` in `deploy.sh`; CLAUDE.md Apps table filled in (step 1)
- [ ] Paid tutorials merged and deployed, then Stripe prices created; both `STRIPE_PRICE_REACT_COURSE_*` lines in `aws-backend/.env`, Tech Spanish's commented out unless it launches too (step 2)
- [ ] `npm ci` in `aws-backend/lambda/callables`; `cdk diff` shows only the changes step 2 explains; `cdk deploy` done
- [ ] Share image built; `./deploy.sh hub` (step 3)
- [ ] `./deploy.sh react` (step 4)
- [ ] Tutorial 4's Build step tried on a real account: CORS headers on the authorizer's 401 for an expired token (step 6)
- [ ] `live: true` in the hub's `courses.js` and in `courseSites.js`; the footer test updated; `llms.txt`; `./deploy.sh hub` and `./deploy.sh all` (step 5)
- [ ] Checks in step 6 pass, test purchase refunded

## Later (not needed to launch)

- **react.levelupstudyhub.com**, built the same way as the other new names (`docs/domain-switch.md`). Then: add `'react'` to `SITE_SUBDOMAINS` in every `src/config/auth.config.js` (identical in all 7 apps), switch `meta.json`, `courseSites.js`, the hub card and the share image to the new name, and give `deploy_react` its second distribution like `deploy_typescript`.
