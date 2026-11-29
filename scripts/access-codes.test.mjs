// Tests for access-codes.mjs against a pretend `aws` runner (no account needed):
//   node --test scripts/access-codes.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import {
  CAMPAIGN, CEILING, DEFAULTS, PRODUCTS, CODE_SHAPE, REPORT_COLUMNS, USAGE,
  toAttr, plain, makeCode, normalizeCode, codeRow, createCode, listCodes, disableCode, endCampaign,
  productUsage, reportRow, rollUp, buildReport, toCsv, parseArgs, run,
} from './access-codes.mjs'

const SCRIPT = fileURLToPath(new URL('./access-codes.mjs', import.meta.url))
const TABLE = 'test-table'
const NOW = Date.parse('2026-11-29T15:00:00Z')

// A pretend `aws`: the DynamoDB calls the script makes, against rows kept in memory in DynamoDB's
// own JSON. It checks the conditions the way DynamoDB does and logs every call.
function fakeAws(seed = []) {
  const rows = new Map()
  const calls = []
  const k = (PK, SK) => `${PK}|${SK}`
  const put = (obj) => rows.set(k(obj.PK, obj.SK), toAttr(obj).M)
  seed.forEach(put)
  const refused = () => Object.assign(new Error('Command failed: aws dynamodb\nAn error occurred (ConditionalCheckFailedException) when calling the operation: The conditional request failed'), { status: 254 })
  const aws = (args) => {
    calls.push(args)
    api.beforeCall?.(args) // a test acts here as "someone else", between two of the script's calls
    const arg = (name) => (args.includes(`--${name}`) ? args[args.indexOf(`--${name}`) + 1] : undefined)
    assert.equal(arg('table-name') ?? TABLE, TABLE)
    const key = () => { const { PK, SK } = JSON.parse(arg('key')); return k(PK.S, SK.S) }
    switch (`${args[0]} ${args[1]}`) {
      case 'dynamodb get-item':
        return rows.has(key()) ? { Item: rows.get(key()) } : {}
      case 'dynamodb query': {
        const values = JSON.parse(arg('expression-attribute-values'))
        const prefix = arg('key-condition-expression').includes('begins_with') ? values[':sk'].S : ''
        return { Items: [...rows.values()].filter((r) => r.PK.S === values[':pk'].S && r.SK.S.startsWith(prefix)) }
      }
      case 'dynamodb transact-write-items': {
        const puts = JSON.parse(arg('transact-items')).map((t) => t.Put)
        for (const p of puts) {
          assert.equal(p.TableName, TABLE)
          assert.equal(p.ConditionExpression, 'attribute_not_exists(PK)')
          if (rows.has(k(p.Item.PK.S, p.Item.SK.S))) throw refused()
        }
        puts.forEach((p) => rows.set(k(p.Item.PK.S, p.Item.SK.S), p.Item))
        return {}
      }
      case 'dynamodb update-item': {
        const row = plain(rows.get(key()))
        const values = plain(JSON.parse(arg('expression-attribute-values')))
        const update = arg('update-expression')
        const condition = arg('condition-expression')
        if (update === 'SET #active = :off') {
          assert.equal(condition, 'attribute_exists(PK)')
          if (!row) throw refused()
          put({ ...row, active: values[':off'] })
        } else if (update === 'SET #expiresAt = :now, #endedBy = :why') {
          assert.equal(condition, 'attribute_exists(PK) AND #expiresAt > :now')
          if (!row || !(row.expiresAt > values[':now'])) throw refused()
          put({ ...row, expiresAt: values[':now'], endedBy: values[':why'] })
        } else throw new Error(`fake aws: unhandled update ${update}`)
        return {}
      }
      default:
        throw new Error(`fake aws: unhandled ${args[0]} ${args[1]}`)
    }
  }
  const api = { aws, calls, put, beforeCall: null, row: (PK, SK) => plain(rows.get(k(PK, SK))), all: () => [...rows.values()].map(plain) }
  return api
}
// Random bytes that are not random: byte n picks letter n of the tail's alphabet
const fixedRandom = (bytes) => (n) => Buffer.from(Array.from({ length: n }, (_, i) => bytes[i % bytes.length]))
const writes = (calls) => calls.filter((c) => !['get-item', 'query'].includes(c[1]))

// ---------------------------------------------------------------------------
// Codes
// ---------------------------------------------------------------------------

test('a code is PREFIX-GROUP-TAIL, in the shape the redeem callable accepts', () => {
  assert.equal(makeCode('family', { random: fixedRandom([0, 1, 2, 3, 4, 5, 6, 7]) }), 'HOLIDAY-FAM-ABCDEFGH')
  assert.equal(makeCode('México amigos', { prefix: 'navidad', random: fixedRandom([30]) }), 'NAVIDAD-MXI-99999999')
  for (const label of ['family', 'f', 'co-workers 2', '2026']) {
    const code = makeCode(label)
    assert.match(code, CODE_SHAPE, code)
    assert.match(code, /^HOLIDAY-[A-Z0-9]{1,3}-[A-HJKMNP-Z2-9]{8}$/, 'no 0, O, 1, I or L in the tail')
  }
})

