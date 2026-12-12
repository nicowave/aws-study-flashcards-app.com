# Launch: the data sector edition (work-data.)

The last **sector edition** of Working with AI in the AI-first catalog (`docs/courses-roadmap.md`, "AI-first catalog", "Sector editions"; each edition is a separate product that shares one core). It follows the nonprofit pair (`docs/launch-nonprofit-editions.md`), the finance pair (`docs/launch-finance-editions.md`), the healthcare and government pair (`docs/launch-healthcare-government-editions.md`) and the corporate and tech pair (`docs/launch-corporate-tech-editions.md`). It is a single edition, not a pair: there is no AI Security edition for data work.

| Edition | Course and plan id | Core | Site |
|---|---|---|---|
| Working with AI: Data Edition | `working-with-ai-data` | `working-with-ai` | **work-data.aws-study-flashcards-app.com** |

- **Who it is for:** people whose job runs on numbers and reports but who are not data engineers or statisticians. Reporting and business analysts, operations and sales analysts, finance-adjacent reporting staff, researchers and survey teams, monitoring and evaluation (M&E) officers at programs, HR and people-analytics staff, and the spreadsheet power user every team has. Their worries: AI-written formulas, SQL and chart code that look right and are not; numbers that go out under their name; a chart or summary that claims a cause from one comparison; personal data in a file pasted into a tool; small groups that identify people; dashboards and reports published without a person checking them.
- **How it differs from Data Analytics Basics** (`analytics.`, `data-analytics-basics`): that course teaches the analysis itself in a spreadsheet; this edition teaches working *with* AI in a data job: what to hand the AI, how to check what comes back, and who signs off. The lessons link to Data Analytics Basics for the fundamentals, and the edition reuses none of its made-up organizations, data or text.

