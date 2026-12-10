#!/usr/bin/env node
// Access codes for the free December 2026 pass: a code typed on the hub gives an account Pro until
// a fixed date. No card, no Stripe object, nothing that can bill. See docs/holiday-pass.md.
//
//   node scripts/access-codes.mjs create <label> --max N     make one code for a group, print it
//        [--redeem-from ISO] [--redeem-until ISO] [--expires ISO] [--prefix HOLIDAY]
//   node scripts/access-codes.mjs list                       every code: seats used, on or off, dates
//   node scripts/access-codes.mjs disable <code>             stop new redemptions of one code, at once
//   node scripts/access-codes.mjs end-campaign [--apply]     end every pass now (plan first; --apply acts)
//   node scripts/access-codes.mjs report [--out file.csv]    who redeemed and what they used since, as
//                                                            CSV, plus a roll-up by group
//
// Why a script and not a page: making and ending codes is the owner's job only, so it runs on his
// Mac with his AWS sign-in and there is no admin screen to protect.
//
// It talks to DynamoDB through the `aws` CLI (no npm install), the way grant-free-year.mjs does,
// and never to Stripe. The redeeming itself is the redeemAccessCode callable
// (aws-backend/lambda/callables/index.js); the rows this script writes are the ones it reads:
//   CODE#<CODE> / META                { campaign, label, max, used, redeemFrom, redeemUntil, expiresAt, active }
//   CAMPAIGN#<campaign> / CODE#<CODE> the list of codes, so nothing here ever scans the table
import { execFileSync } from 'node:child_process'
import { randomBytes } from 'node:crypto'
import { writeFileSync } from 'node:fs'
import { pathToFileURL } from 'node:url'

const REGION = 'us-east-1'
export const CAMPAIGN = 'DEC2026' // PASS_CAMPAIGN in the callables Lambda
// No pass counts after this instant, whatever a row says (PASS_CEILING in the callables Lambda and
// PASS_CEILINGS in the pre-token Lambda). A code that ends later is refused here, so a typo shows
// up when the code is made, not in January.
export const CEILING = '2027-01-08T08:00:00.000Z'
export const DEFAULTS = {
  redeemFrom: '2026-12-01T05:00:00.000Z', // 1 December, midnight US Eastern
  expiresAt: '2027-01-01T08:00:00.000Z', // the end of 31 December on the US West Coast: nobody in the Americas loses any of the 31st
  prefix: 'HOLIDAY',
}
const ACTIVE = ['active', 'trialing', 'past_due'] // same list as the callables Lambda
const GAMES = ['cloud-practitioner', 'ai-practitioner', 'solutions-architect-associate', 'developer-associate']
const COURSES = ['bash-for-aws', 'python-for-aws', 'javascript-for-aws', 'typescript-for-aws', 'tech-spanish', 'react-for-aws', 'understanding-gis', 'data-analytics-basics', 'tech-basics']
export const PRODUCTS = [...GAMES, ...COURSES]

// --- DynamoDB's JSON, as the CLI speaks it ---------------------------------------------------
/** A plain value -> { S | N | BOOL | NULL | L | M }. */
export const toAttr = (v) => {
  if (v === null || v === undefined) return { NULL: true }
  if (typeof v === 'string') return { S: v }
  if (typeof v === 'number') return { N: String(v) }
  if (typeof v === 'boolean') return { BOOL: v }
  if (Array.isArray(v)) return { L: v.map(toAttr) }
  return { M: Object.fromEntries(Object.entries(v).map(([k, x]) => [k, toAttr(x)])) }
}
const fromAttr = (a) => {
  if (!a || typeof a !== 'object') return undefined
  if ('S' in a) return a.S
  if ('N' in a) return Number(a.N)
  if ('BOOL' in a) return a.BOOL
  if ('NULL' in a) return null
  if ('L' in a) return a.L.map(fromAttr)
  if ('M' in a) return plain(a.M)
  if ('SS' in a) return a.SS
  if ('NS' in a) return a.NS.map(Number)
  return undefined
}
/** One item in DynamoDB's JSON -> a plain object. */
export const plain = (item) => (item ? Object.fromEntries(Object.entries(item).map(([k, v]) => [k, fromAttr(v)])) : null)
const item = (obj) => toAttr(obj).M
const keyOf = (PK, SK) => JSON.stringify({ PK: { S: PK }, SK: { S: SK } })

