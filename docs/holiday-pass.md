# December 2026 free pass (access codes)

A code typed on the hub gives an account Pro (every game and course) until a fixed date. It is a gift to friends, family and colleagues, and also a test: the owner sees who redeemed and what they used.

**It cannot bill.** No Stripe customer, subscription or invoice is ever made. The pass is one row in our own DynamoDB table with an end date. When the date passes, the sign-in token simply stops saying "Pro". Nothing runs at that moment and nothing needs switching off.

## How it works

1. The owner makes one code per group with `scripts/access-codes.mjs` (for example `HOLIDAY-FAM-7KQ2XM9P`: prefix, three letters of the group, a random tail).
2. A signed-in person types it on the hub. The hub calls the `redeemAccessCode` callable with `{ code, contactOk }`.
3. The callable writes the pass in **one all-or-nothing transaction**, so the seat count, the one-per-account rule and the one-per-person lock can never disagree.
4. The hub asks for a new sign-in token. The pre-token Lambda finds the pass and adds `plan: 'pro'` plus all nine products, as it does for paid Pro. Every site reads the same token, so all of them unlock.

Answers: `{ ok: true, expiresAt }`, or `{ ok: true, expiresAt, alreadyRedeemed: true }` when the account already holds the pass (no second seat). Refusals use the callables' usual error shape, with three fixed messages the hub matches word for word (`REDEEM_MESSAGES` in `callables/index.js`):

| When | Message | Status |
|---|---|---|
| Unknown, switched off, not started, ended or full code | `That code is not valid or is no longer available.` | `FAILED_PRECONDITION` (400) |
| The account has Pro, or pays for all nine products | `This account already has full access.` | `FAILED_PRECONDITION` (400) |
| Ten wrong tries today | `Too many tries. Try again tomorrow.` | `RESOURCE_EXHAUSTED` (429) |

Every bad code gets the same message on purpose, so a guess learns nothing. The real reason is in the Lambda's log (`[redeem] uid=… refused: …`).

## Rows (all in the one table)

| Row | Holds | Written by |
|---|---|---|
| `CODE#<CODE>` / `META` | `campaign` (`DEC2026`), `label`, `max`, `used`, `redeemFrom`, `redeemUntil`, `expiresAt`, `active` | the script; `used` by redeem |
| `CAMPAIGN#DEC2026` / `CODE#<CODE>` | the list of codes, so nothing scans the table | the script |
| `USER#<uid>` / `GRANT#DEC2026` | `code`, `label`, `expiresAt`, `redeemedAt`: **the pass itself** | redeem |
| `CODE#<CODE>` / `REDEEM#<uid>` | `email`, `label`, `code`, `contactOk`, `redeemedAt`: the owner's report | redeem |
| `CAMPAIGN#DEC2026` / `LOCK#<SHA-256 of the lowercased email>` | one pass per person; holds no email | redeem |
| `USER#<uid>` / `CODETRIES#<UTC day>` | `count` of wrong tries that day | redeem |

`ENTITLEMENTS` is never written for a pass. `allAccess` keeps meaning "paid or purchased", and the Stripe sync (which rewrites `ENTITLEMENTS` only) can neither erase nor extend a pass. A pass holder is still offered the normal 14-day Pro trial afterwards, because `buyerHistory` only looks at Stripe and `PURCHASE#` rows.

## Protections

