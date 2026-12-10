# Launch: React for AWS (react.)

The course site will answer at **react.aws-study-flashcards-app.com**. The code is ready for it: the backend lists the site (under both names) and the plan `react-for-aws`, `./deploy.sh react` deploys it once the site exists, and the hub and every course footer show it as "coming soon". The lessons are complete: Start here, the short free Tutorial 1 (a first component) and the paid Tutorials 2 (the flashcard page as components), 3 (data from an API), 4 (forms, sign-in with Cognito and protected pages) and 5 (shipping it to AWS: routes, S3 and CloudFront, a deploy pipeline), every tutorial `docs/courses-roadmap.md` plans for React for AWS. The condition this doc set, "launch when the lessons are written and merged", is met once Tutorial 5 is merged: the steps below can start.

The steps below need your AWS and Stripe accounts, in order. Run everything from the repo root on your Mac, with the **default** AWS profile.

**What is public, and when:**

- **Already, on the next routine deploy** (no step needed): the hub shows React for AWS as a "coming soon" card (no link, no tutorial count), the hub footer and every course site's "More courses" footer list it as coming soon, and the Pro card counts it ("All 7 coding courses included"). This is how Tech Spanish was shown before its launch. If you'd rather not show it yet, say so before the next `./deploy.sh hub` or course deploy.
- **After step 1:** every `./deploy.sh all` publishes the course site at react.aws-study-flashcards-app.com: Start here, the free Tutorial 1, and the paid Tutorials 2 to 5 (locked until bought). Nothing links to it until step 5, but anyone with the address can open it. Step 1 can be done before the lessons are finished.
- **After step 2:** the course **can be bought** ($11/month or $69/year, renewing) from that site. Do step 2 only once the paid tutorials are deployed (step 4 can come first): before that, a buyer would pay for a subscription with no paid content. The unlock card now uses the default line, "All 5 tutorials, including “The flashcard page, as components”, “Data from an API”, “Forms, sign-in and protected pages”, “Ship it to AWS”" (the course's override that promised "the next tutorials as each one is published" is gone, since every planned tutorial is published).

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

Open a terminal at the repo root. The setup script and the stack need the payment function's packages, and the script needs the account's live secret key, kept in this one shell, never in a file:

```bash
(cd aws-backend/lambda/callables && npm ci)
```

```bash
read -rs "STRIPE_SECRET_KEY?Stripe live secret key: " && export STRIPE_SECRET_KEY && echo
```

1. Plan the prices. Every live product should say `ok`; React for AWS is new (a product and two prices, $11/month and $69/year). The script always works on every product: **if Tech Spanish's prices were never created** ([launch-tech-spanish.md](launch-tech-spanish.md) step 2 still open), its product and two prices show up as new too, and `--write-env` writes its `STRIPE_PRICE_TECH_SPANISH_COURSE_*` lines. That's expected; but if Tech Spanish isn't launching now, put a `#` in front of those two lines in `aws-backend/.env` after `--write-env` (sub-step 2), or the `cdk deploy` below opens its checkout too. Remove the `#` on Tech Spanish's launch day. The same goes for `STRIPE_PRICE_UNDERSTANDING_GIS_COURSE_*` (unless the course is deployed to maps.: [launch-understanding-gis.md](launch-understanding-gis.md) step 4) `STRIPE_PRICE_DATA_ANALYTICS_BASICS_COURSE_*` (unless the analytics. site is deployed: [launch-data-analytics-basics.md](launch-data-analytics-basics.md)) and `STRIPE_PRICE_TECH_BASICS_COURSE_*` (unless the tech. site is deployed: [launch-tech-basics.md](launch-tech-basics.md) step 4). A line with `#` in front stays commented on later runs: the script only updates its value.
   ```bash
   node scripts/stripe-subscription-setup.mjs
   ```
   then, when the plan looks right:
   ```bash
   node scripts/stripe-subscription-setup.mjs --apply --write-env
   ```
2. Check `aws-backend/.env` has both lines, with no `#` in front. If they start with `#` (an earlier launch held React back, as the Tech Spanish and Data Analytics runbooks say), delete the `# ` at the start of both (the hash and the space after it, so each line starts with `STRIPE_PRICE_`): the script keeps a commented line commented. Also check that the lines of every course not launching now start with `#`. The end of the script's output lists which courses the next `cdk deploy` sells and which are held back:
   ```
   STRIPE_PRICE_REACT_COURSE_MONTHLY=price_...
   STRIPE_PRICE_REACT_COURSE_YEARLY=price_...
   ```
3. Look at the backend change before deploying it:
   ```bash
   (cd aws-backend && npx cdk diff)
   ```
   `cdk diff` compares with what is deployed now, so it also shows every backend change merged since your last `cdk deploy`. In particular, if `cdk deploy` hasn't run since [domain-switch.md](domain-switch.md) step 3, the levelupstudyhub.com origins and callback URLs of every site appear too, and, for each of Tech Spanish, Understanding GIS and Data Analytics Basics whose price lines are not commented out, its two `STRIPE_PRICE_*_COURSE_*` variables (they should be commented out unless that course launches too). Check those against their own docs. For React, the diff should show:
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

The course copy already matches the finished course (outcomes, FAQ, `pricingLede`, no `labels` override, `hours: 16` in `meta.json`). **Every code change of this step is in the launch pull request** ("React for AWS: launch switch"): the hub card's counts and `live: true`, the course footers' `live: true`, the footer test and `llms.txt`. Merge it only after steps 1 to 4 (the site answers and the course is deployed): from the next `./deploy.sh hub` on, the hub and every course footer link to react., and before step 1 that link would lead nowhere.

Then switch the course from "coming soon" to a link, and deploy the hub and the course sites:

- `aws-study-homepage/src/data/courses.js`: `OTHER_COURSES` → React for AWS → `live: true`, plus `tutorials: 5` and `hours: 16` (the numbered tutorials and the course's `meta.json` hours, as the other courses count them). `live` lists it in the hub footer, the search-engine tags and the crawler copy (`vite.config.js`); `tutorials` and `hours` give "N tutorials · about H hours" on the card and in the crawler copy (`courseSize()`; with either missing, both leave the line out). The search-engine tags use `hours` only.
- `aws-coding-courses/src/shared/courseSites.js`: React for AWS → `live: true` (the "More courses" footer on every course site).
- `aws-coding-courses/src/courses/courses.test.js`: the footer test expects React to be coming soon; change it with the flag.
- `aws-study-homepage/public/llms.txt`: list it with the other coding courses (it is one: a practice editor, a free first tutorial, the same price). The launch pull request adds this line under "Coding courses":
  ```
  - [React for AWS](https://react.aws-study-flashcards-app.com/): the flashcard page as React components, data from an API with loading and error states, sign-in with Amazon Cognito and protected pages, then routes, hosting on Amazon S3 and CloudFront and a deploy pipeline with GitHub Actions, practised with React 19 in the browser.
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
- A tutorial's address (`/first-component` for Tutorial 1, `/flashcard-components` for Tutorial 2, `/data-from-api` for Tutorial 3, `/forms-and-sign-in` for Tutorial 4, `/ship-it` for Tutorial 5) answers `200` (not `404`), and its page names the same bundle as `aws-coding-courses/dist/react/assets/`.
- The React runtime file listed by the last command answers `200` at `https://react.aws-study-flashcards-app.com/assets/<that file name>`.
- In a browser: Tutorial 1's practice step runs (the preview shows the page, and the answer passes), and signing in keeps you signed in on the other study sites.
- Tutorial 4's Build step, once on a real account (the lesson's claims there were read in the docs, not seen): an HTTP API's JWT authorizer refusing an **expired** token, for a request with an `Origin` header, answers 401 **with** `access-control-allow-origin` (the API Gateway CORS page only says the headers are added "to the response from an integration"). If the header is missing, the page's refresh-on-401 can't run in a browser: rewrite the lesson to refresh before `exp` as the main path (the checks already accept that style) and keep the 401 as the fallback. Also run the step's other boxes as written: `create-user-pool` with `AllowAdminCreateUserOnly=true`, `read -rs PW` in zsh and bash, and the console path (SPA app type, token expiration, self-registration off).
- Tutorial 5's router steps in a real browser (Chrome, Firefox and Safari): the preview's pretend address bar (above the preview, with ← and →) follows the links, Back and Forward work, and a plain `<a href>` is noted in the console instead of loading the course site into the preview. The engine's tests run it in jsdom only.
- Tutorial 5's Build step, once on a real account (its claims were read in the docs, not seen): `list-distributions` finds the distribution by its origin (`starts_with(Origins.Items[0].DomainName, '<bucket>.')`), `describe-function --query ETag` and `test-function --event-object fileb://cloudfront/test-event.json` work as written, `curl -sI` shows `403` for a made-up file and `200` + `text/html` for `/decks/storage`, `node scripts/main.js` deploys with the SDK's default credentials and Region, and the workflow's first push deploys with the OIDC role.
- Once paid tutorials exist (they must, before step 2): a Pro account opens them, and a test purchase (monthly) unlocks them. Refund it and cancel the subscription in the Stripe Dashboard afterwards.

## Checklist

- [x] Lessons written and merged (Tutorial 5 merged 2026-12-04, #146); course copy and `hours` updated
- [x] Launch pull request (hub card's counts `tutorials: 5` and `hours: 16`, `live: true` in the hub's `courses.js` and in `courseSites.js`, the footer test, `llms.txt`) merged (#147; step 5)
- [x] Site created with `create-course-site.mjs --apply`; `REACT_DIST_ID` in `deploy.sh` (`E1K1K0IH4R6SRT`); CLAUDE.md Apps table filled in (step 1)
- [ ] Paid tutorials merged and deployed, then Stripe prices created; both `STRIPE_PRICE_REACT_COURSE_*` lines in `aws-backend/.env` with no `#`; Tech Spanish's, Understanding GIS's, Data Analytics Basics' and Tech Basics' commented out unless they launch too (step 2)
- [ ] `npm ci` in `aws-backend/lambda/callables`; `cdk diff` shows only the changes step 2 explains; `cdk deploy` done
- [ ] Share image built; `./deploy.sh hub` (step 3)
- [ ] `./deploy.sh react` (step 4)
- [ ] Tutorial 4's Build step tried on a real account: CORS headers on the authorizer's 401 for an expired token (step 6)
- [ ] Tutorial 5's router steps tried in real browsers, and its Build step on a real account (step 6)
- [ ] `./deploy.sh hub` and `./deploy.sh all` after that merge (step 5)
- [ ] Checks in step 6 pass, test purchase refunded

## Later (not needed to launch)

- **react.levelupstudyhub.com**, built the same way as the other new names (`docs/domain-switch.md`). Then: add `'react'` to `SITE_SUBDOMAINS` in every `src/config/auth.config.js` (identical in all 7 apps), switch `meta.json`, `courseSites.js`, the hub card and the share image to the new name, and give `deploy_react` its second distribution like `deploy_typescript`.
