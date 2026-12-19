# Launch: the healthcare and government sector editions (ai-security-healthcare. and ai-security-government.)

The third pair of **sector editions** of the AI-first catalog (`docs/courses-roadmap.md`, "AI-first catalog", "Sector editions"; each edition is a separate product that shares one core). It follows the nonprofit pair (`docs/launch-nonprofit-editions.md`) and the finance pair (`docs/launch-finance-editions.md`). Unlike those pairs, both editions are of **AI Security**. There is no Working with AI edition for these sectors yet.

| Edition | Course and plan id | Core | Site |
|---|---|---|---|
| AI Security: Healthcare Back Office Edition | `ai-security-healthcare` | `ai-security` | **ai-security-healthcare.levelupstudyhub.com** |
| AI Security: Government and Public Sector Edition | `ai-security-government` | `ai-security` | **ai-security-government.levelupstudyhub.com** |

- **Healthcare back office:** non-clinical staff in healthcare who are not engineers. Front desk and scheduling, patient call centers, billing and coding, claims and prior-authorization teams (at providers and at health plans), medical records and release-of-information offices, practice managers and home-care agency coordinators. Not clinicians, and nothing clinical.
- **Government and public sector:** public servants and contractors who handle sensitive information and are not engineers. City, county, state, tribal and federal offices (permits and licensing, benefits and casework, tax and revenue, court clerk offices, procurement, human resources, public call centers) and their contractors.