test('the tail is random and unbiased: bytes past the last full run of the alphabet are skipped', () => {
  // 248 to 255 would map onto the first eight letters a second time
  assert.equal(makeCode('fam', { random: fixedRandom([255, 248, 0, 250, 30]) }).split('-')[2], 'A9A9A9A9')
  const tails = new Set(Array.from({ length: 200 }, () => makeCode('fam').split('-')[2]))
  assert.equal(tails.size, 200, '200 codes, 200 different tails')
})

test('codes are compared upper-cased and trimmed, like the server does', () => {
  assert.equal(normalizeCode('  holiday-fam-abcdefgh\n'), 'HOLIDAY-FAM-ABCDEFGH')
  assert.equal(normalizeCode(undefined), '')
})

test("a new code's row: the defaults, zero seats used, switched on", () => {
  assert.deepEqual(codeRow({ code: 'HOLIDAY-FAM-ABCDEFGH', label: ' family ', max: '25' }), {
    PK: 'CODE#HOLIDAY-FAM-ABCDEFGH', SK: 'META', campaign: 'DEC2026', label: 'family', max: 25, used: 0,
    redeemFrom: '2026-12-01T05:00:00.000Z', redeemUntil: '2027-01-01T08:00:00.000Z', expiresAt: '2027-01-01T08:00:00.000Z', active: true,
  })
  assert.equal(CAMPAIGN, 'DEC2026')
  assert.equal(DEFAULTS.redeemFrom, '2026-12-01T05:00:00.000Z')
  assert.equal(DEFAULTS.expiresAt, '2027-01-01T08:00:00.000Z')
})

test('redeeming can close before access ends (say 24 December); dates are stored in one format', () => {
  const row = codeRow({ code: 'HOLIDAY-FAM-ABCDEFGH', label: 'family', max: 5, redeemUntil: '2026-12-24T00:00:00-05:00' })
  assert.equal(row.redeemUntil, '2026-12-24T05:00:00.000Z')
  assert.equal(row.expiresAt, '2027-01-01T08:00:00.000Z')
})

test('mistakes are refused when the code is made, in plain words', () => {
  const make = (extra) => () => codeRow({ code: 'HOLIDAY-FAM-ABCDEFGH', label: 'family', max: 25, ...extra })
  assert.throws(make({ expiresAt: '2028-01-01T08:00:00Z' }), /No pass counts after that instant/, 'a 2028 typo')
  assert.doesNotThrow(make({ expiresAt: CEILING }))
  assert.throws(make({ expiresAt: 'end of December' }), /--expires is not a date/)
  assert.throws(make({ redeemFrom: '2027-02-01T00:00:00Z' }), /before it starts/)
  assert.throws(make({ redeemUntil: '2027-01-05T00:00:00Z' }), /after access ends/)
  for (const max of [0, -1, 2.5, 'many', 501, undefined]) assert.throws(make({ max }), /--max must be a whole number from 1 to 500/, String(max))
  for (const label of ['', '   ', 'x'.repeat(31), '=cmd', 'a,b']) assert.throws(make({ label }), /short label/, label)
  assert.throws(make({ code: 'no' }), /Not a usable code/)
})

test('create writes the code and its list entry together, and nothing else', () => {
  const db = fakeAws()
  const row = createCode({ aws: db.aws, table: TABLE, label: 'family', max: 25, random: fixedRandom([0, 1, 2, 3, 4, 5, 6, 7]), now: NOW })
  assert.equal(row.PK, 'CODE#HOLIDAY-FAM-ABCDEFGH')
  assert.deepEqual(db.row('CODE#HOLIDAY-FAM-ABCDEFGH', 'META'), row)
  assert.deepEqual(db.row('CAMPAIGN#DEC2026', 'CODE#HOLIDAY-FAM-ABCDEFGH'), {
    PK: 'CAMPAIGN#DEC2026', SK: 'CODE#HOLIDAY-FAM-ABCDEFGH', code: 'HOLIDAY-FAM-ABCDEFGH', label: 'family', createdAt: '2026-11-29T15:00:00.000Z',
  })
  assert.equal(db.all().length, 2)
  assert.deepEqual(db.calls.map((c) => c.slice(0, 2).join(' ')), ['dynamodb transact-write-items'], 'one all-or-nothing write')
})