- **Seats:** the transaction adds 1 to `used` only while `used < max` and `active` is true. Two people clicking at once cannot both take the last seat.
- **One per account:** the pass row is keyed on the campaign, not the code, and is written only if absent. A second code cannot be stacked.
- **One per person, even after deleting the account:** the lock is keyed on a hash of the email and survives account deletion, so delete, sign up again, redeem again takes no second seat.
- **Only a proven email redeems:** the lock is only as good as the address under it, and a signed-in person can change their own email attribute to any made-up string through Cognito's API (the pool's email is `mutable` and nothing keeps the original). Cognito marks such an address unverified, so `redeemAccessCode` refuses a token whose email is not verified (`email_verified`, or a Google sign-in: the pre-token Lambda's own rule) with the same message as a bad code. No seat, no row, and no unproven address in the report. Not done, and worth its own change: `keepOriginal: { email: true }` on the user pool, so a changed email stays the verified one until the new one is confirmed.
- **Wrong tries:** ten a day per account, then even the right code waits until tomorrow (UTC).
- **Dates:** nothing redeems before `redeemFrom` or after `redeemUntil`. A missing or unreadable date counts as ended.
- **Ceiling in code:** no pass counts after `2027-01-08T08:00:00Z`, whatever a row says (`PASS_CEILING` in the callables Lambda, `PASS_CEILINGS` in the pre-token Lambda, `CEILING` in the script; tests keep the three in step). A 2028 typo cannot hand out Pro. A `GRANT#` row of a campaign the code does not list counts for nothing.
- **The request decides nothing:** the end date and group label come from the code row only. `contactOk` is yes only for a real `true`.
- **No card form for pass holders:** `createCheckoutSession` sends an account with a running pass back as already owned (`?checkout=success&owned=1`) before anything touches Stripe. A pass holder who wants to pay must wait until the pass ends. That is deliberate.
- **Sign-in stays safe:** the pre-token Lambda still fails open (a failed read means no paid claims, never a blocked sign-in), and the pass check has its own try, so a bad pass row cannot cost a paying member their claims.

Honest gap: one person with several email addresses can redeem once per address. The seat cap bounds it, and the worst case is some free weeks of Pro at no cash cost.

## The pre-token change

It reads `ENTITLEMENTS` and the `GRANT#` rows in one strongly consistent query (`SK BETWEEN 'ENTITLEMENTS' AND 'GRANT#￿'`). Only those two row kinds sort in that range today (`BILLING` and `CODETRIES#` before, `PROFILE`, `PROGRESS#`, `PURCHASE#` after). **A new row kind under `USER#<uid>` whose sort key starts with F, or with `ENTITLEMENTS` or `GRANT#`, would join this read**; the code ignores anything that is not one of the two.

When Pro comes from a pass alone, the token also carries `pass: 'DEC2026'` and `passEnds: <ISO date>`, so a page can say "free pass, ends 31 December" instead of treating it as paid Pro. Paid Pro carries neither.

## What a pass holder sees on the hub

The hub reads those two claims (`getPassEnds` and `passEnds` on `getEntitlements` / `getBillingSummary` in `src/services/billing.js`), so the pass reads as a pass after a reload and on any device, not only in the message right after redeeming:

- **Pro card:** the badge says "Free Pass" (never "Your Plan"), with "Free pass: Pro is unlocked until ... The pass needs no card and is never charged."
- **Settings, Plan & Billing:** "Your plan: Pro (free pass until ...)".
- **Manage Subscription / Manage billing** shows only when something is really billed: a live subscription (or, in Settings, an earlier purchase, for its receipts). A Stripe customer alone is not enough: pressing "Start Free Trial" and backing out leaves one with nothing billed. When the API cannot say what is billed, the page goes by the Stripe customer, as before.
- **An account that pays for single products** can redeem (only Pro, or all nine products, is refused). Those subscriptions keep billing, so the page never says "nothing to cancel": it says "Your existing subscriptions keep billing until you cancel them", next to the Manage button. The rules page says the same in English and Spanish.

## Owner commands

```sh
node scripts/access-codes.mjs create family --max 25        # prints the new code
node scripts/access-codes.mjs create friends --max 40 --redeem-until 2026-12-24T05:00:00Z
node scripts/access-codes.mjs list                          # seats used, on or off, dates
node scripts/access-codes.mjs disable HOLIDAY-FAM-7KQ2XM9P  # a leaked code: no new redemptions
node scripts/access-codes.mjs end-campaign                  # plan only; add --apply to end every pass now
node scripts/access-codes.mjs report --out ~/Downloads/passes-2026-12-08.csv
```

Defaults: codes redeem from `2026-12-01T05:00:00Z` (1 December, midnight US Eastern); access ends `2027-01-01T08:00:00Z` (the end of 31 December on the US West Coast, so nobody in the Americas loses any of the 31st). Redeeming closes when access ends unless `--redeem-until` closes it earlier. `--expires` changes the end for one code and is refused past the ceiling.

The script uses the `aws` CLI with the default profile, reads the table name from the `StudyHubBackend` stack, and never talks to Stripe. `list` and `report` only read.

### Stopping things

| Want | Do | Takes effect |
|---|---|---|
| Stop one code | `disable <code>` | At once for new redemptions. People who redeemed keep their pass |
| End every pass | `end-campaign --apply` | Within the hour, as sign-in tokens renew. It switches every code off first and only then reads who redeemed, so a redeem at the last second is ended too |
| Stop everything this minute | Set `HOLIDAY_PASS=off` on the pre-token Lambda and `ACCESS_PASSES=off` on the callables Lambda, in the Lambda console | New tokens at once; tokens already handed out last up to an hour |

Set those two variables in the console (Configuration, Environment variables, add one line). From the command line, `update-function-configuration --environment` **replaces the whole set**, and losing `TABLE_NAME` or the Stripe price names would break sign-in claims or checkout. The next `cdk deploy` removes hand-set variables, so finish with `end-campaign --apply` if the stop is meant to last.

## The report

One CSV line per redemption: `email`, `group`, `code`, `redeemed`, `contact_ok`, `sign_in_method`, `account_created`, `account_deleted`, `products_used`, `pays_now`, `paid_before_pass`, `paid_plans`, then for each of the nine products what the server stores:

- **Games** (one row, overwritten after each finished quiz session): `used_since_pass`, `sessions_all_time`, `answered_all_time`, `accuracy_all_time`, `best_streak`, `level`, `last_saved`.
- **Courses** (each finished step is saved with its time): `used_since_pass`, `steps_done`, `active_days`, `first_step`, `last_step` (all four count steps finished since the code was redeemed), `steps_all_time`, `quizzes_all_time`, `last_saved`.

Then a roll-up by group: codes, seats, redeemed, used something, may be emailed, pays now, on trial, paid before the pass, and users per product.

**"Used" means since the code was redeemed.** A free account may have studied for months before its pass, and that is not pass usage. `products_used`, `used_since_pass`, the roll-up's `used_something` and its per-product counts all use the redemption time as the cut:

- A course counts when a step was finished after redeeming (each step has its own time).
- A game keeps only totals, so it counts when its row was **saved again** after redeeming. The totals beside it (`_all_time`) still include everything from before, and a game uploads the browser's old totals on the first sign-in, so one save after redeeming can carry old numbers. For games the flag is an estimate.
- To see real movement in the games, run `report --out` with a dated file name each week and compare; best of all, take one before the invitations go out.

What it cannot show, because the data never reaches the server: exam-simulator results and flashcard status (browser only), time spent, sign-in days, and a game's history between saves.

- **Only write to people whose `contact_ok` is `yes`.** The box on the hub starts unticked.
- **Money is three columns, so "who started paying" is not inflated.** `pays_now` is `yes` for a subscription being charged (status `active`) or a purchase dated after the pass, `trial` for a card trial that has charged nothing yet, `past_due` for a failed payment, else `no`. `paid_before_pass` is `yes` for a purchase dated before the pass (or with no date). `paid_plans` lists every plan behind the two. One limit: the table stores no start date for a subscription, so a single-product subscription from before the pass also reads `pays_now = yes`; `paid_plans` names it. A Pro subscription can only have started after the pass, because redeeming refuses Pro accounts, so "all-access" with `pays_now = yes` is a real conversion.
- `sign_in_method` and the profile's date exist once the person has opened a game or course. Before that the email comes from the redemption row and the date from the first sign-in.

## Deleting an account

`DELETE /v1/me` removes the pass row with the rest of the account, strips `email` and `contactOk` from the code's redemption record (the record stays, marked `accountDeletedAt`, so the seat count still adds up), and keeps the hashed lock. If stripping fails, nothing is deleted and the person can try again.

## Launch order

1. Deploy the backend first (`cd aws-backend && npm run deploy`, with `.env` and `lambda/callables/node_modules` present), at a quiet hour. Right after, sign in with a paying account and check Pro is still there: the pre-token Lambda runs on every sign-in.
2. Deploy the hub.
3. Make the codes, then `list`.
4. Dry run on a throwaway account: redeem, see Pro in a game and a course, press "Start Free Trial" and confirm no Stripe page opens.
5. Send the invitations. **Cognito's built-in sender allows about fifty verification emails a day** (the user pool has no custom sender), so stagger them or tell people to use the "Sign in with Google" button ("Sign up with Google" on the form for a new account). Someone who signs up past that limit gets no verification email that day, and an unverified account cannot redeem.

## Tests

`cd aws-backend && npm test`: `test/redeem-code.test.js` (happy path, every refusal, the unverified-email refusal, the seat race through the transaction's conditions, the wrong-try cap, already redeemed), `test/pre-token.test.js` (pass honoured, ended pass ignored, ceiling, fail-open; every date case pins the clock), `test/checkout-guard.test.js` (pass holders never reach Stripe) and `test/delete-account.test.js`. `node --test scripts/access-codes.test.mjs` runs the script against a pretend `aws`.

## In January

Nothing has to be switched off. Run `report` one last time. The code, redemption, pass and lock rows stay as the record; they are small. Not built: a command to purge them, and a "last seen" stamp on sign-in (new tracking on the path every sign-in takes, so it should be its own change and its own privacy line).
