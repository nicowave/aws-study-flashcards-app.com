# Launch: Working with AI to Level Up Your Career (work.)

The flagship of the **AI-first catalog** and the first course of the hub's **Work with AI** track (`docs/courses-roadmap.md`, "AI-first catalog", approved by the owner on 2026-12-10). For any office worker, in any sector, who uses an AI tool at work without having been shown how: AI makes you faster, a person stays in charge. Its site will answer at **work.aws-study-flashcards-app.com**.

**What the code already has:**

- the course folder (`aws-coding-courses/src/courses/working-with-ai/`) with its own Start here and all six tutorials (`how-ai-works` free; `learn-with-ai`, `ask-for-useful-work`, `read-what-the-ai-did`, `human-in-the-loop`, `make-the-case` paid, the last one the show-it piece with its downloadable one-page use-case template), and `course.test.js` for the owner's rules (no live AI, made-up examples labelled, sources read within the year, links with the old name);
- `./deploy.sh work`, which deploys once the site exists (`all` skips it with a note while `WORK_DIST_ID` is empty, with no lookup and no summary line);
- the site's addresses in the backend's sign-in and checkout-return lists (`ALLOWED_ORIGINS`, `SITE_ORIGINS`), under both names, and the course id in the progress API (`CERT_IDS`).

Every course footer shows the course as "coming soon" (`live: false` in `aws-coding-courses/src/shared/courseSites.js`), and the hub's card stays in `NEW_COURSES` (coming soon, no price, no link) as the first card of the Work with AI track.

**What the code doesn't have yet: the course can't be sold.** It is in none of the product lists. Until step 2, the unlock card says purchases open soon.

**Every planned tutorial is written** (Start here and 0 to 6, 10.5 hours in `meta.json`), so the unlock card uses the default "All N tutorials, including ..." line (no `unlock.allTutorials` label in `index.js`).

Run every step from the repo root on your Mac, with the **default** AWS profile.

## Decisions already made in the code

| What | Value | Why |
|---|---|---|
| Course folder and build name | `working-with-ai` (`COURSE=working-with-ai`, `npm run dev:working-with-ai`, `./deploy.sh work`) | The course's own name. `work` is the site's subdomain. |
| Plan and cert id | `working-with-ai` | Plain ids for the skills-for-work catalog, no `-for-aws` |
| Address | `work.aws-study-flashcards-app.com`, old name only for now | The owner's choice on 2026-12-10; `work-<sector>.` is kept for the editions |
| Stripe env names (step 2) | `STRIPE_PRICE_WORKING_WITH_AI_COURSE_MONTHLY` / `_YEARLY` (proposed) | Like `TECH_BASICS_COURSE` |
| Price | $11/month or $69/year, renews automatically, included in Pro | Same as every course. Edition pricing is still to be discussed. |

## 1. Create the site (S3, CloudFront, DNS)

Read the plan first, then create:

```bash
node scripts/create-course-site.mjs --from typescript --to work
node scripts/create-course-site.mjs --from typescript --to work --apply
```

Then ask Claude for a pull request that writes the new CloudFront id into `WORK_DIST_ID` in `deploy.sh`, lets `./deploy.sh all` deploy `work` with its summary line (as `TECH_DIST_ID` does), and updates the rows in `scripts/deploy.test.mjs`. Add the id to the Apps table in `CLAUDE.md`.

## 2. Make the course sellable

A pull request lists `working-with-ai` everywhere a product is listed: `PRODUCTS` (`callables/coverage.js`), `PRODUCT_ENV` (`callables/index.js`), the pre-token Lambda's `ALL_PRODUCTS`, `PRICE_PRODUCTS` (`study-hub-stack.ts`), the setup script's `PRODUCTS` and `COURSES` in `scripts/access-codes.mjs`. Check that the setup script's interval-switch groups (`switchGroups`, at most 10 products each) still place it. Then, as for Tech Basics:

```bash
node scripts/stripe-subscription-setup.mjs
node scripts/stripe-subscription-setup.mjs --apply --write-env
```

Then `cdk deploy` in `aws-backend/`.

## 3. Share image

Add a `working-with-ai` entry to `aws-study-homepage/scripts/build-share-images.mjs`, run it, and deploy the hub. The same run redraws the hub's own `public/og-image.png`, whose track chips now start with Work with AI (the retired "AI at Work" chip is gone from the script, not yet from the committed image).

## 4. Deploy

```bash
./deploy.sh work
```

Check the bundle hash changed (`curl` the page), open Start here and every tutorial (`?unlocked` works only in dev builds, so sign in with an account that has access for the paid ones), mark the wrong lines in each check-the-AI step, work each ticket to the end and download the use-case template in Tutorial 6. You can do this before step 2.

## 5. Go live

Ask Claude for the launch pull request. It:

- sets `live: true` in `aws-coding-courses/src/shared/courseSites.js`;
- moves the hub's card from `NEW_COURSES` (`aws-study-homepage/src/data/catalog.js`) to `OTHER_COURSES` in `courses.js`, with its plan, url, counts and `live`, keeping its track (`work-with-ai`) in `COURSE_TRACK`.

Deploy the hub and every course after it merges.

## Not checked yet

- Sources were read on 2026-12-10. `nvlpubs.nist.gov` (NIST AI 600-1) could not be reached directly from the session; the PDF was read through a fetching service. `help.openai.com` could not be reached at all, so the course states nothing from it. Re-open the NIST PDF yourself before launch.
- The steps were checked in the tests (jsdom) only, not yet clicked through in a browser.
- The Build it steps were written to work in any approved AI tool and were not tried in a specific product.
