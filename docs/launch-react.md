# Launch: React for AWS (react.)

The course site answers at **react.levelupstudyhub.com** (owner, 2026-12-12: every course site lives on levelupstudyhub.com; its distribution `E3RLGHI2LWIFFK` was made on 2026-12-13, step 1). Its first site, on the old name (`react.aws-study-flashcards-app.com`, CloudFront `E1K1K0IH4R6SRT`), was made on 2026-12-04 and stays until the domain switch redirects old hosts. The code is ready: the backend lists the site (under both names) and the plan `react-for-aws`, `./deploy.sh react` deploys it, and the hub and every course footer link to it as live (launch pull request #147, merged 2026-12-04). The lessons are complete: Start here, the short free Tutorial 1 (a first component) and the paid Tutorials 2 (the flashcard page as components), 3 (data from an API), 4 (forms, sign-in with Cognito and protected pages) and 5 (shipping it to AWS: routes, S3 and CloudFront, a deploy pipeline), every tutorial `docs/courses-roadmap.md` plans for React for AWS. The condition this doc set, "launch when the lessons are written and merged", is met once Tutorial 5 is merged: the steps below can start.

The steps below need your AWS and Stripe accounts, in order. Run everything from the repo root on your Mac, with the **default** AWS profile.

**What is public, and when:**

- **On the next `./deploy.sh hub` or course deploy** (no step needed): the hub card (with its tutorials and hours), the hub footer and every course site's "More courses" footer **link** to React for AWS, because #147 is merged. Those links go to `https://react.levelupstudyhub.com` (`NEW_NAME_SUBDOMAINS` in `auth.config.js`), whatever name the page is on. **So do step 1 first:** until the levelupstudyhub.com distribution exists, those links would lead nowhere, so `deploy.sh` refuses `hub`, every course site and those parts of `all` (games and tutorials still deploy) and prints the command of step 1 (`check_live_links`).
- **After step 1:** every `./deploy.sh all` publishes the course site at react.levelupstudyhub.com (and, while it exists, the old name): Start here, the free Tutorial 1, and the paid Tutorials 2 to 5 (locked until bought).
- **After step 2:** the course **can be bought** ($11/month or $69/year, renewing) from that site. Do step 2 only once the paid tutorials are deployed (step 4 can come first): before that, a buyer would pay for a subscription with no paid content. The unlock card now uses the default line, "All 5 tutorials, including “The flashcard page, as components”, “Data from an API”, “Forms, sign-in and protected pages”, “Ship it to AWS”" (the course's override that promised "the next tutorials as each one is published" is gone, since every planned tutorial is published).

## Decisions already made in the code

| What | Value | Why |
|---|---|---|
| Course folder and build name | `react` (`COURSE=react`, `npm run dev:react`, `./deploy.sh react`) | The short name, like `typescript` |
| Plan and cert id | `react-for-aws` | Same `<x>-for-aws` naming as the other four coding courses (the id in `certs`, Stripe metadata and `/v1/progress/<id>`) |
| Stripe env names | `STRIPE_PRICE_REACT_COURSE_MONTHLY`, `STRIPE_PRICE_REACT_COURSE_YEARLY` | `REACT_COURSE`, like `TYPESCRIPT_COURSE` |
| Address | `react.levelupstudyhub.com` (in `NEW_NAME_SUBDOMAINS`; bucket `react.aws-study-flashcards-app.com`) | Owner, 2026-12-12: every course site on levelupstudyhub.com. The old-name distribution stays until the domain switch |
| Price | $11/month or $69/year, renews automatically, included in Pro | Same as every course; display prices come from each app's prices file |

## 1. Create the site on levelupstudyhub.com (S3, CloudFront, DNS)

The old-name site exists (2026-12-04): CloudFront `E1K1K0IH4R6SRT` in `REACT_DIST_ID` in `deploy.sh`, on the bucket `react.aws-study-flashcards-app.com`. What is left is its **levelupstudyhub.com twin** on the same bucket. `scripts/create-course-site.mjs` copies the live `typescript.levelupstudyhub.com` distribution (certificate, cache policy, error pages) and its Route 53 records under `react.levelupstudyhub.com` only, reuses the existing bucket (its policy only gains the new distribution), and leaves the old-name distribution alone. Without `--apply` it only prints the plan.

```bash
node scripts/create-course-site.mjs --from typescript --to react
```

Read the plan. The one certificate for `levelupstudyhub.com` and `*.levelupstudyhub.com` covers the name; if it ever stops at **"No issued certificate covers…"**, it prints the `aws acm request-certificate` command. When the plan looks right:

```bash
node scripts/create-course-site.mjs --from typescript --to react --apply
```

It prints the new CloudFront id and says where it goes. Put it in `deploy.sh`:

```
REACT_NEW_DIST_ID="E…"
```

Until you do, `deploy.sh` looks the twin up by its name; while there is none, `./deploy.sh react` deploys to the old-name distribution alone, prints the old address and says how to make the twin. Once it exists, every deploy clears both distributions. A new distribution takes a few minutes to reach "Deployed". Also fill in the React row of the CLAUDE.md Apps table (the twin's id next to the old one).

If it reports **"No Route 53 record to copy"**, the levelupstudyhub.com zone lives somewhere else (not known yet). Point `react.levelupstudyhub.com` at the CloudFront domain it prints, there.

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
   - the HTTP API's CORS origins and the Cognito app client's callback and logout URLs: `https://react.aws-study-flashcards-app.com` and `https://react.levelupstudyhub.com` added (callbacks also with `/next/`, like every site; the backend lists every site under both names). If the backend was already deployed with React's two names, nothing for react. shows up here.

   No table, user pool or bucket should be replaced or removed. If anything shows up that neither this list nor an undeployed change above explains, stop and ask.
4. Deploy the backend:
   ```bash
   (cd aws-backend && npx cdk deploy)
   ```

Until this step, the site works and the free tutorials open, but the unlock button says purchases open soon. If you deploy the backend for another reason before React's prices exist, `cdk deploy` warns that `aws-backend/.env` has no price for `STRIPE_PRICE_REACT_COURSE_*`. That warning is expected: React simply stays "not available".

## 3. The link preview image

`index.html` uses `https://levelupstudyhub.com/og/%COURSE_ID%.png?v=7` (here `og/react.png`), which the hub serves. **Done 2026-12-19:** every share picture (the hub's and the thirteen in `og/`) was redrawn with Chromium in a cloud session and prints the levelupstudyhub.com address; the `og:image` tags moved to `?v=7` (games and courses) and `?v=8` (the hub's picture). What is left: deploy the hub. The commands, for a later redraw:

```bash
(cd aws-study-homepage && node scripts/build-share-images.mjs --site=react)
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

The course copy already matches the finished course (outcomes, FAQ, `pricingLede`, no `labels` override, `hours: 16` in `meta.json`). **Every code change of this step is merged:** the launch pull request #147 ("React for AWS: launch switch", 2026-12-04) made these changes. What is left is the deploys below, after steps 1 to 4 (the levelupstudyhub.com site answers and the course is deployed): from the next `./deploy.sh hub` on, the hub and every course footer link to react.levelupstudyhub.com.

- `aws-study-homepage/src/data/courses.js`: `OTHER_COURSES` → React for AWS → `live: true`, plus `tutorials: 5` and `hours: 16` at launch, now `tutorials: 6` and `hours: 20` since Tutorial 6 (`fix-the-pdf-copy`) (the numbered tutorials and the course's `meta.json` hours, as the other courses count them). `live` lists it in the hub footer, the search-engine tags and the crawler copy (`vite.config.js`); `tutorials` and `hours` give "N tutorials · about H hours" on the card and in the crawler copy (`courseSize()`; with either missing, both leave the line out). The search-engine tags use `hours` only.
- `aws-coding-courses/src/shared/courseSites.js`: React for AWS → `live: true` (the "More courses" footer on every course site).
- `aws-coding-courses/src/courses/courses.test.js`: the footer test expects React to be live.
- `aws-study-homepage/public/llms.txt`: it is listed with the other coding courses, on the new name like the others' (since 2026-12-12):
  ```
  - [React for AWS](https://react.levelupstudyhub.com/): the flashcard page as React components, data from an API with loading and error states, sign-in with Amazon Cognito and protected pages, then routes, hosting on Amazon S3 and CloudFront and a deploy pipeline with GitHub Actions, practised with React 19 in the browser.
  ```

```bash
./deploy.sh hub
```

```bash
./deploy.sh all
```

## 6. Check it

```bash
curl -sI https://react.levelupstudyhub.com | head -1
```

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://react.levelupstudyhub.com/first-component
```

```bash
curl -s https://react.levelupstudyhub.com/first-component | grep -o 'assets/index-[^"]*\.js'
```

```bash
ls aws-coding-courses/dist/react/assets | grep react-19
```

- The site answers `200` on react.levelupstudyhub.com.
- A tutorial's address (`/first-component` for Tutorial 1, `/flashcard-components` for Tutorial 2, `/data-from-api` for Tutorial 3, `/forms-and-sign-in` for Tutorial 4, `/ship-it` for Tutorial 5) answers `200` (not `404`), and its page names the same bundle as `aws-coding-courses/dist/react/assets/`.
- The React runtime file listed by the last command answers `200` at `https://react.levelupstudyhub.com/assets/<that file name>`.
- In a browser: Tutorial 1's practice step runs (the preview shows the page, and the answer passes), and signing in keeps you signed in on the other study sites.
- Tutorial 4's Build step, once on a real account (the lesson's claims there were read in the docs, not seen): an HTTP API's JWT authorizer refusing an **expired** token, for a request with an `Origin` header, answers 401 **with** `access-control-allow-origin` (the API Gateway CORS page only says the headers are added "to the response from an integration"). If the header is missing, the page's refresh-on-401 can't run in a browser: rewrite the lesson to refresh before `exp` as the main path (the checks already accept that style) and keep the 401 as the fallback. Also run the step's other boxes as written: `create-user-pool` with `AllowAdminCreateUserOnly=true`, `read -rs PW` in zsh and bash, and the console path (SPA app type, token expiration, self-registration off).
- Tutorial 5's router steps in a real browser (Chrome, Firefox and Safari): the preview's pretend address bar (above the preview, with ← and →) follows the links, Back and Forward work, and a plain `<a href>` is noted in the console instead of loading the course site into the preview. The engine's tests run it in jsdom only.
- Tutorial 5's Build step, once on a real account (its claims were read in the docs, not seen): `list-distributions` finds the distribution by its origin (`starts_with(Origins.Items[0].DomainName, '<bucket>.')`), `describe-function --query ETag` and `test-function --event-object fileb://cloudfront/test-event.json` work as written, `curl -sI` shows `403` for a made-up file and `200` + `text/html` for `/decks/storage`, `node scripts/main.js` deploys with the SDK's default credentials and Region, and the workflow's first push deploys with the OIDC role.
- Once paid tutorials exist (they must, before step 2): a Pro account opens them, and a test purchase (monthly) unlocks them. Refund it and cancel the subscription in the Stripe Dashboard afterwards.

## Checklist

- [x] Lessons written and merged (Tutorial 5 merged 2026-12-04, #146); course copy and `hours` updated
- [x] Launch pull request (hub card's counts `tutorials: 5` and `hours: 16`, `live: true` in the hub's `courses.js` and in `courseSites.js`, the footer test, `llms.txt`) merged (#147, 2026-12-04; step 5)
- [x] Old-name site created with `create-course-site.mjs --apply`; `REACT_DIST_ID` in `deploy.sh` (`E1K1K0IH4R6SRT`); CLAUDE.md Apps table filled in (2026-12-04)
- [x] levelupstudyhub.com twin created (`create-course-site.mjs --from typescript --to react --apply`); `REACT_NEW_DIST_ID` in `deploy.sh` (`E3RLGHI2LWIFFK`); CLAUDE.md Apps row (step 1) (2026-12-13)
- [x] `llms.txt` line on the new address (2026-12-12, with the owner's new-name decision)
- [ ] Paid tutorials merged and deployed, then Stripe prices created; both `STRIPE_PRICE_REACT_COURSE_*` lines in `aws-backend/.env` with no `#`; Tech Spanish's, Understanding GIS's, Data Analytics Basics' and Tech Basics' commented out unless they launch too (step 2)
- [ ] `npm ci` in `aws-backend/lambda/callables`; `cdk diff` shows only the changes step 2 explains; `cdk deploy` done
- [x] Share image built and committed (2026-12-05)
- [x] Share image redrawn with `react.levelupstudyhub.com` and committed (2026-12-19)
- [ ] `./deploy.sh hub`, so the redrawn picture is online (step 3)
- [ ] `./deploy.sh react` (step 4)
- [ ] Tutorial 4's Build step tried on a real account: CORS headers on the authorizer's 401 for an expired token (step 6)
- [ ] Tutorial 5's router steps tried in real browsers, and its Build step on a real account (step 6)
- [ ] `./deploy.sh hub` and `./deploy.sh all` after step 1 (step 5)
- [ ] Checks in step 6 pass, test purchase refunded
