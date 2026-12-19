# Launch: Tech Portuguese ↔ Tech English (portuguese.)

The second language course, after Tech Spanish ↔ Tech English (`docs/launch-tech-spanish.md`): software, DevOps and AWS vocabulary in **Brazilian Portuguese** and English, with the right register for a formal document, the team and slang. Start here plus eight modules, Start here and Module 1 free, $11/month or $69/year (renews automatically), included in Pro.

| Course | Course and plan id | Site |
|---|---|---|
| Tech Portuguese ↔ Tech English | `tech-portuguese` | **portuguese.levelupstudyhub.com** |

**What the code already has (the foundation pull request, 2026-12-16):**

- the course engine speaks a second language pair: `bothPt(en, pt)` in `aws-coding-courses/src/engine/i18n.js`, a full Brazilian Portuguese `STRINGS.pt` table (every engine word, "você", no em dashes or semicolons), `languagesIn` / `join` / `svgChart` / `missingTranslations` that follow whichever languages a text has, and `pt-BR` browsers starting in Portuguese. Tech Spanish is unchanged;
- the outline (`content/tech-portuguese/COURSE-OUTLINE.md`), one promise line per module;
- the glossary (`content/tech-portuguese/`): 207 terms in seven groups, the same ids as the Spanish list, each with a plain definition in both languages, the three registers and an example. `sources.mjs` lists every page read on 2026-12-16 (AWS pt_br docs, Git's `pt_BR.po`, VS Code's pt-BR language pack, GitHub's Portuguese glossary, Microsoft Learn pt-br, the Michaelis dictionary). A term no source backs is marked **to verify** in every output (176 of 207 today). `node build.mjs` writes `glossary.json` (also copied into the course), `flashcards.json` and `GLOSSARY.md`; `node validate.mjs terms/<group>.mjs` checks one group;
- the course folder (`aws-coding-courses/src/courses/tech-portuguese/`): `meta.json`, `index.js` (interface `['pt', 'en']`, Portuguese first, mark `ç`, FAQ with "Brazil or Portugal?", the shared price FAQ `pricingFaqPt()`), `glossary.js` (tables that mark unverified terms with °, `notes`, `traps`, `cardsFor`, `sourcesFor` and `termSources` for each step's `sources`), Start here written in full (why tech Portuguese mixes English, the three registers, Brazil not Portugal from Git's two translations, flashcards, a register drill, a Slack-to-client rewrite, a quiz; every outside fact cited under its step) and `modules.test.js` (both languages, step shapes, house style, sources read within a year, cards only from the glossary; the "every term practised" check switches on when all eight modules are in);
- `npm run dev:tech-portuguese`, the glossary freshness check in `courses.test.js`, and the course in the shared test lists (`courses.test.js`, `shellBlocks.test.js`, `UnlockCard.test.js`);
- `./deploy.sh portuguese` (also `tech-portuguese`), menu entry 28. `all` skips it with a note while `PORTUGUESE_DIST_ID` is empty, with no lookup and no summary line;
- `portuguese` in `NEW_NAME_SUBDOMAINS` (`auth.config.js`, identical in all seven apps), so every link goes to the levelupstudyhub.com name;
- the site's address in the backend's sign-in and checkout-return lists (`ALLOWED_ORIGINS`, `SITE_ORIGINS`) under both names, and the course id in the progress API (`CERT_IDS`);
- `courseSites.js` with `live: false`, and a "coming soon" card in the hub's Languages track (`NEW_COURSES` in `aws-study-homepage/src/data/catalog.js`).

**What the code doesn't have yet:** Modules 2 to 8 (Module 1, `01-git-everyday.js`, is in), the site, the product (prices, product lists), the share image.

Run every step from the repo root on your Mac, with the **default** AWS profile.

## Decisions already made

| What | Value | Why |
|---|---|---|
| Name | Tech Portuguese ↔ Tech English | Like Tech Spanish (owner, 2026-12-16) |
| Variety | Brazilian Portuguese only | The brief; European Portuguese is shown only so learners can spot it |
| Interface | Portuguese and English, Portuguese first | Owner, 2026-12-16 |
| Course folder, plan and cert id | `tech-portuguese` (`COURSE=tech-portuguese`) | Like `tech-spanish` |
| Address | `portuguese.levelupstudyhub.com`, new name only (bucket `portuguese.aws-study-flashcards-app.com`) | Owner, 2026-12-16; every new course site is on the new name (2026-12-12) |
| `deploy.sh` names | `portuguese` / `tech-portuguese`; id in `PORTUGUESE_DIST_ID` | Like `spanish` |
| Mark and colour | `ç`, `#2fbf71` | A letter of the language, as `ñ` for Spanish |
| Stripe env names (step 4) | `STRIPE_PRICE_TECH_PORTUGUESE_COURSE_MONTHLY` / `_YEARLY` | Like `TECH_SPANISH_COURSE` |

## 1. Write the modules (one pull request each)

Follow `content/tech-portuguese/COURSE-OUTLINE.md`. For each module: author it (the Spanish module of the same number is the template, not the text), run an independent test pass and a fact-check pass, and cite every outside fact in the step's `sources`, read on the day. Use only glossary terms (`term()` throws on a typo), keep the house style (no em dashes, no new semicolons; `modules.test.js` checks), and add the module to `tutorials` in `index.js`.

```bash
(cd aws-coding-courses && npx vitest run src/courses/tech-portuguese)
```

## 2. Verify the glossary with a native Brazilian reviewer

Before launch, a native Brazilian reviewer checks every term and the tone of every module. Work through the "Por verificar" list in `content/tech-portuguese/GLOSSARY.md`: for each term, either find and read a source (add it to `sources.mjs` and the term's `note`) or confirm it as common usage with the reviewer and keep the ° mark. Open questions already written in `sources.mjs`: `implantação` or `implementação` in a style guide, `o branch` or `a branch` today, `deletar` in the VOLP. Then:

```bash
(cd content/tech-portuguese && node build.mjs)
```

## 3. Create the site (S3, CloudFront, DNS)

Read the plan first, then create:

```bash
node scripts/create-course-site.mjs --from typescript --to portuguese
```

```bash
node scripts/create-course-site.mjs --from typescript --to portuguese --apply
```

It copies the live `typescript.levelupstudyhub.com` distribution, its bucket settings and its Route 53 records under `portuguese.levelupstudyhub.com` only (no old-name door), and ends with `PORTUGUESE_DIST_ID="<id>"`. If it reports "No Route 53 record to copy", point the name at the CloudFront domain it prints where the levelupstudyhub.com zone lives. Then ask Claude for a pull request that writes the id into `deploy.sh`, updates the `portuguese` row of `scripts/deploy.test.mjs` and fills in the CLAUDE.md Apps row.

## 4. Make it sellable (the owner runs the Stripe step)

A pull request lists `tech-portuguese` everywhere a product is listed: `PRODUCTS` (`callables/coverage.js`), `PRODUCT_ENV` (`callables/index.js`, `TECH_PORTUGUESE_COURSE`), the pre-token Lambda's `ALL_PRODUCTS`, `PRICE_PRODUCTS` (`study-hub-stack.ts`), the setup script's `PRODUCTS` and `COURSES` in `scripts/access-codes.mjs`. Check the interval-switch groups (`switchGroups`, at most 10 products each) still place it. Then the owner, with the live key in `STRIPE_SECRET_KEY`:

```bash
node scripts/stripe-subscription-setup.mjs
```

```bash
node scripts/stripe-subscription-setup.mjs --apply --write-env
```

Then `cdk deploy` in `aws-backend/` (copy `aws-backend/.env` from the main checkout in a worktree).

## 5. Share image

Add a `tech-portuguese` entry to `aws-study-homepage/scripts/build-share-images.mjs` (`host: 'portuguese.levelupstudyhub.com'`), then:

```bash
(cd aws-study-homepage && node scripts/build-share-images.mjs --site=tech-portuguese)
```

Commit `public/og/tech-portuguese.png`.

## 6. Deploy and check

```bash
./deploy.sh portuguese
```

Check the bundle hash changed, open Start here and every module in both interface languages, switch the language with the ES/EN-style switch (PT/EN), and finish one rewrite step per module.

## 7. Go live

The launch pull request moves the card from `NEW_COURSES` (`catalog.js`) to `OTHER_COURSES` (`aws-study-homepage/src/data/courses.js`) with its plan, url, `modules: 8`, `hours: 9` and `live: true`, keeps it in the Languages track (`COURSE_TRACK`), and sets `live: true` in `courseSites.js`. `check_live_links` refuses the hub and course deploys until `PORTUGUESE_DIST_ID` exists, so step 3 comes first. Deploy the course, then the hub.

## Not checked yet

- 171 of 207 glossary terms have no published source: they are Brazilian usage written from experience, marked "to verify", and need the native reviewer (step 2).
- The VOLP (Academia Brasileira de Letras) did not open without a browser, so no term cites it.
- Start here was checked in the tests (jsdom) only, not yet clicked through in a browser.
