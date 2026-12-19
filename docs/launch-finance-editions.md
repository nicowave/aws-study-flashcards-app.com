# Launch: the finance sector editions (work-finance. and ai-security-finance.)

The second pair of **sector editions** of the AI-first catalog (`docs/courses-roadmap.md`, "AI-first catalog", "Sector editions"; each edition is a separate product that shares one core), on the pattern of the nonprofit pair (`docs/launch-nonprofit-editions.md`). For people in finance work who are not engineers: staff at banks and credit unions, insurers' back offices, accounting and bookkeeping firms, payroll, accounts payable and receivable, corporate finance and FP&A (financial planning and analysis) teams, and client service in wealth and retail banking.

| Edition | Course and plan id | Core | Site |
|---|---|---|---|
| Working with AI: Finance Edition | `working-with-ai-finance` | `working-with-ai` | **work-finance.levelupstudyhub.com** |
| AI Security: Finance Edition | `ai-security-finance` | `ai-security` | **ai-security-finance.levelupstudyhub.com** |

**How an edition is built:** its own Start here, then one wrapper file per core tutorial (the core's file name) that returns `editionOf(core, { replace, after, ... })` from `aws-coding-courses/src/shared/edition.js`, swapping the core's examples for sector ones, then one sector tutorial right before the core's show-it piece. The core files are never edited for an edition.

**What the code already has (written, 2026-12-11):**

- both course folders (`aws-coding-courses/src/courses/working-with-ai-finance/`, `.../ai-security-finance/`) with their own Start here (free, each with a downloadable note or checklist adapted to finance work), a wrapper per core tutorial with its work ticket, check-the-AI step and every step that tells their example swapped for finance ones, the sector tutorials (*AI with numbers you sign off on*, Tutorial 6 of the Working with AI edition; *Payments, accounts and fraud*, Tutorial 5 of the AI Security edition, with a downloadable payment change verification card) and the core's show-it piece renumbered (Tutorial 7 and Tutorial 6); Start here and Tutorial 1 are free; `meta.json` `hours` 12 and 10;
- a full `course.test.js` in each folder, on the nonprofit editions' pattern: the sharing (core slugs and step ids kept, every ticket and check-the-AI step swapped, the core untouched) and the owner's rules (no live AI, made-up firms in `ORGS` labelled and named in no other course folder, no source the core doesn't cite, vendor-neutral including bank, payment-network and accounting-software brands, no legal, compliance, tax or investment verdicts, no statistics, an AI tool never approving a payment, defence only in the AI Security edition, links with the old name, a pointer to a sibling course at the end of every tutorial, read steps under the word cap, every `FACTS` figure pinned);
- `./deploy.sh work-finance` (also `workfin`) and `./deploy.sh ai-security-finance` (also `aisecfin`), which deploy once each site exists (`all` skips both with a note while `WORKFIN_DIST_ID` / `AISECFIN_DIST_ID` are empty, with no lookup and no summary line);
- both sites' addresses in the backend's sign-in and checkout-return lists (`ALLOWED_ORIGINS`, `SITE_ORIGINS`), under both names, and both course ids in the progress API (`CERT_IDS`).

Course footers never list editions (`edition: '<core id>'` in `aws-coding-courses/src/shared/courseSites.js`; `siblingsOf` leaves them out), so nothing links to them yet, except each other's Start here and closing notes. Neither is on the hub.

**What the code doesn't have yet:**

- **The editions can't be sold.** They are in none of the product lists, and their price tier is decided (step 0) but not built in. Until step 3, the unlock card says purchases open soon.

Run every step from the repo root on your Mac, with the **default** AWS profile.

## Decisions already made in the code

| What | Value | Why |
|---|---|---|
| Course folders and build names | `working-with-ai-finance`, `ai-security-finance` (`COURSE=<id>`, `npm run dev:<id>`) | The core's id plus the sector |
| Plan and cert ids | `working-with-ai-finance`, `ai-security-finance` | One product per edition |
| Addresses | `work-finance.` and `ai-security-finance.levelupstudyhub.com`, new name only (buckets `<sub>.aws-study-flashcards-app.com`); both in `NEW_NAME_SUBDOMAINS` | `<core subdomain>-<sector>.`, as for the nonprofit pair; the new name: owner, 2026-12-12 |
| `deploy.sh` names | `work-finance` / `workfin`, `ai-security-finance` / `aisecfin`; ids in `WORKFIN_DIST_ID`, `AISECFIN_DIST_ID` | Like `work-nonprofit` and `ai-security-nonprofit` |
| Marks and colour | `AI` and `SEC` (the cores'), `#7ee0ff`; the eyebrow names the edition | Same subject as the core |
| Stripe env names (step 3) | `STRIPE_PRICE_WORKING_WITH_AI_FINANCE_COURSE_MONTHLY` / `_YEARLY` and `STRIPE_PRICE_AI_SECURITY_FINANCE_COURSE_MONTHLY` / `_YEARLY` (proposed) | Like `TECH_BASICS_COURSE` |
| Footers | Editions are left out of every course's footer | A dozen sector editions would swamp it |
| Wording | The core's "employer" stays (finance staff have employers); no `reworded()` pairs | Unlike the nonprofit AI Security edition, whose volunteers have none |

## 0. The editions' price tier (decided)

Decided by the owner on 2026-12-12 for every sector edition: **the same price as every course, $11/month or $69/year (renews automatically), and included in Pro.** Nothing was decided about a discount for someone who owns the core: none is built.

The code already matches: both editions' `pricingLede` (in each `index.js`) already says "Pay monthly or yearly" and "Also included in Pro", and `hasCourseAccess` (`src/services/billing.js`) opens every course, editions included, to `plan: 'pro'`. Step 3 adds the ids to the product lists, the pre-token Lambda's `ALL_PRODUCTS` included, so Pro's `certs` list them too.

## 1. Finish the content

Done (2026-12-11). Every wrapper swaps its work ticket and check-the-AI step for finance versions, with every step that tells them (Working with AI's `read-what-the-ai-did` keeps the core's code-check step, already an invoice list), the core's pointers to its show-it tutorial are renumbered, every figure is in the wrapper's `FACTS`, the sector tutorials are registered, each `course.test.js` has the nonprofit editions' full set and the roadmap tables are ticked.

The owner's rules hold throughout: no live AI; made-up firms, people and figures, labelled so, never a stock name or an obvious real bank, credit union, insurer, auditor or firm; no statistics (fraud losses included); no AI, bank, payment-network or accounting-software brands; no legal, regulatory-compliance, tax, accounting-standard, investment or financial advice, and no "this meets" any regulation; people decide and sign off, and an AI tool never approves money moving; the AI Security edition teaches defence and habits only. No new outside fact unless its page is read on the day.

Before launch, have the owner read both editions once more; editing a core course later means running the editions' tests too (`npx vitest run src/courses/working-with-ai-finance src/courses/ai-security-finance` in `aws-coding-courses/`).

## 2. Create the sites (S3, CloudFront, DNS)

Read each plan first, then create:

```bash
node scripts/create-course-site.mjs --from typescript --to work-finance
node scripts/create-course-site.mjs --from typescript --to work-finance --apply
node scripts/create-course-site.mjs --from typescript --to ai-security-finance
node scripts/create-course-site.mjs --from typescript --to ai-security-finance --apply
```

The script accepts these hyphenated names (`scripts/create-course-site.test.mjs` runs each sector edition's; the longer bucket, `ai-security-finance.aws-study-flashcards-app.com`, is 48 characters, under S3's 63). The one certificate for `levelupstudyhub.com` and `*.levelupstudyhub.com` covers both names; if a certificate ever doesn't, the script stops before changing anything and prints the request command. The script copies the live `typescript.levelupstudyhub.com` distribution (certificate, cache policy, error pages), its bucket settings and its Route 53 records, under `work-finance.levelupstudyhub.com` and `ai-security-finance.levelupstudyhub.com` only: there is no old-name door (owner, 2026-12-12). The buckets keep old-style names (`<sub>.aws-study-flashcards-app.com`, internal). If it reports "No Route 53 record to copy", the levelupstudyhub.com zone lives somewhere else (not known yet): point the name at the CloudFront domain it prints, there.

Then ask Claude for a pull request that writes the CloudFront ids it prints into `WORKFIN_DIST_ID` and `AISECFIN_DIST_ID` in `deploy.sh`, updates the `work-finance` and `ai-security-finance` rows of `scripts/deploy.test.mjs` (one checks each id is still empty) and fills in the CLAUDE.md Apps rows. `deploy.sh` needs nothing else: once an id is written, `./deploy.sh all` deploys that site with its summary line.

## 3. Make the editions sellable (after step 0)

A pull request lists both ids everywhere a product is listed: `PRODUCTS` (`callables/coverage.js`), `PRODUCT_ENV` (`callables/index.js`), the pre-token Lambda's `ALL_PRODUCTS`, `PRICE_PRODUCTS` (`study-hub-stack.ts`), the setup script's `PRODUCTS` and `COURSES` in `scripts/access-codes.mjs`, with the price tier from step 0. Check that the setup script's interval-switch groups (`switchGroups`, at most 10 products each) still place them, the nonprofit pair included if it is sold too. Then:

```bash
node scripts/stripe-subscription-setup.mjs
node scripts/stripe-subscription-setup.mjs --apply --write-env
```

Then `cdk deploy` in `aws-backend/`.

## 4. Share images

Add `working-with-ai-finance` and `ai-security-finance` entries to `aws-study-homepage/scripts/build-share-images.mjs` (with `host: 'work-finance.levelupstudyhub.com'` and `host: 'ai-security-finance.levelupstudyhub.com'`), then draw each as the script's header says (every picture since 2026-12-19 is drawn with Chromium in a cloud session, so new ones drawn the same way match them):

```bash
(cd aws-study-homepage && node scripts/build-share-images.mjs --site=working-with-ai-finance)
```

```bash
(cd aws-study-homepage && node scripts/build-share-images.mjs --site=ai-security-finance)
```

Commit `public/og/working-with-ai-finance.png` and `public/og/ai-security-finance.png` in `aws-study-homepage/`, then deploy the hub (`./deploy.sh hub`).

## 5. Deploy

```bash
./deploy.sh work-finance
./deploy.sh ai-security-finance
```

Check each bundle hash changed (`curl` the page), open Start here and every tutorial (`?unlocked` works only in dev builds, so sign in with an account that has access for the paid ones), mark the wrong lines in each check-the-AI step, work each ticket to the end and download each Start here note. You can do this before step 3.

## 6. Go live

Ask Claude for the launch pull request. It sets `live: true` on both editions in `aws-coding-courses/src/shared/courseSites.js` (they still stay out of footers) and adds the hub placement the owner decided on 2026-12-12: no card of its own, one "For your sector" line under the core course's card (Working with AI and AI Security) that links its editions. Deploy the hub and both editions after it merges.

## Not checked yet

- Every step reuses only the cores' cited facts, with the core's source objects and dates (read 2026-12-10); the AI Security edition's sector tutorial cites none. The Start here steps cite NIST AI 600-1 and OWASP LLM09:2025 (Working with AI) and the OWASP Top 10 2025 list, LLM01, LLM02 and LLM06 (AI Security). No new outside fact was added: the sessions that wrote them could not reach those hosts. Re-open them with the cores' sources before launch.
- The steps were checked in the tests (jsdom) only, not yet clicked through in a browser.
- The Build it steps were written to work in any approved AI tool and were not tried in a specific product.