// The four calls everything below is made of. `aws` is a runner: (args) -> parsed JSON answer.
const getItem = (aws, table, PK, SK) =>
  plain(aws(['dynamodb', 'get-item', '--consistent-read', '--table-name', table, '--key', keyOf(PK, SK)])?.Item)
/** Every row under one PK, or those whose SK starts with `prefix`. The CLI follows the pages itself. */
const queryItems = (aws, table, PK, prefix) =>
  (
    aws([
      'dynamodb', 'query', '--consistent-read', '--table-name', table,
      '--key-condition-expression', prefix ? 'PK = :pk AND begins_with(SK, :sk)' : 'PK = :pk',
      '--expression-attribute-values', JSON.stringify({ ':pk': { S: PK }, ...(prefix && { ':sk': { S: prefix } }) }),
    ])?.Items || []
  ).map(plain)
/** True when the write happened, false when its condition said no. */
const updateItem = (aws, table, PK, SK, { update, condition, names, values }) => {
  try {
    aws([
      'dynamodb', 'update-item', '--table-name', table, '--key', keyOf(PK, SK),
      '--update-expression', update, '--condition-expression', condition,
      '--expression-attribute-names', JSON.stringify(names),
      '--expression-attribute-values', JSON.stringify(Object.fromEntries(Object.entries(values).map(([k, v]) => [k, toAttr(v)]))),
    ])
    return true
  } catch (err) {
    if (/ConditionalCheckFailed/.test(`${err.message} ${err.stderr || ''}`)) return false
    throw err
  }
}

// --- Codes -----------------------------------------------------------------------------------
// Letters and digits that can't be mistaken for each other when read aloud or typed from a photo
// (no 0/O, 1/I/L). 31 symbols, 8 of them: about 850 billion tails, against 10 guesses a day per account.
const TAIL_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
const TAIL_LENGTH = 8
/** What the redeem callable accepts, upper-cased and trimmed. */
export const CODE_SHAPE = /^[A-Z0-9][A-Z0-9-]{3,39}$/
export const normalizeCode = (code) => String(code ?? '').trim().toUpperCase()

/** HOLIDAY-FAM-7KQ2XM9P: the prefix, three letters of the group, and a tail nobody can guess. */
export function makeCode(label, { prefix = DEFAULTS.prefix, random = randomBytes } = {}) {
  const group = String(label).toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 3)
  let tail = ''
  while (tail.length < TAIL_LENGTH) {
    for (const byte of random(TAIL_LENGTH * 2)) {
      // Bytes past the last full run of the alphabet would favour its first letters: skip them
      if (byte >= 256 - (256 % TAIL_ALPHABET.length)) continue
      tail += TAIL_ALPHABET[byte % TAIL_ALPHABET.length]
      if (tail.length === TAIL_LENGTH) break
    }
  }
  return [String(prefix).toUpperCase().replace(/[^A-Z0-9]/g, ''), group, tail].filter(Boolean).join('-')
}

const isoOf = (value, name) => {
  const ms = Date.parse(value)
  if (!Number.isFinite(ms)) throw new Error(`${name} is not a date: ${value}. Write it like 2026-12-24T05:00:00Z.`)
  return new Date(ms).toISOString()
}

