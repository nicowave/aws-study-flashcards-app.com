# Courses roadmap: December 2026

Living tracker for getting the Level Up Study Hub courses (`aws-coding-courses/`) as complete as possible **before 25 December 2026**, so that in 2027 the platform stands next to others with similar content, made for a narrower audience: people learning to code in order to work with AWS.

- **How to update this file:** when a pull request opens, write its number next to the item; when it merges, tick the item and add the date. Anything unfinished, untested or uncertain is said in the item, not left out.
- **To change the priorities:** edit the order in "Priority order" below (or comment on the pull request). Work follows this file as it is on `main` that day.

Legend: `[ ]` to do · `[~]` in a pull request · `[x]` merged · **Code** = a pull request in this repo · **Owner** = only Nico can do it (deploys from the Mac, Stripe, AWS resources).

## Where things stand

Checked against `main` on 2026-11-28 (commit `69c1172`).

| Course | Tutorials on `main` | Hours shown | Live | In flight (other session) |
|---|---|---|---|---|
| Bash for AWS | 7 (+ Start here) | 23 | yes | none |
| Python for AWS | 7 (+ Start here) | 30 | yes | none |
| JavaScript for AWS | 6 (+ Start here) | 29 | yes | none |
| TypeScript for AWS | 4 (+ Start here); 5 with this pull request | 21; 27 with it | yes | none |
| Tech Spanish ↔ Tech English | 8 modules + Start here | 8 | **no** (written; launch waits on the owner) | none |

**In flight, not to be written twice.** Bash 5, Python 5 and JavaScript 5 are written, tested and reviewed, and arrive with the pull request that made this edit (branch `claude/confident-franklin-osujab`, 2026-11-28); the three rows above show the course as it is once that merges. TypeScript 4 followed in its own pull request from the same branch on 2026-11-28, so nothing is in flight in that session any more; the TypeScript row above shows the course once that merges.

- [x] Bash 5: "Deploy many sites, and tell the truth" (multi-site deploy, honest summary, testing with a pretend `aws`)
- [x] Python 5: "Summarize support tickets with Amazon Bedrock" (adds a pretend `bedrock-runtime` client to the practice engine)
- [x] JavaScript 5: "Photo uploads without a server" (presigned URLs; adds a pretend `@aws-sdk/s3-request-presigner`, S3 over the pretend `fetch`, and file inputs in page probes)
- [x] TypeScript 4: "A typed API, end to end" (no engine change beyond `NODEJS_24_X` in the pretend CDK and two typings)

Tutorials below are numbered after these. If one of them changes scope, the tutorial after it is re-checked for overlap before it is written.

## What "finished" means

A course is finished for December when its tutorials take a learner from the first line to work they could show an employer, with no gap that a comparable general course fills and this one skips. Every tutorial keeps the house format: practice steps with checks, exam tips, a quiz, flashcards and a "Build it for real" step on the learner's own AWS account.

"Comparable courses" below means the usual syllabus of general-purpose beginner courses in that language and of AWS's own developer training; it is a judgement from their public outlines, not a line-by-line audit.

### Bash for AWS — finished at 8 tutorials

Has: commands, pipes, variables, `if`, loops, exit codes, cron, `grep`/`awk`/`sort`/`uniq`/`cut`, functions, `tar`, `set -euo pipefail`, `jq`, S3, CloudFront, Secrets Manager.

Comparable courses also cover, and this one does not yet: arrays, `case` and option parsing; `sed`, `find` and `xargs`; file permissions and users; working on a remote server over SSH; processes, signals and `trap`. On the AWS side: EC2 from the command line, `--query`, CloudWatch Logs.

| # | Tutorial | Why | Practice-engine needs |
|---|---|---|---|
| 5 | Deploy many sites, and tell the truth | Done 2026-11-28 | Added: commands found through `PATH`, indexed arrays, `case`, exported variables, Bash 5.2's `set -e` rules |
| 6 | The server fleet report: list EC2 instances, find the untagged and the forgotten, stop the dev ones at night | Done 2026-11-29 | Added: a pretend `aws ec2` (`describe-instances`, `stop-instances`, `start-instances`, `terminate-instances`, `create-tags`, `wait`), real JMESPath for `--query`, `getopts`, `date -v`. The scripts run on Bash 3.2 (the Mac): no associative arrays |
| 7 | **First day on a new server**: a setup script that is safe to run twice (users, permissions, a config file edited in place, a service started) | Written 2026-11-29 (pull request pending) | Added: server mode (`scenario.system`: root-owned folders, enforced permissions, a real `sudo`, accounts in `/etc/passwd`), `chmod`/`chown` with owners in `ls -l`, `sed -i`, `find -perm`, `xargs -0 -r`, here-documents, a pretend systemd (`systemctl`, `journalctl`); from its review: `chgrp`, `cmp`, `diff`, `mkdir -m`, `ls -R`, brace expansion, `$EUID`, `$(< file)`, `[[ ]]` that compares quoted text literally |
| 8 | **Watch the logs from your desk**: search CloudWatch Logs, send your own metric, clean up after yourself with `trap` | Closes the loop from tutorial 2 (logs on a disk) to where logs live on AWS; `trap` and temp files finish the "safe scripts" thread | Pretend `aws logs filter-log-events / tail`, `aws cloudwatch put-metric-data`; `trap`, `mktemp` |

### Python for AWS — finished at 8 tutorials

Has: values, text, lists, dictionaries, loops, functions, files, CSV, dates, boto3 (STS, EC2, S3, SNS, DynamoDB), paginators, error handling, HTTP, certificates, Lambda handlers, event-driven code, idempotency.

Comparable courses also cover, and this one does not yet: automated tests; classes and dataclasses; modules, packages, virtual environments and `pip`; type hints; logging; command-line arguments. On the AWS side: queues (SQS), retries and dead-letter queues.

| # | Tutorial | Why | Practice-engine needs |
|---|---|---|---|
| 5 | Summarize support tickets with Amazon Bedrock | Done 2026-11-28 | Added: pretend `bedrock-runtime` (Converse), `practice.aws.checkpoint()` / `restore()` |
| 6 | **Test it before it ships**: tests for the upload pipeline's checks, a pretend AWS in the tests, logs you can read at 3 a.m. | Testing is the largest single gap against comparable courses, and employers ask for it first | `unittest` and `unittest.mock` ship with Python, so possibly none; to confirm: test output shown clearly, and a check that can tell passing tests from no tests |
| 7 | **A queue between two jobs**: SQS between the upload and the slow work, retries, a dead-letter queue, partial batch failures; messages as dataclasses | Queues are how AWS systems survive failure and a staple of the Developer Associate exam; dataclasses and type hints arrive with a real use | Pretend `sqs` client in `practice_aws.py` (send, receive, delete, visibility timeout, redrive) and SQS events for `invoke` |
| 8 | **Your own tool, packaged**: turn the scripts into one command with `argparse`, modules, a virtual environment and `pip install` | The step from "scripts" to "a tool a colleague can install"; covers modules and packaging, which every general course has | Several files importing each other (to confirm), command-line arguments for a run; `pip` and virtual environments are taught in "Build it" only |

### JavaScript for AWS — finished at 8 tutorials

Has: HTML/CSS/JS, the DOM, events, JSON, `localStorage`, `fetch`, Promises, `async`/`await`, timers, retries, forms, Lambda handlers for HTTP, CORS, JSON Web Tokens, Cognito, DynamoDB, SES.

Comparable courses also cover, and this one does not yet: automated tests; array methods in depth (`map`/`filter`/`reduce`, sorting, grouping); modules and npm; classes; a front-end framework (React). On the AWS side: DynamoDB data modelling (queries, indexes, pages), scheduled jobs.

| # | Tutorial | Why | Practice-engine needs |
|---|---|---|---|
| 5 | Photo uploads without a server (presigned URLs) | Done 2026-11-28 | Added: pretend presigner, S3 over `fetch`, `practice.chooseFile` |
| 6 | **Test the API before your users do**: tests for the contact-form and study-tracker handlers, every status code, a pretend DynamoDB | Same gap as Python: no testing anywhere in the course | `node:test` and `node:assert` in the node runtime (neither is importable today); test results in the check |
| 7 | **Design the data: one table, many questions**: keys, `Query`, an index, pages with `LastEvaluatedKey`, shaping results with `map`/`filter`/`reduce` | Tutorials 3–4 use DynamoDB one item at a time; real apps need modelling, and array methods get a full workout | `QueryCommand` with a global secondary index and paging in the pretend DynamoDB (to confirm what exists) |
| 8 | **The weekly digest**: a scheduled Lambda that reads the week's activity and emails each person a summary | Scheduled, no-user-waiting code is the other half of serverless; uses modules, dates and SES together | A scheduled (EventBridge Scheduler) event for `invoke`; SES exists. Probably small |

React is not a tutorial here: it is a course of its own, decided 2026-11-28 (see "React for AWS" below).

### TypeScript for AWS — finished at 6 tutorials (owner agreed 2026-11-30; was 7)

Has: annotations, interfaces, unions, optional properties, strict null checks, type guards, generics, async iteration, exhaustive `switch`, the AWS SDK v3, classes, the CDK, CI/CD.

Comparable courses also cover, and this one does not yet: `unknown` and validating data at run time; utility types (`Pick`, `Omit`, `Partial`, `Record`), `satisfies`, `as const`; testing typed code; typed errors. On the AWS side: testing a CDK stack, typed events between services.

| # | Tutorial | Why | Practice-engine needs |
|---|---|---|---|
| 4 | A typed API, end to end | Done 2026-11-28 | Added: `NODEJS_24_X` in the pretend CDK, `requestContext.domainPrefix` in the practice `aws-lambda` typings |
| — | ~~Never trust input~~ | **Dropped (proposed 2026-11-29, owner to confirm).** TypeScript 4 already teaches `unknown`, type guards, Result types and `Pick`/`Omit`/`Partial`/`Record`; a tutorial on what is left (`satisfies`, `as const`) would mostly repeat it. Those two move into "Events and queues, typed" | — |
| 5 | **Test the stack**: assertions on the CDK template (no public bucket, the right table keys) and handler tests | The CDK tutorial deploys untested infrastructure; this is what a team reviews before `cdk deploy` | Pretend `aws-cdk-lib/assertions` (`Template.fromStack`, `hasResourceProperties`, `resourceCountIs`); `node:test` from JavaScript 6, so it comes after it |
| 6 | **Events and queues, typed**: one event catalogue shared by sender and receiver (`as const`, `satisfies`), SQS between two Lambdas, defined in the CDK | Discriminated unions earn their keep across a service boundary; adds the queue pattern to this course | Pretend `@aws-sdk/client-sqs`, CDK `sqs.Queue` and `SqsEventSource`, SQS events for `invoke` |

### Tech Spanish ↔ Tech English — finished when it is live

All 8 modules and Start here are written. What is left is the launch, in `docs/launch-tech-spanish.md`; every step there creates AWS or Stripe resources or deploys, so every step is the owner's.

