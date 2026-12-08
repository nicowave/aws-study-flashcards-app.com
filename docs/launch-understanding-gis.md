# Launch: Understanding GIS (maps.)

The first course of the GIS track (`docs/courses-roadmap.md`, "GIS track"). Its site will answer at **maps.aws-study-flashcards-app.com**.

**What the code already has:**

- the course folder (`aws-coding-courses/src/courses/understanding-gis/`) with the free Tutorial 1;
- the map practice runtime (`runtime: 'map'`);
- `./deploy.sh maps`, which deploys once the site exists;
- the site's addresses in the backend's sign-in and checkout-return lists, under both names, and the course id in the progress API.

Every course footer shows the course as "coming soon".

**What the code doesn't have yet: the course can't be sold.** Stripe's Customer Portal lets customers switch plans (monthly ↔ yearly) among **at most 10 products** per portal configuration. Stripe's docs say: "you can specify a maximum of 10 products for them to choose from in a single portal configuration" (docs.stripe.com/customer-management, Limitations, read 2026-12-08). The Study Hub sells 10 today, so Understanding GIS would be the 11th. Step 2 decides how to handle that, and only then does the course become a backend product.

Run every step from the repo root on your Mac, with the **default** AWS profile.

## Decisions already made in the code

| What | Value | Why |
|---|---|---|
| Course folder and build name | `understanding-gis` (`COURSE=understanding-gis`, `npm run dev:understanding-gis`, `./deploy.sh maps`) | The course's own name. `maps` is the site's subdomain. |
| Plan and cert id | `understanding-gis` | No `-for-aws`: the course has no AWS in it |
| Address | `maps.aws-study-flashcards-app.com`, old name only for now | The owner can still rename it before step 1 |
| Stripe env names (step 2) | `STRIPE_PRICE_UNDERSTANDING_GIS_COURSE_MONTHLY` / `_YEARLY` | Like `REACT_COURSE` |
| Price | $11/month or $69/year, renews automatically, included in Pro | Same as every course (owner, 2026-12-08) |

## 1. Create the site (S3, CloudFront, DNS)

Plan first; `--apply` creates:

```bash
node scripts/create-course-site.mjs --from typescript --to maps
node scripts/create-course-site.mjs --from typescript --to maps --apply
```

It prints the new CloudFront id. Then make three changes in `deploy.sh`:

1. Put the id in `MAPS_DIST_ID`.
2. Add `maps` to `all` the way `react` is.
3. Add a `maps` row to `SITES` in `scripts/deploy.test.mjs`. Ask Claude to do the code part.

## 2. Make the course sellable (code first, then Stripe)

This is a decision first. Then a pull request, then the usual price steps.

**Decide** how to handle the portal's 10-product limit:

- **Split the switch portal (recommended).** The setup script makes one interval-switch portal configuration per group of at most 10 products. The monthly → yearly path picks the configuration that holds the subscription's product. Nothing changes for buyers.
- **Something else** you prefer, for example keeping some products out of the in-portal switch.

**Then a pull request.** The local branch `claude/understanding-gis-billing-wip` (in the session that wrote this) already lists `understanding-gis` everywhere a product is listed: `PRODUCTS`, `ALL_PRODUCTS`, `PRODUCT_ENV`, `PRICE_PRODUCTS`, the setup script and `access-codes.mjs`. It fails only the portal limit. The pull request adds the split, or whatever you choose.

**After it merges**, as for React:

```bash
node scripts/stripe-subscription-setup.mjs
node scripts/stripe-subscription-setup.mjs --apply --write-env
```

Then `cdk deploy` in `aws-backend/`.

## 3. Share image

Add an `understanding-gis` entry to `aws-study-homepage/scripts/build-share-images.mjs`, run it, and deploy the hub.

## 4. Deploy

```bash
./deploy.sh maps
```

Check the bundle hash changed (`curl` the page), open Tutorial 1, and do both map steps. You can do this before step 2: until then, the unlock card says purchases open soon.

## 5. Go live

Ask Claude for the launch pull request. It does these things:

- sets `live: true` in `aws-coding-courses/src/shared/courseSites.js`;
- links the course from the hub's GIS page (`aws-study-homepage/src/data/gis.js`);
- switches on the gamepad's Map key, with stories "Built with skills from Understanding GIS".

Deploy the hub and every course after it merges.

## Not checked yet

- Practice maps were tried in Chromium and jsdom only. Firefox, Safari and phones are untried.
- The Build it step follows the QGIS 3.44 LTR manual, read 2026-12-08. It was not run on a real QGIS install.