/** Checks one new code's settings and returns its META row. Throws a plain sentence on a mistake. */
export function codeRow({ code, label, max, redeemFrom = DEFAULTS.redeemFrom, redeemUntil, expiresAt = DEFAULTS.expiresAt }) {
  const group = String(label ?? '').trim()
  if (!/^[A-Za-z0-9][A-Za-z0-9 _-]{0,29}$/.test(group)) throw new Error('Give the group a short label, for example: family, friends, colleagues, mexico.')
  const seats = Number(max)
  if (!Number.isInteger(seats) || seats < 1 || seats > 500) throw new Error('--max must be a whole number from 1 to 500 (how many people may use this code).')
  if (!CODE_SHAPE.test(code)) throw new Error(`Not a usable code: ${code}`)
  const ends = isoOf(expiresAt, '--expires')
  const from = isoOf(redeemFrom, '--redeem-from')
  // Redeeming closes when access ends unless an earlier close is asked for
  const until = isoOf(redeemUntil ?? ends, '--redeem-until')
  if (ends > CEILING) throw new Error(`--expires ${ends} is after ${CEILING}. No pass counts after that instant: it is fixed in the Lambdas' code.`)
  if (!(from < until)) throw new Error(`Redeeming would end (${until}) before it starts (${from}).`)
  if (until > ends) throw new Error(`Redeeming would stay open (${until}) after access ends (${ends}).`)
  return { PK: `CODE#${code}`, SK: 'META', campaign: CAMPAIGN, label: group, max: seats, used: 0, redeemFrom: from, redeemUntil: until, expiresAt: ends, active: true }
}

/** Makes one code for a group. Returns its META row (row.PK is CODE#<the code>). */
export function createCode({ aws, table, label, max, redeemFrom, redeemUntil, expiresAt, prefix, random, now = Date.now() }) {
  const code = makeCode(label, { prefix, random })
  const row = codeRow({ code, label, max, redeemFrom, redeemUntil, expiresAt })
  if (Date.parse(row.expiresAt) <= now) throw new Error(`--expires ${row.expiresAt} is already in the past.`)
  const notThere = 'attribute_not_exists(PK)' // never overwrite a code that exists (and its seat count)
  aws([
    'dynamodb', 'transact-write-items', '--transact-items',
    JSON.stringify([
      { Put: { TableName: table, Item: item(row), ConditionExpression: notThere } },
      // The list entry and the code are written together, so `list` can never miss a live code
      { Put: { TableName: table, Item: item({ PK: `CAMPAIGN#${CAMPAIGN}`, SK: `CODE#${code}`, code, label: row.label, createdAt: new Date(now).toISOString() }), ConditionExpression: notThere } },
    ]),
  ])
  return row
}

/** Every code of the campaign with its live numbers, oldest first. */
export function listCodes({ aws, table }) {
  return queryItems(aws, table, `CAMPAIGN#${CAMPAIGN}`, 'CODE#')
    .sort((a, b) => String(a.createdAt).localeCompare(String(b.createdAt)))
    .map((entry) => ({ code: entry.code, createdAt: entry.createdAt, ...getItem(aws, table, `CODE#${entry.code}`, 'META') }))
    .filter((c) => c.SK === 'META')
}

/** Switches one code off: nobody new can redeem it. People who already did keep their pass. */
export function disableCode({ aws, table, code }) {
  const wanted = normalizeCode(code)
  if (!CODE_SHAPE.test(wanted)) throw new Error(`Not a code: ${code}`)
  const done = updateItem(aws, table, `CODE#${wanted}`, 'META', {
    update: 'SET #active = :off',
    condition: 'attribute_exists(PK)', // a typo must not create an empty code row
    names: { '#active': 'active' },
    values: { ':off': false },
  })
  if (!done) throw new Error(`No such code: ${wanted}. Run "list" to see the codes.`)
  return wanted
}

const redemptionsOf = (aws, table, code) => queryItems(aws, table, `CODE#${code}`, 'REDEEM#').map((r) => ({ ...r, uid: r.SK.slice('REDEEM#'.length) }))

/**
 * Ends the campaign now: every code off, every running pass's end date set to this moment. The
 * sign-in tokens already handed out last up to an hour, so access is gone within the hour.
 * Without apply it only counts. Passes of deleted accounts and passes already over are left alone.
 */