- [x] **Code:** pre-launch read of all 9 modules as a learner in both interface languages, in a real browser. Done 2026-11-28 (#100): no wrong answers, AWS facts or crashes; a quiz that lost its options to Markdown and several writing checks fixed. Not checked: sign-in, checkout and saved progress with a real account, Safari, a native reader from each region.
- [x] **Code:** the judgement calls listed in #100, decided 2026-12-08 (the owner asked for the course to be finished):
  - **Counts:** the course is 8 modules plus Start here, everywhere. The unlock card says "All 8 modules: Module 1 is free, and unlocking opens the other 7: …" and `pricingLede` "All 8 modules plus Start here", both computed from the module list; the hub card says 8 modules, ~9 hours (the modules' own hours add up to 9.25; `meta.json` said 8); the share-image chip says "First module free", as the other courses' do (it is redrawn at the launch's share-image step).
  - **Writing steps:** every rewrite step now says, in both languages, that the check looks only for the key terms, the words to avoid and the length, and cannot judge grammar or tone, so compare with the model answer; the pass message no longer says "Well written".
  - ***Cachear*:** team talk, as Module 2 teaches. The glossary no longer also lists it as slang (exception and cache: no slang form), and Module 8's item stays slang because of *loguear*, the glossary's slang word, which its explanation now says.
  - **Flashcard chips:** the glossary group's name and the direction ("Inglés → español"), in the interface language. Other courses' tags show as before.
  - Also: Spanish percentages written one way (12%, not 12 %); three "Change this:" terms shown to learners without their accents (*se cayó*, *depósito*, *cuenta raíz*).
  - Still open, not blocking: "AWS's Spanish docs say…" has no links (`sources.mjs` has them); scenario dates are written for 2026; "~0.5 h" uses a decimal point in Spanish too; the glossary's `pending` source checks (Fundéu, DLE, docs.github.com/es); a native reader from each region.
- [x] **Owner:** create the site: done 2026-11-26 on the old name (CloudFront `ED5TOS0C03S4Z`, `SPANISH_DIST_ID`)
- [x] **Owner:** its levelupstudyhub.com twin (`create-course-site.mjs --from typescript --to spanish --apply`, `E3SCMI1YVMVE7Z` in `SPANISH_NEW_DIST_ID`, 2026-12-15; owner decision 2026-12-12: every course site on the new name)
- [ ] **Owner:** Stripe prices in `aws-backend/.env`, then `cdk deploy`
- [ ] **Owner:** redraw the share image with the new address, `./deploy.sh hub`, `./deploy.sh spanish`
- [ ] **Code, after the owner's steps:** flip `live: true` (hub `courses.js`, `courseSites.js` and its footer test in `courses.test.js`, `llms.txt`, where its "Coming soon" line goes), as step 5 of the launch doc says

### React for AWS — a new course, 2027 or earlier

Decided by the owner on 2026-11-28: React becomes its own course, in 2027 or sooner if December allows. It follows JavaScript for AWS (and uses TypeScript for AWS where types help), for the learner who can build a page and an API and now needs what most front-end job postings ask for.

Outline confirmed by the owner on 2026-12-01 (five tutorials; Tutorial 1 stays as the short free first component).

| # | Tutorial | Why | Status |
|---|---|---|---|
| 1 | Your first component (free) | JSX and one component, short, so the practice runtime ships with the course | [x] 2026-12-01 (#139) |
| 2 | The flashcard page, as components | Same app as JavaScript 1, so the only new thing is React: components, props, lists and keys, state, lifting state up, localStorage | [x] 2026-12-01 (#141) |
| 3 | Data from an API: effects, loading and error states | The status dashboard's lessons, the React way | [x] 2026-12-01 (#142) |
| 4 | Forms, sign-in with Cognito and protected pages | What every real app has | [x] 2026-12-02 (#145) |
| 5 | Ship it: build, S3 + CloudFront, a pipeline | Hosting a single-page app is where AWS comes in (routing fallbacks, cache rules) | [x] 2026-12-04 (#146) |

**What it needs before a tutorial can be written:**

- **Code:** a `react` practice runtime. Today's web runtime runs classic scripts only (no modules, no JSX), so this means compiling JSX in the browser (the TypeScript compiler already in the engine can do it) and loading React into the sandboxed page, with the same probe and check shape as `web`. This is the largest engine job on this page; the first step is a short trial to find out how large.
- **Code:** a course folder, site id and plan wired the way Tech Spanish was (backend lists, `deploy.sh`, hub card as "coming soon").
- **Owner:** the name (`react.`), the site (`create-course-site.mjs`), Stripe prices, `cdk deploy`, deploys.

**Engine, started 2026-12-01 (owner moved React up after the December plan was done):** the `react` practice runtime merged (#137). The course scaffold (plan `react-for-aws`, site react. not created yet, coming soon on the hub, backend lists in code only, launch runbook `docs/launch-react.md`) merged (#139). Tutorials 2 (#141), 3 (#142), 4 (#145) and 5 (#146) merged: the course is complete. Next are the owner's launch steps in `docs/launch-react.md`.

**Feasibility trial, 2026-11-30** (a throwaway prototype, not merged): feasible, about 1.5 to 2.5 weeks of engine work.

- **Approach:** extend the `web` runtime. The TypeScript compiler already in the engine compiles `.jsx`/`.tsx` to CommonJS; a small loader in the page runs each file as a classic script; React 19 is one IIFE file built from npm with esbuild and hosted on our sites. The loop guard, the probe, `practice.*`, the pretend `fetch`, storage and `courses.test.js` work unchanged, in Chromium and in jsdom.
- **Rejected:** React 18's UMD builds (18.3.1 is its last release), Preact (learners would see another library's errors), an ES-module page (needs the same build work, and jsdom in the tests cannot run modules).
- **Measured:** the existing 1,523 tests stay green with the prototype in place; a check takes 0.6 to 0.8 s (an effect-cleanup check about 4 s by design); the development build of React adds 207 KB gzipped; learners who only took JavaScript would download the TypeScript compiler (1.6 MB gzipped) the first time.
- **Engine tasks:** runtime build script and hosting (small); compiler React mode and types (small); page builder, loader and error mapping (medium); refuse to run a page with JSX syntax errors (small); runtime naming and shape checks (small); page console (small); tests and CLAUDE.md (medium); course scaffolding like Tech Spanish's (medium).
- **Unverified:** CDN availability (blocked in that session), timings on a real network and device, how Firefox, Safari and CloudFront show cross-origin errors.
- **Outline as proposed:** 1. the flashcard page as components (free); 2. data from an API (effects, loading, errors, cleanup); 3. sign-in with Cognito and protected pages, calling Tutorial 4's API; 4. ship it (Amplify Hosting, or S3 + CloudFront with a pipeline). Out on purpose: Next.js, server rendering, Redux and similar, React Native.

## GIS track: confirmed by the owner (2026-12-08)

**Status: outline confirmed, trial done (2026-12-08).** The owner chose every recommendation below ("Decisions for the owner"). The Leaflet trial is done ("Leaflet trial" below). No lesson, site, plan id or Stripe price exists yet. The hub already shows the track as "coming soon" at `/gis/` (`aws-study-homepage/src/data/gis.js`): five courses with no prices and no dates. The gamepad's fifth skill key, Map, waits for the first of them.

**What makes this track different from the coding courses.** Three of the five courses on the hub promise little or no code ("Understanding GIS: No code needed"), and the hub's FAQ says the track does not need AWS. So the house format changes in two places. Practice steps become **map tasks** checked by geometry, not only code checked by tests. The "Build it for real" step happens **in QGIS on the learner's computer**, not on an AWS account. Everything else stays the same: free first tutorial, checks, quiz, flashcards, sources, one tutorial per pull request.

### Course order (proposed)

| # | Course (hub title) | Level | Why in this place | Runs on |
|---|---|---|---|---|
| 1 | Understanding GIS | Beginner | Every other course assumes it: vector and raster data, coordinate systems, free data. It also backs the Map key. | New map-task steps + Build it in QGIS |
| 2 | Building Open-Source GIS Web Apps | Intermediate | Closest to what the engine already does (web, react and node runtimes) and to the audience of the coding courses. Recruiters for map and location companies ask for this. | Existing web/react runtimes + a map library + SQL with PostGIS (see the engine table below) |
| 3 | Practical GIS in the Real World | Beginner | Analysis (buffers, overlays, spatial joins, travel distance) on top of course 1, with no code | Map tasks + an analysis tool panel |
| 4 | GIS for Real Estate | Beginner to intermediate | Applies 1 and 3 to parcels, zoning and flood maps. Needs real public data with clear licences, so it comes after the engine has a data pipeline. | Same as 3 |
| 5 | GIS for International Development | Intermediate | Satellite imagery and indicators: the heaviest data and the most raster work | Raster steps; maybe Python (see below) |

Trade-off for the first place. **Understanding GIS first:** it fits the hub's promise and the beginner audience, and it backs the Map key. The cost is the most new engine work (map-task steps), with nothing to sell for a while. **Web Apps first:** it ships sooner on runtimes we already have and reaches developers who already buy the coding courses. The cost is that beginners wait, and the hub's order changes. **Recommendation: Understanding GIS first.** Build its map engine so that course 2 reuses it.

### Where it lives (proposed)

In `aws-coding-courses/`, the same tutorial engine, one course folder per course (`src/courses/understanding-gis/` …), built once per site as today.

- **One site per course** (like every coding course): no build or deploy changes. `create-course-site.mjs`, a plan id per course and Pro covering it all work as they do now. The cost is five more sites and distributions over time.
- **One `gis.` site for the whole track:** one address to remember. The cost is real engine work: today one build is one course, so the site would need a course picker and progress per course.
- **Recommendation:** one site per course, under names the owner picks (for example `maps.` for Understanding GIS). Plan ids follow the `<x>-for-aws` naming only where AWS really is in the course, so these would be plain ids such as `understanding-gis`.

### Outline of the first course: Understanding GIS (six tutorials, proposed)

| # | Tutorial | What the learner does in the browser | Build it in QGIS |
|---|---|---|---|
| 1 | What a GIS is: places plus facts about them (free) | Open a map with three layers, click features, read the attribute table, change the layer order and see what it hides | Install the current QGIS Long Term Release, open the same data, style one layer |
| 2 | Vector data: points, lines, polygons and GeoJSON | Fix broken GeoJSON with a live map beside it: latitude and longitude swapped, a ring that doesn't close, a self-crossing polygon, a hole wound the wrong way. Each fix is checked by geometry, not by text. | Load a GeoJSON and a GeoPackage and fix invalid geometry with the Processing tools |
| 3 | Where on Earth: datums, coordinate systems and projections | Measure one field in degrees, in Web Mercator and on the ellipsoid, and see why only one is right. Pick a projected system for a city. See how an area drifts when the projection is wrong. | Set the project's coordinate system, reproject a layer, measure on the ellipsoid |
| 4 | Raster data: grids, cells and elevation | Read cell values, resolution and NoData on a small elevation grid; reclassify it and compare a slope picture | Load a DEM, make a hillshade and a slope layer |
| 5 | Asking the map questions | Attribute queries and spatial queries: select by location, near, inside, buffer. Counted by the check on the learner's selection. | Select by expression, select by location, save the selection as a new layer |
| 6 | Free data, licences and a map people can read | Choose sources by licence and coverage (OpenStreetMap, US Census TIGER/Line, Natural Earth, satellite programmes), write the attribution, classify values and pick a legend that tells the truth | A print layout with title, legend, scale bar, source and attribution, exported to PDF |

Each tutorial keeps the house extras (exam-style tips become "on the job" tips, since there is no exam), a quiz and flashcards. The GIS meaning of a term comes first and the acronym second, so CRS (coordinate reference system), EPSG and DEM (digital elevation model) are always explained.

### Practice engine: what it needs and how big

| Piece | For | What it is | Rough size |
|---|---|---|---|
| Map preview | all courses | A map in the practice page from a vendored library. **Leaflet 1.9.4** (BSD-2-Clause; 2.0 is still in beta) draws in the DOM and SVG, so jsdom tests have a chance. **MapLibre GL JS 6.21.0** (BSD-3-Clause) needs WebGL, which jsdom lacks, and ships as ES modules only (`dist/*.mjs`; read in the npm package, 2026-12-08), while the `web` runtime runs classic scripts. Proposal: Leaflet for course 1, MapLibre in the `react` runtime for course 2, after a trial. | medium |
| Offline basemap and data | all | No live tile servers in practice pages (the page is sandboxed, and the OpenStreetMap Foundation's tile policy must be read before any use). Small bundled datasets with their licence and attribution: Natural Earth, US Census TIGER/Line, OpenStreetMap extracts (ODbL: attribution and share-alike). | medium; a size budget per course |
| Geometry for checks | all | Checks measure the learner's geometry instead of comparing text. **Turf 7.5.1** (MIT) for area, length, point in polygon, buffer and validity; **proj4 2.23.0** (MIT) for reprojection, with a short list of EPSG definitions. | small to medium |
| Map-task step kinds | 1, 3, 4, 5 | New step kinds in the way `register` and `rewrite` were added for Tech Spanish: `geojson` (edit data with a live map), `map-pick` (click or select features), `measure`, `query` (attribute and spatial query builder in QGIS expression style), `raster` (a small grid to read and reclassify). Shape checks in `validate.js`, tests like `courses.test.js`. | large |
| SQL with real PostGIS | 2 | **PGlite 0.6.2** (Postgres in WebAssembly, Apache-2.0) with **`@electric-sql/pglite-postgis` 0.3.2**, which bundles **PostGIS 3.7.0** (from `postgis.control` in the package). Its README says **"EXPERIMENTAL"** and that the bundle is **GPL-2.0-or-later**, so hosting it on our sites means following the GPL for that file (offer its source). It is a **20 MB** download (`postgis.tar.gz`). This is real PostGIS, not a pretend one, which matters for a practitioner's course. A quick trial in this session was not allowed to run, so speed and memory are still unknown. | medium to large, after a trial |
| Python geo stack | 5, maybe 2 | Pyodide **0.29.5**, the version the Python course already pins, has in its `pyodide-lock.json`: shapely 2.0.7, pyproj 3.7.2, geopandas 1.1.1, fiona 1.9.5, rasterio 1.4.3, libgdal 3.8.3, libgeos 3.12.1, libproj 9.6.2, xarray, h3. There is no pyogrio, so geopandas reads files through fiona. Not tried in a browser yet. | small to medium |
| Course scaffold | each course | Folder, site id, plan id, backend lists, `deploy.sh`, hub card, launch runbook. Same as React (`docs/launch-react.md`). | medium per course |

**Not checked here:** `npm view pyodide` lists `314.0.8` as the newest version, against our pinned 0.29.5. That looks like a change in how Pyodide numbers its versions. Read the release notes before moving to it; nothing in this proposal depends on it.

### AWS in the track

The hub says the GIS courses don't need AWS, and that stays true for courses 1, 3, 4 and 5. Course 2 offers AWS as one of the ways to host and serve:

- PostGIS on Amazon RDS for PostgreSQL. Read 2026-12-08 in the RDS User Guide (PostGIS appendix): enabled with `CREATE EXTENSION postgis;`, and setup needs `rds_superuser`.
- Amazon Location Service for basemaps, places and routes. Read 2026-12-08 on its "What is" page: maps, places (search and geocoding), routes, geofences and trackers. Its pricing page lists a free tier "Included monthly, for 3 months", with 500,000 map tile requests.
- Not confirmed (pages unreadable that day): whether Places results may be stored, API keys, and MapLibre as the map client.

### Out on purpose

- **Esri ArcGIS Pro and ArcGIS Online:** paid licences. Concepts are taught so they transfer, and a "same thing in ArcGIS" note can name the tool.
- **GISP or any other certification prep:** the hub's FAQ already says the courses award none.
- **Server-side geoprocessing,** our own tile server, LiDAR point clouds, 3D, and mobile field collection: no server runs our practice, and these need one or weigh too much.
- **Live third-party tile or geocoding services inside practice pages:** licences, rate limits and the sandbox.

### Facts still to read on the day (hosts blocked in this session)

The session's network refused qgis.org, docs.qgis.org, postgis.net, epsg.io, datatracker.ietf.org (RFC 7946, GeoJSON), ogc.org, pyodide.org, pglite.dev, duckdb.org, maplibre.org, leafletjs.com, turfjs.org and operations.osmfoundation.org. Nothing above relies on them: versions and licences come from the npm registry and from the package files themselves. Each tutorial must read its own facts on the day it is written and cite them in `sources`. That includes:

- the current QGIS Long Term Release and its menu paths;
- GeoJSON's rules in RFC 7946 (coordinate system, axis order, winding);
- the EPSG entries for 4326 and 3857;
- the OSM tile policy and the ODbL attribution wording;
- the OGC Simple Features definitions.

### Decisions for the owner

All confirmed by the owner on 2026-12-08 ("go with your recommendations"):

- [x] **Course order:** Understanding GIS first.
- [x] **The six-tutorial outline** of Understanding GIS above, as written.
- [x] **Sites:** one site per course. The first site's name is proposed as `maps.`; **owner:** change it, if you want another name, before `create-course-site.mjs --apply`.
- [x] **Map library:** Leaflet for course 1, MapLibre for course 2.
- [x] **PostGIS in the browser:** use the PGlite PostGIS bundle for course 2, after its own trial (still to run: speed, memory, the 20 MB download, and how to meet the GPL for the bundle on our sites).
- [x] **Prices and Pro:** $11/month or $69/year per course, Pro includes the GIS courses. Prices come from the prices files, as for every product.
- [x] **Map key on the gamepad:** on, with stories "Built with skills from Understanding GIS", once that course is live.
- [x] **AWS in the Web Apps course:** RDS PostGIS and Amazon Location as the hosting option. Courses 1, 3, 4 and 5 stay without AWS, as the hub says.

### Leaflet trial (2026-12-08)

A throwaway prototype, kept on the branch `claude/gis-leaflet-trial` and not for merging, like React's. The question: can a map run in the `web` runtime's practice page, and can a check judge the learner's GeoJSON by its geometry? **Answer: yes, with three small engine tasks the trial found.**

- **What the prototype does:**
  - A step can ask for libraries (`{ js, css }`) and `.geojson` files. Both are inlined at the end of `<head>`; the data goes in inert `<script type="application/geo+json">` tags.
  - An engine page draws the data with Leaflet 1.9.4.
  - The probe returns the parsed GeoJSON.
  - A Turf 7.5.1 check turns down, each with its own message:
    - a ring that isn't closed;
    - a ring that crosses itself;
    - latitude and longitude swapped (the shape falls outside the expected area);
    - a wrong geodesic area (the sample park measures 2.37 km², against 0.000246 "square degrees" measured flat).
  - A file that isn't valid JSON shows as an error naming the file.
- **Measured:**
  - jsdom: page plus probe in about 0.35 s. `web.test.js` and `react.test.js` stay green with the change (62 tests).
  - Real Chromium: in the preview's own sandbox (`srcdoc`, `allow-scripts`), the polygon draws at zoom 14 in about 0.15 s, with no errors (screenshot checked).
  - Download: Leaflet adds 42 KB gzipped (JavaScript) and 3.5 KB (CSS).
- **Found, and must be handled in the engine:**
  1. **Turf's `booleanValid` (7.5.1) accepts a ring that crosses itself** (a bow-tie). Checks add `turf.kinks`, and the trial's test pins that behaviour. A practitioner's course can't call such a shape valid: PostGIS `ST_IsValid` would reject it.
  2. **Leaflet's default marker pin doesn't load in the sandboxed page.** `images/marker-icon.png` resolves against `about:srcdoc`, which can't serve it. The engine must embed the icon (a `data:` address) or draw points as circle markers. Small.
  3. **jsdom has no layout,** so the map's size is 0 and its zoom is 0 there. Checks must judge the data and the layers, never pixels or zoom. A real browser renders correctly.
- **Not tried yet:**
  - an offline basemap (the trial's map has a plain grey background);
  - Firefox and Safari;
  - phones;
  - the hashed-asset loading the React runtime uses (`reactRuntimePlugin.js`), which Leaflet would follow.

**Scaffold, 2026-12-08:** the map practice runtime is in #156. The Understanding GIS scaffold with the free Tutorial 1 follows in its own pull request, with the launch runbook `docs/launch-understanding-gis.md`. One finding needs the owner before the course can be sold: Stripe's Customer Portal allows plan switching among at most 10 products, and this course would be the 11th (runbook step 2).

**Planned at the time of the trial:** the course scaffold, with the free Tutorial 1 and the engine pieces it needs:
- the `geojson` step kind;
- Leaflet as a hashed asset;
- the embedded marker icon;
- a small offline basemap with its licence.

Then one tutorial per pull request.

## Skills-for-work catalog: proposed (2026-12-08)

**Status: proposal, not confirmed.** Nothing below is built, and no site, plan id or Stripe price exists for it yet. It answers what the owner said on 2026-12-08. Put courses for people with 9-to-5 jobs first: a generic IT course, a data analytics basics course and then a whole data catalog. Finish Tech Spanish. Keep the coding and AWS courses, but lower on the page. Stop opening the homepage with AWS. Three proposals were written and judged. This section is the winner with the best parts of the other two added.

**Which proposal won, and what was added.**
- **The winner is the "AI at work" proposal.** Every course follows the same three steps: **do it, check it, show it.**
  - **Do it:** the learner does the real task.
  - **Check it:** every tutorial has a step where an AI answer we wrote in advance contains a mistake, and the learner finds and fixes it.
  - **Show it:** every course ends with something the learner can hand to a manager.
  - That is the owner's point almost word for word: understand what AI produced, and show the boss you can do the work.
- **From the "ship-fast" proposal:**
  - build order set by engine cost;
  - one product registry file, so a new course doesn't mean editing ten lists by hand;
  - teaching `create-course-site.mjs` to make the levelupstudyhub.com name.
- **From the "first-purchase" proposal:**
  - shipping in waves;
  - Tech Spanish counted as the fastest revenue, because its content is done;
  - the plain "Start here" track name.

**What this changes for the owner's request.** The owner asked by name for an IT course and a data analytics basics course. So those two are the **first two courses to build now**, not AI at Work. AI at Work comes third. It reuses the same small engine piece (`spot`), and it is the flagship of the "Start here" track. Every course also carries its own "check the AI" tutorial. See decision 1 if the owner wants AI at Work first instead.

### Why these courses (research, as of 2026-12-08)

Each figure is attributed to the report that published it. **None of them goes on a public page** unless someone re-reads the original on the day and words it as "X reports that…".

- [LinkedIn's Skills on the Rise 2025](https://www.linkedin.com/pulse/linkedin-skills-rise-2025-15-fastest-growing-us-linkedin-news-hy0le) puts "AI Literacy" first among fast-growing US skills. "Process Optimization" is fourth.
- [Microsoft and LinkedIn's Work Trend Index 2024](https://www.microsoft.com/en-us/worklab/work-trend-index/ai-at-work-is-here-now-comes-the-hard-part) reports that most knowledge workers use AI at work, and that only 39% of AI users have had AI training from their company. That gap is people who might pay for training themselves.
- [Business Insider (2025-08-31)](https://www.businessinsider.com/excel-most-in-demand-skill-tech-job-listings-ai-2025-8) reports a review of about 12 million job postings. Excel was mentioned far more often than Python or SQL.
- [Coursera's Job Skills Report 2026](https://www.coursera.org/skills-reports/job-skills) lists "Excel Formulas" among the fastest-growing data skills.
- [The WEF Future of Jobs Report 2025](https://www.weforum.org/publications/the-future-of-jobs-report-2025/3-skills-outlook) ranks these as the three fastest-growing skills to 2030:
  1. "AI and big data"
  2. "networks and cybersecurity"
  3. "technological literacy"
- [CompTIA Tech+ (FC0-U71)](https://www.comptia.org/en-us/certifications/tech/) replaced ITF+. Its domains are tech concepts, infrastructure, applications and software, software development, data and databases, and security. That matches a generic IT course closely.
- [The Google Data Analytics Professional Certificate](https://www.coursera.org/professional-certificates/google-data-analytics) is the main competitor for data analytics beginners. It teaches ask, prepare, process, analyze, share, then Python.
- The **"consultants charge eight times more"** idea has no source. Keep it off every public page. Say what the learner can now do and show instead.
- Certification prices (Tech+, Data+, PL-300, Tableau) came from secondary sites only. Don't quote them until they are read on the vendor's own page.

### Tracks, in homepage order

| # | Track | Courses | Priority |
|---|---|---|---|
| 1 | **Start here: tech for everyday work** | Tech Basics for Everyone, AI at Work, Security at Work | First |
| 2 | **Data Analytics** (in learner order) | Data Analytics Basics, Spreadsheets for Data, SQL for Analysts, Dashboards and Charts, Statistics for Everyday Decisions, Python for Data | First |
| 3 | **Work smarter** | Automate Your Work (no-code) | After the data core |
| 4 | **Languages for tech work** | Tech Spanish ↔ Tech English | Launch now (owner steps) |
| 5 | **Maps and location (GIS)** | Understanding GIS and four more. Another session owns this track, and nothing here changes it. | As confirmed |
| 6 | **Build with code** | Bash, Python, JavaScript, TypeScript and React for AWS | Kept, sold and in Pro. Lower on the page. |
| 7 | **AWS certifications** | Cloud Practitioner, AI Practitioner, Solutions Architect, Developer games | Kept, sold and in Pro. Lower on the page. |

Tracks are **pages and learning orders, not products**. Each course is sold on its own, and Pro covers everything (see "How it is sold").

### The courses, briefly

Every course has a free first tutorial, a quiz and flashcards in each tutorial, and one "check what the AI gave you" tutorial. Each course ends with a "show it" piece for a manager.

**Certifications are optional next goals**, named in plain text. No course says "official", "prepares you to pass" or "endorsed".

**Practice pages never call a live AI model.** The AI answers in practice steps are written in advance, which keeps them free, private and testable. The course says this. Learners use their own AI tool only in "Build it" steps.

| Course | Promise (draft) | Level | Runs on | Show it | Optional next goal |
|---|---|---|---|---|---|
| **Data Analytics Basics** | Turn "can you pull the numbers on…" into a clear answer your manager can act on | Beginner | Existing kinds + `spot`, `answer`, `svgChart()`. Build it in the learner's own spreadsheet. | A one-page findings brief from a real CSV | First part of Google Data Analytics or CompTIA Data+ |
| **Tech Basics for Everyone** | Understand the computer, network, files and cloud you work on, and fix the everyday problems yourself | Beginner | Existing kinds + `scenario`, `spot` | Five solved tickets and a clear ticket template | CompTIA Tech+ |
| **AI at Work** | Use AI for real work, and catch its mistakes before anyone else does | Beginner | Existing kinds (`rewrite` with `mustUse` / `avoid`) + `spot` | An AI draft, the errors found, the fixed version and a "how I checked it" list | None widely recognized. Google AI Essentials as further reading only. |
| **Security at Work** | Spot the scam email, lock down your accounts, and know what never goes into AI | Beginner, about 5 tutorials | `spot`, `scenario` | A team security checklist and an incident report | Security domain of Tech+ |
| **Spreadsheets for Data** | Formulas, lookups and summaries that update themselves, and catching the formula AI got wrong | Beginner | v1: `answer` + `spot` + Build it. v2: `runtime: 'sheet'`. | A monthly report workbook that refreshes | Microsoft Office Specialist: Excel Associate |
| **SQL for Analysts** | Ask the database your own questions, and read the SQL AI writes before you trust it | Beginner to intermediate | `runtime: 'sql'` (sql.js) | A saved set of queries a colleague can rerun | None standalone. SQL is part of Data+ and of Google's certificate. |
| **Dashboards and Charts** | A one-page dashboard people actually read, and no misleading charts | Intermediate | `svgChart()`, `runtime: 'chart'`. Build it in Power BI Desktop or Looker Studio. | A published one-page dashboard | PL-300 (covers its start only) |
| **Automate Your Work** | Make the boring weekly chore run by itself | Beginner to intermediate | `scenario`, `spot`. Build it in Power Automate, Zapier or Apps Script. | One working automation, with the time saved described in the learner's own words | PL-900 (partly) |
| **Statistics for Everyday Decisions** | Know when a difference is real and when it's noise | Intermediate | `answer`, `spot`, `svgChart()`. Pyodide packages later. | A checked claim, rewritten honestly | None |
| **Python for Data** | When the spreadsheet chokes: pandas for cleaning, joining and summarizing | Intermediate | Existing `python` runtime + package loading + plots | A weekly report script | Python part of Google Data Analytics |

### First course to build now: Data Analytics Basics (Start here + 7 tutorials, proposed)

It opens the data track, and the owner asked for it by name. It ships without a spreadsheet or SQL runtime.

**In v1 nothing reads the learner's own spreadsheet.** The browser steps ask for result values and decisions instead. The course page says this.

| # | Tutorial | What the learner does in the browser | Check the AI | Build it (own Excel or Google Sheets) |
|---|---|---|---|---|
| 0 | Start here: get the sample files and set up a spreadsheet (free) | Download the practice CSVs the site serves. Learn how the course works. | none | Open the CSV in Excel or Sheets |
| 1 | Ask a question data can answer (free) | Turn vague requests ("are sales down?") into answerable questions: `quiz`, and `rewrite` checked on key terms | An AI rewrote the question and quietly changed what is measured: `spot` | Write the question and the columns it needs in the sheet |
| 2 | Data you can trust: rows, columns, types and where data comes from | Read a table (Markdown) and name each column's type and unit. Find the column that mixes two things. | An AI's data dictionary says a text column is a number: `spot` | Set column types, freeze the header, add a notes tab |
| 3 | Cleaning: duplicates, blanks, dates and typos | Count what a cleanup should remove (`answer`). Choose the right fix for each problem (`quiz`). | An AI "cleaned" the file and dropped real rows, or merged two customers: `spot` | Remove duplicates, trim text, fix dates, and keep the raw tab untouched |
| 4 | Summaries: counts, totals, averages, percentages, and what an average hides | Compute totals and percentage changes on a small table (`answer`, with a tolerance). Median against average on a skewed list. | The AI's summary used the wrong denominator: `spot` and `rewrite` | A summary table with SUMIFS or COUNTIFS, or a pivot table |
| 5 | Charts that tell the truth | Pick the chart for each question (`quiz` with `svgChart()`). Find what's misleading: a cut axis, a 3D pie, unsorted bars. | The AI's chart starts its axis at 80: `spot` | Build one honest chart and write its title as a sentence |
| 6 | Let AI analyze it, then check its work | A full AI analysis of the sample data, with three planted errors (a made-up number, a missing filter, cause claimed from correlation): `spot`, then `rewrite` the corrected findings | the whole tutorial | Paste the data into your own AI tool, then check its answer with your summary table |
| 7 | Present it: one page, one chart, one recommendation | `rewrite` a findings brief that must include the key facts (`mustUse`) and must not repeat the AI's invented claim (`avoid`) | Final check of the brief against the data | The one-page brief: question, data, method, chart, recommendation, and "how I checked it" |

**Data:** small made-up datasets (sales, support tickets, a staff rota) with no real organization in them. Each is served as a CSV and also shown in the page.

**Facts to read on the day and cite:** Google's certificate syllabus and CompTIA's Data+ (DA0-002) objectives, only if named as next goals.

### Second course to build now: Tech Basics for Everyone (Start here + 8 tutorials, proposed)

This is the generic IT course. Its outline follows the CompTIA Tech+ domains, so a learner can aim for that exam later. It is written for any office worker, not a help-desk career.

| # | Tutorial | What the learner does in the browser | Check the AI | On the job |
|---|---|---|---|---|
| 0 | Start here: how the course works (free) | Tour the step kinds | none | none |
| 1 | What's inside a computer, and why it's slow (free) | Match the symptom to the part (CPU, memory, disk): `quiz`, `cards`. A "slow laptop" `scenario` ticket. | An AI says "buy more RAM" when the disk is full: `spot` | Read Task Manager or Activity Monitor (Build it) |
| 2 | Files and folders: where they really live | Your disk against a shared drive against cloud sync. Versions, extensions and formats. A "file disappeared" `scenario`. | The AI's advice would delete the only copy: `spot` | Find a file's real location and its version history |
| 3 | Networks: Wi-Fi, IP addresses, DNS, and "the internet is down" | A `scenario` ticket where the Wi-Fi works but no websites load (DNS). Read an IP configuration from a screenshot. | The AI's network fix tells you to turn the firewall off: `spot` | Run `ipconfig` or `ifconfig` and read the result (Build it, Windows and Mac) |
| 4 | Software: installs, updates and licences | Choose safe sources, update order and licence types (`quiz`). A "won't install" `scenario`. | The AI recommends a download site that isn't the vendor's: `spot` | Check for updates. Find a program's licence. |
| 5 | The cloud and SaaS in plain words | What "in the cloud" means. Accounts, roles and sharing permissions. Read a sharing dialog and spot the over-share. | The AI's sharing settings make a folder public: `spot` | Audit who can see one of your shared folders |
| 6 | Data and databases in plain words | Tables, rows, keys and why a spreadsheet isn't a database: `quiz`, `cards`. Links forward to the data track. | The AI mixed up a backup with a sync: `spot` | Find where your team's data really lives |
| 7 | Security basics | Passwords, passkeys and multi-factor sign-in, updates, and what never to paste into AI. Links to Security at Work. | An AI chat transcript that contains a customer list: `spot` | Turn on multi-factor sign-in for one work account |
| 8 | Troubleshoot like IT, and write a ticket that gets solved | Five `scenario` tickets, each solved by asking the right questions in order. Then `rewrite` a vague ticket into a clear one. | The AI's troubleshooting steps skip "did it ever work?": `spot` | A ticket template for the team |

**Why not the practice shell:** it is Linux, its `ping` always succeeds, and it has no `ipconfig` or `dig`. Most office workers use Windows or a Mac. Network diagnosis lives in `scenario` steps until those commands are added with failures a scenario can set.

**Facts to read on the day and cite:** the Tech+ exam objectives and the current Windows and macOS settings paths. A cut-down Software development domain becomes a short read step with links to the coding courses.

### Build order

Set by engine cost and by what the owner named. Calendar time is not estimated. Each tutorial has taken about one pull request in this repo.

| Wave | Work | Engine | Owner steps |
|---|---|---|---|
| 0 | Tech Spanish launch | none | `docs/launch-tech-spanish.md` |
| 0 | Stripe portal split, product registry, `create-course-site.mjs` makes the new name, course `sources` rule, homepage reorder with coming-soon cards | small to medium | none until a launch |
| 1 | `spot`, `answer`, `svgChart()`, then **Data Analytics Basics** | small | Site, prices, `cdk deploy`, deploy |
| 1 | `scenario`, then **Tech Basics for Everyone** | small to medium | Same |
| 2 | **AI at Work**, then **Security at Work** (no new engine) | none | Same, one owner session for both |
| 2 | **Spreadsheets for Data** v1 (`answer`, `spot`, Build it) | none | Same |
| 3 | `runtime: 'sql'`, then **SQL for Analysts** | medium | Same |
| 3 | `runtime: 'sheet'` (started in wave 1, in parallel), then Spreadsheets v2 | medium to large | none (same site) |
| 4 | `runtime: 'chart'`, then **Dashboards and Charts**. **Automate Your Work**. | medium | Same |
| 5 | Pyodide packages and plots, then **Statistics**, then **Python for Data** | small to medium, then medium | Same |

**Coding and AWS courses:** no new tutorials until the data track has three live courses. Fixes and fact refreshes go on as usual.

### Engine work, with sizes (from reading the code on 2026-12-08)

| Piece | What it is | Size | Unblocks |
|---|---|---|---|
| `spot` kind | AI output split into lines. The learner marks the wrong ones and picks a reason. Checked by set equality. Reuses the Quiz layout and works with `both()`. | small, about 200–300 lines | every "check the AI" step, AI at Work, Security |
| `answer` kind | Type a number or short value, checked with a tolerance or a list of accepted forms | small, about 150 lines | Data Basics, Spreadsheets v1, Statistics |
| `scenario` kind | A troubleshooting ticket as a small state machine. Wrong turns explain themselves. A `validate.js` rule proves every path ends and the goal can be reached. | small to medium, about 250–400 lines | Tech Basics, Security, Automate |
| `svgChart()` helper | Writes accessible SVG charts (real text labels) into quiz questions and options at build time | small, about 150 lines | Data Basics, Dashboards, Statistics |
| Course `sources` rule | Like the games' `sources.test.js`: every outside fact cites a page and the date it was read | small | every new course |
| Served practice files | Sample CSVs in the course's `public/` folder, linked from the steps | small | every data course |
| `runtime: 'sql'` | sql.js 1.17.0 (MIT, SQLite 3.54.1, about 690 KB of WebAssembly). It runs in Node from `node_modules`, so the tests need no network. Seeded database on each run, a result grid, `check({ rows, columns, error, sql, db })`. Shipped only to SQL courses, like the React runtime. | medium, about 600–900 lines + tests | SQL for Analysts |
| `runtime: 'chart'` | The learner edits a small `chart.json` and sees it drawn in our own SVG. The check reads the spec. Same pattern as the `map` runtime. | medium, about 500–800 lines | Dashboards |
| Pyodide packages | `step.packages` calls `loadPackage` (pandas, sqlite3). The hard part is getting the wheels into the tests: vendor them with a checksum, or test only in CI, because jsDelivr is blocked in cloud sessions. | small to medium | Statistics, Python for Data |
| Pyodide plots | Matplotlib's Agg backend sends a PNG back to the console | medium | Statistics, Python for Data |
| `runtime: 'sheet'` | Our own grid and formula parser (about 40 office functions), with `@formulajs/formulajs` (MIT) for what each function means. Checked against values from Excel or LibreOffice in a `cases.json`. HyperFormula is ruled out: 3.x is GPL, and 4.x needs a licence key. No pivot builder (large): pivots stay in Build it. | medium to large, about 1,200–1,800 lines | Spreadsheets v2 |

**Each new kind** also needs a `KINDS` entry, a `StepView.jsx` branch, an icon in `KIND_ICON`, and English and Spanish labels in `i18n.js`.

### How it is sold

- **Keep the model:** $11 a month or $69 a year per course. Pro at $199 a year covers everything. Prices come from the prices files, never literals. Don't print competitor prices on our pages.
- **No track subscription now.** It adds Stripe products, a tier between a course and Pro that has to be explained, and track logic in `alreadyCovered` and the checkout guard. Revisit it when the data track has four or more live courses and real sales data. If it happens, use the `BUNDLES` pattern `developer-path` already uses.
- **Split the Stripe interval-switch portal configuration first.** Stripe allows plan switching among at most 10 products in one portal configuration. Ten are sold today, and GIS would be the 11th. This catalog plus GIS comes to about 25 products. Use one switch configuration per group of 10 or fewer, with `intervalSwitchUrl` picking the one that holds the subscription's product. It changes no price and has no upper limit. It is also step 2 of the GIS launch, so do it once for both.
- **A product registry.** Every new course touches about ten hand-written backend lists, the "ten products" tests and `access-codes.mjs`. That is about an hour per course, and easy to get wrong. One registry file plus a test that every copy matches makes it one edit. The pre-token Lambda keeps its uploaded copy.
- **Plan ids:** plain ids, with no `-for-aws` suffix: `data-analytics-basics`, `tech-basics`, `ai-at-work`, `security-at-work`, `spreadsheets`, `sql-for-analysts`, `dashboards`, `automate-work`, `statistics`, `python-for-data`.
- **Pro copy:** "every course and every certification", not "coding courses". Count only live courses.

### Site names

- **One site per course.** That needs no engine change, and `create-course-site.mjs` does the setup.
- **Track pages on the hub,** built like `/gis/`: `/data/`, `/start/`. They cost no hosting.
- **Proposed subdomains** (the owner picks): `analytics.` (Data Analytics Basics), `tech.` (Tech Basics), `work.` (AI at Work), `security.`, `sheets.`, `sql.`, `dashboards.`, `automate.`, `stats.`, `pydata.`.
  - `ai.` is the AI Practitioner game.
  - Keep `data.` free for a possible multi-course data site later. That site is real engine work: a course picker, the course in the address, progress per course. Revisit it once four data courses are live.
- [x] **New sites start on levelupstudyhub.com.** Decided by the owner on 2026-12-12, for every course site ("hardly any users" on the old name). `create-course-site.mjs` now copies `typescript.levelupstudyhub.com` and makes `<sub>.levelupstudyhub.com` only (`--old-name` keeps the old behaviour). The five sites made on the old name first (spanish., react., maps., tech., analytics.) get a levelupstudyhub.com twin on the same bucket (`<X>_NEW_DIST_ID`); the eleven without a site (work., ai-security. and the nine editions) get only the new name. `NEW_NAME_SUBDOMAINS` in `auth.config.js` sends every link to them to the new name. Details: `docs/domain-switch.md`, "New course sites: levelupstudyhub.com only".

### Tech Spanish: what "finish it" means now

The content is done: Start here plus 8 modules, and the open judgement calls were decided on 2026-12-08. What is left are the owner's launch steps in `docs/launch-tech-spanish.md`:
1. Create the site.
2. Add the Stripe prices.
3. Run `cdk deploy`.
4. Make the share image and deploy.
5. A code change flips `live: true`.

It is the fastest revenue on this list, because no content work is left.

**Optional, content only:** a Module 9, "Data and AI at work, in both languages". It would cover *tabla dinámica* (pivot table), *panel* (dashboard), *consulta* (query), *instrucción* (prompt) and "the AI made this up", on the existing `register` and `rewrite` kinds. Its terms go into `content/tech-spanish/` and the glossary build. It ties the course to the new catalog, and it doesn't hold up the launch.

### Homepage

- **What changes:** a new first hero slide with the general Level Up promise, then the courses by track, then plans. AWS certifications move below plans, with the "Am I ready?" check and the AWS stats row inside that section.
- **Rules that still hold:**
  - The band stays first, and its line stays a paragraph.
  - The hero h1 stays the only h1 and the first heading.
  - Largest Contentful Paint stays text.
  - No statistics and no earnings promises.
- **Can ship before any new course is live,** using coming-soon cards with no prices and no dates. The honest cost: until the first new course is live, the top of the page points at courses nobody can buy yet. Tech Spanish's launch softens that.
- **Edits that go with it:**
  - `heroSlides.js`, and `HeroRotator.test.jsx:45`, which asserts the first slide is `'aws'`.
  - `staticPage()` in `vite.config.js` builds its h1 from `HERO_SLIDES[0]`, so the two can't drift.
  - `index.html` title, description and og/twitter tags, with a new `og-image.png` and its `?v=` bumped.
  - `llms.txt`.
  - The first FAQ answer.
  - The footer tagline, the sign-in subtitle and the welcome-back line.
  - The terms meta description.
  - `courseCount` and the "coding courses" wording.
  - App tests: the nav order, the stats, the Pro wording and the "AWS Certifications" heading lookups.
  - `CodingCourses.test.jsx:98`.

### Not verified (read on the day before use)

- Every certification price. Tech+, Data+, PL-300 and Tableau came from secondary sites.
- Every report percentage above.
- Power BI Desktop's platform support. It is believed to be Windows only; if so, offer Looker Studio as the Mac route.
- Enrollment counts for Google's certificates.
- Whether a team-sales model is worth it for Security at Work. Employers usually buy awareness training, and no competitor prices were researched.

### Decisions for the owner

- [ ] **First two courses: Data Analytics Basics, then Tech Basics for Everyone,** the two the owner named. AI at Work comes third and reuses their engine piece. *Recommendation: yes.* If you want AI at Work first, it costs about the same and has the strongest demand signal.
- [ ] **The do it / check it / show it format,** with a "check the AI" tutorial in every new course and practice AI answers written in advance (never a live model). *Recommendation: yes.*
- [ ] **The two outlines above** (Data Analytics Basics 0–7, Tech Basics 0–8). *Recommendation: approve as written. Each tutorial reads its facts on the day.*
- [x] **The Stripe portal split** as the first code change, before GIS or any new course is sold. *Recommendation: yes.* Decided 2026-12-08 (log: "Owner chose to split Stripe's interval-switch portal into groups of 10 products"); merged 2026-12-09 (#158).
- [ ] **Per-course pricing plus Pro, with no track subscription yet.** *Recommendation: yes.*
- [ ] **A product registry file,** so each course is one edit. *Recommendation: yes, in its own small pull request.*
- [x] **New sites on levelupstudyhub.com from day one,** by teaching `create-course-site.mjs` the new name. *Recommendation: yes, before the first launch.* Decided 2026-12-12 for every course site, the five made on the old name included (see "Site names").
- [x] **Subdomains:** `analytics.` and `tech.` for the first two (`tech.` confirmed by the owner 2026-12-09). *Recommendation: these, or your own, before `--apply`.* Decided: log 2026-12-09 ("the owner confirmed `tech.`") and 2026-12-10 ("The site keeps the name `analytics.`"); both sites created.
- [ ] **Homepage reorder now,** with coming-soon cards, before the first new course is live. *Recommendation: yes. The owner asked to stop opening with AWS.*
- [ ] **Coding and AWS courses:** kept, sold and in Pro, with no new tutorials until three data courses are live. *Recommendation: yes.*
- [x] **Tech Spanish:** schedule the launch steps, and optionally add Module 9 (data and AI vocabulary). *Recommendation: launch now. Module 9 after.* Decided 2026-12-10 (log: "The owner chose to launch the five written courses together (React, Data Analytics Basics, Understanding GIS, Tech Spanish, Tech Basics)"). Module 9 not scheduled.

## AI-first catalog (owner, 2026-12-10)

**Status: confirmed by the owner on 2026-12-10.** AI comes first now. The hub opens its Courses section with a new **Work with AI** track (`work-with-ai` in `aws-study-homepage/src/data/catalog.js`), ahead of Start Here. Its two courses replace the "AI at Work" card of the skills-for-work catalog: the flagship **Working with AI to Level Up Your Career**, then **AI Security**. Security at Work stays in Start Here.

**The promise.** AI makes you faster; a person stays in charge. For any office worker, in any sector, who uses AI at work without having been shown how, and whose manager fears two things: a wrong answer going out, and private data going in. The learner checks AI output against the company's rules, and ends with proof for the boss that they use AI safely, without replacing anyone.

**Rules for every course in the catalog** (owner, 2026-12-10):
- Practice never calls a live AI model. Every AI answer is written in advance, and the step says so ("written in advance for this lesson").
- Organizations, people and figures in examples are made up and labelled as such. Invented names only (no Contoso, Northwind or Acme, and no real firm). No real organization with a figure, quote or project.
- No statistics about AI adoption or productivity unless read on the day from an official page and cited; prefer none.
- Outside facts go in the step's `sources`, from a page actually read that day.
- Vendor-neutral: "your AI tool", "the tool your employer approved"; no claims about fast-changing product features.
- Never legal, medical or financial advice. Never "official training" for a certification. No earnings or job promises. AI drafts, people decide; never "AI replaces your colleague".
- Format as Data Analytics Basics and Tech Basics: do it, check it, show it. Short read steps (one idea, about 450 words at most, every term defined on first use), quizzes, flashcards, at least one `spot` per tutorial, `rewrite` steps, a `scenario` ticket where a decision path fits, `answer` steps where numbers fit, and a final Build it in the learner's own employer-approved AI tool on made-up data only.
- **Cross-links:** every tutorial ends with a short "Learn what the AI just did" note pointing to the Level Up course that teaches the subject (Data Analytics Basics for numbers, Tech Basics for IT, Python, JavaScript or Bash for AWS for code), as Markdown links written with the old name.

### Flagship: Working with AI to Level Up Your Career (Start here + 6 tutorials)

Course and plan id `working-with-ai`; folder `aws-coding-courses/src/courses/working-with-ai/`; site `work.levelupstudyhub.com` (new name only, owner 2026-12-12); mark `AI`, accent `#7ee0ff`. Launch steps: `docs/launch-working-with-ai.md`.

| # | Tutorial (slug) | What it teaches | State |
|---|---|---|---|
| 0 | Start here (`start-here`, free) | How the course works, the no-live-AI promise, three ground rules, one try of each practice kind, a note of the learner's own workplace AI rules | [x] 2026-12-10 |
| 1 | How AI works (`how-ai-works`, free) | Next-word prediction from training patterns, inference, training cutoff, context, confident made-up answers (hallucination, NIST's "confabulation"), answers that change; check the AI's confident explanation of itself; Build it: ask twice, check one claim against its source | [x] 2026-12-10 |
| 2 | Learn with AI (`learn-with-ai`) | Using AI as a tutor, not an answer machine: explain at my level, explain it back, quiz me, check against the official source; automation bias; an AI tutor's wrong median; a downloadable study log | [x] 2026-12-10 |
| 3 | Ask for useful work (`ask-for-useful-work`) | Requests with the task, context, audience, examples, format and limits; giving it the source instead of trusting its memory; following up instead of starting over | [x] 2026-12-10 |
| 4 | Read what the AI did (`read-what-the-ai-did`) | Reading the formula, SQL query or code behind an AI's figure: a range that misses a row, a WHERE that drops a filter, a division by the wrong total, each recomputed; links to Data Analytics Basics, Python for AWS and Tech Basics | [x] 2026-12-10 |
| 5 | Human in the loop (`human-in-the-loop`) | What AI drafts and what a person decides, the employer's rules, public / internal / confidential / regulated information and what never goes in, the approved tool vs a personal account, review before anything leaves the team; the "just let the AI send the replies" ticket | [x] 2026-12-10 |
| 6 | Make the case (`make-the-case`) | The show-it piece: a downloadable one-page AI use case (the problem, the time measured today and with the review in it, the pilot, checks, risks, who reviews, what stays human, how success is measured); an AI-drafted case with inflated claims | [x] 2026-12-10 |

Core tutorials stay sector-neutral, with examples from mixed sectors. Each tutorial file is self-contained and exports `FACTS` for any figure it quotes (pinned by `course.test.js`).

### AI Security (core, then sector editions)

A second course in the track, for any office worker whose team uses AI: defence and habits only (no attack recipes, no ways around an employer's controls, Build it steps never test or attack a real system). Course and plan id `ai-security`; folder `aws-coding-courses/src/courses/ai-security/`; site `ai-security.levelupstudyhub.com` (new name only, owner 2026-12-12); mark `SEC`, accent `#7ee0ff`. Launch steps: `docs/launch-ai-security.md`. Built on the NIST AI Risk Management Framework (NIST AI 100-1), its Generative AI Profile (NIST AI 600-1) and the OWASP Top 10 for LLM Applications 2025, read on the day.

| # | Tutorial (slug) | What it teaches | State |
|---|---|---|---|
| 0 | Start here (`start-here`, free) | How the course works, the no-live-AI promise, four habits (know what goes where, treat what the AI reads as untrusted, give tools only what the job needs with a person approving, speak up fast), one try of each practice kind, a downloadable personal AI security checklist | [x] 2026-12-10 |
| 1 | What goes wrong with AI at work (`what-goes-wrong`, free) | Six ways it goes wrong (sensitive data in, made-up answers out, hidden instructions, agents with too much reach, shadow AI, over-trust), their names in NIST AI 600-1 and the OWASP Top 10 for LLM Applications; check an AI's "don't worry, I'm safe" answer; the pasted-client-list ticket; Build it: look at the approved tool's settings and connections | [x] 2026-12-10 |
| 2 | What goes where (`what-goes-where`) | Where words go in an approved tool, a personal account, a public tool or an AI feature in another app; the settings that decide it (history, training, memory, sharing, connections, who controls each); removing names is not enough (indirect identifiers, a count of who a "nameless" note fits); only what the task needs, redacted by a person first; check an AI's "anonymized" note; the staff-survey ticket; Build it: redact a made-up note and fill in a what-goes-where sheet | [x] 2026-12-10 |
| 3 | Prompt injection (`prompt-injection`) | Instructions hidden in emails, documents, web pages and files (indirect) or typed in (direct); why a tool can't reliably tell text from instructions; what an injected line can make a tool do; four habits (untrusted, read the source, no action without a person, report); check a summary that followed a hidden line; the "approved, pay today" ticket; Build it: what the tool reads and whether it asks first, compared on a made-up letter | [x] 2026-12-10 |
| 4 | AI agents and permissions (`agents-and-permissions`) | What an agent is; OWASP's excessive agency (functions, permissions, autonomy); least privilege, read-only first, a person approves what can't be undone or leaves the team, its own account and a log, limits set in the systems, start small; trim a permission list and read a pilot's numbers; check an AI-proposed setup that asks for too much; the shared-inbox ticket; Build it: list the tool's connections and fill in an agent setup card | [x] 2026-12-10 |
| 5 | Policy and incidents (`policy-and-incidents`) | The one-page team AI rules sheet (the course's show-it piece, a download); what counts as an AI incident; six moves (stop, don't hide it, contain, report, write it down, learn), no blame for reporting; the wrong-figure ticket and its figures; check and rewrite an AI-drafted incident note that blames, minimizes and keeps it quiet | [x] 2026-12-10 |

Each tutorial file is self-contained and exports `FACTS` for any figure it quotes.

### Sector editions

Separate products that share the core tutorials and swap the examples and a sector tutorial:
- **Working with AI:** nonprofit and development, corporate, finance, tech, data.
- **AI Security:** nonprofit, finance, healthcare back office, government and sensitive information.

**How an edition is built (2026-12-11).** An edition is its own course folder, site and (later) product, with one core behind it:
- **Its own Start here**, written for the sector (free), with the core's practice kinds, promise and download, adapted.
- **One wrapper file per core tutorial**, with the core's file name, that returns `editionOf(core, { replace, after, ...fields })` (`aws-coding-courses/src/shared/edition.js`): the core tutorial with some steps swapped for sector examples. A swapped step keeps the core step's id; an unknown id throws. Each wrapper swaps the core's check-the-AI and ticket steps and every step that tells or depends on their example, and exports `FACTS` for any figure a swapped step quotes.
- **One sector tutorial** of its own, placed right before the core's show-it piece, which is renumbered with a field override (`number`).
- **The core files are never edited for an edition.** Renaming a core step id breaks the edition that swaps it, on purpose: run the editions' tests after editing a core.
- **Separate products**: each edition gets its own plan id and Stripe prices at launch. **Price tier decided by the owner on 2026-12-12:** the same $11 a month or $69 a year as every course, and included in Pro. Until its launch an edition is in the backend's site and progress lists only.
- **On the hub (owner, 2026-12-12):** no card of their own. One "For your sector" line under each core course's card links its editions.
- **Footers leave editions out** (`edition: '<core id>'` in `courseSites.js`; `siblingsOf` skips them): a dozen sector editions would swamp every course's footer. An edition's own footer lists the core courses.

Launch steps for the first two: `docs/launch-nonprofit-editions.md`. Both are written (2026-12-11): every tutorial of A and B below is published, and each edition's `course.test.js` checks the sharing (core slugs and step ids kept, at least one step swapped, every ticket and, where the core example isn't already a nonprofit one, every check-the-AI step swapped, the core untouched), the owner's rules and every `FACTS` figure.

#### A. Working with AI: Nonprofit and Development Edition (Start here + 7, 12 hours)

Course and plan id `working-with-ai-nonprofit`; folder `aws-coding-courses/src/courses/working-with-ai-nonprofit/`; site `work-nonprofit.` (levelupstudyhub.com only); core `working-with-ai`. For staff and volunteers at nonprofits, charities, foundations, community organizations and development organizations.

| # | Tutorial (slug) | From | State |
|---|---|---|---|
| 0 | Start here (`start-here`, free) | Its own: the three ground rules for mission-driven work, one try of each practice kind, a downloadable note of the organization's AI rules (own devices, funders' and partners' rules on AI) | [x] 2026-12-11 |
| 1 | How AI works (`how-ai-works`, free) | Core, sector examples swapped in | [x] 2026-12-11 |
| 2 | Learn with AI (`learn-with-ai`) | Core, sector examples swapped in | [x] 2026-12-11 |
| 3 | Ask for useful work (`ask-for-useful-work`) | Core, sector examples swapped in | [x] 2026-12-11 |
| 4 | Read what the AI did (`read-what-the-ai-did`) | Core, sector examples swapped in | [x] 2026-12-11 |
| 5 | Human in the loop (`human-in-the-loop`) | Core, sector examples swapped in | [x] 2026-12-11 |
| 6 | AI for grants, donors and reports (`grants-donors-and-reports`) | Sector tutorial: proposals and funder reports from the organization's own records, donor letters with dignity and consent, monitoring and evaluation summaries (unique people vs visits), translation checked by a fluent person, board and partner summaries | [x] 2026-12-11 |
| 7 | Make the case (`make-the-case`) | Core show-it piece, renumbered | [x] 2026-12-11 |

#### B. AI Security: Nonprofit Edition (Start here + 6, 10 hours)

Course and plan id `ai-security-nonprofit`; folder `aws-coding-courses/src/courses/ai-security-nonprofit/`; site `ai-security-nonprofit.` (levelupstudyhub.com only); core `ai-security`. Defence and habits only, as in the core.

| # | Tutorial (slug) | From | State |
|---|---|---|---|
| 0 | Start here (`start-here`, free) | Its own: the four habits in mission-driven work, one try of each practice kind, a downloadable checklist (volunteers' own devices, who to tell) | [x] 2026-12-11 |
| 1 | What goes wrong (`what-goes-wrong`, free) | Core, sector examples swapped in | [x] 2026-12-11 |
| 2 | What goes where (`what-goes-where`) | Core, sector examples swapped in | [x] 2026-12-11 |
| 3 | Prompt injection (`prompt-injection`) | Core, sector examples swapped in | [x] 2026-12-11 |
| 4 | Agents and permissions (`agents-and-permissions`) | Core, sector examples swapped in | [x] 2026-12-11 |
| 5 | Protecting the people you serve (`protecting-the-people-you-serve`) | Sector tutorial: what nonprofits hold about the people they serve, donors and volunteers, why a leak hurts people already at risk, volunteers on personal phones and free apps, sharing with partners and funders only what agreements and consent allow, a downloadable volunteer AI rules card | [x] 2026-12-11 |
| 6 | Policy and incidents (`policy-and-incidents`) | Core show-it piece, renumbered | [x] 2026-12-11 |

**The finance pair (2026-12-11).** The second pair of editions, on the same pattern, for people in finance work who are not engineers: staff at banks and credit unions, insurers' back offices, accounting and bookkeeping firms, payroll, accounts payable and receivable, corporate finance and FP&A (financial planning and analysis) teams, and client service in wealth and retail banking. Their worries: a wrong number going out under their name, client or account data going into a tool, fraud dressed up by AI, and the rules their compliance team sets. Examples mix a credit union branch, an accounting firm's month-end, an insurer's claims back office, a payroll team, an FP&A team and accounts payable. No financial, investment, tax, accounting-standard or compliance advice; no named regulation as a verdict; an AI tool never approves money moving. Launch steps: `docs/launch-finance-editions.md`. Written (2026-12-11): both folders with their own Start here, every core tutorial's work ticket and check-the-AI step swapped for finance examples (with every step that tells them), the two sector tutorials registered, and a full `course.test.js` each; registered in the backend's site and progress lists (not live, not products).

#### C. Working with AI: Finance Edition (Start here + 7, 12 hours)

Course and plan id `working-with-ai-finance`; folder `aws-coding-courses/src/courses/working-with-ai-finance/`; site `work-finance.` (levelupstudyhub.com only); core `working-with-ai`.

| # | Tutorial (slug) | From | State |
|---|---|---|---|
| 0 | Start here (`start-here`, free) | Its own: the three ground rules for finance work (every number ties out to its source), one try of each practice kind, a downloadable note of the employer's AI rules (who reviews client-facing writing, what to keep to show a check) | [x] 2026-12-11 |
| 1 | How AI works (`how-ai-works`, free) | Core, finance examples swapped in | [x] 2026-12-11 |
| 2 | Learn with AI (`learn-with-ai`) | Core, finance examples swapped in | [x] 2026-12-11 |
| 3 | Ask for useful work (`ask-for-useful-work`) | Core, finance examples swapped in | [x] 2026-12-11 |
| 4 | Read what the AI did (`read-what-the-ai-did`) | Core, finance examples swapped in | [x] 2026-12-11 |
| 5 | Human in the loop (`human-in-the-loop`) | Core, finance examples swapped in | [x] 2026-12-11 |
| 6 | AI with numbers you sign off on (`numbers-you-sign-off-on`) | Sector tutorial: variance commentary, reconciliations and month-end close notes drafted with AI; numbers that tie out (totals, periods, signs, units, currencies and exchange-rate dates); never an invented cause for a variance; the source extract and the check kept together for a reviewer; client-facing writing that explains without advising or promising, through the people and wording compliance approved | [x] 2026-12-11 |
| 7 | Make the case (`make-the-case`) | Core show-it piece, renumbered | [x] 2026-12-11 |

#### D. AI Security: Finance Edition (Start here + 6, 10 hours)

Course and plan id `ai-security-finance`; folder `aws-coding-courses/src/courses/ai-security-finance/`; site `ai-security-finance.` (levelupstudyhub.com only); core `ai-security`. Defence and habits only, as in the core.

| # | Tutorial (slug) | From | State |
|---|---|---|---|
| 0 | Start here (`start-here`, free) | Its own: the four habits in finance work (an AI tool never approves, releases or changes a payment), one try of each practice kind, a downloadable checklist (AI tools and payment systems, who to tell) | [x] 2026-12-11 |
| 1 | What goes wrong (`what-goes-wrong`, free) | Core, finance examples swapped in | [x] 2026-12-11 |
| 2 | What goes where (`what-goes-where`) | Core, finance examples swapped in | [x] 2026-12-11 |
| 3 | Prompt injection (`prompt-injection`) | Core, finance examples swapped in | [x] 2026-12-11 |
| 4 | Agents and permissions (`agents-and-permissions`) | Core, finance examples swapped in | [x] 2026-12-11 |
| 5 | Payments, accounts and fraud (`payments-accounts-and-fraud`) | Sector tutorial: requests to change bank details or pay urgently and why AI makes them more convincing (no how-to); verify through a channel you already know, two people approve a payment change, slow down when it is urgent and secret; account data only into approved tools, only what the task needs; an AI tool never approves, releases or changes a payment; hidden instructions in invoices; report fast, no blame; a downloadable payment change verification card | [x] 2026-12-11 |
| 6 | Policy and incidents (`policy-and-incidents`) | Core show-it piece, renumbered | [x] 2026-12-11 |

**The healthcare and government pair (2026-12-11).** The third pair, on the same pattern, and both editions of AI Security (no Working with AI edition yet for these sectors):
- **Healthcare back office**, for non-clinical staff in healthcare who are not engineers: front desk and scheduling, patient call centers, billing and coding, claims and prior-authorization teams (at providers and at health plans), medical records and release-of-information offices, practice managers and home-care agency coordinators. Not clinicians, and nothing clinical. Their worries: patient information going into the wrong tool, a records or payment request from someone pretending to be a patient, an insurer or a doctor's office, an AI summary that gets a patient detail wrong, and the privacy rules their privacy or compliance office sets. Examples mix a clinic's front desk, a billing and coding office, a health plan's claims back office, a hospital's release-of-information office and a home-care agency's scheduling, all made up. The core's "employer" wording stays (staff have employers). No medical, clinical, legal or compliance advice; no named regulation as a verdict ("your privacy office says what applies"); no health-record or practice-software brands; an AI tool never decides a claim, coverage, an appeal or anything clinical, and never sends patient information outside on its own.
- **Government and public sector**, for public servants and contractors who handle sensitive information and are not engineers: city, county, state, tribal and federal offices (permits and licensing, benefits and casework, tax and revenue, courts' clerk offices, procurement, human resources, public call centers) and their contractors. Their worries: residents' personal information, information their office marks with a handling label, what they type possibly becoming a record, people pretending to be officials or residents, and decisions about people (eligibility, enforcement, awards) that a person must make. Examples mix a city's permits office, a county benefits office, a state revenue office's call center, a procurement office, a court clerk's office and a contractor team, all in invented places (no real city, county or state). Kept core steps say "agency" where the core says "employer" (`agencyWorded` in `ai-security-government/agencyWording.js`, on `reworded()`; Start here defines "your agency" once). No politics or elections, no real agencies, no legal or records-law advice and no law named as a verdict (the records officer and the security officer say what applies); an AI summary or score never decides eligibility, a permit, enforcement, a contract award or a hire.

Launch steps: `docs/launch-healthcare-government-editions.md`. Written (2026-12-11): both folders with their own Start here, a wrapper per core tutorial with its work ticket, check-the-AI step and every step that tells their example swapped for sector ones (agency-worded for F), the sector tutorial registered as 5 and the show-it piece renumbered 6, `meta.json` `hours` 10 each (the sum of the tutorials'), and a full `course.test.js` each (the finance edition's set for E, the nonprofit AI Security edition's with the agency wording for F, plus the sector rules); registered in the backend's site and progress lists (not live, not products).

#### E. AI Security: Healthcare Back Office Edition (Start here + 6, 10 hours)

Course and plan id `ai-security-healthcare`; folder `aws-coding-courses/src/courses/ai-security-healthcare/`; site `ai-security-healthcare.` (levelupstudyhub.com only); core `ai-security`. Defence and habits only, as in the core.

| # | Tutorial (slug) | From | State |
|---|---|---|---|
| 0 | Start here (`start-here`, free) | Its own: the four habits in a healthcare back office (an AI tool never decides a claim, coverage, an appeal or anything clinical, and never sends patient information outside on its own), one try of each practice kind, a downloadable checklist (which tool, if any, is approved for patient information, who handles records requests, the privacy office) | [x] 2026-12-11 |
| 1 | What goes wrong (`what-goes-wrong`, free) | Core, healthcare back-office examples swapped in | [x] 2026-12-11 |
| 2 | What goes where (`what-goes-where`) | Core, healthcare back-office examples swapped in | [x] 2026-12-11 |
| 3 | Prompt injection (`prompt-injection`) | Core, healthcare back-office examples swapped in | [x] 2026-12-11 |
| 4 | Agents and permissions (`agents-and-permissions`) | Core, healthcare back-office examples swapped in | [x] 2026-12-11 |
| 5 | Protecting patient information (`protecting-patient-information`) | Sector tutorial: what back-office staff see about patients and why it is among the most sensitive information there is; patient information only into tools approved for it, only what the task needs; an AI summary of a call or claim checked against the record (wrong patient, wrong date, wrong code); requests for records or payments from someone pretending to be a patient, a family member, an insurer or a doctor's office, and why AI makes them more convincing (no how-to): verify through the contact on file, follow the release-of-information process; an AI tool never decides a claim, coverage, an appeal or anything clinical; hidden instructions in faxed or uploaded documents; report fast to the privacy office, no blame; a downloadable patient information AI card | [x] 2026-12-11 |
| 6 | Policy and incidents (`policy-and-incidents`) | Core show-it piece, renumbered | [x] 2026-12-11 |

#### F. AI Security: Government and Public Sector Edition (Start here + 6, 10 hours)

Course and plan id `ai-security-government`; folder `aws-coding-courses/src/courses/ai-security-government/`; site `ai-security-government.` (levelupstudyhub.com only); core `ai-security`. Defence and habits only, as in the core; "agency" where the core says "employer".

| # | Tutorial (slug) | From | State |
|---|---|---|---|
| 0 | Start here (`start-here`, free) | Its own: "your agency" defined, the four habits in public service (handling labels, what you type may become a record, decisions about people stay with people), one try of each practice kind, a downloadable checklist (handling labels, the records officer, who to tell) | [x] 2026-12-11 |
| 1 | What goes wrong (`what-goes-wrong`, free) | Core, public-sector examples swapped in (agency-worded) | [x] 2026-12-11 |
| 2 | What goes where (`what-goes-where`) | Core, public-sector examples swapped in (agency-worded) | [x] 2026-12-11 |
| 3 | Prompt injection (`prompt-injection`) | Core, public-sector examples swapped in (agency-worded) | [x] 2026-12-11 |
| 4 | Agents and permissions (`agents-and-permissions`) | Core, public-sector examples swapped in (agency-worded) | [x] 2026-12-11 |
| 5 | Public trust and sensitive information (`public-trust-and-sensitive-information`) | Sector tutorial: what public offices hold about people and why residents' trust depends on it; information with a handling label only where its rules allow, anything marked or classified higher never in a tool not approved for it (ask the security or records officer); what you type and what the tool writes back may become a record; people pretending to be an official, a resident or a vendor, made more convincing by AI (no how-to): verify through the contact on file; decisions about people (eligibility, permits, enforcement, contract awards, hiring) made by people under the office's process, never by an AI summary or score; hidden instructions in vendor proposals and public comments; report fast, no blame; a downloadable public servant's AI handling card | [x] 2026-12-11 |
| 6 | Policy and incidents (`policy-and-incidents`) | Core show-it piece, renumbered | [x] 2026-12-11 |

**The corporate and tech pair (2026-12-11).** The fourth pair, on the same pattern, and both editions of Working with AI (no AI Security edition yet for these sectors). Both keep the core's "employer" wording (no `reworded()`).
- **Corporate**, for office staff at mid-size and large companies who are not engineers: operations, HR and people teams, marketing and communications, sales operations, procurement, project and program management, customer support, executive assistants, and legal and compliance support staff (not lawyers). Their worries: confidential company information, the tools their company approved, meetings and email overload, reports that go up the chain under their name, and fairness when AI touches decisions about people. Examples mix a manufacturer's operations team, a retailer's HR team, a logistics firm's procurement office, a services firm's marketing team and an insurer's executive assistants, all made up. No legal, employment-law or HR-compliance advice and no law named as a verdict (HR and legal set the rules); an AI never makes a decision about a person or sends to a wide audience on its own.
- **Tech**, for people at software and tech companies, and on IT teams anywhere, who work near code but don't write production code: product managers, project and program managers, customer support and customer success, technical writers, QA testers, IT help desk and service desk staff, solutions and sales engineers, scrum masters. Their worries: secrets and customer data pasted into a tool (API keys, logs, tickets), AI summaries of tickets and incidents that get facts wrong, specs and release notes with invented features or dates, AI-written code, SQL or formulas passed on without reading, and support replies that promise fixes. Examples mix a software company's support team, a product manager at a small app maker, a service desk at a supply firm, a technical writer, a QA team and solutions engineers, all made up. No ticketing, chat or code-hosting brands; an AI never runs code or changes production on its own.

Launch steps: `docs/launch-corporate-tech-editions.md`. Written (2026-12-11): both folders with their own Start here (free, with a downloadable note of the employer's AI rules), every core tutorial's work ticket and check-the-AI step swapped for sector examples (with every step that tells them), the two sector tutorials registered as Tutorial 6 (make-the-case becomes 7), `meta.json` `hours` 12 each, and a full `course.test.js` each; registered in the backend's site and progress lists (not live, not products).

#### G. Working with AI: Corporate Edition (Start here + 7)

Course and plan id `working-with-ai-corporate`; folder `aws-coding-courses/src/courses/working-with-ai-corporate/`; site `work-corporate.` (levelupstudyhub.com only); core `working-with-ai`.

| # | Tutorial (slug) | From | State |
|---|---|---|---|
| 0 | Start here (`start-here`, free) | Its own: the three ground rules in a company office (confidential company information only in the approved tool, people decide about people), one try of each practice kind, a downloadable note of the employer's AI rules (recording meetings, AI in decisions about people, who reviews reports that go up the chain) | [x] 2026-12-11 |
| 1 | How AI works (`how-ai-works`, free) | Core, corporate examples swapped in | [x] 2026-12-11 |
| 2 | Learn with AI (`learn-with-ai`) | Core, corporate examples swapped in | [x] 2026-12-11 |
| 3 | Ask for useful work (`ask-for-useful-work`) | Core, corporate examples swapped in | [x] 2026-12-11 |
| 4 | Read what the AI did (`read-what-the-ai-did`) | Core, corporate examples swapped in | [x] 2026-12-11 |
| 5 | Human in the loop (`human-in-the-loop`) | Core, corporate examples swapped in | [x] 2026-12-11 |
| 6 | AI for meetings, reports and decisions about people (`meetings-reports-and-people`) | Sector tutorial: meeting notes and action items drafted from a transcript (ask before recording, check who said what and who owns each action, never assign work nobody agreed to); status reports up the chain with no invented progress, dates or percentages; decks and summaries for leaders with checked numbers and sourced claims; confidential company information only in the approved tool and only what the task needs; decisions about people (hiring, reviews, promotions, layoffs): AI may help draft or organise, a person decides and can explain it, HR and legal set the rules | [x] 2026-12-11 |
| 7 | Make the case (`make-the-case`) | Core show-it piece, renumbered | [x] 2026-12-11 |

#### H. Working with AI: Tech Edition (Start here + 7)

Course and plan id `working-with-ai-tech`; folder `aws-coding-courses/src/courses/working-with-ai-tech/`; site `work-tech.` (levelupstudyhub.com only); core `working-with-ai`.

| # | Tutorial (slug) | From | State |
|---|---|---|---|
| 0 | Start here (`start-here`, free) | Its own: the three ground rules on a tech team (secrets and customer data masked or left out, nothing an AI wrote runs on production without its owners), one try of each practice kind, a downloadable note of the employer's AI rules (how to mask, where AI-written code may be tried and who reviews it, who reviews what customers see) | [x] 2026-12-11 |
| 1 | How AI works (`how-ai-works`, free) | Core, tech examples swapped in | [x] 2026-12-11 |
| 2 | Learn with AI (`learn-with-ai`) | Core, tech examples swapped in | [x] 2026-12-11 |
| 3 | Ask for useful work (`ask-for-useful-work`) | Core, tech examples swapped in | [x] 2026-12-11 |
| 4 | Read what the AI did (`read-what-the-ai-did`) | Core, tech examples swapped in | [x] 2026-12-11 |
| 5 | Human in the loop (`human-in-the-loop`) | Core, tech examples swapped in | [x] 2026-12-11 |
| 6 | AI with tickets, specs and code you don't write (`tickets-specs-and-code`) | Sector tutorial: what never goes into a tool (API keys, passwords, tokens, customer data in logs and screenshots; mask it); ticket and incident summaries checked against the ticket's own timeline and logs; specs, user stories and release notes with no invented features, dates or promises; AI-written code, SQL, formulas and scripts read, run only where the team allows, never in production on your own, and reviewed by an engineer; support replies that explain without promising a fix date; status pages and incident updates through the people who own them | [x] 2026-12-11 |
| 7 | Make the case (`make-the-case`) | Core show-it piece, renumbered | [x] 2026-12-11 |

**The data edition (2026-12-11).** The last Working with AI edition, a single one (not a pair), and it keeps the core's "employer" wording (no `reworded()`). For people whose job runs on numbers and reports but who are not data engineers or statisticians: reporting and business analysts, operations and sales analysts, finance-adjacent reporting staff, researchers and survey teams, monitoring and evaluation (M&E) officers at programs, HR and people-analytics staff, and the spreadsheet power user every team has. Their worries: AI-written formulas, SQL and chart code that look right and are not; numbers that go out under their name; a chart or summary that claims a cause from one comparison; personal data in a file pasted into a tool; small groups that identify people; reports and dashboards published without a person checking them. Examples mix a regional grocery chain's sales reporting team, a city transit agency's ridership analyst, a community health program's M&E officer, a subscription software company's churn report, a university's survey office and a warehouse operator's operations analyst, all made up. It differs from Data Analytics Basics (which teaches the analysis itself in a spreadsheet) by teaching work *with* AI in a data job: what to hand the AI, how to check what comes back, who signs off; it links to Data Analytics Basics for the fundamentals and reuses none of its organizations, data or text. No spreadsheet, database, dashboard or AI brands, no statistics, no legal, privacy-law or statistical advice and no law named as a verdict (the employer's policy, the data owner and the privacy office decide); an AI never publishes or emails a report or dashboard, changes source data or decides about a person on its own.

Launch steps: `docs/launch-data-edition.md`. Written (2026-12-11): the folder with its own Start here (free, with a downloadable note of the employer's AI rules for data work), every core tutorial's work ticket and check-the-AI step swapped for data-work examples (with every step that tells them, Tutorial 4's code check included), the sector tutorial registered as Tutorial 6 (make-the-case becomes 7), `meta.json` `hours` 12, and a full `course.test.js`; registered in the backend's site and progress lists (not live, not a product).

#### I. Working with AI: Data Edition (Start here + 7)

Course and plan id `working-with-ai-data`; folder `aws-coding-courses/src/courses/working-with-ai-data/`; site `work-data.` (levelupstudyhub.com only); core `working-with-ai`.

| # | Tutorial (slug) | From | State |
|---|---|---|---|
| 0 | Start here (`start-here`, free) | Its own: the three ground rules for AI on data (only the columns the task needs, names, IDs and comments masked, small groups aggregated; recompute a figure and compare row counts; nothing published, emailed or written back without a person), one try of each practice kind, a downloadable note of the employer's AI rules for data work (which tool, what data may go in, small groups, where AI-written formulas and queries may be tried, who checks numbers before they go out) | [x] 2026-12-11 |
| 1 | How AI works (`how-ai-works`, free) | Core, data examples swapped in | [x] 2026-12-11 |
| 2 | Learn with AI (`learn-with-ai`) | Core, data examples swapped in | [x] 2026-12-11 |
| 3 | Ask for useful work (`ask-for-useful-work`) | Core, data examples swapped in | [x] 2026-12-11 |
| 4 | Read what the AI did (`read-what-the-ai-did`) | Core, data examples swapped in (its code checks too) | [x] 2026-12-11 |
| 5 | Human in the loop (`human-in-the-loop`) | Core, data examples swapped in | [x] 2026-12-11 |
| 6 | AI with formulas, queries and dashboards (`formulas-queries-and-dashboards`) | Sector tutorial: what goes into a tool (only the approved one; the columns the task needs, not the whole file; names, emails, IDs and free-text comments removed or masked; small groups aggregated or left out; the column list or a sample when that is enough); AI-written formulas and SQL read before they are trusted (the range or join that drops rows, the missing filter, the division by the wrong total, text numbers, blanks counted as zero), one figure recomputed by hand and row counts compared before and after; charts and summaries checked before they go out (a cut axis, a cause claimed from one comparison, "significant" used loosely, an average that hides the typical case); dashboards and recurring reports reviewed by a person before publishing, each metric's definition written down, the AI never publishing or emailing a report on its own; when to ask a data engineer or statistician | [x] 2026-12-11 |
| 7 | Make the case (`make-the-case`) | Core show-it piece, renumbered | [x] 2026-12-11 |

### Build order

1. Launch the five courses already written (each has its `docs/launch-*.md` runbook).
2. The flagship, Working with AI (every tutorial written 2026-12-10; launch steps in `docs/launch-working-with-ai.md`).
3. AI Security core.
4. Editions in pairs: nonprofit first, then finance, then healthcare and government, then corporate and tech (written 2026-12-11), then data, a single edition (written 2026-12-11).

**Site names:** `work.` (flagship), `work-<sector>.` (its editions), `ai-security.` and `ai-security-<sector>.`. **Pricing tiers** for editions: decided 2026-12-12, the same as every course ($11 a month or $69 a year, included in Pro). Every site is on levelupstudyhub.com only (owner, 2026-12-12).

## Priority order

**New priority from 2026-12-10: AI comes first.** The Work with AI track (see "AI-first catalog" above) now leads the hub and the build order: launch the five written courses, then the flagship Working with AI to Level Up Your Career, then AI Security, then the sector editions. It replaces the AI at Work course of the plan below.

**Earlier priority, from 2026-12-08: skills-for-work courses come first.** These are courses for people in any 9-to-5 job who want enough tech skill to work with AI, check what it produces and show their manager the result. The order is: the Tech Spanish launch (owner steps), then Data Analytics Basics and Tech Basics for Everyone, then AI at Work, Security at Work and the rest of the data track. See "Skills-for-work catalog" above. The coding courses (Bash, Python, JavaScript, TypeScript, React) and the AWS certification games stay live, sold and in Pro. They get fixes and fact refreshes but no new tutorials until the data track has three live courses. The GIS track keeps its confirmed plan in its own session. The table below records the coding-course work done in November and December.

One tutorial per pull request, top to bottom. If December runs out, what is above the line reached is done and the rest carries into January. Twelve tutorials is more than four weeks will hold at three passes each (author, independent tester, fact-checking reviewer); **a realistic reach is the first six to eight.**

Rules behind the order: the biggest gap against comparable courses first (testing); no course left behind (TypeScript is the shortest); engine-heavy tutorials later; two tutorials that change the same part of the practice engine never run at the same time.

| # | Item | Course | Engine work | State |
|---|---|---|---|---|
| 0 | Tutorials in flight (Bash 5, Python 5, JavaScript 5, TypeScript 4) | all | other session | [x] Bash 5, Python 5, JavaScript 5 (pull request from `claude/confident-franklin-osujab`) · [x] TypeScript 4 (its own pull request from the same branch) |
| 1 | Python 6: Test it before it ships | Python | `unittest.main()`, clean logging per run, Lambda-style log lines | [x] 2026-11-28 (#102) |
| 2 | ~~TypeScript 5: Never trust input~~ | TypeScript | none | dropped (proposed): TypeScript 4 covers it; see the TypeScript section |
| 3 | JavaScript 6: Automated tests for your API | JavaScript | `node:test`, `node:assert`, `result.tests`, `practice.runTests` | [x] 2026-11-29 (#106) |
| 4 | Bash 6: Server fleet report, and lights out | Bash | pretend `aws ec2`, full JMESPath for `--query`, `getopts`, `date -v` | [x] 2026-11-29 (#107). **Owner:** run the finished `fleet.sh -n stop` on the Mac (Bash 3.2 was audited by reading only) |
| 5 | Tech Spanish pre-launch read | Tech Spanish | none | [x] 2026-11-28 (#100) |
| 6 | Python 7: A queue between two jobs | Python | pretend `sqs` on the practice clock, queue-fed `invoke` | [x] 2026-11-29 (#108) |
| 7 | TypeScript 5: Test the stack before it ships | TypeScript | pretend `aws-cdk-lib/assertions`; CDK templates and logical IDs matched to aws-cdk-lib 2.278.0 | [x] 2026-11-30 (#116) |
| 8 | JavaScript 7: One table, many questions | JavaScript | DynamoDB Query/Scan with GSIs, Limit and 1 MB before the filter, paginators, read cost per call | [x] 2026-11-30 (#117) |
| 9 | Bash 7: First day on a new server | Bash | server mode: permissions, `sudo`, accounts, `sed -i`, `find`, `xargs`, here-documents, a pretend systemd | [x] 2026-11-29 (#111, other session). **Owner:** nothing in it was run on a live Amazon Linux 2023 server (see "Found along the way") |
| 10 | TypeScript 6: Events and queues, typed | TypeScript | pretend `@aws-sdk/client-sqs`, `invoke.sqs`, CDK `sqs.Queue` + `SqsEventSource` | [x] 2026-11-30 (#122) |
| 11 | Python 8: A tool your team can install | Python | a `$` command line for runs (`python FILE`, `python -m`, console scripts, `NAME=value`), environment reset per account | [x] 2026-11-30 (#118) |
| 12 | Bash 8: Logs from your desk, and scripts that clean up | Bash | pretend `aws logs` and `aws cloudwatch`, `trap` and signals, `mktemp`, `kill` | [x] 2026-11-30 (#119) |
| 13 | JavaScript 8: The weekly digest | JavaScript | practice clock (`scenario.clock`), `invoke.schedule` (EventBridge Scheduler's event), SES mailbox simulator | [x] 2026-11-30 (#125) |
| 14 | React for AWS: trial of the `react` practice runtime, then the outline for the owner | React (new) | JSX + React in the web runtime | [ ] moves up if the owner wants React before the tutorials above |

## Extra lessons from the owner's private lesson set (proposed 2026-12-12)

**Status: proposal, not built.** On 2026-12-12 the owner asked for nine lessons from his private lesson set (lessons 58 to 66, not in this repo) to be placed in the plan of the Level Up course each one fits. Each lesson is a short read with a diagram and a quiz. Six of them (58, 59, 61, 64, 65, 66) are set at a made-up business on `example-studio.com`; 60, 62 and 63 follow an AI tool's own steps and name no business. None of them is written into a course yet. Each row says where it would go and what has to change first. Nothing here goes live without the owner's yes.

**How the places were chosen.** One reader per lesson read the lesson and the target tutorials on `main` (2026-12-12, commit `a3166fe`) and named the step the lesson deepens. A first fit map had put lessons 59, 61 and 65 in Security at Work; after reading, none of the three fits that course's promise, so they sit in Tech Basics and Bash for AWS below (see "Security at Work" at the end of this section).

**Rules for turning a lesson into course content**, on top of the AI-first catalog rules above:
- **An extra reading by default:** optional, placed after the step named, one idea in about 450 words, every term defined on first use, and a link back to the tutorial that already defines the basics (DNS, paths, sharing links) instead of defining them again.
- **Vendor-neutral:** product names, menus, messages and day counts (Google's sign-up and hold messages, Route 53) are examples only, cited from a page read on the day, or cut.
- **Every example made up and labelled, on a reserved name:** the IANA `example.com` that Tech Basics Tutorial 3 uses, or a `.example` name. The private lessons' `example-studio.com` is not a reserved name, so course versions rename it. No real site, client, rate or story from the owner's own setup: lessons 60 to 66 tell stories from real setups, and 59, 65 and 66 name other real or unreserved domains. Rewrite those parts first.
- **A person sends:** where a lesson has an AI tool send or publish by itself (60, 62, 63), the course version has a person approve it first, as Working with AI Tutorial 5 requires for anything that leaves the team.
- **No live AI:** each lesson's "ask your AI" check becomes questions for the learner's employer-approved tool in a Build it step.

### Tech Basics for Everyone

| Lesson | Where | Form | What it adds | State |
|---|---|---|---|---|
| 58 How a TXT record proves you own a domain | Tutorial 3 (`networks`), after "Build it: read your own network settings" | extra reading | DNS also holds short public notes (TXT records). Anyone can read a domain's DNS, but only someone who controls it can write to it, so a token there proves control without sharing a password. Points back to the DNS row in "From your laptop to a website: the chain". | [ ] |
| 65 HTTPS only: the café Wi-Fi part | Tutorial 3 (`networks`), extending "From your laptop to a website: the chain" | extra reading | http travels as readable text, and on café Wi-Fi someone in the middle can read it. https seals it. Once the browser has seen one header (strict-transport-security), it switches to https before anything leaves the laptop on every later visit; only the browsers' preload list covers the very first visit. | [ ] |
| 60 Attachments by reference: the checksum part | Tutorial 2 (`files-and-folders`), after "Names, types and versions" | extra reading | A checksum is a short fingerprint of every byte of a file: change one byte and it changes completely, and it cannot be turned back into the file. Paired with the file's path, it names one exact version of a file without containing it. | [ ] |
| 61 Unlisted is not locked | Tutorial 5 (`cloud-and-saas`), after "Roles and sharing links" | extra reading | Extends its "Anyone" link as a key under the doormat: an unlisted site is live for anyone with the link, noindex and robots.txt are signs and not locks, and a real lock is a sign-in or password check on the server. | [ ] |
| 59 Why a domain is locked for days after an unfinished sign-up | Tutorial 8 (`troubleshoot-like-it`), linked from "The method: four moves, in order" (move 1, the exact message) | extra reading | Two different refusal messages need opposite fixes: one is a safety hold that lifts by itself, the other means another account still holds the domain and someone has to act. Copy the message word for word first. All of it is Google's wording and timings, and Tutorial 8 keeps product messages out of its tickets, so it stays an optional reading with a read-on date, or is dropped when the wording changes. | [ ] |

Practice: the practice shell has no `dig`, and Tech Basics serves Windows and Mac, so lesson 58's lookup stays a look-only step with the Mac command and the Windows one, both read from the vendors' pages on the day.

### Working with AI to Level Up Your Career

| Lesson | Where | Form | What it adds | State |
|---|---|---|---|---|
| 60 and 63, as one reading: which exact file left | Tutorial 5 (`human-in-the-loop`), after "The approved tool, not your personal account", before "Check yourself" | extra reading | A tool can pass a short, checkable name (the file's path and its hash) instead of copying the file through the conversation. Ask which exact file was sent, and whether editing it now changes what goes out; a hash that no longer matches lets the tool refuse the send, so ask whether yours does. A person approves the send. | [ ] |
| 62 One address, many versions | Tutorial 5 (`human-in-the-loop`), same place, after the reading above | extra reading, simplified | Each update to a shared page names the version it started from, so a late writer gets a conflict instead of erasing newer work. After a conflict: re-read, merge, publish again, never force. | [ ] |
| 66 Settings, not code | Tutorial 4 (`read-what-the-ai-did`), after "Why you need to know the subject the AI works in", for learners whose AI built them a site or a tool | extra reading | Ask the AI which behaviours are settings and which are code, and where each setting lives, so the owner can change prices, switches and links without a developer. Ask what a missing or mistyped setting does: a well-built switch stays on the safe side. A closer fit is *Working with AI: Tech Edition* Tutorial 6 (`tickets-specs-and-code`); the owner picks one. | [ ] |

### Bash for AWS (live)

| Lesson | Where | Form | What it adds | State |
|---|---|---|---|---|
| 64 Reading a site's headers with `curl -sI` | Tutorial 1 (`server-health-check`), after "Is the website up? curl and loops", before "Put it together: health-check.sh" | extra reading | The rest of curl's answer: `-I` asks for the headers only, `-L` follows a 301, and headers carry rules visitors never see (caching, noindex, https only). | [ ] |
| 64, second use | Tutorial 4 (`one-command-deploy`), in "Build it for real", after item 5 (Deploy) | step in Build it | Read back what the deploy set: `curl -sI` on the CloudFront address, piped to `grep -i cache-control`. | [ ] |
| 63 the `shasum` part | Tutorial 3 (`nightly-backup-to-s3`), a new try step after "Pack a folder with tar", before "Keep only the newest 7, safely" | step | `shasum -a 256` gives the archive a 64-character fingerprint; the same hash after the copy proves it arrived byte for byte. Fits the line "Upload, then verify" that ends the tutorial's "Your first upload" step. | [ ] |
| 65 and 61, the header parts, as one reading | Tutorial 4 (`one-command-deploy`), after "Cache rules: a year for assets, none for index.html" | extra reading | HSTS `max-age` is how long the browser remembers https-only, not caching. `x-robots-tag` and `/robots.txt` ask search engines to look away and lock nothing. The two headers are checked with `curl -sI` and `grep -i`; `/robots.txt` is a file, read with `curl -s`. `includeSubDomains` makes any subdomain without https unreachable for the whole `max-age`, and browsers that saw the rule keep it. | [ ] |

Engine work, read in `aws-coding-courses/src/engine/shell/commands.js` on 2026-12-12: the practice shell has no `shasum` or `sha256sum`, so the Tutorial 3 step needs one (small). Its `curl` already prints the scenario's headers with `-I`, and accepts `-L` without following redirects, so a graded check on a 301 then a 200 needs redirects added; until then the redirect part stays in the reading.

### Security at Work (no outline yet)

The first fit map put lessons 59, 61 and 65 here. None of them fits the promise on the hub's card (`aws-study-homepage/src/data/catalog.js`: "Spot the scam email, protect your accounts, and know what never goes into an AI tool"): 59 is an administrator's sign-up problem, not an attack on an account, and 61 and 65 are about how a site is published and served. When this course's outline is written, two parts can carry over: 65's café Wi-Fi story for a "protect your accounts" step (what a public network can see, and why https matters), and 61's "unlisted is not locked" for a sharing step. Until then they live in Tech Basics above.

### Decisions for the owner

- [ ] **The places above,** course by course. *Recommendation: yes. No tutorial count changes. The extra readings are optional; the two Bash steps (Tutorial 3's `shasum` step and Tutorial 4's Build it read-back) add a few minutes each, so those tutorials' `hours` and `meta.json` are re-checked when they are written.*
- [ ] **Security at Work:** leave 59, 61 and 65 out of it as above, or keep them there for its outline.
- [ ] **Lesson 66:** the flagship's Tutorial 4, or *Working with AI: Tech Edition* Tutorial 6.
- [ ] **When:** after the AI-first launches in "Priority order". *Recommendation: nothing here moves ahead of them.*

## Extra lessons from the owner's private lesson set, batch 2 (proposed 2026-12-13)

**Status: proposal, not built.** On 2026-12-13 the owner asked for a second batch from the same private lesson set, lessons 67 to 84 (not in this repo), to be placed the way batch 1 was above. These eighteen are about AWS work: alarms and email, infrastructure code, storage, and surviving an outage. Each is a short read with a diagram and a quiz, under batch 1's made-up business name. None of them is written into a course yet. Each row says where it would go and what has to change first. Nothing here goes live without the owner's yes.

**How the places were chosen.** As in batch 1: one reader per pair of lessons read both lessons and the target tutorials and study guides on `main` (2026-12-13, commit `176c680`), and a cross-checker opened every named step to confirm its title and what it already teaches. First guesses sent most of these lessons to the exam games' study guides, three of them to Bash for AWS, and lesson 75 to AI Security. Where a coding tutorial already does the same work by hand, the lesson goes there instead, and the exam games keep the exam-shaped parts (see "Exam practice games" below).

**Rules,** on top of batch 1's rules above:
- **AWS is the subject here.** These lessons teach AWS in courses about AWS, so AWS service names, console labels and commands stay. Batch 1's vendor-neutral rule still covers everyone else (mailbox providers, registrars). Limits, percentages, prices, timings, Region lists and console labels are read from an AWS page or the console on the day, with the date, or cut.
- **A person runs it.** Batch 1's "a person sends" also covers infrastructure. In every course version a person reads the diff and runs the deploy, switches an account-wide setting, restores a file and approves any deletion. These are the learner's own steps, and each lesson's "ask your AI" checks become commands or console checks in Build it. For these AWS lessons that takes the place of batch 1's "No live AI" wording: no step asks an AI tool.
- **No real setup.** Course versions keep each lesson's idea and retell it on the target tutorial's own made-up app (the site-alerts topic, the study tracker, the photo page, the backup bucket), with reserved names. No Region, resource name, threshold, size, price or site from a lesson's own story carries over.

**Words used below.** A Region is one geographic area of AWS data centres; most AWS resources live in one Region. A bucket is an S3 container for files. A template is the file that lists AWS resources and their settings; CloudFormation is the AWS service that builds what a template lists, and everything built from one template is a stack. To deploy is to send a new template so the stack changes, and the diff (`cdk diff`) lists what a deploy would change before it runs. A retained resource has the removal policy RETAIN (DeletionPolicy Retain in CloudFormation's words), so it stays in the account when the code drops it. `CDKToolkit` is the stack that `cdk bootstrap` makes once per account and Region. SNS is AWS's messenger: a topic is a named channel, and a subscription is one address, such as an email, that gets the topic's messages. SES is AWS's email service; its sandbox is the starting mode, where it sends only to addresses you have verified, and its mailbox simulator is a set of test addresses that act out a delivery, a bounce or a complaint. A receipt rule set is the list of rules SES follows for mail coming in. A sort key is the second part of a DynamoDB table's key, and changing it means a new table. In CloudWatch, a namespace is the group a metric is filed under, such as `AWS/S3`, and the Average statistic is the mean of the readings in each period. A storage class is one of S3's price tiers, such as Standard. A multipart upload sends a big file in pieces, and an unfinished one leaves stored pieces behind. Object Lock stops files being deleted or changed for a set time, and Block Public Access stops a bucket being opened to the whole internet. DynamoDB's point-in-time recovery restores a table as it was at a chosen moment in a recent window. A CloudFront invalidation tells CloudFront to throw away its copies of some files now. Multi-site active/active means a full-size copy in every Region, each taking traffic.

### Python for AWS (live)

| Lesson | Where | Form | What it adds | State |
|---|---|---|---|---|
| 67 The confirm click | Tutorial 3 (`uptime-and-certificate-alerts`), after "Every hour, with only the permissions it needs", before "Exam tips: AWS Certified Developer – Associate" | extra reading, short | The tutorial already says twice that nothing arrives until the click (in its exam tips and in Build it item 2), and its checklist asks for the click. New: why SNS asks first (otherwise anyone could point a topic at any inbox), where to see the state (Pending confirmation in the console, `PendingConfirmation` from `aws sns list-subscriptions-by-topic`), what to do when the email never comes (the spam folder, then a new confirmation request), and that an unconfirmed subscription is removed after a while, with the time cited from the SNS guide on the day. | [ ] |
| 67, second use | Tutorial 3, "Build it for real", item 2 ("The topic and your email."), after the click | step in Build it | Prove the path before the function exists: the subscription no longer reads `PendingConfirmation`, and an `aws sns publish` test message arrives. | [ ] |
| 67, third use | Tutorial 4 (`upload-process-store`), "When something still goes wrong" | one sentence in the step | Where it says to create the topic again and subscribe your email, add: then click the confirm link, or the alarm's email goes nowhere. | [ ] |
| 79, second use | Tutorial 4 (`upload-process-store`), "When something still goes wrong" | two sentences in the step | The one tutorial where the learner owns both halves: the order file in S3 and the rows it produced in DynamoDB. Here recovery runs the other way from the photo case in JavaScript Tutorial 5 (lesson 79's first use): if rows are lost, copy the file from `processed/` back into `incoming/`, and the function saves its orders again, safely, because each order is saved exactly once. | [ ] |

### JavaScript for AWS (live)

| Lesson | Where | Form | What it adds | State |
|---|---|---|---|---|
| 69 Bounce rate | Tutorial 8 (`weekly-digest`), after "Send it, once", before "Exam tips: Developer Associate" | extra reading | Out of the sandbox, an address that is well formed but has no mailbox is not refused: the send succeeds, the mail bounces later, and the per-person try/catch never sees it. SES tracks the account's bounce and complaint rates; above lines on its own pages it puts the account under review, then may pause sending, partly because, by default, SES sends every customer's mail from the same shared IP addresses (the network addresses of its mail servers), so one careless sender can hurt the others. What keeps the rate low: stop writing to addresses that bounced (SES's account-level suppression list does it; check that it is on). | [ ] |
| 69, second use | Tutorial 8, "Build it for real", after item 7 ("Run it by hand") | look-only step in Build it | Open the SES console's reputation page and read the account's bounce and complaint rates. No alarm in this course: Python Tutorial 3 (SNS), Python Tutorial 4 ("When something still goes wrong", an alarm that emails through SNS) and Bash Tutorial 8 (CloudWatch alarms) already teach it, so link to them. Mail to the SES mailbox simulator does not count toward the rates, so the learner can send a test bounce there without moving them. | [ ] |
| 69, third use | Tutorial 3 (`contact-form`), "Sending email with Amazon SES", its part on the sandbox | one sentence in the step | Leaving the sandbox brings rules on bounces and complaints: see Tutorial 8's reading. | [ ] |
| 72 and 70, as one reading: mail coming in | Tutorial 3 (`contact-form`), after "Sending email with Amazon SES", before "The function that checks and sends" | extra reading, look-only; or held (see the decisions) | Sending is offered in many Regions; receiving mail for a domain only in the Regions SES lists for email receiving. The domain's MX record (the DNS entry naming its mail server) points at one Region's inbound endpoint, so it decides where mail arrives. The receipt rules have to be set up in that Region, and so do any Lambda function, SNS topic or KMS key (an encryption key) they call; the bucket that stores the mail may sit elsewhere, on terms read from the SES guide on the day. Pointing a domain's MX at SES moves all of its incoming mail. Lesson 70, briefly: only one receipt rule set can be active per account and Region, and making another one active turns the first off without any warning. So check which set is active first, and agree any change with the people whose mail it handles. All of this is SES's classic email receiving, with receipt rules; Mail Manager, SES's newer inbound service, has its own endpoints, Regions and rule sets. | [ ] |
| 79 and 82, as one reading: getting a deleted photo back | Tutorial 5 (`photo-uploads`), after "CORS, permissions, and what a URL can't check", before "Exam tips: Developer Associate" | extra reading | Each upload to a key (the photo's full name in the bucket) replaces what was there, and nothing in the tutorial can undo it. With S3 Versioning on, S3 keeps every earlier copy of a file. A delete adds a delete marker, a placeholder that hides the file without erasing it, and an overwrite keeps the old copy. Deleting the marker brings the photo back. That works until a lifecycle rule (an automatic S3 rule that acts on files after a set number of days) permanently deletes the old versions; with no rule, they stay, and are billed. The design point: this page lists photos straight from the bucket, so the file is the whole photo. An app that also keeps a table row per photo (a caption, an order) has two halves, and bringing the file back does not bring the row back; uploading again through the app recreates both, under a new key, so old links break. Restoring needs permissions the upload role does not have, so a person with more access does it. | [ ] |

No tutorial in any course receives mail, and SES is not on the in-scope service lists of the Solutions Architect or Developer Associate exam guides (read 2026-12-13), so 72 and 70 have no hands-on home and no exam home.

### TypeScript for AWS (live)

| Lesson | Where | Form | What it adds | State |
|---|---|---|---|---|
| 74 and 68, with the word "orphan" from 73, as one reading: what `cdk diff` shows, and what it can't | Tutorial 3 (`deploy-with-code`), after "Synth, diff, deploy", before "Deploy on every push, without keys" | extra reading | The diff sets the new template beside the deployed one. By default it is built from a CloudFormation change set (a preview of the deploy that changes nothing until someone runs it), which is how it knows what would be replaced; when it cannot make one, it falls back to comparing the two templates, which is less exact about replacements. Besides replace and destroy, it has a third word to stop at, orphan: a retained bucket or table leaves the stack but stays in the account with its data (the rest of that story is in Tutorial 5 below). What the diff cannot see is a setting someone changed in the console, because that change never reached the template: that gap is drift. Drift detection (Detect drift in the console, `npx cdk drift` in the project, or `aws cloudformation detect-stack-drift` then `aws cloudformation describe-stack-resource-drifts` in the CLI) marks each resource it can check IN_SYNC, MODIFIED or DELETED, and the two ways out are putting the change into the code or putting the code's value back. The reading links to the fix of two lines in "Infrastructure as code" (see "Found along the way") instead of making it. If it runs past batch 1's length, the drift half becomes its own reading after "Deploy on every push, without keys", before "Write the trust policy, with types". | [ ] |
| 74, second use | Tutorial 3, "Build it for real", after item 6 ("Try it."), before item 7 ("Push it to GitHub.") | step in Build it | A dangerous diff that costs nothing: change the Progress table's sort key, run `npx cdk diff`, find the table marked for replacement while item 6's saved progress is still in it, then undo the change and see the diff come back empty. Nothing was deployed. | [ ] |
| 68, second use | Tutorial 3, "Build it for real", after item 9 ("The workflow."), before item 10 ("Clean up.") | step in Build it, optional | Change the function's timeout by hand in the Lambda console (the stack sets it, and drift detection only checks settings the template sets), run drift detection and read MODIFIED, then set it back and check again. | [ ] |
| 71, with 76 in one paragraph: a second Region is an empty copy | Tutorial 3, after "Write the trust policy, with types", before "Exam tips: deployment" | extra reading | "Infrastructure as code" already says the same code builds the same app in a second Region. New: that copy starts empty (a table with no rows, a user pool with no users, a different API address) and takes over nothing by itself. Surviving a Region outage also needs the data copied between Regions (DynamoDB global tables), sign-in that works in both (a Cognito user pool, the app's list of users, lives in one Region unless its multi-Region replication add-on, offered since June 2026, keeps a replica in a second one; cite the Cognito guide on the day), a DNS switch that moves visitors when a health check (a probe that keeps requesting a page) fails, and every deploy sent to both. Then someone decides whether that cost beats rare downtime. An Availability Zone is one or more separate data centres inside a Region. DynamoDB, Lambda and Cognito already spread across several, which protects against one zone failing, not a whole Region. Lesson 76's paragraph: how ready the standby is sets both how fast it takes over and the monthly bill. Cold means nothing or almost nothing running; warm means a small copy running with live data, grown on failover; hot means a full-size copy waiting. | [ ] |
| 73 and 84, as one reading: the resource the stack left behind | Tutorial 5 (`test-the-stack`), after "Fix the incident, test first", before "Matchers, and tests that can't fail" | extra reading | The other side of the fix the learner just wrote. When the code drops a retained bucket, table or user pool (the diff calls it orphan), or the stack is deleted, CloudFormation walks away from it: it stays in the account with its data, keeps billing, belongs to no stack, and its fixed name blocks a new resource with the same name (Tutorial 3 already says this last part, so link to it). Cleaning up is a person's job, in three checks: no stack still lists it (the `CDKToolkit` stack counts too), nothing in it is still needed (for a versioned bucket, `aws s3api list-object-versions` must come back empty; link to Bash Tutorial 3's versioning reading instead of explaining versions again), and a person approves, because deleting is permanent. The other way out is resource import, which brings it back under a stack. One made-up scenario for both lessons, on the tutorial's own stack. | [ ] |
| 73 and 84, for the exam | Tutorial 5, "For the exam: templates, environments and tests", its bullet on protecting data in production | one clause in the step | A retained resource is yours to clean up, and it keeps billing until you do. | [ ] |

### Bash for AWS (live)

| Lesson | Where | Form | What it adds | State |
|---|---|---|---|---|
| 77 RTO and RPO, read off this job | Tutorial 3 (`nightly-backup-to-s3`), after "Schedule it for 2 a.m.", before "Lock it down: least privilege and lifecycle rules" | extra reading | Names the two numbers this job already sets. The recovery point objective (RPO) is how much recent data the team may lose: with a 2 a.m. run, a disk that dies in the evening loses everything since 2 a.m., so up to about a day. The recovery time objective (RTO) is how long the team may be without it: most of it is the time to download and unpack the newest archive on a working machine. The team decides whether those are acceptable, not the script. Keeping the newest 7 copies is how far back you can go, not how much you can lose, and a night that fails without anyone noticing doubles the loss: one more reason for the log. | [ ] |
| 77, second use | Tutorial 3, "Build it for real", item 3 ("Test a restore") | one line in the step | Time the restore: that is the RTO the team really has today. | [ ] |
| 82 and 81, as one reading: what a versioned bucket keeps, and what it costs | Tutorial 3, after "Lock it down: least privilege and lifecycle rules", before "Check yourself" | extra reading | The step recommends "versioning plus a lifecycle rule" without explaining versioning. With it on, a delete adds a delete marker and an overwrite keeps the old copy as a noncurrent version; deleting the marker undoes the delete. Two links to this script: the prune loop's `aws s3 rm` no longer frees storage, because old archives stay billed as noncurrent versions until a lifecycle rule that permanently deletes noncurrent versions removes them (item 4's plain expire rule only adds more markers in a versioned bucket); and the policy's `s3:DeleteObject` can only add markers (removing a version for good needs `s3:DeleteObjectVersion`), so stolen script keys cannot remove a kept copy on the spot. The lifecycle rule still finishes the job when its days run out, so someone has to notice the markers within that window. Then the sum behind "the bill stays tiny": storage is billed per GB-month (one gigabyte kept for one month), at the S3 Standard price for the bucket's Region read from the S3 pricing page on the day ("Amazon S3 in five minutes" says about 2.3 US cents, with no source or date), so seven archives of a few megabytes cost a fraction of a cent, and requests and data sent out (a restore, say) are billed apart. The size S3 reports in its metrics comes once a day, so it can trail the bucket, and it counts noncurrent versions; that timing is read from the S3 metrics page on the day. | [ ] |
| 82, second use | Tutorial 3, "Build it for real", after item 4 (the optional lifecycle rule) | step in Build it, optional | On a test bucket: turn versioning on, upload a file twice, delete it, show the versions and the marker, delete the marker and see the file come back, then add a rule that permanently deletes noncurrent versions and also removes expired delete markers. Its clean-up differs from the tutorial's Cost line: `aws s3 rb --force` deletes without version IDs, so in a versioned bucket it only adds delete markers and the bucket delete then fails. Empty the test bucket with the console's Empty first, which removes every version, then remove it. | [ ] |
| 75 Comparing secrets without seeing them | Tutorial 4 (`one-command-deploy`), after "Settings in a vault: AWS Secrets Manager", before "The deploy script" | practice step, graded | The step's first command prints the whole secret, which is harmless for its bucket names but not for a key. Here a key is saved in Secrets Manager, and a copy sits in a second place the scenario provides, such as a settings file. Read each copy into a variable and let `[ "$a" = "$b" ]` print only MATCH or DIFFERENT. The step explains, without running them, why `echo "$a"` or `set -x` would print the values anyway. The check fails if the key ever appears in any command's output. Comparing two files by hash is batch 1's `shasum` step in Tutorial 3: link to it rather than teaching hashes again. | [ ] |
| 80 What `no-cache` really does: ETag and 304 | Tutorial 4, inside "Cache rules: a year for assets, none for index.html", together with the fix to its wording in "Found along the way" below | one paragraph in the step | With `no-cache` the browser keeps index.html but asks before each use, sending back its ETag (S3's tag for the file's contents, which changes when the contents change; not the version ID, and not the fingerprint in an asset's name). If nothing changed, the answer is a 304 Not Modified with no body: small, but still one round trip. The year-long assets are reused without asking while they are fresh. A reload can still make some browsers ask again; adding `immutable`, which neither this step nor "How Level Up Study Hub deploys" sends today, stops that in browsers that honour it. Only `no-store`, which "How Level Up Study Hub deploys" also sends, means never stored. A paragraph and not a reading, because batch 1's header reading already follows this step. | [ ] |
| 80, second use, with batch 1's 64 | Tutorial 4, "Build it for real", the read-back after item 5 (Deploy) that batch 1 adds | the same Build it step, extended | Look for `etag` as well as `cache-control`, then repeat the index.html request with `-H 'If-None-Match: <that ETag>'` and see a 304 come back. | [ ] |
| 83 The metrics S3 sends by itself | Tutorial 8 (`logs-from-your-desk`), after "Beyond the terminal: Logs Insights, Live Tail, and what this script doesn't do", before "Check yourself" | extra reading | The learner has sent a metric of their own; S3 sends two by itself to the `AWS/S3` namespace, once a day at no extra cost: BucketSizeBytes (one series per storage type, such as `StandardStorage` for S3 Standard, read with the Average statistic) and NumberOfObjects. Points come once a day, so the newest may not show today's changes, and the size counts noncurrent versions and unfinished multipart uploads, so it can be larger than the total from `aws s3 ls s3://<bucket> --recursive --summarize`, which counts current versions only. If a query returns no points, first check that it names both `BucketName` and `StorageType`. A bucket with nothing in it can also show none (AWS's pages do not say either way), the opposite of this tutorial's "send zero too" rule, so check with `aws s3 ls` before calling the metric broken. Request metrics are a different thing: turned on per bucket, and billed. The once-a-day timing and the no-charge claim are read from the S3 metrics page on the day. It points back to the Tutorial 3 backup bucket instead of explaining versions again. Placed after the script story, not after "A number CloudWatch can watch: put-metric-data", whose ending hands straight on to the next step. | [ ] |
| 83, second use | Tutorial 8, "Build it for real", a new optional item after item 8 and lesson 67's item below, before item 9 ("Clean up.") | step in Build it, optional | Read BucketSizeBytes for a bucket that has held files for at least a day, such as the Tutorial 3 backup bucket if you kept it, with `aws cloudwatch get-metric-statistics` (a one-day period, Average, storage type `StandardStorage`, in the bucket's Region). A new or empty bucket shows no points yet. | [ ] |
| 67, fourth use | Tutorial 8, "Build it for real", item 8 ("The metric, and an alarm on it."), after its line that the alarm notifies nobody | step in Build it, optional | The next step the tutorial names: a topic, your email subscribed and confirmed, the alarm set again with `--alarm-actions`, and the ALARM email arriving. Item 9 ("Clean up.") then deletes the topic too. | [ ] |

### Exam practice games (live)

The exam games keep their study guides as data: per-domain files of sections, each a list of blocks (key terms, tables, exam tips) with sources. A lesson goes there only where the exam guide's own topic needs it and the guide does not say it yet.

| Lesson | Where | Form | What it adds | State |
|---|---|---|---|---|
| 76 Hot standby | Solutions Architect study guide (`aws-saa-study-game/src/data/studyGuide/resilient-architectures.js`), section `ress6` "Multi-Region Failover and Disaster Recovery", after its table of strategies | key term | The table goes from warm standby straight to multi-site active/active. New: a hot standby is a full-size copy in the second Region that takes no traffic until failover (AWS's disaster recovery paper files it under multi-site), and the everyday words learners hear at work map onto the table: warm is warm standby and hot is the hot standby above. "Cold" is not a term in AWS's paper, so check whether the speaker means backup and restore or pilot light (the table's second row: data copied live, servers off). | [ ] |
| 78 How fast DNS failover happens | the same section, after the key term "Route 53 health checks" | key term | Before the primary counts as unhealthy: about the check interval (30 seconds, or 10 for fast checks) times the failure threshold (3 by default). After that, visitors move only as their saved DNS answers run out, so the TTL matters (time to live: how many seconds a device may reuse a DNS answer before it asks again). Route 53 counts any 2xx or 3xx answer as healthy, so a health page that always answers 200 fails over only when the whole server stops answering, not when the database behind it breaks. It should check what the site needs, such as the database. Figures read from the Route 53 guide on the day. | [ ] |
| 71 What a second Region needs besides data | the same section, after the numbered list "Choosing a DR design:" | key term | Sign-in, secrets, certificates and the deploy pipeline each need their own copy or plan in the second Region. For sign-in, Cognito's multi-Region replication (an add-on since June 2026) keeps a replica user pool in a standby Region; cite the Cognito guide on the day. No email line: SES is not on this exam guide's in-scope list (read 2026-12-13). | [ ] |
| 77 RTO and RPO | the same section | nothing new | Its key term "RPO and RTO" already covers the lesson. The coding-course version is Bash Tutorial 3 above. | [ ] |
| 76, card | Solutions Architect flashcards (`flashcards/module2-resilience.js`), card `saa-res-c12` ("DR strategies ordered by cost and RTO") | one line on the card | Where hot standby sits on that list. The only change to that card from this batch. | [ ] |
| 82 and 79 Versioning and delete markers | Solutions Architect study guide (`secure-architectures.js`), section `secs6` "S3 Data Protection, Backups, and Compliance", after the comparison "S3 Object Lock Modes" | key term and one exam tip | Current and noncurrent versions and delete markers; a delete is undone by deleting the marker, and a delete that names a version is permanent; versioning, once on, can only be suspended. The exam tip: "recover from accidental deletes" points to versioning, and a record split across S3 and DynamoDB recovers one store at a time (DynamoDB's point-in-time recovery restores into a new table). | [ ] |
| 82, question | Solutions Architect question bank (`domains/secure-architectures.js`), after question `sec34` | exam question | Recover mistaken deletes and overwrites for 30 days at the lowest cost: versioning plus a lifecycle rule that permanently deletes noncurrent versions after 30 days; why Object Lock and Block Public Access do not fit. | [ ] |
| 81, 82 and 83 Deleted but still billed | Solutions Architect study guide (`cost-optimized.js`), section `costs1` "Amazon S3 Storage Classes and Lifecycle", after the key term "S3 Lifecycle rules" | one exam tip | Noncurrent versions stay billed until a NoncurrentVersionExpiration rule permanently deletes them. Delete markers are current versions, so that rule does not remove them: an ExpiredObjectDeleteMarker rule cleans up markers with no versions left behind them. How you notice: the free daily bucket-size metric keeps climbing while the listing stays flat. | [ ] |
| 81 and 83, question and card | Solutions Architect question bank (`domains/cost-optimized.js`), after question `cost4`, and one card in `flashcards/module4-cost.js` | exam question and flashcard | One question, not two: deletes in a versioned bucket, yet the size and the bill keep rising; the answer is a noncurrent-version expiration rule. The card: deleted files in a versioned bucket stay billed as noncurrent versions until a lifecycle rule expires them. | [ ] |
| 67 Subscription confirmation | Developer Associate study guide (`aws-dva-study-game/src/data/studyGuide/development.js`), section `devs1` "Messaging and Event-Driven Patterns", after the key term "SNS filter policy" | key term, and one flashcard in `flashcards/module1-development.js` | Email subscriptions, among others, stay pending until the endpoint confirms, and nothing is delivered meanwhile: "the alarm fired but no email arrived" points here. | [ ] |
| 82 Versioning from code | Developer Associate study guide, `development.js`, section `devs6` "Amazon S3, Caching and Relational Data from Code", after the key term "S3 strong consistency" | key term | DeleteObject without a version ID adds a delete marker and returns the marker's version ID; with one, it removes that version for good. ListObjectVersions shows versions and markers, and the two deletes need different permissions. | [ ] |
| 68, 73, 74 and 84 Preview, drift, retain | Developer Associate study guide (`deployment.js`), section `deps2` "CloudFormation, CDK, AppConfig and ECR", its exam tip that pairs "change set", "drift detection" and "DeletionPolicy Retain or Snapshot" | one edit to that exam tip | The tip already names all three. One edit, not four additions: a retained resource keeps billing until someone deletes it, and resource import brings it back under a stack. | [ ] |
| 80 Browser and CloudFront caching | Developer Associate study guide (`troubleshooting.js`), section `trbs5` "Optimizing Performance and Cost", after its table of caches | key term | How `Cache-Control` max-age works with CloudFront's minimum, default and maximum TTLs (here, time to live is how long CloudFront may keep its copy of a file before it asks S3 again), how `no-cache` with an ETag gives a 304, and why files that change get new names instead of relying on invalidations. No section of this guide names `Cache-Control`, ETag or CloudFront's TTLs yet; the TTLs it does name (API Gateway's cache, DynamoDB's item expiry) are a different idea. | [ ] |

Every block follows the study guides' own format: each section lists its sources with the date they were checked, so each addition cites an AWS page read on the day it is written.

### Engine work

Every reading, study-guide block and Build it item above needs no engine work, and neither does lesson 75's graded step: the practice shell already has `aws secretsmanager`, `[ ]`, `cmp -s` and `set -x`. Other graded steps would need engine work and are not proposed: a pretend `aws ses` (rule sets), `aws cloudformation` drift commands, a `cdk diff` that compares a deployed template with a new one, versions and delete markers in the pretend S3, `curl` that honours `If-None-Match`, `dig`, and `aws route53`. Two more are possible today with scenario data only, and wait for the owner (see the decisions): an optional lesson 83 step in Bash Tutorial 8 (seeded `AWS/S3` metrics), and an `answer` step for lesson 77's timeline in Bash Tutorial 3. One limit applies to every row: the engine has no optional steps today. A tutorial counts as complete only when every step is done, so each new step, a reading included, needs a click and reopens the tutorial for learners who already finished it. Batch 3's Engine work below proposes the small flag that fixes this. Until then, every "optional" Build it item above is text only, with no checklist line.

### Hours to re-check

When a tutorial's changes are written, re-check its `hours` and the course's `meta.json` once, counting batch 1's changes too: Bash 3 (batch 1's `shasum` step, 77's reading, the 82 and 81 reading, one line in Build it item 3 and one optional Build it item; 3 hours today), Bash 4 (batch 1's reading and read-back, 75's graded step and 80's paragraph; 3), Bash 8 (83's reading and two optional Build it items; 4), TypeScript 3 (two readings and two Build it items; 6), TypeScript 5 (one reading; 6), JavaScript 3 (the 72 and 70 reading, if it is not held, and one sentence; 5), JavaScript 5 (one reading; 6), JavaScript 8 (one reading and a look-only Build it item; 6), Python 3 (one reading and a Build it step; 4) and Python 4 (two sentences in "When something still goes wrong"; 5).

### Decisions for the owner

- [ ] **The places above,** course by course. *Recommendation: yes. No tutorial count changes. The readings are meant to be optional (see the engine limit in "Engine work"), the Build it items run on the learner's own account, and the one graded step (75 in Bash Tutorial 4) needs only a scenario.*
- [ ] **72 and 70, mail coming in:** one optional look-only reading in JavaScript Tutorial 3, or held until a course receives mail. *Recommendation: hold. No course receives mail, and neither exam guide lists SES as in scope.*
- [ ] **Two more graded steps the practice engine can already run:** an optional lesson 83 step in Bash Tutorial 8 (seeded `AWS/S3` metrics), and an `answer` step for lesson 77's timeline in Bash Tutorial 3. Lesson 78 has no coding tutorial, so its seconds stay in the study guide. *Recommendation: hold both. The readings and Build it items already teach these points.*
- [ ] **The exam games' rows:** the games are live sites, so each change ships with that game's next release. *Recommendation: yes, after the coding courses' rows.*
- [ ] **The three errors in live tutorials** listed in "Found along the way": fix them now, apart from the lessons. *Recommendation: yes. They are wrong whether or not any lesson is adopted.*
- [ ] **When:** after the AI-first launches and batch 1. *Recommendation: nothing here moves ahead of them.*

## Extra lessons from the owner's private lesson set, batch 3 (proposed 2026-12-13)

**Status: proposal, not built.** On 2026-12-13 the owner asked for a third batch from the same private lesson set, lessons 85 to 93 (not in this repo), to be placed the way batches 1 and 2 were. Three are about DynamoDB writes and money (85 to 87). Six are about signing in to AWS (88 to 93): the root user, IAM Identity Center's session clocks and length, the command line's config file and token cache, and the roles Identity Center makes. Each is a short read with a diagram and a quiz, under batch 1's made-up business name. None of them is written into a course yet. Each row says where it would go and what has to change first. Nothing here goes live without the owner's yes.

**How the places were chosen.** As in batch 1, one reader per lesson read the lesson and the targets on `main` (2026-12-13, commit `176c680`), and as in batch 2, a cross-checker opened every target to confirm its title, what it already teaches, and where two lessons land on one step. First guesses sent the DynamoDB lessons to the Developer Associate study guide, 86 to Tech Basics, and the sign-in lessons to AI Security, which has no AWS work. Under batch 2's rule, the tutorial that already does the work by hand takes the main row: Python 4 and TypeScript 6 for DynamoDB, the shared Start here, where learners first sign in, for 88 to 92, and Python 2, where learners make a second permission set, for 93. All six sign-in lessons meet in Start here, so its subsection shows the merged result.

**Rules,** on top of batches 1 and 2:
- **Nothing from a lesson's own setup.** No session length, rate, price, profile name or setting from a lesson's story carries over; durations are AWS's documented defaults and ranges, cited on the day.
- **A person changes account-wide settings:** session durations, MFA, permission sets and assignments are the learner's own steps.
- **Account IDs from the target:** the one its tutorial already uses (Start here: `123456789012`; Python 2 and TypeScript 2: `111122223333`) or one of AWS's documented example IDs.
- **AWS's own placeholders,** an exception to batch 1's reserved-name rule because they follow AWS's command line guide: its session name `my-sso`, and a start URL written so no one can open it, `https://<your-portal>.awsapps.com/start`. The example address in AWS's own guide is a live sign-in portal run by an unknown account (checked 2026-12-13), so no course copies it. Profile names are the tutorials' own, `default` and `cost-report`, never a business's name.
- **Optional means text only, for now.** The engine has no optional steps (see "Engine work"), so an optional Build it item is text in an existing step, with no checklist line.
- **No reserved words in examples:** DynamoDB refuses `status`, `item` and other reserved words inside an expression unless the write gives them a stand-in name that starts with `#`. Neither the Python nor the JavaScript practice engine checks this, so examples use names such as `paid_on` and `userId`.

**Words used below.** Each DynamoDB item has a key that locates it (the partition key is its first part); an attribute is one named value on an item. PutItem (`put_item`, `PutCommand`) writes a whole item, replacing any with the same key; UpdateItem (`update_item`, `UpdateCommand`) changes only the attributes it names, and creates a missing item. A condition expression is a rule DynamoDB checks during the write itself: `attribute_not_exists` on the key means create-only, `attribute_exists` change-only, and a false rule writes nothing and raises ConditionalCheckFailedException. A float keeps fractions in binary, so 0.1 + 0.2 comes out a hair off. boto3 is AWS's Python library; a Decimal is Python's exact decimal number, made from text such as "12.50". IAM (Identity and Access Management) is AWS's service for users, roles and permissions; a role is a set of permissions someone holds for a limited time, and an assumed role is one in use. The root user is the sign-in the account was opened with. SSO (single sign-on) is one sign-in that opens many accounts; AWS keeps the letters in commands, prompts and role names. IAM Identity Center signs people in through a portal whose address is the start URL; a permission set is a bundle of permissions it turns into a role in every account it is assigned to. Role keys are short-lived keys that sign every AWS command; STS (Security Token Service) is the service that hands them out, and its GetCallerIdentity (`aws sts get-caller-identity`) asks whose keys are in use. An ARN (Amazon Resource Name) is AWS's full name for anything; an assumed role's ARN ends in the role session name, the label on one use of a role, which Identity Center sets to your user name. Identity Center has two clocks: the access portal session is how long it trusts your sign-in, and the permission set session limits one set of role keys. A profile is a named group of settings in `~/.aws/config`; an `[sso-session]` section holds the sign-in details once, shared by many profiles, and a legacy profile, AWS's older layout, keeps its own instead. The token cache, `~/.aws/sso/cache`, holds an hourly access token plus a refresh token, and both work for whoever holds them. MFA (multi-factor authentication) asks for one more check, such as an app code, when you sign in. CloudTrail logs API calls (each request a program sends to AWS). A KMS (Key Management Service) key is an encryption key, and `aws:PrincipalArn` is the policy condition key naming the caller's role.

### Start here, shared by the five AWS coding courses (live)

`aws-coding-courses/src/shared/startHere.js` is imported by Bash, JavaScript, Python, React and TypeScript for AWS. Data Analytics Basics, Tech Basics, Tech Spanish and the Working with AI and AI Security courses have their own, and Understanding GIS has none. Lessons 88 to 93 meet in its step "Install the AWS command line and sign in" and in two readings right after it, and 90 also adds a line to "Create an AWS account that can't surprise you". The merged result:

| Lesson | Where | Form | What it adds | State |
|---|---|---|---|---|
| 91 The session-name prompt | "Install the AWS command line and sign in", item 2, after its sentence "Name the profile `default` when asked, so plain `aws` commands use it." | a few sentences in the step | The first prompt, "SSO session name (Recommended)", gets a short name such as `my-sso`. Left empty, the command line writes the legacy profile: fixed at eight hours and never renewed. A later profile that names a session, as the Python 2 row below does, can't share its sign-in. `cat ~/.aws/config` (no secrets in it) then shows `[sso-session my-sso]` and a `default` profile naming it. Item 2 also names the start URL once by its console name, AWS access portal URL, so learners can find it. | [ ] |
| 88, with 93's clause | the same step, item 3, after "You should see your 12-digit account number. You're in." | one passage and one checklist line | Read the ARN too: `arn:aws:sts::123456789012:assumed-role/AWSReservedSSO_AdministratorAccess_<suffix>/<your user name>`, an assumed role, not root. The role's name comes from the permission set assigned in the account step; the last part is your user name. An ARN ending in `:root` means this command line is using the root user, which nothing can limit in this account. Stop. `aws configure list` shows where the keys come from: remove them from there, delete any root access keys (as root: top-right menu, Security credentials), then run `aws sts get-caller-identity` again. Checklist line: the ARN is an assumed role, not root. | [ ] |
| 89 with 92, as one reading: what a sign-in is, and when it ends | after "Install the AWS command line and sign in", before "Git and GitHub: your portfolio" | extra reading | The portal session lasts 8 hours by default (an administrator can set 15 minutes to 90 days), the permission set session 1 hour (1 to 12). The sign-in lives in the token cache. While the portal session lasts, the command line fetches new role keys by itself, for a profile with a named session (item 2); a legacy profile stops after a fixed eight hours. After that, commands keep working only until the role keys already fetched expire, up to one more permission set session, then fail until `aws sso login`. New durations apply to new sign-ins only. Anyone with a copy of the cache can act as you, from any computer: list it with `ls -l`, never open it, keep `~/.aws` out of every repository, synced folder and backup. `aws sso logout` deletes the cached tokens and role keys from this computer and asks AWS to end that sign-in, but role keys already issued, including any copied earlier, still work until their permission set session ends. | [ ] |
| 90 How long to choose, and a lost laptop | right after the reading above | extra reading | A longer portal session means fewer sign-ins and a longer window for a lost, unlocked laptop. MFA protects only a fresh sign-in; a screen lock covers an open session (menus cited from the vendors on the day, or left out). A missing laptop: end your sessions at once (Identity Center console, Users, your user name, Active sessions, End sessions). Ending sessions does not stop role keys already fetched (the reading above says how long they last), so keep the permission set session short. The learner chooses and changes the setting. | [ ] |
| 90, second use | "Create an AWS account that can't surprise you", item 4 ("Make an everyday admin sign-in.") | one sentence and one checklist line | Register the MFA device asked for at first sign-in (the default), and check that Settings, Authentication shows "Every time they sign in (always-on)". Checklist line: MFA is on for my Identity Center user too. | [ ] |

The two readings share one fact, that role keys already fetched outlive the sign-in: the first teaches it, and the second links back. Every Start here checklist line is required for completion on five sites, so this adds two (88's and 90's), each tested on all five. None for 91: Python 2's passage sets up a `default` made without a session name again before it needs one. Two problems in this step's live wording, and the practice accounts' ARN, are in "Found along the way". If the owner supports "Sign up for AWS (new)" (see "Found along the way"), the readings must fit it too.

### Python for AWS (live)

| Lesson | Where | Form | What it adds | State |
|---|---|---|---|---|
| 86 Money in whole cents | Tutorial 4 (`upload-process-store`), after "Write validate_order", before "Save each order exactly once" | extra reading, short | The tutorial uses a Decimal made from text. New: the other safe way, a whole number of the currency's smallest unit (1250 cents for 12.50 dollars), and the shared rule: convert once on the way in, once on the way out. Limits: the factor depends on the currency (yen have no smaller unit, so theirs is 1, not 100; the Globex file's JPY row, GX-3008 at "74.00", is one `validate_order` refuses only as an unknown currency), whole cents can't hold less than a cent (Tutorial 5 keeps such a cost as a Decimal), and a tax needs a rounding rule. After the graded step, so learners don't mix the two ways. The reading says that boto3 refuses floats, and that DynamoDB keeps a number exactly, up to 38 digits, but drops trailing zeros: `Decimal("12.50")` comes back as `Decimal("12.5")`, so two decimal places are added only for display. The practice console keeps `12.50`, so the text says what real DynamoDB returns. In the same change, "DynamoDB doesn't accept floats at all" (in "Checking every row, and money in Decimal") and the check message "DynamoDB refuses floats" name boto3 instead. No payment service named. | [ ] |
| 86, card | Tutorial 4, "Flashcards", after `p4-decimal` | flashcard | Whole cents, or a Decimal made from text, never a float; convert only at the edges. | [ ] |
| 85 with 87: a write that must find its item | Tutorial 4, after "The whole pipeline", before "Backfill: more than 1,000 files" | extra reading | The mirror of `save_order`'s create-only guard, `attribute_not_exists`, from "Save each order exactly once". `update_item` creates a missing item, so marking an order paid with a typo in its ID leaves a stray order. `attribute_exists(order_id)` makes it change-only, and ConditionalCheckFailedException then means "no such order", an error to report, unlike in `save_order`. From 87: `put_item` replaces the whole item, so putting back only the price wipes the quantity. The lesson's last panel names two more guards taught elsewhere, and the reading links to them: a version number checked on every write, so two people can't overwrite each other (Developer Associate question `dev33`, and JavaScript 8's exam tip bullet "Conditional writes."), and create-only, so an order is never booked twice (Python 7's "Ship each order once"). Examples are text: the practice console refuses `update_item`. | [ ] |
| 85, second use | Tutorial 4, "Build it for real", after item 8 ("Try it."), before item 9 ("Push it to GitHub") | text in Build it, optional | `aws dynamodb update-item` on a mistyped ID with `--condition-expression "attribute_exists(order_id)"`: read the refusal. Run it again without the condition, and `get-item` shows the stray item it made; `delete-item` removes it. The attribute is `paid_on`. | [ ] |
| 91, 93 and 89, as one passage | Tutorial 2 (`what-are-we-paying-for`), "Build it for real", item 4 ("A profile for it."), after `aws sts get-caller-identity --profile cost-report` | a short paragraph and one checklist line | 91: give `aws configure sso` Start here's session name again (check on the day that it reuses the session); `cat ~/.aws/config` shows both profiles on one section, so one `aws sso login` serves both. A `default` made without a session name is set up again first. 93: the answer reads `assumed-role/AWSReservedSSO_CostReport_<suffix>/<your user name>`; item 3's assignment made the role, and the last part tells people apart in logs. In IAM, Roles, search `AWSReservedSSO`: two roles. Change access in the permission set; IAM refuses edits to the role. As a fact only: removing every assignment in the account deletes the role, and a later assignment makes a new one with a new suffix. Keep CostReport assigned until Python Tutorial 8 is done. 89: CostReport's permission set session is 1 hour by default. Checklist line: the `cost-report` ARN shows the CostReport role and my user name. | [ ] |
| 89 and 92, the Python twin | Tutorial 2, "How old is it? And when AWS says no", after its table of codes | one sentence | An ended sign-in fails before any request, with an error that is not a `ClientError` (name read on the day); `aws sso login` fixes it. | [ ] |
| 91, second use | Tutorial 8 (`a-tool-your-team-can-install`), "Build it for real", item 4 ("One real, read-only AWS command"), at its `aws sso login --profile cost-report` | one clause | Signing in with either profile signs in both. | [ ] |

### JavaScript for AWS (live)

| Lesson | Where | Form | What it adds | State |
|---|---|---|---|---|
| 86 A console check | Tutorial 1 (`flashcard-page`), "Values, variables and text", at the end of its "Comparing" part, after "Always use `===` and `!==`." | one paragraph and one Run box (a code box the learner runs in the page) | `0.1 + 0.2 === 0.3` is false, `10 + 20 === 30` is true: so many programs keep money in whole cents, convert once when an amount comes in, and turn it into dollars only to show it. | [ ] |
| 87, second use | Tutorial 4 (`study-tracker`), "Save progress for the signed-in user", after its `PutCommand` line | three short sentences, cut first if the step runs long | The put replaces the whole item. That is right for this route, since the body is the deck's whole progress. But with one deck open on two devices, the last save wins (the version fix is in Tutorial 8's exam tips). | [ ] |
| 85 and 87, one clause | Tutorial 8 (`weekly-digest`), "Exam tips: Developer Associate", its bullet "Conditional writes." | one clause | PutItem overwrites the whole item; UpdateItem changes the attributes it names and creates the item when missing, so `attribute_exists(pk)` is the update-only guard. | [ ] |

### TypeScript for AWS (live)

| Lesson | Where | Form | What it adds | State |
|---|---|---|---|---|
| 87, with 85's paragraph | Tutorial 6 (`events-and-queues`), after "The consumer", before "The queue as code" | extra reading | Explains the given `stats.ts`: `recordDeck`'s `UpdateCommand` sets only `best`, `recordStreak`'s `PutCommand` replaces the whole row, and DynamoDB checks the condition during the write itself. Reading, comparing in TypeScript and writing back leaves a gap where another run of the consumer saves a higher score and the stale copy erases it (how many copies Lambda runs at once is cited on the day, or left out). From 85: a write that may only touch an existing row adds `attribute_exists(userId)`, on the partition key, because the sort key's name, `item`, is a reserved word. | [ ] |
| 87, graded | Tutorial 6, after the reading above | practice step, graded, required (see the decisions) | A streak row also holds `longest`, written by another job, and `recordStreak` erases it. The learner rewrites it as an `UpdateCommand` that sets `days` only; the check reads the table. About 10 to 15 minutes. | [ ] |
| 85 and 87 | Tutorial 4 (`typed-api`), "A typed door to the table" | one sentence and one clause | A third limit, so "Two limits of a design this small" becomes "Three limits of a design this small": types stop a wrong key name, not a wrong key value. The `put(item)` row ("a complete item") gains why: a put replaces the whole item. | [ ] |
| 88, second use | Tutorial 2 (`aws-cli-tool`), "Build it for real", item 4, after its shell box (`npx tsx ops.ts whoami`, `buckets`, `servers`), before "Check the types the way an editor or a pipeline would" | one line, and a few words in its checklist line | Your own account prints an assumed-role ARN, not the practice account's IAM user; an ARN ending in `:root` means stop and do Start here's root check ("Install the AWS command line and sign in", item 3) before going on. "`npx tsx ops.ts whoami` shows my real account" gains "as an assumed role, not root". | [ ] |
| 93, second use | Tutorial 2, item 5 ("The permissions it needs, and no more."), its sentence "Attach it to the team's group, role or IAM Identity Center permission set." | one or two sentences | In a permission set, name `ops-tool` under customer managed policies; it must exist, same name and path, in each assigned account. Attaching it to the `AWSReservedSSO_` role is refused. | [ ] |
| 89 and 92, as one sentence | Tutorial 2, "When AWS says no", after its sentence on `CredentialsProviderError` | one sentence | An ended Identity Center sign-in also fails before any request; `aws sso login` fixes it. | [ ] |

### Bash for AWS (live)

| Lesson | Where | Form | What it adds | State |
|---|---|---|---|---|
| 88, third use | Tutorial 3 (`nightly-backup-to-s3`), "Your first upload", its line "First, always check *which* account you're talking to" | one clause and one sentence | And which identity: the ARN's last part. The practice shell answers as an IAM user called `learner`; your own sign-in shows an assumed role (Start here, "Install the AWS command line and sign in", item 3). | [ ] |
| 89 and 92 | Tutorial 3, "Build it for real", item 5 (`crontab -e`) | three short sentences | A 2 a.m. job on your own computer uses your sign-in. With the default 8-hour sign-in, it has ended by 2 a.m. on most nights, so the run fails and the log shows the error. That is why "Schedule it for 2 a.m." gives a real server an IAM role. | [ ] |
| 92, second use | the same step, item 2, its words on `SOURCE_DIR` | one clause | Not your whole home folder: its `~/.aws` would go into the bucket. | [ ] |

### Data Analytics Basics, Tech Basics and Working with AI: Tech Edition

| Lesson | Where | Form | What it adds | State |
|---|---|---|---|---|
| 86 Cents as a scale | Data Analytics Basics, Tutorial 2 (`data-you-can-trust`), "One row, one thing. One column, one fact.", after "Money needs its currency *and* its scale" | one sentence | 1250 in a column documented as cents is 12.50 dollars: divide it by 100 before adding it to dollar figures. | [ ] |
| 86, quiz | the same tutorial, "Check: types, IDs and blanks", after its "USD thousands" question | one quiz question | A cents column holds 1250: what amount? Wrong options: 1,250 dollars and 1.25 dollars. | [ ] |
| 86, for code you don't write | Working with AI: Tech Edition, Tutorial 6 (`tickets-specs-and-code`), "Code, SQL and formulas the AI writes: read it, and don't run it on your own", its "Why read it at all" examples | one sentence, decided with batch 1's lesson 66 (see the decisions) | Code that keeps prices in a float, the computer's usual number type for fractions, can leave a total a cent off with no error: ask the engineer whether money is stored as whole cents or a decimal type. Source: Python's documentation for `round()`, where `round(2.675, 2)` gives 2.67, read on the day (the file lists no outside facts today). | [ ] |
| 90, the habit | Tech Basics for Everyone, Tutorial 7 (`security-basics`), after "Multi-factor sign-in, phishing and AI tools", before "Check: safe sign-in habits" | extra reading | A second sign-in step stops a stranger at sign-in, not one who finds a session already open: lock the screen when you step away, and report a lost laptop to IT at once so they can sign it out everywhere. No AWS, no product menus. | [ ] |

### Exam practice games (live)

| Lesson | Where | Form | What it adds | State |
|---|---|---|---|---|
| 89 and 90 Session durations | Solutions Architect study guide (`secure-architectures.js`), section `secs2` "Multi-account Governance and Federation", after the awsService block "IAM Identity Center" | key term | The portal session (8 hours by default, 15 minutes to 90 days) and the permission set session (1 hour by default, 1 to 12). While the first lasts, the command line and the SDKs (AWS's code libraries) fetch new role keys without a new sign-in; the console signs the user out when the second ends. | [ ] |
| 93 Reserved roles | the same section, after the key term above | key term | `AWSReservedSSO_<permission set>_<suffix>`, under `/aws-reserved/sso.amazonaws.com/`, plus the Region when Identity Center is not in us-east-1: IAM refuses edits, changes go through the permission set, and the role session name carries the Identity Center user name, which CloudTrail records. Removing every assignment of a permission set in an account deletes the role, and a later assignment makes a new one with a new suffix. So a trust policy (who may take on a role) that names it matches `aws:PrincipalArn` with `ArnLike` (a pattern match) and a wildcard, as AWS's page on permission sets in resource policies shows; for a KMS key policy, that page says to keep one assignment in place and also name a role created in IAM. | [ ] |
| 90 Ending sessions | the same section, its one exam tip | one sentence added | Ending a user's sessions stops new role sessions, not issued ones; a Deny policy for that user (AWS's "Revoke user access") cuts access at once. | [ ] |
| 90, question | Solutions Architect question bank (`domains/secure-architectures.js`), after `sec4` | exam question | A stolen laptop still runs commands after its user's sessions were ended: why, and what cuts access at once. Distractors: a new password, a shorter portal session. | [ ] |
| 88 with 93: what GetCallerIdentity shows | Developer Associate study guide (`security.js`), section `secs3` "IAM for Application Code: Roles, STS and Policies", after the key term "Default credential provider chain" | key term | Three common ARN shapes: root (`arn:aws:iam::<account>:root`), IAM user (`arn:aws:iam::<account>:user/<name>`), assumed role (`arn:aws:sts::<account>:assumed-role/<role>/<session name>`), whose last part is the role session name. AWS's page also shows a fourth, `federated-user`, from STS's GetFederationToken call. The call needs no permission: the first check on a surprise AccessDenied. Generic on purpose: IAM Identity Center is on the Solutions Architect Associate (SAA-C03) in-scope list but not the Developer Associate one (DVA-C03, which replaced DVA-C02 after 30 November 2026; both read 2026-12-13, again on the day), so reserved-role names stay in the Solutions Architect guide. | [ ] |
| 85 Update-only writes | Developer Associate study guide (`development.js`), section `devs5` "Amazon DynamoDB for Developers", first bullet of "APIs and features to know:" | one edit to the bullet | Adds `attribute_exists(pk)` for update-only writes, because UpdateItem creates a missing item. | [ ] |
| 87 PutItem vs UpdateItem | the same section, before the exam tip that starts "Round item sizes up" | comparison block | Put replaces the whole item; update's SET, REMOVE, ADD and DELETE touch only named attributes. Both API pages join the sources, dated. | [ ] |
| 87, question | Developer Associate question bank (`domains/development.js`), after `dev33` | exam question | A nightly job puts two recalculated prices, and items lose their other attributes, while the app changes stock counts during the run. Answer: UpdateItem with SET on the two. Distractors: a put with a condition (it still replaces the item), BatchWriteItem (its puts replace too; it has no updates), a read then a merged put (it can erase a stock change saved in between). | [ ] |
| 85 and 87, card | Developer Associate flashcards (`module1-development.js`), after `dva-dev-c15` | one flashcard | Put replaces, update changes named attributes; create-only, update-only and version conditions. | [ ] |

Nothing new for 88 or 90 in the Solutions Architect `secs1` and `sec7` or the Cloud Practitioner game, which cover root and MFA already. 89, 91 and 92 have no Developer Associate home, 93 needs no question (its key term is enough), and 86 is not an exam topic. Each block cites an AWS page read on the day.

### Engine work

There is no optional flag today. `aws-coding-courses/src/engine/progress.js` counts a tutorial complete only when every step is done, and every new step, an extra reading included, needs a click. So until a flag exists, a learner who finished a tutorial sees it reopen when a step is added, in batches 1 and 2 as well. An `optional: true` flag that the completion count leaves out is small work.

New checklist lines in existing steps need care too. Ticks are saved by position (`Checklist.jsx`), so each new line goes last in its list, or a learner's old ticks land on the wrong lines. A step already marked done stays done when a line is added, so only new learners must tick it.

Nothing else above needs engine work. 87's graded step needs only scenario data: a streak row seeded with a `longest` attribute, and a check that runs the learner's `recordStreak` and then reads that row, as TypeScript 6's own "The consumer" check already does. Not proposed: a graded Python `update_item` step (small to medium), `aws dynamodb` in the practice shell (large), `aws sso logout` there (small), a caller-identity seed so practice accounts can show an assumed-role ARN (small, three engines), and a reserved-word check (small).

### Hours to re-check

Re-check `hours` and `meta.json` once per tutorial, counting batches 1 and 2; for Bash 3, Python 4 and JavaScript 8 this entry replaces batch 2's: Start here (two readings, three short additions, two checklist lines; 1.5 hours, and the sign-in step's 15 minutes) on all five sites, with every course's tests; Python 2 (4); Python 4 (batch 2's 67 and 79 sentences, then two readings, a card and Build it text; 5); Python 8 (5); TypeScript 2 (5); TypeScript 4 (7); TypeScript 6 (a reading, and the graded step if required; 6); JavaScript 1 (3); JavaScript 4 (6); JavaScript 8 (batch 2's reading and item, and a clause; 6); Bash 3 (batch 1's `shasum` step, batch 2's two readings, line and optional item, and three short additions; 3); Tech Basics 7 (1); Data Analytics Basics 2 (1); Working with AI: Tech Edition 6 (1.5).

### Decisions for the owner

- [ ] **The places above,** course by course. *Recommendation: yes. No tutorial count changes, and the graded step needs only a scenario.*
- [ ] **Start here's readings:** two in sequence, or one merged reading. *Recommendation: two, each one idea at batch 1's length; one saves a click but runs twice as long.*
- [ ] **87's graded step in TypeScript 6:** required, counted in its hours, or held. *Recommendation: required. It is the only place a learner runs a put and an update on one table.*
- [ ] **The optional-step flag** in "Engine work". *Recommendation: add it before any batch's readings ship.*
- [ ] **Lesson 86 in Working with AI: Tech Edition Tutorial 6:** decide it with batch 1's lesson 66; both use prices there. *Recommendation: hold it until 66 is placed, then use one price example for both.*
- [ ] **The exam games' rows:** each ships with that game's next release. *Recommendation: yes, after the coding courses' rows.*
- [ ] **The four problems in live tutorials** in "Found along the way": fix them now, apart from the lessons. Two offer two fixes: the Region prompt (name the Region in the account step, or say which answer goes with each prompt) and the practice ARN (one sentence in the JSON step, or a caller-identity seed). *Recommendation: yes. Say which answer goes with each prompt, and add the one sentence, since the seed is not proposed (see "Engine work").*
- [ ] **The Developer Associate game's exam version** (see "Found along the way"): it is built for DVA-C02, which AWS retired on 30 November 2026. *Recommendation: plan its move to DVA-C03 as its own piece of work, before more rows land in that game.*
- [ ] **When:** after the AI-first launches and batches 1 and 2. *Recommendation: nothing here moves ahead of them.*

## With every tutorial

Each tutorial's pull request also carries, or says why not:

- registration in the course's `index.js`;
- `meta.json` and the course page copy made true (tutorial count in `pricingLede`, hours, description, outcomes, FAQ);
- the count and hours for that course in the hub's `aws-study-homepage/src/data/courses.js`, with the hub's tests run;
- a line in CLAUDE.md for any new practice-engine feature, and a test for it;
- `free: false`, no prices as literals, never "one-time" or "pay once";
- every AWS statement (API names, response shapes, error names, limits, prices, console paths, commands in "Build it") read in the AWS documentation that day;
- `courses.test.js` green (every answer passes its own check, every starter does not).

## Waiting on the owner

- [ ] **Deploy after each merged tutorial:** `./deploy.sh bash|python|js|typescript`, and `./deploy.sh hub` when the hub's counts changed. Nothing in a cloud session can deploy.
- [ ] **Tech Spanish launch:** steps 1–4 of `docs/launch-tech-spanish.md` (listed above).
- [ ] **Priorities:** change the order above if it is wrong.
- [x] **React:** yes, as its own course, 2027 or earlier (2026-11-28).
- [x] **TypeScript at six tutorials:** yes (2026-11-30). "Never trust input" is not written; TypeScript 4 covers it.
- [x] **GIS track:** every recommendation confirmed (2026-12-08). The first site's name is `maps.` (site created 2026-12-10).
- [x] **React, where in the order:** stays at 14 and starts in January (2026-11-30, option A): finish the courses already on sale first. The trial prototype is kept on the branch `claude/react-trial-prototype` (not for merging: its `public/practice/` would ship in every course build).

## Found along the way, not fixed

Small things seen while writing or testing, each too small or too far from the tutorial at hand to fix there.

- [x] Python 3, "The alerting Lambda function": could only pass on a first run. Fixed 2026-11-28 (#103).
- [x] The editor's line numbers drift on phones in every course (`.editor-gutter` is missing from the small-screen rule in `aws-coding-courses/src/styles`). From the other session. Fixed 2026-11-30, this pull request: the gutter now shrinks with the code at 600px and under (seen in Chromium at 390px in all four courses; 1280px unchanged).
- [x] "Build it" steps outside Bash 4 and 5 may still describe the old CloudFront console and Secrets Manager's former 30-day free trial. Checked 2026-12-01 (this pull request): every older Build-it step (Bash, Python and JavaScript 1–5, TypeScript 1–4, Start here) audited against today's AWS pages, each finding verified by a second reader. No old CloudFront console or Secrets Manager trial was left; four other things were fixed (ALB and CloudFront log columns in Bash 2, S3 vs CloudFront free amounts in Bash 4, a stale pointer in JavaScript 2, API Gateway's 12-month free tier in TypeScript 3).
- [x] Lambda's `nodejs22.x` runtime is deprecated on 30 May 2027 (re-read 2026-11-30). Fixed 2026-12-01 (#128): every JavaScript and TypeScript lesson and the practice runner now use Node.js 24 (`nodejs24.x`, deprecated 30 April 2028); TypeScript 3's check accepts 24 or 26 and turns 22 down.
- [ ] Still on Node.js 22, outside the courses: CI moves to Node.js 24 in this pull request; the backend's payments function (`CallablesFn` in `aws-backend/lib/study-hub-stack.ts`, the only one of six still on `NODEJS_22_X`) has a step-by-step plan in `docs/backend-node-24.md`. **Owner**: run that plan (merge, `cdk diff`, `cdk deploy`) before 30 May 2027; rollback to 22 is blocked from 31 August 2027.
- [ ] No "Build it" step of Bash 5, Python 5, Python 6 or JavaScript 5 has been run on a real AWS account. **Owner**, or anyone with an account.
- [ ] Bash 7: `setup.sh` and its "Build it" step were not run on a real EC2 instance. In this session the script ran with real GNU tools in a scratch folder (the account commands, `chown` and `systemctl` replaced by stand-ins), and its `start.sh` served a page with a real `python3`. The pretend `systemctl`'s messages come from the systemd 252 source and manual, not from a live Amazon Linux 2023. **Owner**, or anyone with an account: launch it once as user data and read `/var/log/cloud-init-output.log`.
- [ ] Practice shell, seen while building Bash 7 and left alone: `ls -1` takes `-1` for a file name, dates in `ls -l` come from the real clock and not the scenario's `now`, and `type useradd` says `/usr/bin/useradd` (a real server: `/usr/sbin`).
- [x] JavaScript 2 (`02-status-dashboard.js`) still says a Lambda function can run "up to 15 minutes"; today's limits page says 30. Python 3 and 4 were corrected with Python 7. Fixed 2026-11-30, this pull request, with the old answer named; the practice CDK's limit too.
- [x] Start here's Free Tier sentence predates AWS's move to credits in July 2025. From the other session; every course shows it. Fixed 2026-11-30, this pull request: credits, the Free and Paid plans, and that enabling IAM Identity Center moves a Free plan account to the Paid plan. Step 1 now sends learners to "Sign up for AWS (advanced)".
- [ ] AWS also offers "Sign up for AWS (new)" (no root user, an organization and IAM Identity Center set up for you, a Region you can't change). Start here's steps 2 and 4 and the Region choices in "Build it" steps don't fit it, so Start here points to the advanced sign-up. **Owner**: decide whether the courses should support the new sign-up. Also decide whether to keep recommending IAM Identity Center for Free plan accounts, since enabling it moves them to the Paid plan.
- [x] Trailing `# …` comments inside copy-paste shell blocks: plain zsh (macOS's default shell) has interactive comments off, so a comment with an apostrophe makes a pasted block hang at `quote>`, and other comments become extra arguments. TypeScript 5 has none; TypeScript 3 (`03-deploy-with-code.js`) and 4 (`04-typed-api.js`) still have some, and the other courses were not checked. Fixed 2026-11-30 (#120): the 19 lines in Bash 6 and 7, Python 5 and 6, JavaScript 1 and TypeScript 1 to 4 are prose or separate boxes now, and `src/courses/shellBlocks.test.js` fails on any comment in a copy-paste shell box of any course.
- [ ] Practice typings: one `Assert` interface covers `node:assert` and `node:assert/strict`, so loose `equal` is typed as an assertion (real `@types/node` types it as returning `void`). Splitting them touches every JavaScript and TypeScript course.
- [x] Check messages are shown as plain text, so the backticks every course writes in them appear literally. A `TaskBox` change for all courses. Fixed 2026-11-30, this pull request: text between single backticks shows as code, the rest stays plain text.
- [ ] The three phone-width fixes in #102 change CSS every course shares; only the Python site was looked at.
- [ ] Bash 4, two steps say `no-cache` means never cached: "How a static site is served: S3 + CloudFront" ("it must **never** be cached: `no-cache`") and "Cache rules: a year for assets, none for index.html" ("never cached", and "every visit then re-downloads every file"). With `no-cache` the browser stores the file and checks it before each use, getting a 304 when nothing changed. Only `no-store` means never stored. The step title's "none for index.html" reads the same way. Seen 2026-12-13 while placing batch 2 (lesson 80); wrong whether or not the lesson is adopted.
- [ ] TypeScript 3, "Infrastructure as code": its CloudFormation paragraph says "Deleting the stack deletes everything in it", but anything with a RETAIN removal policy is kept, as "Synth, diff, deploy" in the same tutorial already says. Its "No drift" line says a change made by hand "shows up as a difference", which reads as if `cdk diff` shows it; it shows up only when someone runs drift detection. Seen 2026-12-13 while placing batch 2 (lessons 68, 73 and 74); wrong whether or not the lessons are adopted.
- [ ] TypeScript 3 and 4, "Build it for real", the clean-up line for `CDKToolkit`: "empty its bucket and delete the stack". Deleting the stack does not delete its staging bucket: the bootstrap template keeps it (DeletionPolicy Retain), and a later `cdk bootstrap` in the same account and Region can fail on the leftover bucket's fixed name. The bucket is also versioned, so it can look empty while old versions are still stored. The line should say to delete the stack, then empty the bucket with the console's Empty and delete it by hand. Read the current bootstrap template on the day before rewriting the line. Seen 2026-12-13 while placing batch 2 (lesson 84); wrong whether or not the lesson is adopted.
- [ ] Start here (shared by Bash, JavaScript, Python, React and TypeScript for AWS), "Install the AWS command line and sign in", item 2: "When the sign-in expires (after a few hours), run `aws sso login`." The sign-in that expires is IAM Identity Center's access portal session: 8 hours by default, and an administrator can change it, from 15 minutes to 90 days (IAM Identity Center User Guide, "User interactive sessions", read 2026-12-13). The line should say 8 hours by default, and that an administrator can change it for a profile made with a session name. A profile made without one (the legacy format) is fixed at 8 hours whatever the setting (AWS SDKs and Tools Reference Guide, "IAM Identity Center credential provider", read 2026-12-13). Cite both on the day. Bash 6 (`server-fleet-report`) and Bash 8 (`logs-from-your-desk`) repeat it: "The sign-in from *Start here* expires after a few hours" in both "Build it for real" steps, and "credentials that don't expire after a few hours" in Bash 8's "Beyond the terminal: Logs Insights, Live Tail, and what this script doesn't do". Change all four lines together. Seen 2026-12-13 while placing batch 3 (lesson 92); vague whether or not the lesson is adopted.
- [ ] Start here, "Install the AWS command line and sign in", item 2: "It asks for the *start URL* from your sign-in link and the region (`us-east-1` is fine)". `aws configure sso` asks for two Regions: "SSO region", the Region that hosts the IAM Identity Center directory (where it was enabled), and later "Default client Region", where commands go (AWS CLI User Guide, "Configuring IAM Identity Center authentication with the AWS CLI", read 2026-12-13). Item 4 of "Create an AWS account that can't surprise you" enables Identity Center without naming a Region, so "`us-east-1` is fine" holds only for the second prompt: a learner who enabled it elsewhere and types `us-east-1` at the first gets a sign-in that fails. Either name the Region to enable it in (item 4), or say to answer the SSO Region with the Region shown in Identity Center's settings and the default Region with `us-east-1`. Read the prompts again on the day. Seen 2026-12-13 while placing batch 3 (lesson 91); wrong whether or not the lesson is adopted.
- [ ] Bash 3 (`nightly-backup-to-s3`), "Build it for real", the note after item 2: "If you see *Unable to locate credentials*, your sign-in expired: run `aws sso login`." That message means no credentials were found at all, for example when no profile is set up. An ended Identity Center sign-in fails with a different message: in the source of botocore 1.40.28 (the Python library under boto3, read 2026-12-13), a profile with an `[sso-session]` section gives "Error when retrieving token from sso: Token has expired and refresh failed", and a legacy profile gives "The SSO session associated with this profile has expired or is otherwise invalid". Read what the current AWS CLI v2 prints on the day, and quote that. Seen 2026-12-13 while placing batch 3 (lesson 92); wrong whether or not the lesson is adopted.
- [ ] Start here, "JSON in five minutes": its example answer shows `"Arn": "arn:aws:iam::123456789012:user/learner"`, the practice shell answers `aws sts get-caller-identity` the same way, and TypeScript 2's "Who am I? (and what TypeScript knows)" check requires `arn:aws:iam::111122223333:user/`. Start here's own setup creates no IAM user: two steps earlier, "Install the AWS command line and sign in" signs every learner in through IAM Identity Center, whose real answer is an assumed role, `arn:aws:sts::<account>:assumed-role/AWSReservedSSO_AdministratorAccess_<suffix>/<user name>`. So the only ARN shape the courses show is one their learners never see on their own account. Say once, in the JSON step, that a real sign-in shows an assumed role, or seed the practice accounts with one (small work in all three practice engines). Seen 2026-12-13 while placing batch 3 (lesson 88); wrong whether or not the lesson is adopted.
- [ ] The Developer Associate game (`aws-dva-study-game`) is built and labelled for the DVA-C02 exam (`ExamMode.jsx`: "AWS Certified Developer – Associate (DVA-C02)"; also `data/index.js` and the domain files). AWS replaced it: registration for DVA-C03 opened on 27 October 2026, and the last day to take DVA-C02 was 30 November 2026 (AWS Certified Developer – Associate exam guide, read 2026-12-13, which also links a comparison of the two). Compare the domains, weights and in-scope lists, then plan the game's update. The batch 2 and 3 rows for this game were checked against DVA-C03's in-scope list. Seen 2026-12-13 while placing batch 3 (lessons 88 and 93).

## Not courses, kept here so nothing is lost

From CLAUDE.md, "Open work". Both belong to the certification games and come after the courses.

- [ ] Integrate the AIF-C01 modules into `aws-ai-study-game/src/data/flashcards/`.
- [ ] Integrate the Study Activities Hub (Scenario Lab, Service Sort, Speed Round, Match Up) into the Cloud Practitioner app.

## Log

- 2026-11-28: tracker written. Surveyed `main` and the last 15 pull requests: no in-flight tutorial has landed.
- 2026-11-28: roadmap merged (#98). Owner decided React becomes its own course, 2027 or earlier; added as item 14. Python 6 and the Tech Spanish pre-launch read started.
- 2026-11-28: #99 (React), #100 (Tech Spanish fixes) and #101 (Bash 5, Python 5, JavaScript 5) merged. Python 6 is in #102, a fix for Python 3 in #103. TypeScript 4 is still with the other session, so TypeScript 5 waits. For agents: read the AWS CLI reference; never run a real `aws` program in a session.
- 2026-11-28: TypeScript 4 ("A typed API, end to end") written, tested and reviewed in the other session and sent as its own pull request; TypeScript 5 no longer waits for it once that merges. Read its scope first: it already teaches `unknown`, type guards, `Pick`, `Omit`, `Partial` and `Record`, so TypeScript 5 needs a different centre.
- 2026-11-28: Python 6 (#102) and the Python 3 fix (#103) merged. JavaScript 6 opened. TypeScript 4 is in #105 (other session); it already teaches much of what TypeScript 5 was going to, so TypeScript 5 is re-scoped once #105 can be read on `main`.
- 2026-11-29: Python 7 (#108), TypeScript 4 (#105) and JavaScript 6 (#106) merged. Bash 6 is in #107. TypeScript re-scoped to six tutorials (proposed). Rule for agents after one request reached a real AWS endpoint with a made-up key: never create a real AWS client in a session, even with fake keys.
- 2026-11-29: Bash 6 (#107) merged. Bash 7 ("First day on a new server") written, tested and reviewed, pull request pending. The practice shell got a server mode for it: enforced permissions, a real `sudo`, accounts, here-documents and a pretend systemd. The review added what correct answers in other styles needed (`$EUID`, `[[ ]]` with quoted text, `cmp`, `diff`, `chgrp`, brace expansion) and made the practice tools refuse what the real ones refuse (`find -exec` without its ending, `cp -r` and `tar` on files the learner may not read). AWS facts read that day: user data (root, first boot only, 16 KB, its log file), Session Manager, the Amazon Linux 2023 defaults. Its Build step has not been run on a real account.
- 2026-11-30: Bash 7 (#111, other session) merged. TypeScript 5 ("Test the stack before it ships") written, tested and reviewed; in review. The model behind this tracker changed (usage limit until 4 December), not the process.
- 2026-11-30: TypeScript 5 (#116), JavaScript 7 (#117), the small fixes (#120), Bash 8 (#119) and Python 8 (#118) merged. TypeScript 6 ("Events and queues, typed") written, tested and reviewed; in review. Owner: TypeScript stays at six tutorials; React starts in January (prototype saved as a branch). JavaScript 8 is next; it waits for this pull request because both change the JavaScript engine.
- 2026-11-30: TypeScript 6 (#122) merged: TypeScript for AWS is finished at six tutorials. JavaScript 8 ("The weekly digest") written, tested and reviewed; in review. With it every tutorial in the plan above the React line is written.
- 2026-12-01: JavaScript 8 (#125) merged: all four coding courses are finished (Bash 8, Python 8, JavaScript 8, TypeScript 6). Owner chose to polish what is sold before React; first, every lesson moves from Node.js 22 to Node.js 24 (in review).
- 2026-12-01: Build-it refresh written and checked (four fixes); Node.js 24 (#128) merged; Build-it refresh in review.
- 2026-12-01: CI moved to Node.js 24 and the payments-Lambda plan (`docs/backend-node-24.md`) merged (#136). Owner chose to start React now: the `react` practice runtime (engine only) is in review.
- 2026-12-01: React practice runtime merged (#137). React for AWS course scaffold in review: one free tutorial so the runtime ships; nothing for sale until the owner's launch steps.
- 2026-12-01: React course scaffold merged (#139). Owner confirmed the five-tutorial outline; React Tutorial 2 (the flashcard page as components) in review.
- 2026-12-01: React Tutorial 2 merged (#141). React Tutorial 3 (data from an API) in review. Found: Build-it shell blocks in Python 3-7, JavaScript 3, 4, 7, 8 and TypeScript 3 write `$NAME:` before a letter, which zsh (the Mac's shell) reads as a history modifier (`$ACCOUNT:role` loses the `r`, `$ACCOUNT:function` stops with "bad substitution"); a check now guards the React course, the fix for the others is its own pull request.
- 2026-12-01: React Tutorial 3 merged (#142). zsh fix in review: 36 Build-it lines in Python 3-7, JavaScript 3, 4, 7, 8 and TypeScript 3 now write `${ACCOUNT}:`; `shellBlocks.test.js` checks every course (code boxes and command-like inline code).
- 2026-12-02: zsh fix merged (#144); owner to deploy python, js, typescript. React Tutorial 4 (forms, Cognito sign-in, protected pages) in review; it also corrects JavaScript Tutorial 4's token-storage table (memory is not out of reach of an injected script).
- 2026-12-02: React Tutorial 4 merged (#145); owner to deploy js. React Tutorial 5 (ship it: router, CloudFront Function fallback, cache rules, deploy script, GitHub Actions with OIDC) in review, with a pretend address bar for React practice pages and CacheControl in the pretend S3. The React course is complete once it merges.
- 2026-12-04: React Tutorial 5 merged (#146): React for AWS is complete (5 tutorials, 16 hours). Owner: launch steps in `docs/launch-react.md`.
- 2026-12-08: GIS track proposal written ("GIS track" section): course order, an outline for Understanding GIS, engine needs and the owner's decisions. Proposal only: no lesson or engine code until the owner confirms. Most official GIS sites were blocked from that session, so versions come from npm, and the remaining facts are listed to be read on the day.
- 2026-12-08: GIS proposal merged (#153). The owner confirmed every recommendation. Leaflet trial done (branch `claude/gis-leaflet-trial`, not for merging): it works in jsdom and in Chromium. It found three engine tasks: Turf misses self-crossing rings, the marker icon is missing in the sandbox, and jsdom has no layout. Next: the Understanding GIS scaffold.
- 2026-12-08: map practice runtime in review (#156). Understanding GIS scaffold and free Tutorial 1 in review. Not sellable until the owner decides how to handle Stripe's 10-product limit on portal plan switching (`docs/launch-understanding-gis.md` step 2). An offline basemap is still to come.
- 2026-12-08: map runtime (#156) and the Understanding GIS scaffold (#157) merged. Owner chose to split Stripe's interval-switch portal into groups of 10 products; that and the course's product wiring are in review. The course sells after `docs/launch-understanding-gis.md` steps 1 to 4.
- 2026-12-08: Understanding GIS Tutorial 2 (vector data and GeoJSON) in review: four broken features judged by geometry, a winding check for the engine, and QGIS's validity tools and GeoPackage in Build it. Facts read that day: RFC 7946, the QGIS 3.44 manual (Vector geometry, Creating Layers), GDAL's GeoJSON driver, geopackage.org.
- 2026-12-09: Understanding GIS Tutorials 2 and 3: Tutorial 2 and the Stripe portal split merged (#158, #159). Tutorial 3 (datums, CRS and projections) in review, with a layer `crs` in map.json reprojected by proj4 2.23.0 (the engine's first projection support). Facts read that day from the QGIS manual's source on GitHub and npm's epsg-index; Firecrawl and the docs sites were not reachable.
- 2026-12-09: Understanding GIS Tutorial 3 merged (#179). Tutorial 4 (raster data) in review: the map runtime reads Esri ASCII grids (`.asc`) as raster layers, with QGIS-style reclassify and GDAL-style slope; facts read from the QGIS manual's and GDAL's sources on GitHub.
- 2026-12-09: Understanding GIS Tutorial 4 merged (#182). Tutorial 5 (asking the map questions) in review: map layers get a "select" (QGIS-style expressions with NULL logic, location predicates, distance in metres), drawn yellow and counted in the legend.
- 2026-12-09: Understanding GIS Tutorials 5 (#183) and 6 (#186) merged: the course is complete (6 tutorials, 6 hours). Map layers got a "select" and a "classify" (graduated colours by ranges, as QGIS's Graduated renderer).
- 2026-12-10: Understanding GIS launch started: share image built (`public/og/understanding-gis.png`). Owner: steps 1, 2 and 4 of `docs/launch-understanding-gis.md`.
- 2026-12-08: owner reset the priorities: courses for people in any 9-to-5 job come first (a generic IT course, Data Analytics Basics, then a whole data track), Tech Spanish finished, and the homepage stops opening with AWS. Catalog proposal written from three judged proposals ("Skills-for-work catalog"); homepage reordered with coming-soon cards; Tech Spanish's four open judgement calls decided. Next: Data Analytics Basics and Tech Basics for Everyone, each in its own session.
- 2026-12-08: Tech Basics for Everyone started. The `scenario` step kind (troubleshooting tickets) in review (#161); the course scaffold with Start here and the free Tutorial 1 in review, launch runbook `docs/launch-tech-basics.md`. Its "check the AI" steps wait for the `spot` kind from the Data Analytics Basics session.
- 2026-12-08: Tech Basics Tutorial 2 (files and folders) in review.
- 2026-12-08: Tech Basics Tutorial 3 (networks) in review.
- 2026-12-08: Tech Basics Tutorial 4 (software) in review.
- 2026-12-08: Tech Basics Tutorial 5 (the cloud and SaaS) in review.
- 2026-12-08: Tech Basics Tutorial 6 (data and databases) in review.
- 2026-12-08: Tech Basics Tutorial 7 (security basics) in review.
- 2026-12-08: Tech Basics Tutorial 8 (troubleshoot like IT) in review: every planned Tech Basics tutorial is written (#161, #164, #165, #167 to #172). Still to add: one "check the AI" step per tutorial, once the `spot` kind (#162) is on main. Owner: the name `tech.` and `docs/launch-tech-basics.md`.
- 2026-12-09: the owner confirmed `tech.` for Tech Basics (`docs/launch-tech-basics.md` step 0 done).
- 2026-12-09: #160 and #162 merged (owner). Tech Basics stack brought up to main; one "check the AI" (`spot`) step per Tech Basics tutorial in review.
- 2026-12-08: Data Analytics Basics started: the `spot` and `answer` step kinds and `svgChart()` (one pull request), then the site wiring (`./deploy.sh analytics`, the backend's site and progress lists, `docs/launch-data-analytics-basics.md`; not in any product list until the Stripe portal split). Site name `analytics.` as proposed, until the owner renames it.
- 2026-12-09: Data Analytics Basics Tutorial 2, "Data you can trust" (rows, types, units, IDs and blanks; a mixed column; a `spot` check of an AI data dictionary; Build it: freeze the header, formats, a notes tab). Facts read that day from Google's and Microsoft's help pages (support.google.com, support.microsoft.com and www.libreoffice.org were added to the environment's allowed hosts).
- 2026-12-09: Data Analytics Basics Tutorial 3, "Cleaning" (delete, fix or flag the four planted problems in sales.csv, a change log, a `spot` check of an AI cleanup report that deleted a real order, merged two and claimed the total didn't change; Build it with Remove duplicates and Find and replace, menus read that day).
- 2026-12-09: Data Analytics Basics Tutorial 4, "Summaries" (total, count, average and median on the cleaned sales and tickets, percentages with the right denominator, a month-by-region table and chart, a `spot` check of an AI summary, a written answer; Build it with SUMIFS, COUNTIFS, MEDIAN and a pivot table, help pages read that day).
- 2026-12-09: Tech Basics site created by the owner (CloudFront `E18BH31RFY2BTM`, launch step 1); `deploy.sh` has its id and deploys it in `all`.
- 2026-12-09: Data Analytics Basics Tutorial 5, "Charts that tell the truth" (chart from the question, a cut axis measured, a pie of things that aren't a whole, a line between categories, unsorted bars, a `spot` check of an AI chart cut at 74%, a title written as the finding; Build it with a line chart and a sorted bar chart, help pages read that day). Start here and Tutorials 1-3 were merged into stacked branches instead of main: #176 carries them to main.
- 2026-12-09: Data Analytics Basics Tutorial 6, "Let AI analyze it, then check its work" (four questions for any AI analysis, a recount with the right filters, a `spot` check of a full AI analysis with a made-up figure, a dropped month filter and a cause claimed from a pattern, corrected findings as a `rewrite`, what to paste into an AI tool; Build it checks the learner's own AI tool on the made-up files).
- 2026-12-09: Data Analytics Basics Tutorial 7, "Present it" (a one-page brief, answer first; a `spot` check of an AI-drafted brief; the answer and recommendation as a `rewrite`; Build it fills a downloadable brief template). Every planned tutorial is written; launch steps in `docs/launch-data-analytics-basics.md`.
- 2026-12-10: Data Analytics Basics examples reworked as development-sector work (owner's request): a made-up development fund's disbursements by country (Côte d'Ivoire spelled three ways, an amount typed in thousands), a made-up non-profit's household survey, and electricity access by country and year with a missing year; AI mistakes now include summed rates, an unweighted average of country rates, shillings added to dollars and a missing year counted as zero. Real organizations appear only as job context, with a not-affiliated line. The site keeps the name `analytics.`.
- 2026-12-10: Data Analytics Basics site created by the owner (CloudFront `E1GE02L9RAWHFW`, launch step 1); `deploy.sh` has its id and deploys it in `all`. The course joins every product list as the 12th product (second interval-switch group, with Understanding GIS), and the hub's share-image script has its entry.
- 2026-12-10: Tech Basics for Everyone joins every product list as the 13th product (second interval-switch group, with Understanding GIS and Data Analytics Basics), with checkout and switch tests and its share-image entry; its runbook's steps 2 and 3 say what the owner runs. The owner chose to launch the five written courses together (React, Data Analytics Basics, Understanding GIS, Tech Spanish, Tech Basics) and approved the AI-first catalog: a flagship, *Working with AI to Level Up Your Career*, an AI Security core course, and sector editions sold as separate products that share one core.
- 2026-12-10: the owner approved the AI-first catalog. Working with AI to Level Up Your Career scaffolded (`working-with-ai`, site `work.`, not live): Start here and the free Tutorial 1, registered in the backend's site and progress lists (not the product lists), `./deploy.sh work` (skipped by `all` until `WORK_DIST_ID` is written), the hub's new first track Work with AI (the flagship, then AI Security; the AI at Work card is gone), and `docs/launch-working-with-ai.md`.
- 2026-12-10: Working with AI Tutorials 2 to 6 written (learn with AI, ask for useful work, read what the AI did, human in the loop, make the case with its downloadable one-page use-case template). Every planned tutorial is published; the unlock card uses the default line and `meta.json` `hours` is 10.5.
- 2026-12-10: AI Security scaffolded (`ai-security`, site `ai-security.`, not live): Start here and the free Tutorial 1 (what goes wrong with AI at work), sources NIST AI 600-1, NIST AI 100-1 and the OWASP Top 10 for LLM Applications 2025, read that day; registered in the backend's site and progress lists (not the product lists), `./deploy.sh ai-security` (skipped by `all` until `AISEC_DIST_ID` is written), and `docs/launch-ai-security.md`. Tutorials 2 to 5 in progress.
- 2026-12-10: AI Security Tutorials 2 to 5 written (what goes where, prompt injection, agents and permissions, policy and incidents with its downloadable one-page team AI rules sheet), and `course.test.js` for the owner's rules. Every planned tutorial is published; the unlock card uses the default line and `meta.json` `hours` is 8.5. Tutorials 2 and 3 were reviewed without a fresh fetch of their sources, and Tutorial 4 read OWASP in its GitHub source (see `docs/launch-ai-security.md`, "Not checked yet").
- 2026-12-11: the first two sector editions scaffolded, nonprofit and development first: *Working with AI: Nonprofit and Development Edition* (`working-with-ai-nonprofit`, site `work-nonprofit.`) and *AI Security: Nonprofit Edition* (`ai-security-nonprofit`, site `ai-security-nonprofit.`), neither live nor a product yet. Each has its own Start here and a wrapper per core tutorial through `editionOf` (`src/shared/edition.js`); footers leave editions out (`edition` in `courseSites.js`). Registered in the backend's site and progress lists (not the product lists), `./deploy.sh work-nonprofit` and `./deploy.sh ai-security-nonprofit` (skipped by `all` until `WORKNP_DIST_ID` / `AISECNP_DIST_ID` are written), and `docs/launch-nonprofit-editions.md`. Sector swaps and the two sector tutorials in progress.
- 2026-12-11: both nonprofit editions written. Every core tutorial's work ticket and (where the core example wasn't already a nonprofit one) check-the-AI step swapped for nonprofit and development examples, with every step that told or depended on them; the AI Security edition's kept core steps say "organization" where the core says "employer". The sector tutorials *AI for grants, donors and reports* (Working with AI edition, Tutorial 6; the core's make-the-case becomes 7) and *Protecting the people you serve* (AI Security edition, Tutorial 5; policy-and-incidents becomes 6) are registered; `meta.json` `hours` 12 and 10. Each edition's `course.test.js` checks the sharing, the owner's rules and every `FACTS` figure. No new outside facts: the editions cite only sources the cores already cite.
- 2026-12-11: the finance sector editions scaffolded, the second pair: *Working with AI: Finance Edition* (`working-with-ai-finance`, site `work-finance.`) and *AI Security: Finance Edition* (`ai-security-finance`, site `ai-security-finance.`), neither live nor a product yet. Each has its own Start here (free) and a wrapper per core tutorial through `editionOf`, still the core lesson unchanged, with the show-it piece renumbered (7 and 6); footers leave them out. Registered in the backend's site and progress lists (not the product lists), `./deploy.sh work-finance` and `./deploy.sh ai-security-finance` (skipped by `all` until `WORKFIN_DIST_ID` / `AISECFIN_DIST_ID` are written), a scaffold `course.test.js` each, and `docs/launch-finance-editions.md`. Finance swaps and the two sector tutorials (*AI with numbers you sign off on*, *Payments, accounts and fraud*) in progress. No new outside facts: the Start here steps cite only the cores' sources.
- 2026-12-11: both finance editions written. Every core tutorial's work ticket and check-the-AI step swapped for finance examples (a credit union branch, an accounting firm's month-end, an insurer's claims back office, payroll, FP&A, accounts payable), with every step that told or depended on them (Working with AI's `read-what-the-ai-did` keeps the core's code-check step, already an invoice list); the core's "employer" wording stays. The sector tutorials *AI with numbers you sign off on* (Working with AI edition, Tutorial 6; make-the-case becomes 7) and *Payments, accounts and fraud* (AI Security edition, Tutorial 5, defence only, with a downloadable payment change verification card; policy-and-incidents becomes 6) are registered; `meta.json` `hours` 12 and 10. Each edition's `course.test.js` checks the sharing, the owner's rules (made-up firms in `ORGS` named in no other course folder, no bank, payment-network or accounting-software brands, an AI tool never approving a payment) and every `FACTS` figure. No new outside facts: the editions cite only sources the cores already cite.
- 2026-12-11: the healthcare and government sector editions scaffolded, the third pair and both editions of AI Security: *AI Security: Healthcare Back Office Edition* (`ai-security-healthcare`, site `ai-security-healthcare.`) and *AI Security: Government and Public Sector Edition* (`ai-security-government`, site `ai-security-government.`), neither live nor a product yet. Each has its own Start here (free, written in full) and a wrapper per core tutorial through `editionOf`, still the core lesson unchanged (the government edition's read through `agencyWorded`, "agency" for "employer"), with the show-it piece renumbered 6; footers leave them out. Registered in the backend's site and progress lists (not the product lists), `./deploy.sh ai-security-healthcare` and `./deploy.sh ai-security-government` (skipped by `all` until `AISECHC_DIST_ID` / `AISECGOV_DIST_ID` are written), a scaffold `course.test.js` each, and `docs/launch-healthcare-government-editions.md`. Sector swaps and the two sector tutorials (*Protecting patient information*, *Public trust and sensitive information*) in progress. No new outside facts: the Start here steps cite only the core's sources.
- 2026-12-11: both healthcare and government editions written. Every core tutorial's work ticket and check-the-AI step swapped for sector examples (E: a clinic's front desk, a billing and coding office, a health plan's claims back office, a hospital's release-of-information office, a home-care agency's scheduling; F: a city permits office, a county benefits office, a state revenue call center, procurement, a court clerk's office and a contractor team, all in invented places), with every step that told or depended on them; E keeps the core's "employer" wording, F's kept core steps say "agency". The sector tutorials *Protecting patient information* (E) and *Public trust and sensitive information* (F) are registered as Tutorial 5; policy-and-incidents becomes 6; `meta.json` `hours` 10 each. Each edition's `course.test.js` checks the sharing, the owner's rules (made-up organizations in `ORGS` named in no other course folder, no named regulation or law, no health-record or government-software brands, no real places or agencies, an AI never deciding a claim, coverage, eligibility, enforcement or an award) and every `FACTS` figure. No new outside facts: the editions cite only sources the core already cites.
- 2026-12-11: the corporate and tech sector editions scaffolded, the fourth pair and both editions of Working with AI: *Working with AI: Corporate Edition* (`working-with-ai-corporate`, site `work-corporate.`) and *Working with AI: Tech Edition* (`working-with-ai-tech`, site `work-tech.`), neither live nor a product yet. Each has its own Start here (free, written in full) and a wrapper per core tutorial through `editionOf`, still the core lesson unchanged, with the show-it piece renumbered 7; both keep the core's "employer" wording; footers leave them out. Registered in the backend's site and progress lists (not the product lists), `./deploy.sh work-corporate` and `./deploy.sh work-tech` (menu entries 25 and 26, skipped by `all` until `WORKCORP_DIST_ID` / `WORKTECH_DIST_ID` are written), a scaffold `course.test.js` each, and `docs/launch-corporate-tech-editions.md`. Sector swaps and the two sector tutorials (*AI for meetings, reports and decisions about people*, *AI with tickets, specs and code you don't write*) in progress. No new outside facts: the Start here steps cite only the core's sources.
- 2026-12-11: both corporate and tech editions written. Every core tutorial's work ticket and check-the-AI step swapped for sector examples (G: a manufacturer's purchase card policy, a retailer's hiring, an insurer's executive assistants, a consulting firm's marketing team, a logistics firm's procurement office, a manufacturer's stoppages, a valve maker's customer, a home-appliance maker's support team; H: a software company's support team, an app maker's release process, a QA team, a solutions engineering team, a reporting software company's support queue, a hospital supplier's service desk; all made up), with every step that told or depended on them (both also swap Tutorial 4's code check); both keep the core's "employer" wording. The sector tutorials *AI for meetings, reports and decisions about people* (G) and *AI with tickets, specs and code you don't write* (H) are registered as Tutorial 6; make-the-case becomes 7; `meta.json` `hours` 12 each. Each edition's `course.test.js` checks the sharing, the owner's rules (made-up companies in `ORGS` named in no other course folder, no office-suite, chat, CRM, HR, ticketing or code-hosting brands; G: no employment law named, an AI never deciding about a person; H: no secret in any example beyond a masked placeholder, an AI never running code or changing production) and every `FACTS` figure. No new outside facts: the editions cite only sources the core already cites.
- 2026-12-11: the data edition of Working with AI scaffolded, the last Working with AI edition and a single one: *Working with AI: Data Edition* (`working-with-ai-data`, site `work-data.`), not live and not a product yet. Its own Start here (free, written in full, with a downloadable note of the employer's AI rules for data work) and a wrapper per core tutorial through `editionOf`, still the core lesson unchanged, with the show-it piece renumbered 7; it keeps the core's "employer" wording; footers leave it out. Registered in the backend's site and progress lists (not the product lists), `./deploy.sh work-data` (menu entry 27, skipped by `all` until `WORKDATA_DIST_ID` is written), and `docs/launch-data-edition.md`. Sector swaps, the sector tutorial (*AI with formulas, queries and dashboards*) and its `course.test.js` in progress. No new outside facts: the Start here steps cite only the core's sources.
- 2026-12-11: the data edition written. Every core tutorial's work ticket and check-the-AI step swapped for data-work examples (a regional grocery chain's sales reporting team, a city transit agency's ridership analysts, a university's survey office, a community health program's M&E officer, a warehouse operator's shipping figures, a subscription software company's churn report; all made up), with every step that told or depended on them, Tutorial 4's three pieces of work (formula, query, code) included; it keeps the core's "employer" wording. The sector tutorial *AI with formulas, queries and dashboards* is registered as Tutorial 6 (a sales summary with a wrong base, a dropped region, a claimed cause and a customer's name; a join that drops a new route; a chart caption rewritten to claim no cause; the "send the AI's weekly churn summary to every manager" ticket; a made-up orders table and a formula and query check to download); make-the-case becomes 7; `meta.json` `hours` 12. Its `course.test.js` checks the sharing, the owner's rules (made-up organizations in `ORGS` named in no other course folder, Data Analytics Basics included; no AI, spreadsheet, database, dashboard, chat or office-suite brands; no privacy law named; no personal data in any example table beyond made-up codes; an AI never publishing or emailing a report, changing source data or deciding about a person) and every `FACTS` figure. No new outside facts: the edition cites only sources the core already cites.
- 2026-12-12: owner decisions. Every course site lives on levelupstudyhub.com, not on the old name (hardly anyone uses it): the five sites made on the old name first (spanish., react., maps., tech., analytics.) get a levelupstudyhub.com twin on the same bucket (`<X>_NEW_DIST_ID`), the eleven without a site get only the new name, `create-course-site.mjs` makes the new name by default (`--old-name` for the old behaviour), and `NEW_NAME_SUBDOMAINS` in `auth.config.js` sends every link to them to the new name (`docs/domain-switch.md`). Sector editions: the same $11 a month or $69 a year as every course, included in Pro, and on the hub one "For your sector" line under each core course's card (no new cards). Decisions list brought up to date from this log (portal split, `tech.` and `analytics.`, the five launched together).
- 2026-12-12: nine lessons from the owner's private lesson set (58 to 66) placed in the plan as a proposal, in "Extra lessons from the owner's private lesson set" (#206). Nothing built.
- 2026-12-13: batch 2 of the same set (lessons 67 to 84) placed the same way, in its own section, this pull request: Python, JavaScript, TypeScript and Bash for AWS, and the Solutions Architect and Developer Associate games' study guides, question banks and flashcards. Three errors in live tutorials found while reading (Bash 4's `no-cache` wording, TypeScript 3's "deleting the stack deletes everything", the `CDKToolkit` clean-up in TypeScript 3 and 4) added to "Found along the way". Nothing built.
- 2026-12-13: batch 3 of the same set (lessons 85 to 93) placed the same way, in its own section, this pull request: the Start here shared by the five AWS coding courses, Python, JavaScript, TypeScript and Bash for AWS, Data Analytics Basics, Tech Basics, Working with AI: Tech Edition, and the Solutions Architect and Developer Associate games. The course engine has no optional steps, so every added step reopens a finished tutorial, in batches 1 and 2 too; an `optional: true` flag is proposed. Four problems in live tutorials found while reading (the "after a few hours" line in Start here, Bash 6 and Bash 8, Start here's Region prompt, Bash 3's credentials message, the practice accounts' `user/learner` ARN) and one in the Developer Associate game (built for DVA-C02, which AWS retired on 30 November 2026) added to "Found along the way". Nothing built.