**How an edition is built:** its own Start here, then one wrapper file per core tutorial (the core's file name) that returns `editionOf(core, { replace, after, ... })` from `aws-coding-courses/src/shared/edition.js`. The wrapper swaps the core's examples for sector ones, and one sector tutorial goes right before the core's show-it piece, which becomes Tutorial 7. The core files are never edited for an edition.

**What the code already has (written, 2026-12-11):**

- the course folder (`aws-coding-courses/src/courses/working-with-ai-data/`) with its own `meta.json`, `index.js` (FAQ with the core's questions, "How is this edition different from the core course?", "How is this different from Data Analytics Basics?", "Will this teach me SQL or statistics?" and "Is this legal or privacy advice?") and Start here (free, written in full, with a downloadable note of the employer's AI rules for data work: which tool, what data may go in, small groups, where AI-written formulas and queries may be tried, who checks numbers before they go out);
- a wrapper per core tutorial that swaps the core's work ticket and check-the-AI step for data-work ones, Tutorial 4's formula, query and code checks too, and every step that tells their example (a grocery chain's sales reporting guide, a transit agency's ridership counting guide and public dashboard, a university's survey office, a community health program's M&E officer, a warehouse operator's shipping figures, a subscription software company's churn report; all made up), with every figure in the wrapper's exported `FACTS`; the core's show-it piece renumbered 7 (`number: 7`); Start here and Tutorial 1 are free;
- the sector tutorial, *AI with formulas, queries and dashboards* (`06-formulas-queries-and-dashboards.js`), registered in `index.js` as Tutorial 6, between `humanInTheLoop` and `makeTheCase`; `meta.json` `hours` 12, the sum of the tutorials';
- the edition's `course.test.js`: the sharing with the core, `ORGS` made up and in no other course folder (Data Analytics Basics included), sources only ones the core cites, every `FACTS` figure, plus the data rules (no spreadsheet, database, dashboard, chat or office-suite brands, no privacy law named, no personal data in any example table beyond made-up codes, and an AI never publishing or emailing a report, changing source data or deciding about a person);
- `./deploy.sh work-data` (also `workdata`), menu entry 27. It deploys once the site exists. `all` skips it with a note while `WORKDATA_DIST_ID` is empty, with no lookup and no summary line;
- the site's address in the backend's sign-in and checkout-return lists (`ALLOWED_ORIGINS`, `SITE_ORIGINS`), under both names, and the course id in the progress API (`CERT_IDS`);
- the edition in `aws-coding-courses/src/shared/courseSites.js` with `live: false` and `edition: 'working-with-ai'`, and in the shared course lists of the tests (`courses.test.js`, `shellBlocks.test.js`, `UnlockCard.test.js`, `auth.config.test.js`), `scripts/deploy.test.mjs` and `scripts/create-course-site.test.mjs`.

Course footers never list editions (`siblingsOf` leaves them out), so nothing links to it yet. It is not on the hub.

**What the code doesn't have yet:**

- **The edition can't be sold.** It is in none of the product lists, and its price tier is not decided (step 0). Until step 3, the unlock card says purchases open soon.

Run every step from the repo root on your Mac, with the **default** AWS profile.

## Decisions already made in the code

| What | Value | Why |
|---|---|---|
| Course folder and build name | `working-with-ai-data` (`COURSE=working-with-ai-data`, `npm run dev:working-with-ai-data`) | The core's id plus the sector |
| Plan and cert id | `working-with-ai-data` | One product per edition |
| Address | `work-data.aws-study-flashcards-app.com`, old name only for now | `<core subdomain>-<sector>.`, as for the other editions |
| `deploy.sh` names | `work-data` / `workdata`; id in `WORKDATA_DIST_ID` | Like `work-tech` / `worktech` |
| Mark and colour | `AI` (the core's), `#7ee0ff`; the eyebrow names the edition | Same subject as the core |
| Stripe env names (step 3) | `STRIPE_PRICE_WORKING_WITH_AI_DATA_COURSE_MONTHLY` / `_YEARLY` (proposed) | Like `TECH_BASICS_COURSE` |
| Footers | Editions are left out of every course's footer | A dozen sector editions would swamp it |
| Wording | Keeps the core's "employer"; no `reworded()` pairs | Data staff have employers |
| Sector tutorial | *AI with formulas, queries and dashboards* (`06-formulas-queries-and-dashboards.js`, slug `formulas-queries-and-dashboards`), Tutorial 6, and `make-the-case` is Tutorial 7 | The other Working with AI editions' layout |

## 0. Owner: decide the edition's price tier

Every course today is $11/month or $69/year and included in Pro. Sector editions are separate products, and their tier is not decided: the same as a course, a different price (a team or an analytics group often buys for several people), whether Pro includes them, and whether someone who owns the core, or Data Analytics Basics, gets anything off this edition. The nonprofit, finance, healthcare, government, corporate and tech editions wait on the same decision; one answer can cover all nine. Write the decision here, in the other launch docs if it covers them too, and in `docs/courses-roadmap.md` ("Sector editions"). Steps 1, 2 and 5 don't wait on it; step 3 does.

What the code assumes until then: the edition's `pricingLede` (in `index.js`) says "Pay monthly or yearly" and "Also included in Pro", and `hasCourseAccess` (`src/services/billing.js`) already opens every course, editions included, to `plan: 'pro'`. If the decision is a different price or no Pro, change that sentence in `index.js`, and for no Pro also `hasCourseAccess` and the pre-token Lambda's `ALL_PRODUCTS` (step 3).

## 1. Finish the content

Done (2026-12-11). The edition is written: its own Start here, every core tutorial's work ticket and check-the-AI step swapped for data-work versions (Tutorial 4's formula, query and code checks too), the sector tutorial registered as Tutorial 6 (a sales summary to check, a join that drops a new route, a chart caption rewritten to claim no cause, the "send the AI's weekly churn summary to every manager" ticket and a downloadable made-up orders table), `meta.json` `hours` 12, a full `course.test.js`, and the roadmap's table I ticked.

The owner's rules hold throughout: no live AI; made-up organizations, people and figures, labelled so, never a stock name (Contoso, Northwind, Acme and the like), a company from a film or show, or an obvious real company, and none of Data Analytics Basics' made-up organizations; no statistics (adoption, productivity, accuracy or breach numbers included); no AI, spreadsheet, database, dashboard (BI), chat or office-suite brands. No legal, privacy-law, statistical, financial or medical advice, and no law named as a verdict: the employer's policy, the data owner, the privacy office or the right person says what applies. People decide: an AI never publishes or emails a report or dashboard on its own, never changes source data on its own and never makes a decision about a person. No new outside fact unless its page is read on the day.

Before launch, have the owner read the edition once more; editing the core course later means running the editions' tests too (`npx vitest run src/courses/working-with-ai-data` in `aws-coding-courses/`).

## 2. Create the site (S3, CloudFront, DNS)

Read the plan first, then create:

```bash
node scripts/create-course-site.mjs --from typescript --to work-data
node scripts/create-course-site.mjs --from typescript --to work-data --apply
```

The script accepts this hyphenated name (`scripts/create-course-site.test.mjs` runs each sector edition's). The source certificate must cover the new name (a wildcard does); if it doesn't, the script stops before changing anything and prints the request command. Then ask Claude for a pull request that writes the new CloudFront id into `WORKDATA_DIST_ID` in `deploy.sh`, lets `./deploy.sh all` deploy it with its summary line (as `TECH_DIST_ID` does), and updates its row in `scripts/deploy.test.mjs`. Add the id to the Apps table in `CLAUDE.md`.

## 3. Make the edition sellable (after step 0)

A pull request lists the id everywhere a product is listed: `PRODUCTS` (`callables/coverage.js`), `PRODUCT_ENV` (`callables/index.js`), the pre-token Lambda's `ALL_PRODUCTS`, `PRICE_PRODUCTS` (`study-hub-stack.ts`), the setup script's `PRODUCTS` and `COURSES` in `scripts/access-codes.mjs`, with the price tier from step 0. Check that the setup script's interval-switch groups (`switchGroups`, at most 10 products each) still place it, the other editions included if they are sold too. Then:

```bash
node scripts/stripe-subscription-setup.mjs
node scripts/stripe-subscription-setup.mjs --apply --write-env
```

Then `cdk deploy` in `aws-backend/`.

## 4. Share image

Add a `working-with-ai-data` entry to `aws-study-homepage/scripts/build-share-images.mjs`, run it, and deploy the hub.

## 5. Deploy

```bash
./deploy.sh work-data
```

Check the bundle hash changed (`curl` the page), open Start here and every tutorial (`?unlocked` works only in dev builds, so sign in with an account that has access for the paid ones), mark the wrong lines in each check-the-AI step, work each ticket to the end, and download the Start here note and the sector tutorial's table. You can do this before step 3.

## 6. Go live

Ask Claude for the launch pull request. It sets `live: true` on the edition in `aws-coding-courses/src/shared/courseSites.js` (it still stays out of footers) and decides with the owner where the hub shows editions (for example, a "for your sector" line on the core's card). Deploy the hub and the edition after it merges.

## Not checked yet

- Start here reuses only the core's cited facts (NIST AI 600-1 and OWASP LLM09:2025), with the core's source objects and dates (read 2026-12-10). No new outside fact was added. Re-open them with the core's sources before launch.
- The steps were checked in the tests (jsdom) only, not yet clicked through in a browser.
- The Build it steps were written to work in any approved AI tool and were not tried in a specific product.