test('create never overwrites a code that exists (its seat count would go back to zero)', () => {
  const db = fakeAws()
  const random = fixedRandom([0, 1, 2, 3, 4, 5, 6, 7])
  createCode({ aws: db.aws, table: TABLE, label: 'family', max: 25, random, now: NOW })
  db.put({ ...db.row('CODE#HOLIDAY-FAM-ABCDEFGH', 'META'), used: 7 })
  assert.throws(() => createCode({ aws: db.aws, table: TABLE, label: 'family', max: 25, random, now: NOW }), /ConditionalCheckFailed/)
  assert.equal(db.row('CODE#HOLIDAY-FAM-ABCDEFGH', 'META').used, 7)
})

test('create refuses an end date already in the past, before writing anything', () => {
  const db = fakeAws()
  assert.throws(() => createCode({ aws: db.aws, table: TABLE, label: 'family', max: 25, now: Date.parse('2027-01-02T00:00:00Z') }), /already in the past/)
  assert.equal(db.calls.length, 0)
})

// A campaign in mid-December: two codes, four redemptions, one deleted account
const USED = 'HOLIDAY-FAM-ABCDEFGH'
const QUIET = 'HOLIDAY-FRI-22222222'
const meta = (code, label, extra = {}) => ({ PK: `CODE#${code}`, SK: 'META', campaign: 'DEC2026', label, max: 25, used: 0, redeemFrom: DEFAULTS.redeemFrom, redeemUntil: DEFAULTS.expiresAt, expiresAt: DEFAULTS.expiresAt, active: true, ...extra })
const entry = (code, label, createdAt) => ({ PK: 'CAMPAIGN#DEC2026', SK: `CODE#${code}`, code, label, createdAt })
const redemption = (code, uid, email, extra = {}) => ({ PK: `CODE#${code}`, SK: `REDEEM#${uid}`, email, label: code === USED ? 'family' : 'friends', code, contactOk: false, redeemedAt: '2026-12-02T10:00:00.000Z', ...extra })
const grant = (uid, code, extra = {}) => ({ PK: `USER#${uid}`, SK: 'GRANT#DEC2026', code, label: 'family', expiresAt: DEFAULTS.expiresAt, redeemedAt: '2026-12-02T10:00:00.000Z', ...extra })
const MS = (iso) => Date.parse(iso)
const campaign = () => fakeAws([
  entry(QUIET, 'friends', '2026-11-29T16:00:00.000Z'), entry(USED, 'family', '2026-11-29T15:00:00.000Z'),
  meta(USED, 'family', { used: 3 }), meta(QUIET, 'friends', { used: 1, max: 10 }),
  // ana: plays a game and a course, said yes to email, later started Pro
  redemption(USED, 'ana', 'ana@example.test', { contactOk: true }), grant('ana', USED),
  { PK: 'USER#ana', SK: 'PROFILE', email: 'ana@example.test', authProvider: 'google', createdAt: '2026-12-02T09:55:00.000Z' },
  { PK: 'USER#ana', SK: 'PROGRESS#cloud-practitioner', certId: 'cloud-practitioner', updatedAt: '2026-12-09T20:00:00.000Z', stats: { totalAnswered: 40, totalCorrect: 30, maxStreak: 9, totalSessions: 4, xp: 800, level: 3 } },
  { PK: 'USER#ana', SK: 'PROGRESS#python-for-aws', certId: 'python-for-aws', updatedAt: '2026-12-11T12:00:00.000Z', stats: { done: { '01/a': MS('2026-12-03T10:00:00Z'), '01/b': MS('2026-12-03T11:00:00Z'), '02/a': MS('2026-12-11T12:00:00Z') }, quiz: { '01': { score: 4, total: 5 } }, checklist: {} } },
  { PK: 'USER#ana', SK: 'ENTITLEMENTS', allAccess: true, certs: [], active: [{ plan: 'all-access', status: 'trialing', interval: 'year' }, { plan: 'bash-for-aws', status: 'canceled', interval: 'month' }] },
  // ben: redeemed and never opened anything; no profile yet, only the sign-in's email link
  redemption(USED, 'ben', 'ben@example.test'), grant('ben', USED),
  { PK: 'EMAIL#ben@example.test', SK: 'UID', uid: 'ben', source: 'cognito', createdAt: '2026-12-02T09:00:00.000Z' },
  // cal: deleted the account; the record kept no email
  { PK: `CODE#${USED}`, SK: 'REDEEM#cal', label: 'family', code: USED, redeemedAt: '2026-12-03T10:00:00.000Z', accountDeletedAt: '2026-12-05T08:00:00.000Z' },
  // dee: the friends code; opened a game page that saved an empty row
  redemption(QUIET, 'dee', 'dee@example.test', { contactOk: true, redeemedAt: '2026-12-04T10:00:00.000Z' }), grant('dee', QUIET, { expiresAt: '2026-12-06T00:00:00.000Z' }),
  { PK: 'USER#dee', SK: 'PROFILE', email: 'dee@example.test', authProvider: 'password', createdAt: '2026-12-04T09:00:00.000Z' },
  { PK: 'USER#dee', SK: 'PROGRESS#ai-practitioner', certId: 'ai-practitioner', updatedAt: '2026-12-04T10:30:00.000Z', stats: { totalAnswered: 0, totalSessions: 0 } },
  { PK: 'USER#dee', SK: 'PURCHASE#tech-spanish', plan: 'tech-spanish', purchasedAt: '2026-10-01T00:00:00.000Z' },
  // Rows the report must never read
  { PK: 'USER#stranger', SK: 'PROFILE', email: 'stranger@example.test' }, { PK: 'LEAD#list@example.test', SK: 'PROFILE', email: 'list@example.test' },
])

