# Launch: Understanding GIS (maps.)

The first course of the GIS track (`docs/courses-roadmap.md`, "GIS track"). Its address is **maps.levelupstudyhub.com** (owner, 2026-12-12: every course site lives on levelupstudyhub.com). Its first site, on the old name (`maps.aws-study-flashcards-app.com`, CloudFront `E3U7R8K1R56MNC`), was created on 2026-12-10 and stays until the domain switch redirects old hosts; the levelupstudyhub.com twin (step 1, `E2GSU2KX4GSLD6`) was made on 2026-12-15.

**What the code already has:**

- the course folder (`aws-coding-courses/src/courses/understanding-gis/`) with all six tutorials (Tutorial 1 free), finished 2026-12-09;
- the map practice runtime (`runtime: 'map'`);
- `./deploy.sh maps` (also part of `./deploy.sh all`);
- the site's addresses in the backend's sign-in and checkout-return lists, under both names, and the course id in the progress API;
- `maps` in `NEW_NAME_SUBDOMAINS` (`auth.config.js`): every link to the course goes to maps.levelupstudyhub.com.

Every course footer shows the course as "coming soon".

**Selling it:** Understanding GIS is the 11th product. Stripe's Customer Portal lets customers switch plans (monthly ↔ yearly) among **at most 10 products** per portal configuration. Stripe's docs say: "you can specify a maximum of 10 products for them to choose from in a single portal configuration" (docs.stripe.com/customer-management, Limitations, read 2026-12-08). The owner chose (2026-12-08) to split the switch portal: one configuration per group of up to 10 products, and checkout picks the one that lists the plan (`docs/stripe-setup.md`). The code for that and the course's product wiring are merged. What is left is step 2: run the setup script and deploy the backend.

Run every step from the repo root on your Mac, with the **default** AWS profile.

## Decisions already made in the code

| What | Value | Why |
|---|---|---|
| Course folder and build name | `understanding-gis` (`COURSE=understanding-gis`, `npm run dev:understanding-gis`, `./deploy.sh maps`) | The course's own name. `maps` is the site's subdomain. |
| Plan and cert id | `understanding-gis` | No `-for-aws`: the course has no AWS in it |
| Address | `maps.levelupstudyhub.com` (bucket `maps.aws-study-flashcards-app.com`) | Owner, 2026-12-12: every course site on levelupstudyhub.com. The old-name distribution stays until the domain switch |
| Stripe env names (step 2) | `STRIPE_PRICE_UNDERSTANDING_GIS_COURSE_MONTHLY` / `_YEARLY` | Like `REACT_COURSE` |
| Price | $11/month or $69/year, renews automatically, included in Pro | Same as every course (owner, 2026-12-08) |

## 1. Create the site (S3, CloudFront, DNS)

- [x] **Old-name site** (2026-12-10): `create-course-site.mjs --from typescript --to maps --apply`, as the script then worked, made the bucket, the distribution `E3U7R8K1R56MNC` (`maps.aws-study-flashcards-app.com`) and the DNS record. The id is in `MAPS_DIST_ID` in `deploy.sh`, and `maps` is part of `all`.
- [x] **The levelupstudyhub.com twin** (2026-12-15): `E2GSU2KX4GSLD6` (`maps.levelupstudyhub.com`), now in `MAPS_NEW_DIST_ID` in `deploy.sh`, so every deploy clears both distributions with no lookup. How it was made, on the same bucket: the script copies the live `typescript.levelupstudyhub.com` distribution under `maps.levelupstudyhub.com` only, reuses the bucket (its policy only gains the new distribution) and leaves the old one alone. The one certificate for `levelupstudyhub.com` and `*.levelupstudyhub.com` covers the name. Read the plan, then create:

  ```bash
  node scripts/create-course-site.mjs --from typescript --to maps
  ```

  ```bash
  node scripts/create-course-site.mjs --from typescript --to maps --apply
  ```

  Its id was written in `deploy.sh` as `MAPS_NEW_DIST_ID` and in the CLAUDE.md Apps row; before that, `./deploy.sh maps` deployed to the old-name distribution alone. Every deploy now clears both. If the script ever reports "No Route 53 record to copy", the levelupstudyhub.com zone lives somewhere else (not known yet): point `maps.levelupstudyhub.com` at the CloudFront domain it prints, there.

