# Launch: Tech Basics for Everyone (tech.)

The generic IT course of the **Start here** track (`docs/courses-roadmap.md`, "Skills-for-work catalog"). For any office worker who wants to understand the computer, network, files and cloud they work on. Its address is **tech.levelupstudyhub.com** (name confirmed by the owner on 2026-12-09; owner, 2026-12-12: every course site lives on levelupstudyhub.com). Its first site, on the old name (`tech.aws-study-flashcards-app.com`), was created on 2026-12-09 and stays until the domain switch redirects old hosts; the levelupstudyhub.com twin (step 1, `ETC946J3QD6VC`) was made on 2026-12-15.

**What the code already has:**

- the course folder (`aws-coding-courses/src/courses/tech-basics/`): its own Start here and all eight tutorials (Start here and Tutorial 1 free);
- the troubleshooting ticket step (`kind: 'scenario'`) and the `spot` check-the-AI step;
- `./deploy.sh tech` and `./deploy.sh all`, which deploy to the old-name CloudFront `E18BH31RFY2BTM` (`TECH_DIST_ID`) and the levelupstudyhub.com twin `ETC946J3QD6VC` (`TECH_NEW_DIST_ID`), printing the new address;
- `tech` in `NEW_NAME_SUBDOMAINS` (`auth.config.js`): every link to the course goes to tech.levelupstudyhub.com;
- the site's addresses in the backend's sign-in and checkout-return lists, under both names, and the course id in the progress API (`CERT_IDS`);
- the plan `tech-basics` in every product list (`PRODUCTS`, `ALL_PRODUCTS`, `PRODUCT_ENV`, `PRICE_PRODUCTS`, the setup script, `access-codes.mjs`): the 13th product, in the second interval-switch group with Understanding GIS and Data Analytics Basics;
- its share-image entry in `aws-study-homepage/scripts/build-share-images.mjs`.

Until the go-live pull request (step 5) merges, every course footer shows the course as "coming soon", and the hub's card stays in `NEW_COURSES` (coming soon, no price, no link).

**What is left is yours** (the levelupstudyhub.com twin, step 1, is done since 2026-12-15): the Stripe prices and the backend deploy (step 2), the hub deploy that puts the share image online (step 3; the picture is drawn), a first deploy (step 4), then the go-live pull request (step 5). Until the prices are in `aws-backend/.env` and the backend is redeployed, the unlock card says purchases open soon.

**Launching several courses at once** (React, Data Analytics Basics, Understanding GIS, Tech Spanish, Tech Basics): make each one's levelupstudyhub.com twin first (step 1 of each runbook; all five are done and written as `<X>_NEW_DIST_ID`, React 2026-12-13, the other four 2026-12-15), deploy every course site (`./deploy.sh all`, step 4), then run step 2 once with no line held back. One setup run and one `cdk deploy` switch every course on.

Run every step from the repo root on your Mac, with the **default** AWS profile.

## Decisions already made in the code

| What | Value | Why |
|---|---|---|
| Course folder and build name | `tech-basics` (`COURSE=tech-basics`, `npm run dev:tech-basics`, `./deploy.sh tech`) | The course's own name. `tech` is the site's subdomain. |
| Plan and cert id | `tech-basics` | Plain ids for the skills-for-work catalog, no `-for-aws` |
| Address | `tech.levelupstudyhub.com` (bucket `tech.aws-study-flashcards-app.com`) | `tech.` confirmed by the owner, 2026-12-09; the new name, 2026-12-12 |
| Stripe env names (step 2) | `STRIPE_PRICE_TECH_BASICS_COURSE_MONTHLY` / `_YEARLY` | Like `REACT_COURSE` |
| Price | $11/month or $69/year, renews automatically, included in Pro | Same as every course (owner, 2026-12-08) |

## 0. The name (done)

`tech.` was confirmed by the owner on 2026-12-09. Nothing to do: go to step 1.

## 1. Create the site (S3, CloudFront, DNS)