test('list: every code with its live numbers, oldest first, without scanning the table', () => {
  const db = campaign()
  const codes = listCodes({ aws: db.aws, table: TABLE })
  assert.deepEqual(codes.map((c) => [c.code, c.label, c.used, c.max, c.active]), [[USED, 'family', 3, 25, true], [QUIET, 'friends', 1, 10, true]])
  assert.ok(db.calls.every((c) => ['get-item', 'query'].includes(c[1])), 'reads only, and never a scan')
})

test('disable: that code goes off, typed in any case; seats and other codes are untouched', () => {
  const db = campaign()
  assert.equal(disableCode({ aws: db.aws, table: TABLE, code: ` ${USED.toLowerCase()} ` }), USED)
  assert.equal(db.row(`CODE#${USED}`, 'META').active, false)
  assert.equal(db.row(`CODE#${USED}`, 'META').used, 3)
  assert.equal(db.row(`CODE#${QUIET}`, 'META').active, true)
  assert.equal(db.row('USER#ana', 'GRANT#DEC2026').expiresAt, DEFAULTS.expiresAt, 'people who already redeemed keep their pass')
})

test('disable: a mistyped code is an error, and no empty row is made for it', () => {
  const db = campaign()
  const before = db.all().length
  assert.throws(() => disableCode({ aws: db.aws, table: TABLE, code: 'HOLIDAY-FAM-TYPO0000' }), /No such code: HOLIDAY-FAM-TYPO0000/)
  assert.throws(() => disableCode({ aws: db.aws, table: TABLE, code: 'x' }), /Not a code/)
  assert.equal(db.all().length, before)
})

test('end-campaign without --apply only counts', () => {
  const db = campaign()
  const r = endCampaign({ aws: db.aws, table: TABLE, now: MS('2026-12-15T12:00:00Z') })
  assert.deepEqual({ codes: r.codes, passes: r.passes, applied: r.applied, ended: r.ended }, { codes: 2, passes: 4, applied: false, ended: 0 })
  assert.equal(writes(db.calls).length, 0, 'nothing is written')
})

test('end-campaign --apply: codes off, running passes end now, ended ones and deleted accounts are left alone', () => {
  const db = campaign()
  const r = endCampaign({ aws: db.aws, table: TABLE, apply: true, now: MS('2026-12-15T12:00:00Z') })
  assert.deepEqual(r, { codes: 2, codesSwitchedOff: 2, passes: 4, ended: 2, alreadyOver: 2, applied: true, at: '2026-12-15T12:00:00.000Z' })
  for (const code of [USED, QUIET]) assert.equal(db.row(`CODE#${code}`, 'META').active, false)
  for (const uid of ['ana', 'ben']) {
    assert.equal(db.row(`USER#${uid}`, 'GRANT#DEC2026').expiresAt, '2026-12-15T12:00:00.000Z')
    assert.equal(db.row(`USER#${uid}`, 'GRANT#DEC2026').endedBy, 'end-campaign')
  }
  assert.equal(db.row('USER#dee', 'GRANT#DEC2026').expiresAt, '2026-12-06T00:00:00.000Z', 'an end date is never moved later')
  assert.equal(db.row('USER#cal', 'GRANT#DEC2026'), null, 'no pass row is made for a deleted account')
  assert.equal(db.row('USER#ana', 'ENTITLEMENTS').allAccess, true, 'paid access is not touched')
  // A second run finds nothing left to end
  const again = endCampaign({ aws: db.aws, table: TABLE, apply: true, now: MS('2026-12-15T13:00:00Z') })
  assert.deepEqual([again.codesSwitchedOff, again.ended, again.alreadyOver], [0, 0, 4])
})

