# Launch: the nonprofit sector editions (work-nonprofit. and ai-security-nonprofit.)

The first two **sector editions** of the AI-first catalog (`docs/courses-roadmap.md`, "AI-first catalog", "Sector editions"; owner-approved: each edition is a separate product that shares one core). Nonprofit and development first, for staff and volunteers at nonprofits, charities, foundations, community organizations and international development organizations.

| Edition | Course and plan id | Core | Site |
|---|---|---|---|
| Working with AI: Nonprofit and Development Edition | `working-with-ai-nonprofit` | `working-with-ai` | **work-nonprofit.levelupstudyhub.com** |
| AI Security: Nonprofit Edition | `ai-security-nonprofit` | `ai-security` | **ai-security-nonprofit.levelupstudyhub.com** |

**How an edition is built:** its own Start here, then one wrapper file per core tutorial (the core's file name) that returns `editionOf(core, { replace, after, ... })` from `aws-coding-courses/src/shared/edition.js`, swapping the core's examples for sector ones, then one sector tutorial right before the core's show-it piece. The core files are never edited for an edition.

**What the code already has:**

- both course folders (`aws-coding-courses/src/courses/working-with-ai-nonprofit/`, `.../ai-security-nonprofit/`), every tutorial written (2026-12-11): their own Start here (free, each with a downloadable note or checklist adapted to the sector), a wrapper per core tutorial with its examples swapped for nonprofit and development ones, and the sector tutorial, *AI for grants, donors and reports* (`grants-donors-and-reports`, Tutorial 6 of the Working with AI edition, 12 hours in all) and *Protecting the people you serve* (`protecting-the-people-you-serve`, Tutorial 5 of the AI Security edition, 10 hours in all); Start here and Tutorial 1 are free;
- each edition's `course.test.js`: the sharing (core slugs and step ids kept, steps swapped, the core untouched) and the cores' rules (no live AI, made-up organizations labelled and used in no other course, no statistics, vendor-neutral, no legal or compliance advice, sources read within the year, every `FACTS` figure pinned);
- `./deploy.sh work-nonprofit` (also `worknp`) and `./deploy.sh ai-security-nonprofit` (also `aisecnp`), which deploy once each site exists (`all` skips both with a note while `WORKNP_DIST_ID` / `AISECNP_DIST_ID` are empty, with no lookup and no summary line);
- both sites' addresses in the backend's sign-in and checkout-return lists (`ALLOWED_ORIGINS`, `SITE_ORIGINS`), under both names, and both course ids in the progress API (`CERT_IDS`).

Course footers never list editions (`edition: '<core id>'` in `aws-coding-courses/src/shared/courseSites.js`; `siblingsOf` leaves them out), so nothing links to them yet. Neither is on the hub.

**What the code doesn't have yet:**

- **The editions can't be sold.** They are in none of the product lists, and their price tier is decided (step 0) but not built in. Until step 3, the unlock card says purchases open soon.

Run every step from the repo root on your Mac, with the **default** AWS profile.

## Decisions already made in the code

| What | Value | Why |
|---|---|---|
| Course folders and build names | `working-with-ai-nonprofit`, `ai-security-nonprofit` (`COURSE=<id>`, `npm run dev:<id>`) | The core's id plus the sector |
| Plan and cert ids | `working-with-ai-nonprofit`, `ai-security-nonprofit` | One product per edition |
| Addresses | `work-nonprofit.` and `ai-security-nonprofit.levelupstudyhub.com`, new name only (buckets `<sub>.aws-study-flashcards-app.com`); both in `NEW_NAME_SUBDOMAINS` | `<core subdomain>-<sector>.`, as the AI Security runbook kept for editions; the new name: owner, 2026-12-12 |
| `deploy.sh` names | `work-nonprofit` / `worknp`, `ai-security-nonprofit` / `aisecnp`; ids in `WORKNP_DIST_ID`, `AISECNP_DIST_ID` | Like `work` and `ai-security` |
| Marks and colour | `AI` and `SEC` (the cores'), `#7ee0ff`; the eyebrow names the edition | Same subject as the core |
| Stripe env names (step 3) | `STRIPE_PRICE_WORKING_WITH_AI_NONPROFIT_COURSE_MONTHLY` / `_YEARLY` and `STRIPE_PRICE_AI_SECURITY_NONPROFIT_COURSE_MONTHLY` / `_YEARLY` (proposed) | Like `TECH_BASICS_COURSE` |
| Footers | Editions are left out of every course's footer | A dozen sector editions would swamp it |

## 0. The editions' price tier (decided)

Decided by the owner on 2026-12-12 for every sector edition: **the same price as every course, $11/month or $69/year (renews automatically), and included in Pro.** Nothing was decided about a discount for someone who owns the core: none is built.

The code already matches: both editions' `pricingLede` (in each `index.js`) already says "Pay monthly or yearly" and "Also included in Pro", and `hasCourseAccess` (`src/services/billing.js`) opens every course, editions included, to `plan: 'pro'`. Step 3 adds the ids to the product lists, the pre-token Lambda's `ALL_PRODUCTS` included, so Pro's `certs` list them too.

## 1. Finish the content

Done (2026-12-11): the sector swaps in every wrapper, the two sector tutorials registered in each `index.js`, each edition's `course.test.js` and the roadmap tables ticked. Before launch, have the owner read both editions once more; editing a core course later means running the editions' tests too (`npx vitest run src/courses/working-with-ai-nonprofit src/courses/ai-security-nonprofit` in `aws-coding-courses/`).

## 2. Create the sites (S3, CloudFront, DNS)

Read each plan first, then create:

```bash
node scripts/create-course-site.mjs --from typescript --to work-nonprofit
node scripts/create-course-site.mjs --from typescript --to work-nonprofit --apply
node scripts/create-course-site.mjs --from typescript --to ai-security-nonprofit
node scripts/create-course-site.mjs --from typescript --to ai-security-nonprofit --apply
```

The script accepts these longer hyphenated names (`scripts/create-course-site.test.mjs` runs one; the longest bucket, `ai-security-nonprofit.aws-study-flashcards-app.com`, is 50 characters, under S3's 63). The one certificate for `levelupstudyhub.com` and `*.levelupstudyhub.com` covers both names; if a certificate ever doesn't, the script stops before changing anything and prints the request command. The script copies the live `typescript.levelupstudyhub.com` distribution (certificate, cache policy, error pages), its bucket settings and its Route 53 records, under `work-nonprofit.levelupstudyhub.com` and `ai-security-nonprofit.levelupstudyhub.com` only: there is no old-name door (owner, 2026-12-12). The buckets keep old-style names (`<sub>.aws-study-flashcards-app.com`, internal). If it reports "No Route 53 record to copy", the levelupstudyhub.com zone lives somewhere else (not known yet): point the name at the CloudFront domain it prints, there.

Then ask Claude for a pull request that writes the CloudFront ids it prints into `WORKNP_DIST_ID` and `AISECNP_DIST_ID` in `deploy.sh`, updates the `work-nonprofit` and `ai-security-nonprofit` rows of `scripts/deploy.test.mjs` (one checks each id is still empty) and fills in the CLAUDE.md Apps rows. `deploy.sh` needs nothing else: once an id is written, `./deploy.sh all` deploys that site with its summary line.

## 3. Make the editions sellable (after step 0)

A pull request lists both ids everywhere a product is listed: `PRODUCTS` (`callables/coverage.js`), `PRODUCT_ENV` (`callables/index.js`), the pre-token Lambda's `ALL_PRODUCTS`, `PRICE_PRODUCTS` (`study-hub-stack.ts`), the setup script's `PRODUCTS` and `COURSES` in `scripts/access-codes.mjs`, with the price tier from step 0. Check that the setup script's interval-switch groups (`switchGroups`, at most 10 products each) still place them. Then:

```bash
node scripts/stripe-subscription-setup.mjs
node scripts/stripe-subscription-setup.mjs --apply --write-env
```

Then `cdk deploy` in `aws-backend/`.

## 4. Share images

Add `working-with-ai-nonprofit` and `ai-security-nonprofit` entries to `aws-study-homepage/scripts/build-share-images.mjs` (with `host: 'work-nonprofit.levelupstudyhub.com'` and `host: 'ai-security-nonprofit.levelupstudyhub.com'`), then draw each as the script's header says (every picture since 2026-12-19 is drawn with Chromium in a cloud session, so new ones drawn the same way match them):

```bash
(cd aws-study-homepage && node scripts/build-share-images.mjs --site=working-with-ai-nonprofit)
```

```bash
(cd aws-study-homepage && node scripts/build-share-images.mjs --site=ai-security-nonprofit)
```

Commit `public/og/working-with-ai-nonprofit.png` and `public/og/ai-security-nonprofit.png` in `aws-study-homepage/`, then deploy the hub (`./deploy.sh hub`).

## 5. Deploy

```bash
./deploy.sh work-nonprofit
./deploy.sh ai-security-nonprofit
```

Check each bundle hash changed (`curl` the page), open Start here and every tutorial (`?unlocked` works only in dev builds, so sign in with an account that has access for the paid ones), mark the wrong lines in each check-the-AI step, work each ticket to the end and download each Start here note. You can do this before step 3.

## 6. Go live

Ask Claude for the launch pull request. It sets `live: true` on both editions in `aws-coding-courses/src/shared/courseSites.js` (they still stay out of footers) and adds the hub placement the owner decided on 2026-12-12: no card of its own, one "For your sector" line under the core course's card (Working with AI and AI Security) that links its editions. Deploy the hub and both editions after it merges.

## Not checked yet

- The two Start here steps reuse only the core's cited facts (NIST AI 600-1, OWASP LLM09:2025 for Working with AI; the OWASP Top 10 2025 list, LLM01, LLM02 and LLM06 for AI Security), with the core's source objects and dates (read 2026-12-10). No new outside fact was added: the session that wrote them could not reach those hosts. Re-open them with the cores' sources before launch.
- The steps were checked in the tests (jsdom) only, not yet clicked through in a browser.
- The Build it steps were written to work in any approved AI tool and were not tried in a specific product.
