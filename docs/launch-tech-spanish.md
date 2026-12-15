# Launch: Tech Spanish ↔ Tech English (spanish.)

The course site's address is **spanish.levelupstudyhub.com** (owner, 2026-12-12: every course site lives on levelupstudyhub.com). Its first site, on the old name (`spanish.aws-study-flashcards-app.com`, CloudFront `ED5TOS0C03S4Z`), was made on 2026-11-26 and stays until the domain switch redirects old hosts; the levelupstudyhub.com twin (step 1) was made on 2026-12-15. The code is ready: the backend lists the site and its plan (under both names), `./deploy.sh spanish` deploys it, `spanish` is in `NEW_NAME_SUBDOMAINS` (every link to it goes to the new name), and the hub and the course footers already show it as "coming soon". These are the steps that need your AWS and Stripe accounts, in order.

Run everything from the repo root on your Mac, with the **default** AWS profile.

## 1. Create the site on levelupstudyhub.com (S3, CloudFront, DNS)

The old-name site exists (done 2026-11-26): CloudFront `ED5TOS0C03S4Z` in `SPANISH_DIST_ID` in `deploy.sh`, on the bucket `spanish.aws-study-flashcards-app.com`. Its **levelupstudyhub.com twin** on the same bucket is done too (2026-12-15): CloudFront `E3SCMI1YVMVE7Z` in `SPANISH_NEW_DIST_ID`, so every deploy clears both distributions with no lookup. How it was made: `scripts/create-course-site.mjs` copies the live `typescript.levelupstudyhub.com` distribution (certificate, cache policy, error pages) and its Route 53 records under `spanish.levelupstudyhub.com` only, reuses the existing bucket (its policy only gains the new distribution), and leaves the old-name distribution alone. Without `--apply` it only prints the plan.

```bash
node scripts/create-course-site.mjs --from typescript --to spanish
```

Read the plan. The one certificate for `levelupstudyhub.com` and `*.levelupstudyhub.com` covers the name; if it ever stops at **"No issued certificate covers…"**, it prints the `aws acm request-certificate` command. When the plan looks right:

```bash
node scripts/create-course-site.mjs --from typescript --to spanish --apply
```

It prints the new CloudFront id. Put it in `deploy.sh` (`SPANISH_NEW_DIST_ID="E…"`) and in the Tech Spanish row of the CLAUDE.md Apps table. Until you do, `deploy.sh` looks the twin up by its name; while there is none, `./deploy.sh spanish` deploys to the old-name distribution alone and says how to make the twin. Once it exists, every deploy clears both. A new distribution takes a few minutes to reach "Deployed".

If it reports **"No Route 53 record to copy"**, the levelupstudyhub.com zone lives somewhere else (not known yet). Point `spanish.levelupstudyhub.com` at the CloudFront domain it prints, there.

## 2. Sell it (Stripe + backend)

Like every course, it sells as a subscription: **$11/month or $69/year**, and Pro includes it.

Open a terminal at the repo root. The setup script and the stack need the payment function's packages, and the script needs the account's live secret key, kept in this one shell, never in a file:

```bash
(cd aws-backend/lambda/callables && npm ci)
```

```bash
read -rs "STRIPE_SECRET_KEY?Stripe live secret key: " && export STRIPE_SECRET_KEY && echo
```

1. The prices come from the setup script, not the Dashboard. If you already ran it for the subscription launch ([subscriptions-launch.md](subscriptions-launch.md), step 1), they exist and are in `aws-backend/.env`: skip to 2. Otherwise, plan them:
   ```bash
   node scripts/stripe-subscription-setup.mjs
   ```
   then, when the plan looks right:
   ```bash
   node scripts/stripe-subscription-setup.mjs --apply --write-env
   ```