test('end-campaign --apply: a redeem that lands at the last moment a code is still on is ended too', () => {
  const db = campaign()
  // The latest a redeem can succeed is just before its code is switched off (the redeem write
  // needs the code on). Someone redeems each code at exactly that moment.
  const late = []
  db.beforeCall = (args) => {
    if (args[1] !== 'update-item' || args[args.indexOf('--update-expression') + 1] !== 'SET #active = :off') return
    const code = JSON.parse(args[args.indexOf('--key') + 1]).PK.S.slice('CODE#'.length)
    const uid = `late-${late.length}`
    late.push(uid)
    db.put(redemption(code, uid, `${uid}@example.test`, { redeemedAt: '2026-12-15T11:59:59.000Z' }))
    db.put(grant(uid, code, { redeemedAt: '2026-12-15T11:59:59.000Z' }))
  }
  const r = endCampaign({ aws: db.aws, table: TABLE, apply: true, now: MS('2026-12-15T12:00:00Z') })
  assert.equal(late.length, 2, 'one late redeem per code')
  for (const uid of late) assert.equal(db.row(`USER#${uid}`, 'GRANT#DEC2026').expiresAt, '2026-12-15T12:00:00.000Z', `${uid} does not keep Pro until January`)
  assert.deepEqual([r.passes, r.ended, r.alreadyOver], [6, 4, 2], 'and the count the owner reads includes them')
  // Every code is off before the first redemption list is read
  const order = db.calls.map((c) => (c[1] === 'update-item' && c.includes('SET #active = :off') ? 'off' : c[1] === 'query' && c.join(' ').includes('REDEEM#') ? 'read' : null)).filter(Boolean)
  assert.deepEqual(order, ['off', 'off', 'read', 'read'])
})

// ---------------------------------------------------------------------------
// Report
// ---------------------------------------------------------------------------

test('a game row gives totals; a course row gives steps with real days', () => {
  const game = productUsage('cloud-practitioner', { updatedAt: '2026-12-09T20:00:00.000Z', stats: { totalAnswered: 40, totalCorrect: 30, maxStreak: 9, totalSessions: 4, level: 3 } })
  assert.deepEqual(game, { used: true, columns: { used_since_pass: 'yes', sessions_all_time: 4, answered_all_time: 40, accuracy_all_time: '75%', best_streak: 9, level: 3, last_saved: '2026-12-09' } })
  const course = productUsage('bash-for-aws', { updatedAt: '2026-12-11T12:00:00.000Z', stats: { done: { a: MS('2026-12-03T10:00:00Z'), b: MS('2026-12-03T23:00:00Z'), c: MS('2026-12-11T12:00:00Z') }, quiz: { q1: { score: 4, total: 5 }, q2: { score: 0, total: 0 } } } })
  assert.deepEqual(course, { used: true, columns: { used_since_pass: 'yes', steps_done: 3, active_days: 2, first_step: '2026-12-03', last_step: '2026-12-11', steps_all_time: 3, quizzes_all_time: '4/5', last_saved: '2026-12-11' } })
})

// A free account from October redeems on 1 December and never comes back: that is not pass usage
test('study from before the pass is not counted as use of the pass', () => {
  const redeemed = MS('2026-12-01T15:00:00Z')
  const oldGame = { updatedAt: '2026-10-20T18:00:00.000Z', stats: { totalAnswered: 40, totalCorrect: 30, totalSessions: 4 } }
  const before = productUsage('cloud-practitioner', oldGame, redeemed)
  assert.equal(before.used, false)
  // The totals stay, named for what they are
  assert.deepEqual([before.columns.used_since_pass, before.columns.answered_all_time, before.columns.sessions_all_time, before.columns.last_saved], ['no', 40, 4, '2026-10-20'])
  // Saved again after redeeming: used (the totals are still all-time; a game keeps no history)
  assert.equal(productUsage('cloud-practitioner', { ...oldGame, updatedAt: '2026-12-03T09:00:00.000Z' }, redeemed).used, true)
  assert.equal(productUsage('cloud-practitioner', { stats: oldGame.stats }, redeemed).used, false, 'a row with no date proves nothing')

  // Courses know the time of each step: only steps since the pass count
  const steps = { a: MS('2026-10-05T10:00:00Z'), b: MS('2026-10-06T10:00:00Z'), c: MS('2026-12-02T10:00:00Z') }
  const course = productUsage('bash-for-aws', { updatedAt: '2026-12-02T10:00:00.000Z', stats: { done: steps } }, redeemed)
  assert.deepEqual(course, { used: true, columns: { used_since_pass: 'yes', steps_done: 1, active_days: 1, first_step: '2026-12-02', last_step: '2026-12-02', steps_all_time: 3, quizzes_all_time: '', last_saved: '2026-12-02' } })
  const oldCourse = productUsage('bash-for-aws', { updatedAt: '2026-10-06T10:00:00.000Z', stats: { done: { a: steps.a, b: steps.b }, quiz: { q1: { score: 3, total: 5 } } } }, redeemed)
  assert.deepEqual(oldCourse, { used: false, columns: { used_since_pass: 'no', steps_done: 0, active_days: 0, first_step: '', last_step: '', steps_all_time: 2, quizzes_all_time: '3/5', last_saved: '2026-10-06' } })
})