## 2. Prices, portal and backend (Stripe)

Do this only once step 4 has put the course online (a buyer must find what they paid for). The code is ready: the course is a product in every list, and the switch portal is split into groups of 10.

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

The plan should show:

- a new product "Understanding GIS" with its $11/month and $69/year prices;
- an update of the existing switch configuration, which becomes group 1 with 10 products;
- a new switch configuration for group 2, holding Understanding GIS, Data Analytics Basics (the 12th product) and Tech Basics for Everyone (the 13th);
- on a first run, other courses that have no prices yet (Tech Spanish, React, Data Analytics Basics, Tech Basics) as new products too.

If the script already ran for another course's launch (React, Tech Spanish, Data Analytics Basics), these exist already and the plan says `ok` for them: the Understanding GIS lines are then in `aws-backend/.env` with a `#` in front (put there so the course didn't sell before its site existed; the script keeps such a line commented and only updates its value). Delete the `# ` (the hash and the space after it) at the start of `STRIPE_PRICE_UNDERSTANDING_GIS_COURSE_MONTHLY` and `_YEARLY` before the backend deploy, so each line starts with `STRIPE_PRICE_`.

Either way, the script writes every product's lines. Put `#` in front of each pair whose course isn't launching now (or keep the `#` an earlier launch put there), or the deploy below opens its checkout:

- `STRIPE_PRICE_TECH_SPANISH_COURSE_*`: until Tech Spanish launches (`docs/launch-tech-spanish.md`).
- `STRIPE_PRICE_DATA_ANALYTICS_BASICS_COURSE_*`: until the analytics. site is deployed (`docs/launch-data-analytics-basics.md`).
- `STRIPE_PRICE_REACT_COURSE_*`: only if React's paid tutorials aren't deployed yet (`docs/launch-react.md` step 2).
- `STRIPE_PRICE_TECH_BASICS_COURSE_*`: until the course is deployed to tech. (`docs/launch-tech-basics.md` step 4).

The end of the script's output says which courses the next `cdk deploy` sells and which are held back. Then deploy the backend (the brackets keep your terminal at the repo root):

```bash
(cd aws-backend && npx cdk deploy)
```

## 3. Share image

`aws-study-homepage/public/og/understanding-gis.png`, from its entry in `aws-study-homepage/scripts/build-share-images.mjs` (green). **Done 2026-12-19:** every share picture (the hub's and the thirteen in `og/`) was redrawn with Chromium in a cloud session and prints the levelupstudyhub.com address; the `og:image` tags moved to `?v=7` (games and courses) and `?v=8` (the hub's picture). The command, for a later redraw:

```bash
(cd aws-study-homepage && node scripts/build-share-images.mjs --site=understanding-gis)
```

It goes online with the next `./deploy.sh hub`, before step 4, so the course's first shared link has its picture.

## 4. Deploy

```bash
./deploy.sh maps
```

Check the bundle hash changed (`curl` the page), open Tutorial 1, and do both map steps. Do this before step 2: until then, the unlock card says purchases open soon.

## 5. Go live

Ask Claude for the launch pull request. It does these things:

- sets `live: true` in `aws-coding-courses/src/shared/courseSites.js`;
- adds the course to `OTHER_COURSES` in `aws-study-homepage/src/data/courses.js` (plan, url, `tutorials: 6`, `hours` from `meta.json`, `live: true`): the Courses section's "Answers on a map" row (`GO_TO` in `catalog.js`) stays "coming soon" until then, because `goTo.js` reads only `COURSES`, `OTHER_COURSES` and the certifications, never `gis.js`;
- links the course from the hub's GIS page (`aws-study-homepage/src/data/gis.js`) and rewrites its FAQ (`GIS_FAQ`), whose first answer says no GIS course can be taken yet;
- updates the hub's `gis` hero slide (`heroSlides.js`, `soon: true`, "New track: GIS courses coming soon") to say the first course is live;
- switches on the gamepad's Map key, with stories "Built with skills from Understanding GIS".

Deploy the hub and every course after it merges.

## Not checked yet

- Practice maps were tried in Chromium and jsdom only. Firefox, Safari and phones are untried.
- The Build it step follows the QGIS 3.44 LTR manual, read 2026-12-08. It was not run on a real QGIS install.