export function endCampaign({ aws, table, apply = false, now = Date.now() }) {
  const at = new Date(now).toISOString()
  const codes = listCodes({ aws, table })
  const result = { codes: codes.length, codesSwitchedOff: 0, passes: 0, ended: 0, alreadyOver: 0, applied: apply, at }
  // Every code goes off BEFORE any redemption is read. The redeem write only succeeds while the
  // code is on, so once a code is off its list of redemptions is final. Reading first would let a
  // redeem land in between, and that pass would run to its normal end with nobody told.
  if (apply) {
    for (const c of codes) if (c.active && disableCode({ aws, table, code: c.code })) result.codesSwitchedOff += 1
  }
  for (const c of codes) {
    const redemptions = redemptionsOf(aws, table, c.code) // a strongly consistent read
    result.passes += redemptions.length
    if (!apply) continue
    for (const r of redemptions) {
      const ended = updateItem(aws, table, `USER#${r.uid}`, `GRANT#${CAMPAIGN}`, {
        update: 'SET #expiresAt = :now, #endedBy = :why',
        // Only shorten a pass that still runs: never create a row, never move an old end date later
        condition: 'attribute_exists(PK) AND #expiresAt > :now',
        names: { '#expiresAt': 'expiresAt', '#endedBy': 'endedBy' },
        values: { ':now': at, ':why': 'end-campaign' },
      })
      if (ended) result.ended += 1
      else result.alreadyOver += 1
    }
  }
  return result
}

// --- Report ----------------------------------------------------------------------------------
const day = (v) => {
  const ms = typeof v === 'number' ? v : Date.parse(v)
  return Number.isFinite(ms) ? new Date(ms).toISOString().slice(0, 10) : ''
}

/**
 * What the server stores about one product for one account, flattened to report columns.
 * `since` (ms, the moment the code was redeemed) is the cut for "used": study from before the pass
 * is not pass usage. A free account may have played for months, and a game uploads the browser's
 * old totals on the first sign-in. Without `since` everything counts.
 */
export function productUsage(product, progress, since) {
  const stats = progress?.stats || {}
  const cut = Number.isFinite(since) ? since : -Infinity
  const savedSince = Date.parse(progress?.updatedAt) >= cut // false when the row has no readable date
  const flag = (used) => (progress ? (used ? 'yes' : 'no') : '')
  if (GAMES.includes(product)) {
    // Games save one row, overwritten after each finished quiz session: totals, no history. So
    // the totals are all-time, and "used since the pass" can only mean "saved again since then".
    const answered = Number(stats.totalAnswered) || 0
    const sessions = Number(stats.totalSessions ?? stats.sessionsCompleted) || 0
    const used = Boolean(progress) && (answered > 0 || sessions > 0) && (cut === -Infinity || savedSince)
    return {
      used,
      columns: {
        used_since_pass: flag(used),
        sessions_all_time: progress ? sessions : '',
        answered_all_time: progress ? answered : '',
        accuracy_all_time: answered ? `${Math.round((100 * (Number(stats.totalCorrect) || 0)) / answered)}%` : '',
        best_streak: progress ? Number(stats.maxStreak) || 0 : '',
        level: progress ? Number(stats.level) || 0 : '',
        last_saved: day(progress?.updatedAt),
      },
    }
  }
  // Courses save each finished step with its time, so steps, first, last and active days are
  // counted from the pass on. Quiz scores carry no time: they are all-time.
  const allTimes = Object.values(stats.done || {}).filter((t) => Number.isFinite(Number(t))).map(Number)
  const times = allTimes.filter((t) => t >= cut)
  const quizzes = Object.values(stats.quiz || {}).filter((q) => q && Number(q.total) > 0)
  const used = times.length > 0 || (quizzes.length > 0 && (cut === -Infinity || savedSince))
  return {
    used,
    columns: {
      used_since_pass: flag(used),
      steps_done: progress ? times.length : '',
      active_days: progress ? new Set(times.map(day)).size : '',
      first_step: times.length ? day(Math.min(...times)) : '',
      last_step: times.length ? day(Math.max(...times)) : '',
      steps_all_time: progress ? allTimes.length : '',
      quizzes_all_time: quizzes.length ? quizzes.map((q) => `${q.score}/${q.total}`).join(' ') : '',
      last_saved: day(progress?.updatedAt),
    },
  }
}
const PRODUCT_COLUMNS = PRODUCTS.flatMap((p) => Object.keys(productUsage(p, null).columns).map((c) => `${p}_${c}`))
export const REPORT_COLUMNS = [
  'email', 'group', 'code', 'redeemed', 'contact_ok', 'sign_in_method', 'account_created', 'account_deleted',
  'products_used', 'pays_now', 'paid_before_pass', 'paid_plans', ...PRODUCT_COLUMNS,
]