test('report line and roll-up: an account that only studied before the pass used nothing', () => {
  const eve = { PK: `CODE#${USED}`, SK: 'REDEEM#eve', email: 'eve@example.test', label: 'family', code: USED, contactOk: false, redeemedAt: '2026-12-01T15:00:00.000Z' }
  const rows = [
    { PK: 'USER#eve', SK: 'PROGRESS#cloud-practitioner', updatedAt: '2026-10-20T18:00:00.000Z', stats: { totalAnswered: 40, totalCorrect: 30, totalSessions: 4 } },
    { PK: 'USER#eve', SK: 'PROGRESS#bash-for-aws', updatedAt: '2026-10-06T10:00:00.000Z', stats: { done: { a: MS('2026-10-05T10:00:00Z') } } },
  ]
  const line = reportRow(eve, rows)
  assert.equal(line.products_used, 0)
  assert.equal(line['cloud-practitioner_answered_all_time'], 40)
  const [family] = rollUp([{ label: 'family', max: 25 }], [line])
  assert.deepEqual([family.redeemed, family.used_something, family['cloud-practitioner'], family['bash-for-aws']], [1, 0, 0, 0])
  // The same account comes back and finishes a step: now it counts
  rows[1] = { ...rows[1], updatedAt: '2026-12-05T10:00:00.000Z', stats: { done: { a: MS('2026-10-05T10:00:00Z'), b: MS('2026-12-05T10:00:00Z') } } }
  const [after] = rollUp([{ label: 'family', max: 25 }], [reportRow(eve, rows)])
  assert.deepEqual([after.used_something, after['cloud-practitioner'], after['bash-for-aws']], [1, 0, 1])
})

test('pays_now is yes only for money charged since the pass or a running subscription; trials and earlier purchases are told apart', () => {
  const red = { PK: `CODE#${USED}`, SK: 'REDEEM#u', email: 'u@example.test', label: 'family', code: USED, redeemedAt: '2026-12-02T10:00:00.000Z' }
  const ent = (...active) => ({ PK: 'USER#u', SK: 'ENTITLEMENTS', active })
  const bought = (plan, purchasedAt) => ({ PK: 'USER#u', SK: `PURCHASE#${plan}`, plan, ...(purchasedAt && { purchasedAt }) })
  const money = (rows) => { const r = reportRow(red, rows); return [r.pays_now, r.paid_before_pass, r.paid_plans] }
  assert.deepEqual(money([]), ['no', 'no', ''])
  // Bought a game in September, redeemed in December: not someone the pass won over
  assert.deepEqual(money([bought('developer-associate', '2026-09-10T00:00:00.000Z')]), ['no', 'yes', 'developer-associate (bought 2026-09-10)'])
  assert.deepEqual(money([bought('developer-associate')]), ['no', 'yes', 'developer-associate (bought earlier)'], 'no date: never assumed to be after')
  assert.deepEqual(money([bought('tech-spanish', '2027-01-03T00:00:00.000Z')]), ['yes', 'no', 'tech-spanish (bought 2027-01-03)'])
  assert.deepEqual(money([bought('tech-spanish', '2027-01-03T00:00:00.000Z'), bought('bash-for-aws', '2026-06-01T00:00:00.000Z')]).slice(0, 2), ['yes', 'yes'])
  // A card trial has charged nothing yet
  assert.deepEqual(money([ent({ plan: 'all-access', status: 'trialing', interval: 'year' })]), ['trial', 'no', 'all-access (trialing)'])
  assert.deepEqual(money([ent({ plan: 'all-access', status: 'active', interval: 'year' })]), ['yes', 'no', 'all-access (year)'])
  assert.deepEqual(money([ent({ plan: 'bash-for-aws', status: 'past_due', interval: 'month' })]), ['past_due', 'no', 'bash-for-aws (past_due)'])
  assert.deepEqual(money([ent({ plan: 'bash-for-aws', status: 'canceled', interval: 'month' })]), ['no', 'no', ''])
  const [g] = rollUp([{ label: 'family', max: 25 }], [
    reportRow(red, [ent({ plan: 'all-access', status: 'trialing' })]),
    reportRow(red, [ent({ plan: 'all-access', status: 'active', interval: 'year' })]),
    reportRow(red, [bought('developer-associate', '2026-09-10T00:00:00.000Z')]),
  ])
  assert.deepEqual([g.pays_now, g.on_trial, g.paid_before_pass], [1, 1, 1])
})

test('nothing saved is blank, not zero; an empty saved row is not "used"', () => {
  for (const p of PRODUCTS) {
    const none = productUsage(p, undefined)
    assert.equal(none.used, false)
    assert.ok(Object.values(none.columns).every((v) => v === ''), p)
  }
  assert.equal(productUsage('ai-practitioner', { updatedAt: '2026-12-04T10:30:00.000Z', stats: { totalAnswered: 0, totalSessions: 0 } }).used, false)
  assert.equal(productUsage('tech-spanish', { stats: { done: {}, quiz: {} } }).used, false)
})

