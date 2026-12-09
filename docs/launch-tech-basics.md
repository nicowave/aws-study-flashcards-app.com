# Launch: Tech Basics for Everyone (tech.)

The generic IT course of the **Start here** track (`docs/courses-roadmap.md`, "Skills-for-work catalog"). For any office worker who wants to understand the computer, network, files and cloud they work on. Its site will answer at **tech.aws-study-flashcards-app.com** (the name is a proposal: rename it before step 1 if you prefer another).

**What the code already has:**

- the course folder (`aws-coding-courses/src/courses/tech-basics/`) with its own Start here and the free Tutorial 1;
- the troubleshooting ticket step (`kind: 'scenario'`);
- `./deploy.sh tech`, which deploys once the site exists;
- the site's addresses in the backend's sign-in and checkout-return lists, under both names, and the course id in the progress API.

Every course footer shows the course as "coming soon", and the hub's card stays in `NEW_COURSES` (coming soon, no price, no link).

**What the code doesn't have yet: the course can't be sold.** Stripe's Customer Portal lets customers switch plans (monthly ↔ yearly) among **at most 10 products** per portal configuration, and the Study Hub already sells 10. The portal split (`docs/launch-understanding-gis.md` step 2, pull request #158) has to land first. Until then, the unlock card says purchases open soon.

Run every step from the repo root on your Mac, with the **default** AWS profile.

## Decisions already made in the code

| What | Value | Why |
|---|---|---|
| Course folder and build name | `tech-basics` (`COURSE=tech-basics`, `npm run dev:tech-basics`, `./deploy.sh tech`) | The course's own name. `tech` is the site's subdomain. |
| Plan and cert id | `tech-basics` | Plain ids for the skills-for-work catalog, no `-for-aws` |
| Address | `tech.aws-study-flashcards-app.com`, old name only for now | Proposed in the roadmap ("Site names"); yours to change |
| Stripe env names (step 2) | `STRIPE_PRICE_TECH_BASICS_COURSE_MONTHLY` / `_YEARLY` | Like `REACT_COURSE` |
| Price | $11/month or $69/year, renews automatically, included in Pro | Same as every course (owner, 2026-12-08) |

## 0. Decide the name

If you want another subdomain than `tech.`, say so before step 1: it is one search-and-replace in a pull request (`meta.json`, `courseSites.js`, the backend lists, `deploy.sh` and its test).

## 1. Create the site (S3, CloudFront, DNS)

Plan first; `--apply` creates:

```bash
node scripts/create-course-site.mjs --from typescript --to tech
node scripts/create-course-site.mjs --from typescript --to tech --apply
```

It prints the new CloudFront id. Then ask Claude for the code part:

1. Put the id in `TECH_DIST_ID` in `deploy.sh`.
2. Add `tech` to `all` the way `react` is.
3. Add a `tech` row to `SITES` in `scripts/deploy.test.mjs`.

## 2. Make the course sellable (after the portal split)

Once the portal split has merged, a pull request lists `tech-basics` everywhere a product is listed: `PRODUCTS` (`callables/coverage.js`), `PRODUCT_ENV` (`callables/index.js`), the pre-token Lambda's `ALL_PRODUCTS`, `PRICE_PRODUCTS` (`study-hub-stack.ts`), the setup script's `PRODUCTS` and `COURSES` in `scripts/access-codes.mjs`. Then, as for React:

```bash
node scripts/stripe-subscription-setup.mjs
node scripts/stripe-subscription-setup.mjs --apply --write-env
```

Then `cdk deploy` in `aws-backend/`.

## 3. Share image

Add a `tech-basics` entry to `aws-study-homepage/scripts/build-share-images.mjs`, run it, and deploy the hub.

## 4. Deploy

```bash
./deploy.sh tech
```

Check the bundle hash changed (`curl` the page), open Start here and Tutorial 1, and work both tickets to the end. You can do this before step 2.

## 5. Go live

Ask Claude for the launch pull request. It:

- sets `live: true` in `aws-coding-courses/src/shared/courseSites.js`;
- moves the hub's card from `NEW_COURSES` (`aws-study-homepage/src/data/catalog.js`) to `OTHER_COURSES` in `courses.js`, with its plan, url, counts and `live`, keeping its track (`start-here`) in `COURSE_TRACK`.

Deploy the hub and every course after it merges.

## Not checked yet

- The tickets were tried in Chromium and jsdom only. Firefox, Safari and phones other than a 390 px Chromium window are untried.
- The Build it steps follow Microsoft's and Apple's help pages read on 2026-12-08. They were not run on a real Windows 11 PC or Mac.
- The Tech+ facts come from CompTIA's product page (exam FC0-U71). The objectives PDF itself was not found; re-read it before quoting objective numbers.