- [x] **Old-name site** (2026-12-09): the owner ran `node scripts/create-course-site.mjs --from typescript --to tech --apply`, as the script then worked. CloudFront id: `E18BH31RFY2BTM` (`tech.aws-study-flashcards-app.com`), now in `TECH_DIST_ID` in `deploy.sh`; `tech` is in `./deploy.sh all` (skipped with a note if the id is ever blanked and no site is found), with its rows in `scripts/deploy.test.mjs`.
- [x] **The levelupstudyhub.com twin** (2026-12-15): `ETC946J3QD6VC` (`tech.levelupstudyhub.com`), now in `TECH_NEW_DIST_ID` in `deploy.sh`, so every deploy clears both distributions with no lookup. How it was made, on the same bucket: the script copies the live `typescript.levelupstudyhub.com` distribution under `tech.levelupstudyhub.com` only, reuses the bucket (its policy only gains the new distribution) and leaves the old one alone. The one certificate for `levelupstudyhub.com` and `*.levelupstudyhub.com` covers the name. Read the plan, then create:

  ```bash
  node scripts/create-course-site.mjs --from typescript --to tech
  ```

  ```bash
  node scripts/create-course-site.mjs --from typescript --to tech --apply
  ```

  Its id was written in `deploy.sh` as `TECH_NEW_DIST_ID` and in the CLAUDE.md Apps row; before that, `./deploy.sh tech` deployed to the old-name distribution alone. Every deploy now clears both. If the script ever reports "No Route 53 record to copy", the levelupstudyhub.com zone lives somewhere else (not known yet): point `tech.levelupstudyhub.com` at the CloudFront domain it prints, there.

## 2. Prices, then the backend (one `cdk deploy`)

The code lists `tech-basics` as a product, so the setup script makes its two prices and adds it to the second interval-switch configuration (with Understanding GIS and Data Analytics Basics). Do this once step 4 has put the course online (a buyer must find what they paid for).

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

Check that `aws-backend/.env` now has `STRIPE_PRICE_TECH_BASICS_COURSE_MONTHLY` and `_YEARLY`, with no `#` in front. If they start with `#` (an earlier launch held them back), delete the `# ` at the start of both (the hash and the space after it, so each line starts with `STRIPE_PRICE_`): the script keeps a commented line commented. The end of the script's output says which courses the next `cdk deploy` sells and which are held back.

The script writes every product's lines. Put `#` in front of each pair whose course isn't deployed yet, or the `cdk deploy` below opens its checkout (each course's `docs/launch-*.md` says when to remove it).

Then run `cdk diff`, ask Claude to read it, and deploy. Each command runs from the repo root (the brackets keep your terminal there):

```bash
(cd aws-backend && npx cdk diff)
```

```bash
(cd aws-backend && npx cdk deploy)
```

## 3. Share image

- [x] **Done 2026-12-19:** every share picture (the hub's and the fourteen in `og/`) was redrawn with Chromium in a cloud session and prints the levelupstudyhub.com address; the `og:image` tags moved to `?v=7` (games and courses) and `?v=8` (the hub's picture). `aws-study-homepage/public/og/tech-basics.png` prints `tech.levelupstudyhub.com`.
- [ ] Deploy the hub so the picture is online (`./deploy.sh hub`, below).

The commands, for a later redraw:

```bash
(cd aws-study-homepage && node scripts/build-share-images.mjs --site=tech-basics)
```

After a redraw, commit `aws-study-homepage/public/og/tech-basics.png`, then, from the repo root:

```bash
./deploy.sh hub
```

## 4. Deploy

```bash
./deploy.sh tech
```

Check the bundle hash changed (`curl` the page), open Start here and Tutorial 1, and work both tickets to the end. You can do this before step 2.

## 5. Go live

- [x] The launch pull request is written (2026-12-19). Merge it once steps 2 to 4 are done, then deploy the hub and every course. It:

- sets `live: true` in `aws-coding-courses/src/shared/courseSites.js`;
- moves the hub's card from `NEW_COURSES` (`aws-study-homepage/src/data/catalog.js`) to `OTHER_COURSES` in `courses.js`, with its plan, url, counts and `live`, keeping its track (`start-here`) in `COURSE_TRACK` (the Courses section's "Laptop and Wi-Fi fixes" row then links to it);
- updates the hub's first hero slide (`every-job` in `heroSlides.js`, `soon: true`) if this is the first live skills-for-work course: `catalog.test.js` wants its subtitle to say the courses are on the way only while none of them is live.

Deploy the hub and every course after it merges.

## Not checked yet

- The tickets were tried in Chromium and jsdom only. Firefox, Safari and phones other than a 390 px Chromium window are untried.
- The Build it steps follow Microsoft's and Apple's help pages read on 2026-12-08. They were not run on a real Windows 11 PC or Mac.
- The Tech+ facts come from CompTIA's product page (exam FC0-U71). The objectives PDF itself was not found; re-read it before quoting objective numbers.