test('report: one line per redemption with email, group, code, dates, consent, sign-in, usage and payment', () => {
  const db = campaign()
  const { rows, codes } = buildReport({ aws: db.aws, table: TABLE })
  assert.equal(codes.length, 2)
  assert.deepEqual(rows.map((r) => r.email), ['ana@example.test', 'ben@example.test', '', 'dee@example.test'])
  const [ana, ben, cal, dee] = rows

  assert.deepEqual(
    { ...ana, ...Object.fromEntries(Object.keys(ana).filter((k) => PRODUCTS.some((p) => k.startsWith(`${p}_`))).map((k) => [k, undefined])) },
    { ...Object.fromEntries(REPORT_COLUMNS.map((c) => [c, undefined])), email: 'ana@example.test', group: 'family', code: USED, redeemed: '2026-12-02', contact_ok: 'yes', sign_in_method: 'google', account_created: '2026-12-02', account_deleted: '', products_used: 2, pays_now: 'trial', paid_before_pass: 'no', paid_plans: 'all-access (trialing)' }
  )
  assert.equal(ana['cloud-practitioner_accuracy_all_time'], '75%')
  assert.equal(ana['cloud-practitioner_used_since_pass'], 'yes')
  assert.equal(ana['python-for-aws_steps_done'], 3)
  assert.equal(ana['python-for-aws_active_days'], 2)
  assert.equal(ana['python-for-aws_quizzes_all_time'], '4/5')
  assert.equal(ana['tech-spanish_steps_done'], '')

  // No profile yet: the email comes from the redemption row itself, the date from the sign-in link
  assert.deepEqual([ben.email, ben.contact_ok, ben.sign_in_method, ben.account_created, ben.products_used, ben.pays_now, ben.paid_before_pass], ['ben@example.test', 'no', '', '2026-12-02', 0, 'no', 'no'])
  // A deleted account: counted, with nothing personal, and never "may be emailed"
  assert.deepEqual([cal.email, cal.group, cal.code, cal.redeemed, cal.contact_ok, cal.account_deleted, cal.products_used], ['', 'family', USED, '2026-12-03', 'no', '2026-12-05', 0])
  // An empty saved row is not use; a purchase from before the pass is listed, but is not "pays now"
  assert.deepEqual([dee.group, dee.sign_in_method, dee.products_used, dee.pays_now, dee.paid_before_pass, dee.paid_plans], ['friends', 'password', 0, 'no', 'yes', 'tech-spanish (bought 2026-10-01)'])
  assert.equal(dee['ai-practitioner_answered_all_time'], 0)
  assert.equal(dee['ai-practitioner_used_since_pass'], 'no')
})

test('report is read-only and reads only code rows and the redeemers own rows', () => {
  const db = campaign()
  buildReport({ aws: db.aws, table: TABLE })
  assert.equal(writes(db.calls).length, 0)
  const touched = db.calls.map((c) => c.join(' '))
  assert.ok(!touched.some((c) => c.includes('stranger') || c.includes('LEAD#')), 'no other account, no email-list row')
  assert.ok(!touched.some((c) => c.includes('USER#cal')), 'a deleted account is not looked up')
})

test('roll-up by group: seats, redeemed, used something, may be emailed, paying, on trial, paid before, users per product', () => {
  const db = campaign()
  const { groups } = buildReport({ aws: db.aws, table: TABLE })
  const zero = Object.fromEntries(PRODUCTS.map((p) => [p, 0]))
  assert.deepEqual(groups, [
    { group: 'family', codes: 1, seats: 25, redeemed: 3, used_something: 1, contact_ok: 1, pays_now: 0, on_trial: 1, paid_before_pass: 0, accounts_deleted: 1, ...zero, 'cloud-practitioner': 1, 'python-for-aws': 1 },
    { group: 'friends', codes: 1, seats: 10, redeemed: 1, used_something: 0, contact_ok: 1, pays_now: 0, on_trial: 0, paid_before_pass: 1, accounts_deleted: 0, ...zero },
  ])
  assert.deepEqual(rollUp([{ label: 'family', max: 5 }], []).map((g) => [g.group, g.seats, g.redeemed]), [['family', 5, 0]], 'a code nobody used still shows')
})

test('CSV: quotes, commas and new lines are escaped, and a cell cannot run as a spreadsheet formula', () => {
  const csv = toCsv(['email', 'group', 'n'], [
    { email: '=HYPERLINK("http://x.test","click")', group: 'a,b', n: 3 },
    { email: '+1@example.test', group: 'line\nbreak', n: -2 },
    { email: '@cmd', group: undefined, n: null },
  ])
  assert.equal(csv, [
    'email,group,n',
    '"\'=HYPERLINK(""http://x.test"",""click"")","a,b",3',
    "'+1@example.test,\"line\nbreak\",-2",
    "'@cmd,,",
    '',
  ].join('\n'))
})

