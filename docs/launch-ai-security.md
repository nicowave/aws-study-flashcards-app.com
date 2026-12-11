# Launch: AI Security (ai-security.)

The second course of the hub's **Work with AI** track (`docs/courses-roadmap.md`, "AI-first catalog", approved by the owner on 2026-12-10), after the flagship Working with AI to Level Up Your Career. For any office worker whose team uses AI tools: what goes wrong, what can go into which tool, instructions hidden in content, AI agents and their permissions, and what to do when something goes wrong. Defence and habits only: no attack recipes, nothing about getting around an employer's controls, and no Build it step tests or attacks a real system. Its site will answer at **ai-security.aws-study-flashcards-app.com**.

**What the code already has:**

- the course folder (`aws-coding-courses/src/courses/ai-security/`) with its own Start here (free, with a downloadable personal AI security checklist), Tutorial 1 (`what-goes-wrong`, free) and Tutorials 2 to 5 (`what-goes-where`, `prompt-injection`, `agents-and-permissions`, `policy-and-incidents`, the last with the downloadable one-page team AI rules sheet), checked by `course.test.js`;
- `./deploy.sh ai-security` (also `./deploy.sh aisec`), which deploys once the site exists (`all` skips it with a note while `AISEC_DIST_ID` is empty, with no lookup and no summary line);
- the site's addresses in the backend's sign-in and checkout-return lists (`ALLOWED_ORIGINS`, `SITE_ORIGINS`), under both names, and the course id in the progress API (`CERT_IDS`).

Every course footer shows the course as "coming soon" (`live: false` in `aws-coding-courses/src/shared/courseSites.js`), and the hub's card stays in `NEW_COURSES` (coming soon, no price, no link) as the second card of the Work with AI track. The flagship's closing note already links to it.

**What the code doesn't have yet: the course can't be sold.** It is in none of the product lists. Until step 2, the unlock card says purchases open soon.

**Every planned tutorial is written.** The unlock card uses the default "All N tutorials, including ..." line, and `meta.json` `hours` (8.5) is the sum of the tutorials'.

Run every step from the repo root on your Mac, with the **default** AWS profile.

## Decisions already made in the code

| What | Value | Why |
|---|---|---|
| Course folder and build name | `ai-security` (`COURSE=ai-security`, `npm run dev:ai-security`, `./deploy.sh ai-security`) | The course's own name, also its subdomain |
| Plan and cert id | `ai-security` | Plain ids for the skills-for-work catalog, no `-for-aws` |
| Address | `ai-security.aws-study-flashcards-app.com`, old name only for now | The roadmap's site names; `ai-security-<sector>.` is kept for the editions |
| Mark and colour | `SEC`, `#7ee0ff` | The hub's card in `catalog.js` |
| Stripe env names (step 2) | `STRIPE_PRICE_AI_SECURITY_COURSE_MONTHLY` / `_YEARLY` (proposed) | Like `TECH_BASICS_COURSE` |
| Price | $11/month or $69/year, renews automatically, included in Pro | Same as every course. Edition pricing is still to be discussed. |

## 1. Create the site (S3, CloudFront, DNS)

Read the plan first, then create:

```bash
node scripts/create-course-site.mjs --from typescript --to ai-security
node scripts/create-course-site.mjs --from typescript --to ai-security --apply
```

The script accepts a hyphen in the name (`--to` must match `^[a-z0-9-]+$`). Then ask Claude for a pull request that writes the new CloudFront id into `AISEC_DIST_ID` in `deploy.sh`, lets `./deploy.sh all` deploy `ai-security` with its summary line (as `TECH_DIST_ID` does), and updates the rows in `scripts/deploy.test.mjs`. Add the id to the Apps table in `CLAUDE.md`.

## 2. Make the course sellable

A pull request lists `ai-security` everywhere a product is listed: `PRODUCTS` (`callables/coverage.js`), `PRODUCT_ENV` (`callables/index.js`), the pre-token Lambda's `ALL_PRODUCTS`, `PRICE_PRODUCTS` (`study-hub-stack.ts`), the setup script's `PRODUCTS` and `COURSES` in `scripts/access-codes.mjs`. Check that the setup script's interval-switch groups (`switchGroups`, at most 10 products each) still place it. Then, as for Tech Basics:

```bash
node scripts/stripe-subscription-setup.mjs
node scripts/stripe-subscription-setup.mjs --apply --write-env
```

Then `cdk deploy` in `aws-backend/`.

## 3. Share image

Add an `ai-security` entry to `aws-study-homepage/scripts/build-share-images.mjs`, run it, and deploy the hub.

## 4. Deploy

```bash
./deploy.sh ai-security
```

Check the bundle hash changed (`curl` the page), open Start here and every tutorial (`?unlocked` works only in dev builds, so sign in with an account that has access for the paid ones), mark the wrong lines in each check-the-AI step, work each ticket to the end and download the checklist in Start here. You can do this before step 2.

## 5. Go live

Ask Claude for the launch pull request. It:

- sets `live: true` in `aws-coding-courses/src/shared/courseSites.js`;
- moves the hub's card from `NEW_COURSES` (`aws-study-homepage/src/data/catalog.js`) to `OTHER_COURSES` in `courses.js`, with its plan, url, counts and `live`, keeping its track (`work-with-ai`) in `COURSE_TRACK`.

Deploy the hub and every course after it merges.

## Not checked yet

- Sources were read on 2026-12-10 through a fetching service: the OWASP Top 10 for LLM Applications 2025 list and its LLM01, LLM02, LLM06 and LLM09 pages, and the NIST AI 600-1 and NIST AI 100-1 PDFs on `nvlpubs.nist.gov`. Re-open them yourself before launch. The NIST AI RMF overview page on `www.nist.gov` returned text that did not look like NIST's own page, so the course cites the PDFs only.
- Tutorials 2 to 4 were reviewed later that day without a fresh fetch (the fetching service had run out of credits, and `genai.owasp.org` and `nvlpubs.nist.gov` are outside the session's network), so their text was held to the quotes their writers recorded at the top of each file. Before the pull request, every quoted phrase in the six files' headers was matched word for word against the page copies fetched that day (OWASP's pages, partly through the OWASP project's own GitHub source for them, NIST AI 600-1, NIST AI 100-1 and NIST IR 8053): none was missing. Re-open every cited page before launch anyway; Tutorial 5 cites none.
- "Shadow AI" is explained in plain words with no source: no page that defines it was read.
- The steps were checked in the tests (jsdom) only, not yet clicked through in a browser.
- The Build it steps were written to work in any approved AI tool and were not tried in a specific product. They only ask the learner to look at settings and connections.
