# Launch: Data Analytics Basics (analytics.)

The first course of the Data Analytics track (`docs/courses-roadmap.md`, "Skills-for-work catalog", "First course to build now: Data Analytics Basics"). Its site will answer at **analytics.aws-study-flashcards-app.com**. The name is the plan's proposal: rename it before step 1 if you want another one (see "Renaming the site" below).

**What the code already has:**

- the course folder (`aws-coding-courses/src/courses/data-analytics-basics/`), with its own Start here and the free Tutorial 1 (added in the pull requests after the one that wrote this runbook);
- the engine pieces it needs: the `spot` and `answer` step kinds and `svgChart()`;
- `./deploy.sh analytics`, which deploys once the site exists (it refuses, with the command that creates the site, until then);
- the site's addresses in the backend's sign-in and checkout-return lists, under both names, and the course id in the progress API (`CERT_IDS`).

The hub shows the course as "coming soon" (`aws-study-homepage/src/data/catalog.js`, `NEW_COURSES`), with no price, date or link. Every course footer shows it as "coming soon" too.

**What the code doesn't have yet: the course can't be sold.** Stripe's Customer Portal lets customers switch plans (monthly ↔ yearly) among at most 10 products per portal configuration, and the Study Hub sells 10 today. That is the same block as Understanding GIS (`docs/launch-understanding-gis.md`, step 2). The plan's answer is to split the switch portal into groups of 10 or fewer, once, for every new course. Until that lands, the course is **not** in any product list (`PRODUCTS`, `ALL_PRODUCTS`, `PRODUCT_ENV`, `PRICE_PRODUCTS`, the setup script, `access-codes.mjs`), and its unlock card says purchases open soon.

Run every step from the repo root on your Mac, with the **default** AWS profile.

## Decisions already made in the code

| What | Value | Why |
|---|---|---|
| Course folder and build name | `data-analytics-basics` (`COURSE=data-analytics-basics`, `npm run dev:data-analytics-basics`, `./deploy.sh analytics`) | The course's own name. `analytics` is the site's subdomain. |
| Plan and cert id | `data-analytics-basics` | Plain id, no `-for-aws`: the course has no AWS in it (roadmap, "How it is sold") |
| Address | `analytics.aws-study-flashcards-app.com`, old name only for now | Same as Understanding GIS. The plan prefers new sites on levelupstudyhub.com from day one; that needs `create-course-site.mjs` to learn the new name first (roadmap, "Site names"). |
| Stripe env names (step 3) | `STRIPE_PRICE_DATA_ANALYTICS_BASICS_COURSE_MONTHLY` / `_YEARLY` | Like `REACT_COURSE` and `UNDERSTANDING_GIS_COURSE` |
| Price | $11/month or $69/year, renews automatically, included in Pro | Same as every course (owner, 2026-12-08) |
| Practice AI answers | Written in advance, never a live model | Free, private and testable (roadmap, "The courses, briefly") |

## Renaming the site

If you pick another subdomain (say `data.` or `sheets.`), ask Claude to rename it before step 1. The name is written in: `deploy.sh` (`ANALYTICS_DIST_ID`, `analytics_dist_id`, `deploy_analytics`), `scripts/deploy.test.mjs`, the course's `meta.json`, `aws-coding-courses/src/shared/courseSites.js`, `aws-coding-courses/src/config/auth.config.test.js`, `ALLOWED_ORIGINS` in `aws-backend/lambda/callables/index.js` and `SITE_ORIGINS` in `aws-backend/lib/study-hub-stack.ts` (both names in each), and this runbook. The plan keeps `data.` free for a possible multi-course data site later.

## 1. Create the site (S3, CloudFront, DNS)

Plan first; `--apply` creates:

```bash
node scripts/create-course-site.mjs --from typescript --to analytics
node scripts/create-course-site.mjs --from typescript --to analytics --apply
```

It prints the new CloudFront id. Then ask Claude for three code changes:

1. Put the id in `ANALYTICS_DIST_ID` in `deploy.sh`.
2. Add `analytics` to `all` the way `react` is.
3. Add an `analytics` row to `SITES` in `scripts/deploy.test.mjs`.

## 2. Deploy the backend's site lists

The site's addresses are already in the code. They reach AWS with the next backend deploy:

```bash
cd aws-backend && npx cdk deploy
```

Until then, sign-in from the new site is refused by the API's CORS rules (the page loads, but progress doesn't save).

## 3. Make the course sellable (after the portal split)

This waits for the Stripe portal split (roadmap, "How it is sold", and `docs/launch-understanding-gis.md` step 2). Once that has merged, ask Claude for a pull request that adds `data-analytics-basics` everywhere a product is listed: `PRODUCTS` (`callables/coverage.js`), `PRODUCT_ENV` (`callables/index.js`), `ALL_PRODUCTS` (pre-token Lambda), `PRICE_PRODUCTS` (`study-hub-stack.ts`), the setup script's `PRODUCTS`, and `COURSES` in `scripts/access-codes.mjs`. Then, as for React:

```bash
node scripts/stripe-subscription-setup.mjs
node scripts/stripe-subscription-setup.mjs --apply --write-env
cd aws-backend && npx cdk deploy
```

## 4. Share image

Add a `data-analytics-basics` entry to `aws-study-homepage/scripts/build-share-images.mjs`, run it, and deploy the hub.

## 5. Deploy

```bash
./deploy.sh analytics
```

Check the bundle hash changed (`curl` the page). Open Start here, download each sample CSV and open it in a spreadsheet, then do every step of Tutorial 1. You can do this before step 3: until then, the unlock card says purchases open soon.

## 6. Go live

Ask Claude for the launch pull request. It:

- sets `live: true` in `aws-coding-courses/src/shared/courseSites.js`;
- moves the course from `NEW_COURSES` (`aws-study-homepage/src/data/catalog.js`) to `OTHER_COURSES` in `aws-study-homepage/src/data/courses.js`, with its plan, url, counts and `live`;
- updates the hub's first hero slide if this is the first live skills-for-work course (`catalog.test.js` checks its subtitle).

Deploy the hub and every course after it merges.

## Not checked yet

- The practice steps were tried in Chromium and jsdom only. Firefox, Safari and phones are untried.
- The Build it steps describe Excel and Google Sheets menus as read on the day each tutorial was written. They were not run in a real copy of Excel.