test('the report has a column for every product the Lambdas know', async () => {
  const { createRequire } = await import('node:module')
  const coverage = createRequire(import.meta.url)('../aws-backend/lambda/callables/coverage.js')
  assert.deepEqual([...PRODUCTS].sort(), [...coverage.PRODUCTS].sort())
  for (const p of PRODUCTS) assert.ok(REPORT_COLUMNS.includes(`${p}_last_saved`), p)
  assert.equal(new Set(REPORT_COLUMNS).size, REPORT_COLUMNS.length)
})

test('the ceiling and campaign are the ones the Lambdas enforce', async () => {
  const { readFileSync } = await import('node:fs')
  const read = (p) => readFileSync(new URL(p, import.meta.url), 'utf8')
  for (const file of ['../aws-backend/lambda/callables/index.js', '../aws-backend/lambda/pre-token/index.js']) {
    assert.ok(read(file).includes(`Date.parse("${CEILING.replace('.000Z', 'Z')}")`) || read(file).includes(`Date.parse('${CEILING.replace('.000Z', 'Z')}')`), file)
    assert.ok(read(file).includes(CAMPAIGN), file)
  }
})

// ---------------------------------------------------------------------------
// Command line
// ---------------------------------------------------------------------------

test('arguments: each command, its word and its flags', () => {
  assert.deepEqual(parseArgs(['create', 'family', '--max', '25']), { cmd: 'create', arg: 'family', flags: { max: '25' } })
  assert.deepEqual(parseArgs(['create', '--max', '5', 'friends', '--redeem-until', '2026-12-24T05:00:00Z']).flags, { max: '5', 'redeem-until': '2026-12-24T05:00:00Z' })
  assert.deepEqual(parseArgs(['end-campaign', '--apply']), { cmd: 'end-campaign', arg: undefined, flags: { apply: true } })
  assert.deepEqual(parseArgs(['report', '--out', 'r.csv']).flags, { out: 'r.csv' })
  for (const bad of [[], ['grant'], ['create'], ['create', 'family'], ['create', 'a', 'b', '--max', '2'], ['disable'], ['list', 'extra'], ['report', '--out'], ['create', 'family', '--max', '--apply']]) {
    assert.throws(() => parseArgs(bad), /usage:/, JSON.stringify(bad))
  }
})

test('run: create prints the code; list shows it; report --out writes the file and prints the roll-up', () => {
  const db = campaign()
  const lines = []
  const files = {}
  const go = (argv) => run({ argv, aws: db.aws, table: TABLE, log: (l) => lines.push(l), write: (path, text) => { files[path] = text }, now: NOW })

  const row = go(['create', 'colleagues', '--max', '40', '--redeem-until', '2026-12-24T05:00:00Z'])
  const code = row.PK.slice('CODE#'.length)
  assert.match(lines.join('\n'), new RegExp(`created +${code}`))
  assert.match(lines.join('\n'), /seats 40/)

  lines.length = 0
  go(['list'])
  assert.equal(lines.length, 3)
  assert.match(lines[0], new RegExp(`^${USED} +family +3/25 +on `))

  lines.length = 0
  go(['disable', QUIET])
  go(['end-campaign'])
  assert.match(lines[0], /is OFF/)
  assert.match(lines[1], /^PLAN: would switch off 3 code\(s\) and end 4 pass\(es\)/)

  lines.length = 0
  go(['report', '--out', 'passes.csv'])
  const [header, ...body] = files['passes.csv'].trimEnd().split('\n')
  assert.equal(header, REPORT_COLUMNS.join(','))
  assert.equal(body.length, 4)
  assert.ok(body[0].startsWith(`ana@example.test,family,${USED},2026-12-02,yes,google,2026-12-02,,2,trial,no,all-access (trialing),yes,`))
  assert.match(lines[0], /4 redemption\(s\) written to passes\.csv/)
  assert.match(lines[1], /^group,codes,seats,redeemed,used_something,contact_ok,pays_now,on_trial,paid_before_pass,accounts_deleted,/)
  assert.match(lines[1], /\ncolleagues,1,40,0,/)
})

test('a typo on the command line prints the usage and exits 2 before anything asks AWS', () => {
  for (const args of [[], ['grant', 'someone'], ['create', 'family']]) {
    let failure = null
    try {
      // PATH is empty of `aws`: reaching it would fail differently (exit 1)
      execFileSync(process.execPath, [SCRIPT, ...args], { encoding: 'utf8', stdio: 'pipe', env: { ...process.env, PATH: '/nonexistent' } })
    } catch (err) {
      failure = err
    }
    assert.equal(failure?.status, 2, JSON.stringify(args))
    assert.ok(failure.stderr.includes(USAGE))
  }
})