/**
 * One report line from a redemption row and the account's own rows (everything under USER#<uid>).
 * products_used and each product's used_since_pass count from the moment the code was redeemed.
 *
 * Money, kept apart so "who started paying" is not inflated by people who paid before the pass or
 * have paid nothing yet:
 *   pays_now          yes = a subscription that is being charged (status active), or a purchase
 *                     dated after the pass; trial = only a card trial, nothing charged yet;
 *                     past_due = only a subscription whose payment failed; no = none of these
 *   paid_before_pass  yes = a purchase dated before the pass (or with no date)
 *   paid_plans        every plan behind the two, with its status or purchase day
 * The table stores no start date for a subscription, so a single-product subscription from before
 * the pass also reads pays_now = yes. A Pro one can only have started after: redeeming refuses Pro.
 */
export function reportRow(redemption, userRows = [], emailLink = null) {
  const bySk = Object.fromEntries(userRows.map((r) => [r.SK, r]))
  const profile = bySk.PROFILE
  const deleted = Boolean(redemption.accountDeletedAt)
  const redeemedMs = Date.parse(redemption.redeemedAt)
  const subscriptions = (bySk.ENTITLEMENTS?.active || []).filter((s) => ACTIVE.includes(s.status))
  const purchases = userRows.filter((r) => r.SK.startsWith('PURCHASE#'))
  const boughtAfter = purchases.filter((r) => Date.parse(r.purchasedAt) > redeemedMs)
  const paidPlans = [
    ...subscriptions.map((s) => `${s.plan} (${s.status === 'active' ? s.interval || 'subscription' : s.status})`),
    ...purchases.map((r) => `${r.plan} (bought ${day(r.purchasedAt) || 'earlier'})`),
  ]
  const has = (status) => subscriptions.some((s) => s.status === status)
  const paysNow = has('active') || boughtAfter.length ? 'yes' : has('trialing') ? 'trial' : has('past_due') ? 'past_due' : 'no'
  const row = {
    email: redemption.email || profile?.email || '',
    group: redemption.label || '',
    code: redemption.code || String(redemption.PK || '').replace(/^CODE#/, ''),
    redeemed: day(redemption.redeemedAt),
    // Only people who ticked the box may be written to. A deleted account is always "no".
    contact_ok: !deleted && redemption.contactOk === true ? 'yes' : 'no',
    sign_in_method: profile?.authProvider || '', // google or password; only the profile records it
    // The profile is made on the first visit to a game or course; the email link on the first sign-in
    account_created: day(profile?.createdAt || emailLink?.createdAt),
    account_deleted: deleted ? day(redemption.accountDeletedAt) : '',
    products_used: 0,
    pays_now: paysNow,
    paid_before_pass: purchases.length > boughtAfter.length ? 'yes' : 'no',
    paid_plans: paidPlans.join('; '),
  }
  for (const product of PRODUCTS) {
    const usage = productUsage(product, bySk[`PROGRESS#${product}`], redeemedMs)
    if (usage.used) row.products_used += 1
    for (const [name, value] of Object.entries(usage.columns)) row[`${product}_${name}`] = value
  }
  return row
}

/**
 * Per group: seats, redeemed, how many used anything since redeeming, said yes to email, pay now,
 * are on a card trial, paid before the pass, and users per product (since redeeming).
 */
export function rollUp(codes, rows) {
  const groups = new Map()
  const group = (label) => {
    if (!groups.has(label)) groups.set(label, { group: label, codes: 0, seats: 0, redeemed: 0, used_something: 0, contact_ok: 0, pays_now: 0, on_trial: 0, paid_before_pass: 0, accounts_deleted: 0, ...Object.fromEntries(PRODUCTS.map((p) => [p, 0])) })
    return groups.get(label)
  }
  for (const c of codes) {
    const g = group(c.label || '')
    g.codes += 1
    g.seats += Number(c.max) || 0
  }
  for (const r of rows) {
    const g = group(r.group)
    g.redeemed += 1
    if (r.products_used > 0) g.used_something += 1
    if (r.contact_ok === 'yes') g.contact_ok += 1
    if (r.pays_now === 'yes') g.pays_now += 1
    if (r.pays_now === 'trial') g.on_trial += 1
    if (r.paid_before_pass === 'yes') g.paid_before_pass += 1
    if (r.account_deleted) g.accounts_deleted += 1
    for (const p of PRODUCTS) if (rowUsed(r, p)) g[p] += 1
  }
  return [...groups.values()].sort((a, b) => a.group.localeCompare(b.group))
}
// The since-the-pass flag, never the all-time totals beside it
const rowUsed = (row, product) => row[`${product}_used_since_pass`] === 'yes'

/** Reads every redemption and each redeemer's rows: { codes, rows, groups }. Read-only. */
export function buildReport({ aws, table }) {
  const codes = listCodes({ aws, table })
  const rows = []
  for (const c of codes) {
    for (const redemption of redemptionsOf(aws, table, c.code)) {
      const userRows = redemption.accountDeletedAt ? [] : queryItems(aws, table, `USER#${redemption.uid}`)
      const needsLink = redemption.email && !userRows.some((r) => r.SK === 'PROFILE')
      const emailLink = needsLink ? getItem(aws, table, `EMAIL#${redemption.email}`, 'UID') : null
      rows.push(reportRow({ ...redemption, label: redemption.label || c.label, code: c.code }, userRows, emailLink))
    }
  }
  rows.sort((a, b) => a.group.localeCompare(b.group) || a.redeemed.localeCompare(b.redeemed) || a.email.localeCompare(b.email))
  return { codes, rows, groups: rollUp(codes, rows) }
}

/** CSV text. A cell that a spreadsheet would run as a formula (=, +, -, @ first) gets a leading '. */
export function toCsv(columns, rows) {
  const cell = (v) => {
    let text = v === null || v === undefined ? '' : String(v)
    if (typeof v === 'string' && /^[=+\-@\t\r]/.test(text)) text = `'${text}`
    return /[",\n\r]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }
  return [columns.join(','), ...rows.map((r) => columns.map((c) => cell(r[c])).join(','))].join('\n') + '\n'
}

// --- Command line ----------------------------------------------------------------------------
export const USAGE = `usage:
  node scripts/access-codes.mjs create <label> --max N [--redeem-from ISO] [--redeem-until ISO] [--expires ISO] [--prefix HOLIDAY]
  node scripts/access-codes.mjs list
  node scripts/access-codes.mjs disable <code>
  node scripts/access-codes.mjs end-campaign [--apply]
  node scripts/access-codes.mjs report [--out file.csv]`

/** argv -> { cmd, arg, flags }, or throws the usage text. */
export function parseArgs(argv) {
  const [cmd, ...rest] = argv
  const flags = {}
  const words = []
  for (let i = 0; i < rest.length; i += 1) {
    if (rest[i] === '--apply') flags.apply = true
    else if (rest[i].startsWith('--')) {
      if (rest[i + 1] === undefined || rest[i + 1].startsWith('--')) throw new Error(`${rest[i]} needs a value\n${USAGE}`)
      flags[rest[i].slice(2)] = rest[(i += 1)]
    } else words.push(rest[i])
  }
  const needsWord = { create: 'a group label', disable: 'the code' }[cmd]
  if (!['create', 'list', 'disable', 'end-campaign', 'report'].includes(cmd)) throw new Error(USAGE)
  if (needsWord && words.length !== 1) throw new Error(`${cmd} needs ${needsWord}\n${USAGE}`)
  if (!needsWord && words.length) throw new Error(USAGE)
  if (cmd === 'create' && flags.max === undefined) throw new Error(`create needs --max (how many people may use the code)\n${USAGE}`)
  return { cmd, arg: words[0], flags }
}

// Dates in New York time with the zone named, so the owner reads "Dec 31, 11:00 PM EST", not UTC
const when = (iso) => new Date(iso).toLocaleString('en-US', { timeZone: 'America/New_York', dateStyle: 'medium', timeStyle: 'short' }) + ' Eastern'

export function run({ argv, aws, table, log = console.log, write = writeFileSync, now = Date.now() }) {
  const { cmd, arg, flags } = parseArgs(argv)
  if (cmd === 'create') {
    const row = createCode({ aws, table, label: arg, max: flags.max, redeemFrom: flags['redeem-from'], redeemUntil: flags['redeem-until'], expiresAt: flags.expires, prefix: flags.prefix, now })
    log(`created     ${row.PK.slice('CODE#'.length)}`)
    log(`group       ${row.label}   seats ${row.max}`)
    log(`redeem      ${when(row.redeemFrom)}  to  ${when(row.redeemUntil)}`)
    log(`access ends ${when(row.expiresAt)}  (${row.expiresAt})`)
    return row
  }
  if (cmd === 'list') {
    const codes = listCodes({ aws, table })
    if (!codes.length) log('No codes yet. Make one: node scripts/access-codes.mjs create family --max 25')
    for (const c of codes) {
      log(`${c.code.padEnd(26)} ${String(c.label).padEnd(14)} ${String(c.used).padStart(3)}/${String(c.max).padEnd(4)} ${c.active ? 'on ' : 'OFF'}  redeem until ${when(c.redeemUntil)}  ends ${when(c.expiresAt)}`)
    }
    return codes
  }
  if (cmd === 'disable') {
    const code = disableCode({ aws, table, code: arg })
    log(`${code} is OFF: nobody new can redeem it. People who already did keep their pass until it ends.`)
    return code
  }
  if (cmd === 'end-campaign') {
    const r = endCampaign({ aws, table, apply: flags.apply === true, now })
    if (!r.applied) log(`PLAN: would switch off ${r.codes} code(s) and end ${r.passes} pass(es) now. Nothing changed. Add --apply to do it.`)
    else log(`Switched off ${r.codesSwitchedOff} code(s). Ended ${r.ended} pass(es) as of ${r.at}; ${r.alreadyOver} were already over or their account is deleted. Pro goes within the hour, as sign-in tokens renew.`)
    return r
  }
  const report = buildReport({ aws, table })
  const csv = toCsv(REPORT_COLUMNS, report.rows)
  const groupColumns = Object.keys(report.groups[0] || { group: '' })
  if (flags.out) {
    write(flags.out, csv)
    log(`${report.rows.length} redemption(s) written to ${flags.out}\n`)
    log(toCsv(groupColumns, report.groups))
  } else {
    // The CSV alone on stdout, so `report > file.csv` works; the roll-up goes to the terminal
    process.stdout.write(csv)
    console.error(`\nBy group:\n${toCsv(groupColumns, report.groups)}`)
  }
  return report
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    const argv = process.argv.slice(2)
    parseArgs(argv) // a typo stops here, before anything asks AWS
    const aws = (args) => JSON.parse(execFileSync('aws', [...args, '--region', REGION, '--output', 'json'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'], maxBuffer: 256 * 1024 * 1024 }) || 'null')
    // Read the live table name instead of hard-coding it, so a redeploy can't point this at a stale table
    const table = aws(['cloudformation', 'describe-stacks', '--stack-name', 'StudyHubBackend', '--query', "Stacks[0].Outputs[?OutputKey=='TableName'].OutputValue|[0]"])
    if (!table) throw new Error('Could not read the table name from the StudyHubBackend stack.')
    run({ argv, aws, table })
  } catch (err) {
    console.error(err.message)
    process.exit(/^usage:|\nusage:/.test(err.message) ? 2 : 1)
  }
}
