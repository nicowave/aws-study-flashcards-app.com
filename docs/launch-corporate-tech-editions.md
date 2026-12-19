# Launch: the corporate and tech sector editions (work-corporate. and work-tech.)

The fourth pair of **sector editions** of the AI-first catalog (`docs/courses-roadmap.md`, "AI-first catalog", "Sector editions"; each edition is a separate product that shares one core). It follows the nonprofit pair (`docs/launch-nonprofit-editions.md`), the finance pair (`docs/launch-finance-editions.md`) and the healthcare and government pair (`docs/launch-healthcare-government-editions.md`). Both editions are of **Working with AI**, as the finance pair's first one is; there is no AI Security edition for these sectors yet.

| Edition | Course and plan id | Core | Site |
|---|---|---|---|
| Working with AI: Corporate Edition | `working-with-ai-corporate` | `working-with-ai` | **work-corporate.levelupstudyhub.com** |
| Working with AI: Tech Edition | `working-with-ai-tech` | `working-with-ai` | **work-tech.levelupstudyhub.com** |

- **Corporate:** office staff at mid-size and large companies who are not engineers. Operations, HR and people teams, marketing and communications, sales operations, procurement, project and program management, customer support, executive assistants, and legal and compliance support staff (not lawyers). Their worries: confidential company information, the tools their company approved, meetings and email overload, reports that go up the chain under their name, and fairness when AI touches decisions about people.
- **Tech:** people at software and tech companies, and on IT teams anywhere, who work near code but don't write production code. Product managers, project and program managers, customer support and customer success, technical writers, QA testers, IT help desk and service desk staff, solutions and sales engineers, scrum masters. Their worries: secrets and customer data pasted into a tool (API keys, logs, tickets), AI summaries of tickets and incidents that get facts wrong, specs and release notes with invented features or dates, AI-written code, SQL or formulas passed on without reading, and support replies that promise fixes.