**How an edition is built:** its own Start here, then one wrapper file per core tutorial (the core's file name) that returns `editionOf(core, { replace, after, ... })` from `aws-coding-courses/src/shared/edition.js`. The wrapper swaps the core's examples for sector ones, and one sector tutorial goes right before the core's show-it piece. The core files are never edited for an edition.

**What the code already has (written, 2026-12-11):**

- both course folders (`aws-coding-courses/src/courses/ai-security-healthcare/`, `.../ai-security-government/`), each with its own Start here (free, written in full, with a downloadable checklist adapted to the sector);
- a wrapper per core tutorial (`editionOf(core, { replace, ... })`) that swaps its work ticket, its check-the-AI step and every step that tells their example for sector ones (healthcare: a clinic's front desk, a billing and coding office, a health plan's claims back office, a hospital's release-of-information office, a home-care agency's scheduling; government: a city permits office, a county benefits office, a state revenue call center, a procurement office, a court clerk's office, a contractor team; all made up, in invented places), with every figure in the wrapper's `FACTS`, and the core's show-it piece renumbered as Tutorial 6 (`number: 6`);
- the sector tutorials, registered as Tutorial 5 in each `index.js`: *Protecting patient information* (`05-protecting-patient-information.js`, healthcare, with a downloadable patient information AI card) and *Public trust and sensitive information* (`05-public-trust-and-sensitive-information.js`, government, with a downloadable public servant's AI handling card);
- in the government edition, "agency" where the core says "employer": every wrapper is read through `agencyWorded` (`ai-security-government/agencyWording.js`, on `reworded()`), and Start here defines "your agency" once (a city, county, state, tribal or federal office; for a contractor, the office their contract is with, and their own company's rules too). The healthcare edition keeps the core's "employer";
- `meta.json` `hours` 10 in each, the sum of the tutorials' (the core's 8.5 plus the 1.5-hour sector tutorial);
- a full `course.test.js` in each folder (healthcare on the finance AI Security edition's pattern, government on the nonprofit AI Security edition's with the `agencyWorded` check): the sharing (core slugs and step ids kept, every ticket and check-the-AI step swapped, the core untouched; in the government edition, kept steps equal the core's apart from the agency wording), every `FACTS` figure pinned, the made-up names in `ORGS` found in no other course folder, Start here and the sector tutorial (figures, answers, rewrite, tickets and downloads), and the owner's rules (no live AI, no source the core doesn't cite, no named regulation or verdict, no statistics, no AI, health-record, practice-software or government-software brands, decisions kept with people, defence only, links with the old name, a pointer to a sibling course at the end of Start here, read steps under the word cap, no emoji);
- `./deploy.sh ai-security-healthcare` (also `aisechc`) and `./deploy.sh ai-security-government` (also `aisecgov`), menu entries 23 and 24. They deploy once each site exists. `all` skips both with a note while `AISECHC_DIST_ID` / `AISECGOV_DIST_ID` are empty, with no lookup and no summary line;
- both sites' addresses in the backend's sign-in and checkout-return lists (`ALLOWED_ORIGINS`, `SITE_ORIGINS`), under both names, and both course ids in the progress API (`CERT_IDS`);
- both in `aws-coding-courses/src/shared/courseSites.js` with `live: false` and `edition: 'ai-security'`, and in the shared course lists of the tests (`courses.test.js`, `shellBlocks.test.js`, `UnlockCard.test.js`, `auth.config.test.js`), `scripts/deploy.test.mjs` and `scripts/create-course-site.test.mjs`.

Course footers never list editions (`siblingsOf` leaves them out), so nothing links to them yet. Neither is on the hub.

**What the code doesn't have yet:**

- **The editions can't be sold.** They are in none of the product lists, and their price tier is decided (step 0) but not built in. Until step 3, the unlock card says purchases open soon.

Run every step from the repo root on your Mac, with the **default** AWS profile.

## Decisions already made in the code

| What | Value | Why |
|---|---|---|
| Course folders and build names | `ai-security-healthcare`, `ai-security-government` (`COURSE=<id>`, `npm run dev:<id>`) | The core's id plus the sector |
| Plan and cert ids | `ai-security-healthcare`, `ai-security-government` | One product per edition |
| Addresses | `ai-security-healthcare.` and `ai-security-government.levelupstudyhub.com`, new name only (buckets `<sub>.aws-study-flashcards-app.com`); both in `NEW_NAME_SUBDOMAINS` | `<core subdomain>-<sector>.`, as for the other pairs; the new name: owner, 2026-12-12 |
| `deploy.sh` names | `ai-security-healthcare` / `aisechc`, `ai-security-government` / `aisecgov`; ids in `AISECHC_DIST_ID`, `AISECGOV_DIST_ID` | Like `ai-security-finance` / `aisecfin` |
| Mark and colour | `SEC` (the core's), `#7ee0ff`; the eyebrow names the edition | Same subject as the core |
| Stripe env names (step 3) | `STRIPE_PRICE_AI_SECURITY_HEALTHCARE_COURSE_MONTHLY` / `_YEARLY` and `STRIPE_PRICE_AI_SECURITY_GOVERNMENT_COURSE_MONTHLY` / `_YEARLY` (proposed) | Like `TECH_BASICS_COURSE` |
| Footers | Editions are left out of every course's footer | A dozen sector editions would swamp it |
| Wording | Healthcare keeps the core's "employer" (staff have employers); government says "agency" (`agencyWorded`) | Public servants and contractors work for or with a public office |

## 0. The editions' price tier (decided)

Decided by the owner on 2026-12-12 for every sector edition: **the same price as every course, $11/month or $69/year (renews automatically), and included in Pro.** Nothing was decided about a discount for someone who owns the core: none is built. Still open: whether public offices can buy through a purchase order or an invoice; today every sale goes through Stripe Checkout.

The code already matches: both editions' `pricingLede` (in each `index.js`) already says "Pay monthly or yearly" and "Also included in Pro", and `hasCourseAccess` (`src/services/billing.js`) opens every course, editions included, to `plan: 'pro'`. Step 3 adds the ids to the product lists, the pre-token Lambda's `ALL_PRODUCTS` included, so Pro's `certs` list them too.

## 1. Finish the content

Done (2026-12-11): Start here, every swapped wrapper and both sector tutorials are written and registered, each `course.test.js` has the full set, and the roadmap tables E and F are ticked.

The owner's rules hold throughout: no live AI; made-up organizations, people, places and figures, labelled so, never a stock name or an obvious real hospital, clinic, health plan, city, county, state or agency; no statistics (breach counts and fines included); no AI, health-record, practice-software or government-software brands. No medical, clinical, legal, regulatory-compliance or records-law advice, and no "this meets" any law or regulation (the privacy office, the records officer and the security officer say what applies). Healthcare: an AI tool never decides a claim, coverage, an appeal or anything clinical, and never sends patient information outside on its own. Government: no politics or elections, and decisions about people (eligibility, permits, enforcement, contract awards, hiring) are made by people under the office's process, never by an AI summary or score. Both teach defence and habits only: impersonation is described so it can be spotted, never how to do it. No new outside fact unless its page is read on the day.

Before launch, have the owner read both editions once more; editing the core course later means running the editions' tests too (`npx vitest run src/courses/ai-security-healthcare src/courses/ai-security-government` in `aws-coding-courses/`).

## 2. Create the sites (S3, CloudFront, DNS)

Read each plan first, then create:

```bash
node scripts/create-course-site.mjs --from typescript --to ai-security-healthcare
node scripts/create-course-site.mjs --from typescript --to ai-security-healthcare --apply
node scripts/create-course-site.mjs --from typescript --to ai-security-government
node scripts/create-course-site.mjs --from typescript --to ai-security-government --apply
```

The script accepts these hyphenated names (`scripts/create-course-site.test.mjs` runs each sector edition's; each bucket name is 51 characters, under S3's 63). The one certificate for `levelupstudyhub.com` and `*.levelupstudyhub.com` covers both names; if a certificate ever doesn't, the script stops before changing anything and prints the request command. The script copies the live `typescript.levelupstudyhub.com` distribution (certificate, cache policy, error pages), its bucket settings and its Route 53 records, under `ai-security-healthcare.levelupstudyhub.com` and `ai-security-government.levelupstudyhub.com` only: there is no old-name door (owner, 2026-12-12). The buckets keep old-style names (`<sub>.aws-study-flashcards-app.com`, internal). If it reports "No Route 53 record to copy", the levelupstudyhub.com zone lives somewhere else (not known yet): point the name at the CloudFront domain it prints, there.

Then ask Claude for a pull request that writes the CloudFront ids it prints into `AISECHC_DIST_ID` and `AISECGOV_DIST_ID` in `deploy.sh`, updates the `ai-security-healthcare` and `ai-security-government` rows of `scripts/deploy.test.mjs` (one checks each id is still empty) and fills in the CLAUDE.md Apps rows. `deploy.sh` needs nothing else: once an id is written, `./deploy.sh all` deploys that site with its summary line.

## 3. Make the editions sellable (after step 0)

A pull request lists both ids everywhere a product is listed: `PRODUCTS` (`callables/coverage.js`), `PRODUCT_ENV` (`callables/index.js`), the pre-token Lambda's `ALL_PRODUCTS`, `PRICE_PRODUCTS` (`study-hub-stack.ts`), the setup script's `PRODUCTS` and `COURSES` in `scripts/access-codes.mjs`, with the price tier from step 0. Check that the setup script's interval-switch groups (`switchGroups`, at most 10 products each) still place them, the other pairs included if they are sold too. Then:

```bash
node scripts/stripe-subscription-setup.mjs
node scripts/stripe-subscription-setup.mjs --apply --write-env
```

Then `cdk deploy` in `aws-backend/`.

## 4. Share images

Add `ai-security-healthcare` and `ai-security-government` entries to `aws-study-homepage/scripts/build-share-images.mjs` (with `host: 'ai-security-healthcare.levelupstudyhub.com'` and `host: 'ai-security-government.levelupstudyhub.com'`), then draw each as the script's header says (every picture since 2026-12-19 is drawn with Chromium in a cloud session, so new ones drawn the same way match them):

```bash
(cd aws-study-homepage && node scripts/build-share-images.mjs --site=ai-security-healthcare)
```

```bash
(cd aws-study-homepage && node scripts/build-share-images.mjs --site=ai-security-government)
```

Commit `public/og/ai-security-healthcare.png` and `public/og/ai-security-government.png` in `aws-study-homepage/`, then deploy the hub (`./deploy.sh hub`).

## 5. Deploy

```bash
./deploy.sh ai-security-healthcare
./deploy.sh ai-security-government
```

Check each bundle hash changed (`curl` the page), open Start here and every tutorial (`?unlocked` works only in dev builds, so sign in with an account that has access for the paid ones), mark the wrong lines in each check-the-AI step, work each ticket to the end and download each Start here checklist. In the government edition, look for any "employer" left in the text (the tests check the tutorials and downloads, not text a later wrapper adds in a new form). You can do this before step 3.

## 6. Go live

Ask Claude for the launch pull request. It sets `live: true` on both editions in `aws-coding-courses/src/shared/courseSites.js` (they still stay out of footers) and adds the hub placement the owner decided on 2026-12-12: no card of its own, one "For your sector" line under the core course's card (AI Security) that links its editions. Deploy the hub and both editions after it merges.

## Not checked yet

- Start here, the wrappers and the sector tutorials reuse only the core's cited facts, with the core's source objects and dates (read 2026-12-10); `course.test.js` fails on any source the core doesn't cite. No new outside fact was added. Re-open them with the core's sources before launch.
- Both editions were checked in the tests (jsdom) only, not yet clicked through in a browser.
- The Build it steps were written to work in any approved AI tool and were not tried in a specific product.
