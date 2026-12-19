# Launch: Data Analytics Basics (analytics.)

The first course of the Data Analytics track (`docs/courses-roadmap.md`, "Skills-for-work catalog", "First course to build now: Data Analytics Basics"). Its address is **analytics.levelupstudyhub.com** (name kept by the owner on 2026-12-10; owner, 2026-12-12: every course site lives on levelupstudyhub.com). Its first site, on the old name (`analytics.aws-study-flashcards-app.com`), was created on 2026-12-10 and stays until the domain switch redirects old hosts; the levelupstudyhub.com twin (step 1, `E1HZ9FC4SPUMJO`) was made on 2026-12-15.

**What the code already has:**

- the course folder (`aws-coding-courses/src/courses/data-analytics-basics/`): its own Start here and all seven tutorials (Start here and Tutorial 1 free), with development-sector examples on made-up data (#188);
- the engine pieces it needs: the `spot` and `answer` step kinds and `svgChart()`;
- `./deploy.sh analytics` and `./deploy.sh all`, which deploy to the old-name CloudFront `E1GE02L9RAWHFW` (`ANALYTICS_DIST_ID`) and the levelupstudyhub.com twin `E1HZ9FC4SPUMJO` (`ANALYTICS_NEW_DIST_ID`), printing the new address;
- `analytics` in `NEW_NAME_SUBDOMAINS` (`auth.config.js`): every link to the course goes to analytics.levelupstudyhub.com;
- the site's addresses in the backend's sign-in and checkout-return lists, under both names, and the course id in the progress API (`CERT_IDS`);
- the plan `data-analytics-basics` in every product list (`PRODUCTS`, `ALL_PRODUCTS`, `PRODUCT_ENV`, `PRICE_PRODUCTS`, the setup script, `access-codes.mjs`): the 12th product, in the second interval-switch group with Understanding GIS (and Tech Basics, the 13th);
- its share-image entry in `aws-study-homepage/scripts/build-share-images.mjs`.

The hub shows the course as "coming soon" (`aws-study-homepage/src/data/catalog.js`, `NEW_COURSES`), with no price, date or link. Every course footer shows it as "coming soon" too.

**What is left is yours** (the levelupstudyhub.com twin, step 1, is done since 2026-12-15): the hub deploy that puts the share image online (step 4; the picture is drawn), the Stripe prices and the backend deploy (steps 2 and 3), a first deploy (step 5), then the go-live pull request (step 6). Until the prices are in `aws-backend/.env` and the backend is redeployed, the unlock card says purchases open soon.

Run every step from the repo root on your Mac, with the **default** AWS profile.

## Decisions already made in the code

| What | Value | Why |
|---|---|---|
| Course folder and build name | `data-analytics-basics` (`COURSE=data-analytics-basics`, `npm run dev:data-analytics-basics`, `./deploy.sh analytics`) | The course's own name. `analytics` is the site's subdomain. |
| Plan and cert id | `data-analytics-basics` | Plain id, no `-for-aws`: the course has no AWS in it (roadmap, "How it is sold") |
| Address | `analytics.levelupstudyhub.com` (bucket `analytics.aws-study-flashcards-app.com`) | Owner, 2026-12-12: every course site on levelupstudyhub.com (roadmap, "Site names"). The old-name distribution stays until the domain switch |
| Stripe env names (step 3) | `STRIPE_PRICE_DATA_ANALYTICS_BASICS_COURSE_MONTHLY` / `_YEARLY` | Like `REACT_COURSE` and `UNDERSTANDING_GIS_COURSE` |
| Price | $11/month or $69/year, renews automatically, included in Pro | Same as every course (owner, 2026-12-08) |
| Practice AI answers | Written in advance, never a live model | Free, private and testable (roadmap, "The courses, briefly") |

## Renaming the site

Too late now: the site exists under `analytics.`. A rename would mean a new site (step 1 again), the name changed in `deploy.sh`, `scripts/deploy.test.mjs`, `scripts/create-course-site.mjs`, the course's `meta.json`, `courseSites.js`, `NEW_NAME_SUBDOMAINS` in all seven `auth.config.js` copies, `auth.config.test.js`, `ALLOWED_ORIGINS` and `SITE_ORIGINS`, and the old site taken down.

## 1. Create the site (S3, CloudFront, DNS)

- [x] **Old-name site** (2026-12-10): the owner ran `node scripts/create-course-site.mjs --from typescript --to analytics --apply`, as the script then worked. CloudFront id: `E1GE02L9RAWHFW` (`analytics.aws-study-flashcards-app.com`), now in `ANALYTICS_DIST_ID` in `deploy.sh`; `analytics` is in `./deploy.sh all` (skipped with a note if the id is ever blanked and no site is found), with its rows in `scripts/deploy.test.mjs`. That test also fails if the id is another site's: the script prints the TypeScript site's id as its source, and that one was nearly pasted here.
- [x] **The levelupstudyhub.com twin** (2026-12-15): `E1HZ9FC4SPUMJO` (`analytics.levelupstudyhub.com`), now in `ANALYTICS_NEW_DIST_ID` in `deploy.sh`, so every deploy clears both distributions with no lookup. How it was made, on the same bucket: the script copies the live `typescript.levelupstudyhub.com` distribution under `analytics.levelupstudyhub.com` only, reuses the bucket (its policy only gains the new distribution) and leaves the old one alone. The one certificate for `levelupstudyhub.com` and `*.levelupstudyhub.com` covers the name. Read the plan, then create:

  ```bash
  node scripts/create-course-site.mjs --from typescript --to analytics
  ```

  ```bash
  node scripts/create-course-site.mjs --from typescript --to analytics --apply
  ```

  Its id was written in `deploy.sh` as `ANALYTICS_NEW_DIST_ID` (the new id, not the TypeScript source it also prints) and in the CLAUDE.md Apps row; before that, `./deploy.sh analytics` deployed to the old-name distribution alone. Every deploy now clears both. If the script ever reports "No Route 53 record to copy", the levelupstudyhub.com zone lives somewhere else (not known yet): point `analytics.levelupstudyhub.com` at the CloudFront domain it prints, there.

## 2 and 3. Prices, then the backend (one `cdk deploy` for both)

The portal split has merged and the code now lists `data-analytics-basics` as a product, so the setup script makes its two prices and adds it to the second interval-switch configuration (with Understanding GIS).

Open a terminal at the repo root. The script needs the payment function's packages and the account's live secret key, kept in this one shell, never in a file:

```bash
(cd aws-backend/lambda/callables && npm ci)
```

```bash
read -rs "STRIPE_SECRET_KEY?Stripe live secret key: " && export STRIPE_SECRET_KEY && echo
```

Plan first, then apply:

```bash
node scripts/stripe-subscription-setup.mjs
```

```bash
node scripts/stripe-subscription-setup.mjs --apply --write-env
```

Check that `aws-backend/.env` now has `STRIPE_PRICE_DATA_ANALYTICS_BASICS_COURSE_MONTHLY` and `_YEARLY`, with no `#` in front. If they start with `#` (an earlier launch held them back, as the React and Tech Spanish runbooks say), delete the `# ` at the start of both (the hash and the space after it, so each line starts with `STRIPE_PRICE_`): the script keeps a commented line commented. The end of the script's output says which courses the next `cdk deploy` sells and which are held back.

The script writes every product's lines, so it may also add lines for courses that must not sell yet. Put `#` in front of each pair whose course isn't launching now, or the `cdk deploy` below opens its checkout:

- `STRIPE_PRICE_UNDERSTANDING_GIS_COURSE_*`: until the course is deployed to maps. (`docs/launch-understanding-gis.md` step 4).
- `STRIPE_PRICE_TECH_SPANISH_COURSE_*`: until Tech Spanish launches (`docs/launch-tech-spanish.md`).
- `STRIPE_PRICE_REACT_COURSE_*`: only if React's paid tutorials aren't deployed yet (`docs/launch-react.md` step 2).
- `STRIPE_PRICE_TECH_BASICS_COURSE_*`: until the course is deployed to tech. (`docs/launch-tech-basics.md` step 4).

A line with `#` in front stays that way on later runs of the script (it only updates the value), so a held-back course never opens by itself. Each of those courses' runbooks says to remove its `#` on its launch day.

Then run `cdk diff`, ask Claude to read it, and deploy. Each command runs from the repo root (the brackets keep your terminal there):

```bash
(cd aws-backend && npx cdk diff)
```

```bash
(cd aws-backend && npx cdk deploy)
```

The deploy also carries the site's addresses to the API's CORS rules. Until it runs, sign-in from the new site is refused (the page loads, but progress doesn't save).

## 4. Share image

The entry is in `aws-study-homepage/scripts/build-share-images.mjs` (it prints `analytics.levelupstudyhub.com`). **Done 2026-12-19:** every share picture (the hub's and the thirteen in `og/`) was redrawn with Chromium in a cloud session and prints the levelupstudyhub.com address; the `og:image` tags moved to `?v=7` (games and courses) and `?v=8` (the hub's picture). What is left: deploy the hub. The commands, for a later redraw:

```bash
(cd aws-study-homepage && node scripts/build-share-images.mjs --site=data-analytics-basics)
```

After a redraw, commit `aws-study-homepage/public/og/data-analytics-basics.png`, then, from the repo root:

```bash
./deploy.sh hub
```

## 5. Deploy

```bash
./deploy.sh analytics
```

Check the bundle hash changed (`curl` the page). Open Start here, download each sample CSV and open it in a spreadsheet, then do every step of Tutorial 1. You can do this before steps 2 and 3: until then, the unlock card says purchases open soon and progress doesn't save.

## 6. Go live

Ask Claude for the launch pull request. It:

- sets `live: true` in `aws-coding-courses/src/shared/courseSites.js`;
- moves the course from `NEW_COURSES` (`aws-study-homepage/src/data/catalog.js`) to `OTHER_COURSES` in `aws-study-homepage/src/data/courses.js`, with its plan, url, counts and `live`;
- updates the hub's first hero slide (`every-job` in `heroSlides.js`) if this is the first live skills-for-work course (`catalog.test.js` checks its subtitle); the Courses section's "Answers from your data" row then links to the course.

Deploy the hub and every course after it merges.

## Not checked yet

- The practice steps were tried in Chromium and jsdom only. Firefox, Safari and phones are untried.
- The Build it steps describe Excel and Google Sheets menus as read on the day each tutorial was written. They were not run in a real copy of Excel.