**How an edition is built:** its own Start here, then one wrapper file per core tutorial (the core's file name) that returns `editionOf(core, { replace, after, ... })` from `aws-coding-courses/src/shared/edition.js`. The wrapper swaps the core's examples for sector ones, and one sector tutorial goes right before the core's show-it piece, which becomes Tutorial 7. The core files are never edited for an edition.

**What the code already has (written, 2026-12-11):**

- both course folders (`aws-coding-courses/src/courses/working-with-ai-corporate/`, `.../working-with-ai-tech/`), each with its own `meta.json`, `index.js` (FAQ with the core's questions, "How is this edition different from the core course?", and "Is this legal or HR advice?" (corporate) or "Will this teach me to code?" (tech)) and Start here (free, written in full, with a downloadable note of the employer's AI rules adapted to the sector);
- a wrapper per core tutorial (`editionOf(core, { replace, ... })`) that swaps the core's work ticket and check-the-AI step for sector ones, and Tutorial 4's code check too, with every step that tells their example and every figure in the wrapper's `FACTS`; the sector tutorial registered as Tutorial 6 (corporate `meetings-reports-and-people`, tech `tickets-specs-and-code`) and the core's show-it piece as Tutorial 7; Start here and Tutorial 1 are free; `meta.json` `hours` 12 each (the sum of the tutorials');
- a full `course.test.js` in each folder, on the finance Working with AI edition's pattern: the sharing (core slugs and step ids kept, every ticket and check-the-AI step swapped, the core untouched), the owner's rules (made-up companies in `ORGS` named in no other course folder, sources only ones the core cites, no brands, no statistics, no live AI) and every `FACTS` figure, plus the sector rules (corporate: no employment law named, an AI never deciding about a person; tech: no secret in any example beyond a masked placeholder, an AI never running code or changing production);
- `./deploy.sh work-corporate` (also `workcorp`) and `./deploy.sh work-tech` (also `worktech`), menu entries 25 and 26. They deploy once each site exists. `all` skips both with a note while `WORKCORP_DIST_ID` / `WORKTECH_DIST_ID` are empty, with no lookup and no summary line;
- both sites' addresses in the backend's sign-in and checkout-return lists (`ALLOWED_ORIGINS`, `SITE_ORIGINS`), under both names, and both course ids in the progress API (`CERT_IDS`);
- both in `aws-coding-courses/src/shared/courseSites.js` with `live: false` and `edition: 'working-with-ai'`, and in the shared course lists of the tests (`courses.test.js`, `shellBlocks.test.js`, `UnlockCard.test.js`, `auth.config.test.js`), `scripts/deploy.test.mjs` and `scripts/create-course-site.test.mjs`.

Course footers never list editions (`siblingsOf` leaves them out), so nothing links to them yet. Neither is on the hub.

**What the code doesn't have yet:**

- **The editions can't be sold.** They are in none of the product lists, and their price tier is decided (step 0) but not built in. Until step 3, the unlock card says purchases open soon.

Run every step from the repo root on your Mac, with the **default** AWS profile.

## Decisions already made in the code

| What | Value | Why |
|---|---|---|
| Course folders and build names | `working-with-ai-corporate`, `working-with-ai-tech` (`COURSE=<id>`, `npm run dev:<id>`) | The core's id plus the sector |
| Plan and cert ids | `working-with-ai-corporate`, `working-with-ai-tech` | One product per edition |
| Addresses | `work-corporate.` and `work-tech.levelupstudyhub.com`, new name only (buckets `<sub>.aws-study-flashcards-app.com`); both in `NEW_NAME_SUBDOMAINS` | `<core subdomain>-<sector>.`, as for the other pairs; the new name: owner, 2026-12-12 |
| `deploy.sh` names | `work-corporate` / `workcorp`, `work-tech` / `worktech`; ids in `WORKCORP_DIST_ID`, `WORKTECH_DIST_ID` | Like `work-finance` / `workfin` |
| Mark and colour | `AI` (the core's), `#7ee0ff`; the eyebrow names the edition | Same subject as the core |
| Stripe env names (step 3) | `STRIPE_PRICE_WORKING_WITH_AI_CORPORATE_COURSE_MONTHLY` / `_YEARLY` and `STRIPE_PRICE_WORKING_WITH_AI_TECH_COURSE_MONTHLY` / `_YEARLY` (proposed) | Like `TECH_BASICS_COURSE` |
| Footers | Editions are left out of every course's footer | A dozen sector editions would swamp it |
| Wording | Both keep the core's "employer"; no `reworded()` pairs | Company and tech staff have employers |
| Sector tutorials | Corporate: *AI for meetings, reports and decisions about people* (`06-meetings-reports-and-people.js`, slug `meetings-reports-and-people`). Tech: *AI with tickets, specs and code you don't write* (`06-tickets-specs-and-code.js`, slug `tickets-specs-and-code`). Each is Tutorial 6, and `make-the-case` is Tutorial 7 | The finance edition's layout |

## 0. The editions' price tier (decided)

Decided by the owner on 2026-12-12 for every sector edition: **the same price as every course, $11/month or $69/year (renews automatically), and included in Pro.** Nothing was decided about a discount for someone who owns the core: none is built.

The code already matches: both editions' `pricingLede` (in each `index.js`) already says "Pay monthly or yearly" and "Also included in Pro", and `hasCourseAccess` (`src/services/billing.js`) opens every course, editions included, to `plan: 'pro'`. Step 3 adds the ids to the product lists, the pre-token Lambda's `ALL_PRODUCTS` included, so Pro's `certs` list them too.

## 1. Finish the content

Done (2026-12-11). Both editions are written: their own Start here, every core tutorial's work ticket and check-the-AI step swapped for sector versions (corporate: a manufacturer's purchase card policy, a retailer's hiring, an insurer's executive assistants, a consulting firm's marketing team, a logistics firm's procurement office, a manufacturer's stoppages, a valve maker's customer, a home-appliance maker's support team; tech: a software company's support team, an app maker's release process, a QA team, a solutions engineering team, a reporting software company's support queue, a hospital supplier's service desk; all made up), the sector tutorial registered as Tutorial 6, `meta.json` `hours` 12 each, a full `course.test.js` each, and the roadmap tables G and H ticked.

The owner's rules hold throughout: no live AI; made-up companies, people and figures, labelled so, never a stock name (Contoso, Northwind, Acme and the like), a company from a film or show, or an obvious real company; no statistics (adoption, productivity, bias or breach numbers included); no AI, office-suite, chat, CRM, ticketing or code-hosting brands. No legal, employment-law, HR-compliance, financial or security-certification advice, and no law named as a verdict: the employer's policy, HR, legal, the security team or the right person says what applies. People decide: an AI never makes a decision about a person, never sends to a wide audience on its own, and never runs code or changes production on its own. No new outside fact unless its page is read on the day.

Before launch, have the owner read both editions once more; editing the core course later means running the editions' tests too (`npx vitest run src/courses/working-with-ai-corporate src/courses/working-with-ai-tech` in `aws-coding-courses/`).

## 2. Create the sites (S3, CloudFront, DNS)

Read each plan first, then create:

```bash
node scripts/create-course-site.mjs --from typescript --to work-corporate
node scripts/create-course-site.mjs --from typescript --to work-corporate --apply
node scripts/create-course-site.mjs --from typescript --to work-tech
node scripts/create-course-site.mjs --from typescript --to work-tech --apply
```

The script accepts these hyphenated names (`scripts/create-course-site.test.mjs` runs each sector edition's; the longer bucket, `work-corporate.aws-study-flashcards-app.com`, is 43 characters, under S3's 63). The one certificate for `levelupstudyhub.com` and `*.levelupstudyhub.com` covers both names; if a certificate ever doesn't, the script stops before changing anything and prints the request command. The script copies the live `typescript.levelupstudyhub.com` distribution (certificate, cache policy, error pages), its bucket settings and its Route 53 records, under `work-corporate.levelupstudyhub.com` and `work-tech.levelupstudyhub.com` only: there is no old-name door (owner, 2026-12-12). The buckets keep old-style names (`<sub>.aws-study-flashcards-app.com`, internal). If it reports "No Route 53 record to copy", the levelupstudyhub.com zone lives somewhere else (not known yet): point the name at the CloudFront domain it prints, there.

Then ask Claude for a pull request that writes the CloudFront ids it prints into `WORKCORP_DIST_ID` and `WORKTECH_DIST_ID` in `deploy.sh`, updates the `work-corporate` and `work-tech` rows of `scripts/deploy.test.mjs` (one checks each id is still empty) and fills in the CLAUDE.md Apps rows. `deploy.sh` needs nothing else: once an id is written, `./deploy.sh all` deploys that site with its summary line.

## 3. Make the editions sellable (after step 0)

A pull request lists both ids everywhere a product is listed: `PRODUCTS` (`callables/coverage.js`), `PRODUCT_ENV` (`callables/index.js`), the pre-token Lambda's `ALL_PRODUCTS`, `PRICE_PRODUCTS` (`study-hub-stack.ts`), the setup script's `PRODUCTS` and `COURSES` in `scripts/access-codes.mjs`, with the price tier from step 0. Check that the setup script's interval-switch groups (`switchGroups`, at most 10 products each) still place them, the other pairs included if they are sold too. Then:

```bash
node scripts/stripe-subscription-setup.mjs
node scripts/stripe-subscription-setup.mjs --apply --write-env
```

Then `cdk deploy` in `aws-backend/`.

## 4. Share images

Add `working-with-ai-corporate` and `working-with-ai-tech` entries to `aws-study-homepage/scripts/build-share-images.mjs` (with `host: 'work-corporate.levelupstudyhub.com'` and `host: 'work-tech.levelupstudyhub.com'`), then draw each as the script's header says (every picture since 2026-12-19 is drawn with Chromium in a cloud session, so new ones drawn the same way match them):

```bash
(cd aws-study-homepage && node scripts/build-share-images.mjs --site=working-with-ai-corporate)
```

```bash
(cd aws-study-homepage && node scripts/build-share-images.mjs --site=working-with-ai-tech)
```

Commit `public/og/working-with-ai-corporate.png` and `public/og/working-with-ai-tech.png` in `aws-study-homepage/`, then deploy the hub (`./deploy.sh hub`).

## 5. Deploy

```bash
./deploy.sh work-corporate
./deploy.sh work-tech
```

Check each bundle hash changed (`curl` the page), open Start here and every tutorial (`?unlocked` works only in dev builds, so sign in with an account that has access for the paid ones), mark the wrong lines in each check-the-AI step, work each ticket to the end and download each Start here note. You can do this before step 3.

## 6. Go live

Ask Claude for the launch pull request. It sets `live: true` on both editions in `aws-coding-courses/src/shared/courseSites.js` (they still stay out of footers) and adds the hub placement the owner decided on 2026-12-12: no card of its own, one "For your sector" line under the core course's card (Working with AI) that links its editions. Deploy the hub and both editions after it merges.

## Not checked yet

- Start here, the swapped steps and the sector tutorials reuse only the core's cited facts (NIST AI 600-1 and OWASP LLM09:2025), with the core's source objects and dates (read 2026-12-10). No new outside fact was added. Re-open them with the core's sources before launch.
- The steps were checked in the tests (jsdom) only, not yet clicked through in a browser.
- The Build it steps were written to work in any approved AI tool and were not tried in a specific product.