2. Check `aws-backend/.env` has both lines, with no `#` in front. If they start with `#` (an earlier launch held Tech Spanish back, as the React and Data Analytics runbooks say), delete the `# ` at the start of both (the hash and the space after it, so each line starts with `STRIPE_PRICE_`): the script keeps a commented line commented. The end of the script's output lists which courses the next deploy sells and which are held back:
   ```
   STRIPE_PRICE_TECH_SPANISH_COURSE_MONTHLY=price_...
   STRIPE_PRICE_TECH_SPANISH_COURSE_YEARLY=price_...
   ```
   The script works on every product, so it also creates React for AWS's product and prices if they don't exist yet, and `--write-env` writes `STRIPE_PRICE_REACT_COURSE_MONTHLY` / `_YEARLY` too. Unless React is launching now ([launch-react.md](launch-react.md)), put a `#` in front of those two lines before the deploy below, or it opens React's checkout before its paid tutorials exist. Remove the `#` in React's step 2. The same goes for `STRIPE_PRICE_UNDERSTANDING_GIS_COURSE_*` (unless the course is deployed to maps.: [launch-understanding-gis.md](launch-understanding-gis.md) step 4) `STRIPE_PRICE_DATA_ANALYTICS_BASICS_COURSE_*` (unless the analytics. site is deployed: [launch-data-analytics-basics.md](launch-data-analytics-basics.md)) and `STRIPE_PRICE_TECH_BASICS_COURSE_*` (unless the tech. site is deployed: [launch-tech-basics.md](launch-tech-basics.md) step 4). A line with `#` in front stays commented on later runs: the script only updates its value.
3. Deploy the backend. If it hasn't run since these were merged, this also adds both spanish. names to sign-in (Cognito callback URLs), CORS and checkout's return addresses (the code lists both):
   ```bash
   (cd aws-backend && npx cdk deploy)
   ```

Until this step, the site works and the free modules open, but the unlock button says purchases open soon.

## 3. The link preview image

`index.html` uses `https://levelupstudyhub.com/og/%COURSE_ID%.png?v=6` (here `og/tech-spanish.png`), which the hub serves. The picture is committed (2026-12-08, `aws-study-homepage/public/og/tech-spanish.png`), but it prints the old address at the bottom. Its entry in `aws-study-homepage/scripts/build-share-images.mjs` now says `spanish.levelupstudyhub.com`: redraw it on the Mac (needs Google Chrome), commit the PNG, then deploy the hub:

```bash
(cd aws-study-homepage && node scripts/build-share-images.mjs --site=tech-spanish)
```

```bash
./deploy.sh hub
```

## 4. Deploy the course

```bash
./deploy.sh spanish
```

It runs the course tests, builds `COURSE=tech-spanish` and uploads it.

## 5. Show it

Switch the course from "coming soon" to a link, then deploy the hub and the course sites:

- `aws-study-homepage/src/data/courses.js`: `OTHER_COURSES` → Tech Spanish → `live: true` (hub card, hub footer, search-engine and crawler copy).
- `aws-coding-courses/src/shared/courseSites.js`: Tech Spanish → `live: true` (the "More courses" footer on every course site).
- `aws-coding-courses/src/courses/courses.test.js`: the footer test expects Tech Spanish to be coming soon (`spanish.live` false); change it with the flag.
- `aws-study-homepage/public/llms.txt`: remove its line under "Coming soon (no site or price yet)" (`- Languages: Tech Spanish ↔ Tech English.`), and add a section of its own after the coding courses list:
  ```
  ## Other courses

  - [Tech Spanish ↔ Tech English](https://spanish.levelupstudyhub.com/): software, DevOps and AWS vocabulary in Spanish and English, with the right register for documents, the team and slang. Start here and Module 1 are free; $11/month or $69/year, renews automatically, or included in Pro.
  ```

```bash
./deploy.sh hub
```

```bash
./deploy.sh all
```

## 6. Check it

```bash
curl -sI https://spanish.levelupstudyhub.com | head -1
```

```bash
curl -s -o /dev/null -w '%{http_code}\n' https://spanish.levelupstudyhub.com/git-everyday
```

```bash
curl -s https://spanish.levelupstudyhub.com/git-everyday | grep -o 'assets/index-[^"]*\.js'
```

- ✓ The site answers `200` on spanish.levelupstudyhub.com.
- ✓ A module's address (`/git-everyday`) answers `200` (not `404`), and its page names the same bundle as `aws-coding-courses/dist/tech-spanish/assets/`.
- ✓ In a browser: the ES | EN switch works, signing in keeps you signed in on the other study sites, a Pro account opens the paid modules, and a test purchase (monthly) unlocks them. Refund it and cancel the subscription in the Stripe Dashboard afterwards.

## Later (not needed to launch)

- **Verify the pending sources** (Fundéu, RAE, Microsoft) listed at the end of `content/tech-spanish/GLOSSARY.md`.
