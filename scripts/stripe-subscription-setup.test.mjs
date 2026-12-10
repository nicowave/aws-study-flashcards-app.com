// Tests for stripe-subscription-setup.mjs against a pretend Stripe client (no account needed):
//   node --test scripts/stripe-subscription-setup.test.mjs
import { test } from 'node:test'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { mkdtempSync, readFileSync, statSync, writeFileSync, chmodSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import {
  setup, mergeEnv, envState, writeEnvFile, keyProblem, scrub, envLines, envName, parseEnv,
  PRODUCTS, PRO, PRODUCT_TAX_CODE, PRODUCT_MONTHLY_CENTS, PRODUCT_YEARLY_CENTS, PRO_YEARLY_CENTS, WEBHOOK_EVENT, SWITCH_PORTAL_PURPOSE,
  PORTAL_CUSTOMER_UPDATES, SWITCH_PORTAL_EXPAND,
} from './stripe-subscription-setup.mjs'
import { COURSES, OTHER_COURSES } from '../aws-study-homepage/src/data/courses.js'
import * as hubPrices from '../aws-study-homepage/src/data/prices.js'

const SCRIPT = fileURLToPath(new URL('./stripe-subscription-setup.mjs', import.meta.url))
const WRITES = /\.(create|update|del)$/

// Stripe Tax as the live account has it: active, the "Automatic" default, registered in Maryland and DC
const taxReady = () => ({ status: 'active', defaults: { tax_behavior: 'inferred_by_currency', tax_code: 'txcd_10000000' } })
const registration = (state) => ({ id: `taxreg_${state}`, country: 'US', status: 'active', country_options: { us: { state, type: 'state_sales_tax' } } })

// A pretend Stripe: the resources and methods the script uses, with Stripe's list pagination.
// Live Stripe refused the switch portal on 28 Nov 2026 without this:
// "Cannot enable subscription updates while payment method update is disabled".
function refuseSwitchWithoutCardUpdates(features = {}) {
  if (features.subscription_update?.enabled && !features.payment_method_update?.enabled) {
    throw new Error('Cannot enable subscription updates while payment method update is disabled.')
  }
}

// Like live Stripe, a portal configuration comes back without subscription_update.products unless
// the call expands it ("features.subscription_update.products" on retrieve, "data." in front on list).
const PORTAL_PRODUCTS = 'features.subscription_update.products'
// Like live Stripe: "you can specify a maximum of 10 products" per configuration
// (docs.stripe.com/customer-management, Limitations, read 2026-12-08)
function refuseMoreThanTenProducts(features) {
  if ((features?.subscription_update?.products || []).length > 10) {
    throw Object.assign(new Error('Too many products in features[subscription_update][products]: at most 10.'), { type: 'StripeInvalidRequestError' })
  }
}

function portalView(config, expand = [], path = PORTAL_PRODUCTS) {
  if (!config?.features?.subscription_update || expand.includes(path)) return config
  const { products, ...su } = config.features.subscription_update
  return { ...config, features: { ...config.features, subscription_update: su } }
}

function fakeStripe(state = {}) {
  const s = {
    products: [], prices: [], portal: null, switchPortal: null, moreSwitchPortals: [], endpoints: [], pageSize: 100,
    taxSettings: taxReady(), registrations: [registration('MD'), registration('DC')],
    ...state,
  }
  const calls = []
  let n = 0
  const nextId = (prefix) => `${prefix}_new${++n}`
  const page = (items, params = {}) => {
    const from = params.starting_after ? items.findIndex((x) => x.id === params.starting_after) + 1 : 0
    const data = items.slice(from, from + Math.min(params.limit || 10, s.pageSize))
    return { data, has_more: from + data.length < items.length }
  }
  const find = (list, id) => {
    const x = list.find((i) => i.id === id)
    if (!x) throw Object.assign(new Error(`No such object: '${id}'`), { type: 'StripeInvalidRequestError' })
    return x
  }
  const merge = (x, p) => Object.assign(x, p, p.metadata ? { metadata: { ...x.metadata, ...p.metadata } } : {})
  const invalid = (message) => Object.assign(new Error(message), { type: 'StripeInvalidRequestError' })
  const rec = (name, ...args) => calls.push({ name, args })
  return {
    s, calls,
    writes: () => calls.filter((c) => WRITES.test(c.name)),
    products: {
      list: async (p) => (rec('products.list', p), page(s.products, p)),
      retrieve: async (id) => find(s.products, id),
      create: async (p) => {
        rec('products.create', p)
        const x = { id: nextId('prod'), active: true, metadata: {}, ...p }
        s.products.push(x)
        return x
      },
      update: async (id, p) => {
        rec('products.update', id, p)
        const product = find(s.products, id)
        if (s.refuseProductUpdate?.includes(id) && (p.default_price !== undefined || p.active === false)) throw invalid(`Stripe refused to update ${id}.`)
        // A default price has to be one of the product's own active prices
        if (p.default_price !== undefined) {
          const to = s.prices.find((x) => x.id === p.default_price)
          if (!to || to.product !== id || to.active === false) throw invalid(`default_price ${p.default_price} is not an active price of ${id}`)
        }
        return merge(product, p)
      },
    },
    prices: {
      list: async (p) => page(s.prices.filter((x) => x.product === p.product && (p.active === undefined || x.active === p.active)), p),
      retrieve: async (id) => find(s.prices, id),
      create: async (p) => {
        rec('prices.create', p)
        const x = {
          id: nextId('price'), active: true, type: 'recurring', metadata: {}, ...p,
          recurring: { interval_count: 1, usage_type: 'licensed', ...p.recurring },
        }
        s.prices.push(x)
        return x
      },
      update: async (id, p) => {
        rec('prices.update', id, p)
        const target = find(s.prices, id)
        if (p.active === false) {
          if (s.archiveError) throw s.archiveError
          // Live Stripe, 29 Nov 2026, on the Developer Associate one-time price
          // (a test may store the default expanded, as an object: it is the default all the same)
          const dflt = s.products.find((x) => x.id === target.product)?.default_price
          if ((typeof dflt === 'object' ? dflt?.id : dflt) === id) {
            throw invalid('This price cannot be archived because it is the default price of its product.')
          }
          if (s.refuseArchive?.includes(id)) throw invalid(`Stripe refused to archive ${id}.`)
        }
        return merge(target, p)
      },
    },
    billingPortal: {
      configurations: {
        list: async (p) => {
          const view = (list) => list.map((c) => portalView(c, p.expand, `data.${PORTAL_PRODUCTS}`))
          if (p.is_default) return { data: view(s.portal ? [s.portal] : []), has_more: false }
          const result = page([s.portal, s.switchPortal, ...s.moreSwitchPortals].filter(Boolean), p)
          return { ...result, data: view(result.data) }
        },
        retrieve: async (id, p = {}) => {
          rec('portal.retrieve', id, p)
          return portalView(find([s.portal, s.switchPortal, ...s.moreSwitchPortals].filter(Boolean), id), p.expand)
        },
        create: async (p) => {
          rec('portal.create', p)
          refuseSwitchWithoutCardUpdates(p.features)
          refuseMoreThanTenProducts(p.features)
          if (p.metadata?.purpose === SWITCH_PORTAL_PURPOSE) {
            // Group 1 (or a configuration from before groups) is switchPortal; later groups follow it
            if (!p.metadata.group || p.metadata.group === '1') return portalView(s.switchPortal = { id: 'bpc_switch', is_default: false, ...p }, p.expand)
            const made = { id: `bpc_switch${p.metadata.group}`, is_default: false, ...p }
            s.moreSwitchPortals.push(made)
            return portalView(made, p.expand)
          }
          return portalView(s.portal = { id: 'bpc_new', is_default: true, ...p }, p.expand)
        },
        update: async (id, p) => {
          rec('portal.update', id, p)
          const target = [s.portal, s.switchPortal, ...s.moreSwitchPortals].find((c) => c?.id === id)
          assert.ok(target, `no portal configuration ${id}`)
          refuseSwitchWithoutCardUpdates({ ...target.features, ...p.features })
          refuseMoreThanTenProducts({ ...target.features, ...p.features })
          target.features = { ...target.features, ...p.features }
          if (p.metadata) target.metadata = { ...target.metadata, ...p.metadata }
          return portalView(target, p.expand)
        },
      },
    },
    webhookEndpoints: {
      list: async (p) => page(s.endpoints, p),
      update: async (id, p) => (rec('webhookEndpoints.update', id, p), merge(find(s.endpoints, id), p)),
    },
    tax: {
      settings: {
        retrieve: async () => {
          if (s.taxSettings instanceof Error) throw s.taxSettings
          return s.taxSettings
        },
      },
      registrations: { list: async (p) => page(s.registrations.filter((r) => !p.status || r.status === p.status), p) },
    },
  }
}

const quiet = () => {}
const endpoint = (extra = {}) => ({
  id: 'we_1',
  url: 'https://abc123.execute-api.us-east-1.amazonaws.com/stripe/webhook',
  enabled_events: ['checkout.session.completed', 'customer.subscription.updated', 'customer.subscription.deleted'],
  ...extra,
})
const price = (id, product, amount, interval, metadata = {}) => ({
  id, product, active: true, currency: 'usd', unit_amount: amount, metadata,
  type: interval ? 'recurring' : 'one_time',
  recurring: interval ? { interval, interval_count: 1, usage_type: 'licensed' } : null,
})

// Roughly the live account today: games made by the old script (tagged, one-time prices), courses
// made by hand (no metadata), Pro on $39/year, and the Developer Path bundle.
function liveLike() {
  const products = [
    { id: 'prod_cp', name: 'AWS Cloud Practitioner Prep', active: true, metadata: { plan: 'cloud-practitioner' } },
    { id: 'prod_ai', name: 'AWS AI Practitioner Prep', active: true, metadata: { plan: 'ai-practitioner' } },
    { id: 'prod_saa', name: 'AWS Solutions Architect Prep', active: true, metadata: { plan: 'solutions-architect-associate' } },
    { id: 'prod_dva', name: 'AWS Developer Associate Prep', active: true, metadata: { plan: 'developer-associate' } },
    { id: 'prod_bash', name: 'Bash for AWS', active: true, metadata: {} },
    { id: 'prod_py', name: 'Python course (Level Up)', active: true, metadata: {} }, // found through .env
    { id: 'prod_js', name: 'JavaScript for AWS', active: true, metadata: {} },
    { id: 'prod_ts', name: 'TypeScript for AWS', active: true, metadata: {} },
    { id: 'prod_pro', name: 'All-Access Bundle', active: true, metadata: { plan: 'all-access' } },
    { id: 'prod_dp', name: 'Developer Path Bundle', active: true, metadata: { plan: 'developer-path' } },
    { id: 'prod_other', name: 'Nico Tek consulting', active: true, metadata: {} },
  ]
  const prices = [
    price('price_cp_once', 'prod_cp', 999, null, { plan: 'cloud-practitioner' }),
    price('price_cp_month_hand', 'prod_cp', 1100, 'month'), // made by hand: adopted and tagged
    price('price_ai_once', 'prod_ai', 999, null, { plan: 'ai-practitioner' }),
    price('price_saa_once', 'prod_saa', 1499, null),
    price('price_dva_once', 'prod_dva', 1499, null),
    price('price_bash_once', 'prod_bash', 1999, null),
    price('price_py_once', 'prod_py', 1999, null),
    price('price_js_once', 'prod_js', 1999, null),
    price('price_ts_once', 'prod_ts', 1999, null),
    price('price_ts_eur', 'prod_ts', 1100, 'month'), // wrong currency below
    price('price_pro_39', 'prod_pro', 3900, 'year', { plan: 'all-access' }),
    price('price_dp', 'prod_dp', 5900, null, { plan: 'developer-path' }),
  ]
  prices.find((p) => p.id === 'price_ts_eur').currency = 'eur'
  // Products made in the Dashboard have a default price; Stripe won't archive that one (see the fake)
  const defaults = { prod_dva: 'price_dva_once', prod_bash: 'price_bash_once', prod_pro: 'price_pro_39', prod_dp: 'price_dp' }
  for (const p of products) if (defaults[p.id]) p.default_price = defaults[p.id]
  return {
    products, prices, endpoints: [endpoint(), { id: 'we_other', url: 'https://example.com/hooks', enabled_events: ['invoice.paid'] }],
    portal: { id: 'bpc_1', features: { subscription_cancel: { enabled: true, mode: 'at_period_end' }, invoice_history: { enabled: true }, subscription_update: { enabled: false, products: [] } } },
  }
}
const KNOWN = { STRIPE_PRICE_PYTHON_COURSE: 'price_py_once', STRIPE_PRICE_ALL_ACCESS: 'price_pro_39', STRIPE_PRICE_DEVELOPER_PATH: 'price_dp' }

test('plan mode on an empty account changes nothing and lists every change', async () => {
  const stripe = fakeStripe({ endpoints: [endpoint()] })
  const lines = []
  const { env, problems, changes } = await setup({ stripe, log: (l) => lines.push(l) })
  assert.deepEqual(stripe.writes(), [])
  assert.deepEqual(problems, [])
  assert.ok(changes >= 14 + 27 + 3, `changes ${changes}`) // 14 products, 27 prices, 2 portal configurations, webhook
  assert.equal(Object.keys(env).length, 27)
  assert.ok(Object.values(env).every((v) => v === null))
  const out = lines.join('\n')
  assert.match(out, /WOULD create product "Bash for AWS"/)
  assert.match(out, /WOULD create price tech-spanish \$11\/month and \$69\/year/)
  assert.match(out, /WOULD create price all-access \$199\/year/)
  assert.match(out, new RegExp(`WOULD add ${WEBHOOK_EVENT} to we_1`))
  assert.ok(envLines(env).every((l) => l.startsWith('# STRIPE_PRICE_')))
})

test('apply on an empty account creates 13 products x 2 prices plus Pro, the portal and the webhook event; a second run changes nothing', async () => {
  const stripe = fakeStripe({ endpoints: [endpoint()] })
  const { env, problems } = await setup({ stripe, apply: true, log: quiet })
  assert.deepEqual(problems, [])

  const created = stripe.calls.filter((c) => c.name === 'products.create').map((c) => c.args[0])
  assert.deepEqual(created.map((p) => p.metadata.plan), [...PRODUCTS.map((p) => p.plan), 'all-access'])
  assert.equal(created.find((p) => p.metadata.plan === 'tech-spanish').name, 'Tech Spanish ↔ Tech English')
  assert.ok(created.every((p) => p.tax_code === PRODUCT_TAX_CODE), 'new products get the Study Hub tax code, not the account default')

  const prices = stripe.calls.filter((c) => c.name === 'prices.create').map((c) => c.args[0])
  assert.equal(prices.length, 27)
  for (const p of PRODUCTS) {
    const m = stripe.s.prices.find((x) => x.id === env[envName(p, 'month')])
    const y = stripe.s.prices.find((x) => x.id === env[envName(p, 'year')])
    assert.deepEqual([m.unit_amount, m.currency, m.recurring.interval, m.metadata], [1100, 'usd', 'month', { plan: p.plan, interval: 'month' }])
    assert.deepEqual([y.unit_amount, y.currency, y.recurring.interval, y.metadata], [6900, 'usd', 'year', { plan: p.plan, interval: 'year' }])
    assert.equal(m.product, y.product)
  }
  const pro = stripe.s.prices.find((x) => x.id === env.STRIPE_PRICE_ALL_ACCESS_YEARLY)
  assert.deepEqual([pro.unit_amount, pro.recurring.interval, pro.metadata], [19900, 'year', { plan: 'all-access', interval: 'year' }])

  // "Manage billing" can't switch plans: its product list would let a subscriber move to any product
  assert.equal(stripe.s.portal.features.subscription_update.enabled, false)
  assert.equal(stripe.s.switchPortal.metadata.purpose, SWITCH_PORTAL_PURPOSE)
  assert.equal(stripe.s.switchPortal.features.payment_method_update.enabled, true)
  const su = stripe.s.switchPortal.features.subscription_update
  assert.equal(su.enabled, true)
  assert.deepEqual(su.default_allowed_updates, ['price'])
  assert.equal(su.proration_behavior, 'create_prorations')
  // Stripe allows 10 products per configuration: the 13 products are split into groups of 10 and 3
  assert.equal(su.products.length, 10)
  assert.deepEqual(stripe.s.switchPortal.metadata, { purpose: SWITCH_PORTAL_PURPOSE, group: '1', plans: PRODUCTS.slice(0, 10).map((p) => p.plan).join(',') })
  assert.equal(stripe.s.moreSwitchPortals.length, 1)
  const group2 = stripe.s.moreSwitchPortals[0]
  assert.deepEqual(group2.metadata, { purpose: SWITCH_PORTAL_PURPOSE, group: '2', plans: 'understanding-gis,data-analytics-basics,tech-basics' })
  assert.equal(group2.features.payment_method_update.enabled, true)
  assert.deepEqual(group2.features.subscription_update.products.map((p) => p.prices.sort()),
    [[env.STRIPE_PRICE_UNDERSTANDING_GIS_COURSE_MONTHLY, env.STRIPE_PRICE_UNDERSTANDING_GIS_COURSE_YEARLY].sort(),
      [env.STRIPE_PRICE_DATA_ANALYTICS_BASICS_COURSE_MONTHLY, env.STRIPE_PRICE_DATA_ANALYTICS_BASICS_COURSE_YEARLY].sort(),
      [env.STRIPE_PRICE_TECH_BASICS_COURSE_MONTHLY, env.STRIPE_PRICE_TECH_BASICS_COURSE_YEARLY].sort()])
  const everyProduct = [...su.products, ...group2.features.subscription_update.products]
  assert.equal(new Set(everyProduct.map((p) => p.product)).size, PRODUCTS.length, 'each product is in exactly one group')
  assert.ok(everyProduct.every((p) => p.prices.length === 2))
  assert.ok(!everyProduct.some((p) => p.prices.includes(env.STRIPE_PRICE_ALL_ACCESS_YEARLY)), 'Pro has nothing to switch to')
  assert.deepEqual(stripe.s.portal.features.subscription_cancel, { enabled: true, mode: 'at_period_end' })
  assert.equal(stripe.s.portal.features.invoice_history.enabled, true)
  // Renewals are taxed from the saved address, so members can correct it (and add a tax ID)
  assert.deepEqual(stripe.s.portal.features.customer_update, { enabled: true, allowed_updates: ['email', 'address', 'tax_id'] })
  assert.match(stripe.s.portal.business_profile.terms_of_service_url, /\/terms\.html$/)
  // No tax behavior on new prices: the default in the Tax settings decides for all of them
  assert.ok(prices.every((p) => !('tax_behavior' in p)))

  assert.deepEqual(stripe.s.endpoints[0].enabled_events, [...endpoint().enabled_events, WEBHOOK_EVENT])
  assert.ok(envLines(env).every((l) => /^STRIPE_PRICE_[A-Z_]+=price_/.test(l)))

  const again = fakeStripe(stripe.s)
  const second = await setup({ stripe: again, apply: true, log: quiet })
  assert.deepEqual(again.writes(), [])
  assert.equal(second.changes, 0)
  assert.deepEqual(second.env, env)
})

test('on the live-like account it reuses every product, adopts a hand-made price and leaves legacy prices alone', async () => {
  const stripe = fakeStripe(liveLike())
  const lines = []
  const { env, problems } = await setup({ stripe, apply: true, known: KNOWN, log: (l) => lines.push(l) })
  assert.deepEqual(problems, [])

  // Only Tech Spanish, React, Understanding GIS, Data Analytics Basics and Tech Basics are new.
  assert.deepEqual(stripe.calls.filter((c) => c.name === 'products.create').map((c) => c.args[0].metadata.plan), ['tech-spanish', 'react-for-aws', 'understanding-gis', 'data-analytics-basics', 'tech-basics'])
  // Hand-made course products get their plan tag; Python is found through its .env price.
  const updates = stripe.calls.filter((c) => c.name === 'products.update')
  const tagged = Object.fromEntries(updates.filter((c) => c.args[1].metadata).map((c) => [c.args[0], c.args[1].metadata.plan]))
  assert.deepEqual(tagged, { prod_bash: 'bash-for-aws', prod_py: 'python-for-aws', prod_js: 'javascript-for-aws', prod_ts: 'typescript-for-aws' })
  assert.equal(stripe.s.prices.find((p) => p.id === env.STRIPE_PRICE_PYTHON_COURSE_MONTHLY).product, 'prod_py')
  // Every sold product ends on the Study Hub tax code: the new one at creation, the old ones corrected.
  assert.equal(stripe.calls.find((c) => c.name === 'products.create').args[0].tax_code, PRODUCT_TAX_CODE)
  assert.equal(updates.filter((c) => c.args[1].tax_code === PRODUCT_TAX_CODE).length, 9)
  for (const spec of [...PRODUCTS, PRO]) {
    const mine = stripe.s.products.filter((p) => p.metadata?.plan === spec.plan)
    assert.ok(mine.length === 1 && mine[0].tax_code === PRODUCT_TAX_CODE, `${spec.plan} carries the tax code`)
  }

  // The hand-made $11/month price is reused and tagged, not duplicated; the EUR one is ignored.
  assert.equal(env.STRIPE_PRICE_CLOUD_PRACTITIONER_MONTHLY, 'price_cp_month_hand')
  assert.deepEqual(stripe.s.prices.find((p) => p.id === 'price_cp_month_hand').metadata, { plan: 'cloud-practitioner', interval: 'month' })
  assert.notEqual(env.STRIPE_PRICE_TYPESCRIPT_COURSE_MONTHLY, 'price_ts_eur')

  // Pro: a new $199 price on the existing product; the $39 one is untouched.
  const pro = stripe.s.prices.find((p) => p.id === env.STRIPE_PRICE_ALL_ACCESS_YEARLY)
  assert.equal(pro.product, 'prod_pro')
  assert.equal(pro.unit_amount, PRO_YEARLY_CENTS)
  assert.equal(stripe.s.prices.find((p) => p.id === 'price_pro_39').active, true)

  // Without --archive-legacy nothing is archived.
  assert.ok(stripe.s.prices.every((p) => p.active))
  assert.ok(!stripe.calls.some((c) => c.name === 'prices.update' && c.args[1].active === false))
  // The flag would archive the Developer Path product, not its default price: the line says so
  const kept = lines.filter((l) => l.includes('keep  '))
  assert.ok(kept.includes('  keep  price_dp (developer-path $59) still active; --archive-legacy archives its product prod_dp (the price is the default and stays)'), kept.join('\n'))
  assert.ok(kept.includes('  keep  price_dva_once (developer-associate one-time $14.99) still active; --archive-legacy archives it'), kept.join('\n'))

  // The default portal already has no switching; it only gains address and tax ID updates. The
  // switch configuration is new. The other webhook endpoint is not touched.
  const portalUpdates = stripe.calls.filter((c) => c.name === 'portal.update')
  assert.deepEqual(portalUpdates.map((c) => c.args[0]), ['bpc_1'])
  assert.deepEqual(stripe.s.portal.features.customer_update, { enabled: true, allowed_updates: PORTAL_CUSTOMER_UPDATES })
  assert.equal(stripe.s.portal.features.subscription_update.enabled, false)
  assert.deepEqual(stripe.calls.filter((c) => c.name === 'portal.create').map((c) => c.args[0].metadata?.purpose), [SWITCH_PORTAL_PURPOSE, SWITCH_PORTAL_PURPOSE])
  assert.deepEqual(stripe.s.endpoints[1].enabled_events, ['invoice.paid'])
  assert.ok(stripe.s.endpoints[0].enabled_events.includes(WEBHOOK_EVENT))
})

test('--archive-legacy archives the one-time prices and takes the Developer Path off sale, never the $39 Pro price', async () => {
  const stripe = fakeStripe(liveLike())
  const { env, problems } = await setup({ stripe, apply: true, archiveLegacy: true, known: KNOWN, log: quiet })
  assert.deepEqual(problems, [])
  const archived = stripe.calls.filter((c) => c.name === 'prices.update' && c.args[1].active === false).map((c) => c.args[0]).sort()
  assert.deepEqual(archived, [
    'price_ai_once', 'price_bash_once', 'price_cp_once', 'price_dva_once',
    'price_js_once', 'price_py_once', 'price_saa_once', 'price_ts_once',
  ])
  assert.ok(archived.every((id) => stripe.s.prices.find((p) => p.id === id).active === false))
  assert.equal(stripe.s.prices.find((p) => p.id === 'price_pro_39').active, true)
  assert.equal(stripe.s.products.find((p) => p.id === 'prod_pro').default_price, 'price_pro_39')

  // Plan mode with the flag only lists them.
  const plan = fakeStripe(liveLike())
  const lines = []
  await setup({ stripe: plan, archiveLegacy: true, known: KNOWN, log: (l) => lines.push(l) })
  assert.deepEqual(plan.writes(), [])
  const out = lines.join('\n')
  assert.match(out, /WOULD archive price_cp_once \(cloud-practitioner one-time \$9\.99\)/)
  assert.match(out, /WOULD make the new monthly price the default price of prod_dva \(it was price_dva_once/)
  assert.match(out, /WOULD archive price_dva_once/)
  assert.match(out, /WOULD archive product prod_dp "Developer Path Bundle"/)
  assert.doesNotMatch(out, /WOULD archive price_dp/)
})

test('--archive-legacy: a legacy price that is its product\'s default price hands the default to the new monthly price first', async () => {
  // Live, 29 Nov 2026: "This price cannot be archived because it is the default price of its product."
  const stripe = fakeStripe(liveLike())
  const { env, problems } = await setup({ stripe, apply: true, archiveLegacy: true, known: KNOWN, log: quiet })
  assert.deepEqual(problems, [])
  for (const [product, name, old] of [
    ['prod_dva', 'STRIPE_PRICE_DEVELOPER_ASSOCIATE_MONTHLY', 'price_dva_once'],
    ['prod_bash', 'STRIPE_PRICE_BASH_COURSE_MONTHLY', 'price_bash_once'],
  ]) {
    assert.equal(stripe.s.products.find((p) => p.id === product).default_price, env[name])
    assert.equal(stripe.s.prices.find((p) => p.id === old).active, false)
    // The default moves before the archive call, or Stripe refuses it
    const names = stripe.calls.map((c) => `${c.name} ${c.args[0]} ${JSON.stringify(c.args[1] ?? {})}`)
    const moved = names.findIndex((n) => n.startsWith(`products.update ${product} `) && n.includes('default_price'))
    const gone = names.findIndex((n) => n.startsWith(`prices.update ${old} `) && n.includes('"active":false'))
    assert.ok(moved >= 0 && moved < gone, `${product}: default moved (${moved}) before the archive (${gone})`)
  }
  // Products whose default is not a legacy price, or that have none, keep what they had
  assert.equal(stripe.s.products.find((p) => p.id === 'prod_cp').default_price, undefined)
  assert.ok(!stripe.calls.some((c) => c.name === 'products.update' && c.args[0] === 'prod_cp' && 'default_price' in c.args[1]))
})

test('--archive-legacy: the Developer Path has nothing to sell, so its product is archived and its default price stays', async () => {
  const stripe = fakeStripe(liveLike())
  const { problems } = await setup({ stripe, apply: true, archiveLegacy: true, known: KNOWN, log: quiet })
  assert.deepEqual(problems, [])
  const dp = stripe.s.products.find((p) => p.id === 'prod_dp')
  assert.equal(dp.active, false)
  assert.equal(dp.default_price, 'price_dp')
  assert.equal(stripe.s.prices.find((p) => p.id === 'price_dp').active, true)
  assert.ok(!stripe.calls.some((c) => c.name === 'prices.update' && c.args[0] === 'price_dp' && c.args[1].active === false))

  // A Developer Path price that is not the default is archived like any other, and the product stays
  const state = liveLike()
  delete state.products.find((p) => p.id === 'prod_dp').default_price
  const other = fakeStripe(state)
  await setup({ stripe: other, apply: true, archiveLegacy: true, known: KNOWN, log: quiet })
  assert.equal(other.s.prices.find((p) => p.id === 'price_dp').active, false)
  assert.equal(other.s.products.find((p) => p.id === 'prod_dp').active, true)
})

test('--archive-legacy twice: the second run changes nothing and says why the Developer Path price is still active', async () => {
  const stripe = fakeStripe(liveLike())
  await setup({ stripe, apply: true, archiveLegacy: true, known: KNOWN, log: quiet })
  const again = fakeStripe(stripe.s)
  const lines = []
  const second = await setup({ stripe: again, apply: true, archiveLegacy: true, known: KNOWN, log: (l) => lines.push(l) })
  assert.deepEqual(again.writes(), [])
  assert.equal(second.changes, 0)
  assert.deepEqual(second.problems, [])
  assert.match(lines.join('\n'), /ok +price_dp \(developer-path \$59\) stays: it is the default price of prod_dp, and that product is archived/)
  // The archived Developer Path product is never switched back on
  assert.equal(again.s.products.find((p) => p.id === 'prod_dp').active, false)

  // A run without the flag says the same: it must not point at a flag that will never archive that price
  for (const apply of [false, true]) {
    const plain = fakeStripe(stripe.s)
    const said = []
    const third = await setup({ stripe: plain, apply, known: KNOWN, log: (l) => said.push(l) })
    assert.deepEqual(plain.writes(), [])
    assert.equal(third.changes, 0)
    assert.match(said.join('\n'), /ok +price_dp \(developer-path \$59\) stays: it is the default price of prod_dp, and that product is archived/)
    assert.doesNotMatch(said.join('\n'), /--archive-legacy archives/)
  }
})

test('--archive-legacy: one price Stripe refuses is reported and the rest of the run still happens', async () => {
  const stripe = fakeStripe({ ...liveLike(), refuseArchive: ['price_saa_once'] })
  const lines = []
  const { problems } = await setup({ stripe, apply: true, archiveLegacy: true, known: KNOWN, log: (l) => lines.push(l) })
  assert.deepEqual(problems, ['price_saa_once (solutions-architect-associate one-time $14.99) was not archived: Stripe refused to archive price_saa_once.'])
  assert.match(lines.join('\n'), /FAILED archive price_saa_once/)
  assert.equal(stripe.s.prices.find((p) => p.id === 'price_saa_once').active, true)
  // Everything after it in the list is still archived, and the portal and webhook steps still run
  for (const id of ['price_dva_once', 'price_bash_once', 'price_py_once', 'price_js_once', 'price_ts_once']) {
    assert.equal(stripe.s.prices.find((p) => p.id === id).active, false, id)
  }
  assert.equal(stripe.s.products.find((p) => p.id === 'prod_dp').active, false)
  assert.equal(stripe.s.switchPortal.metadata.purpose, SWITCH_PORTAL_PURPOSE)
  assert.ok(stripe.s.endpoints[0].enabled_events.includes(WEBHOOK_EVENT))
})

test('--archive-legacy: a key without the permission still stops the run', async () => {
  const denied = Object.assign(new Error('The provided key does not have the required permissions.'), { type: 'StripePermissionError' })
  const stripe = fakeStripe({ ...liveLike(), archiveError: denied })
  await assert.rejects(setup({ stripe, apply: true, archiveLegacy: true, known: KNOWN, log: quiet }), /required permissions/)
})

test('--archive-legacy: a rejected key stops the run too', async () => {
  const rejected = Object.assign(new Error('Invalid API Key provided: sk_live_****wxyz'), { type: 'StripeAuthenticationError' })
  await assert.rejects(setup({ stripe: fakeStripe({ ...liveLike(), archiveError: rejected }), apply: true, archiveLegacy: true, known: KNOWN, log: quiet }), /Invalid API Key/)
})

test('--archive-legacy: a rate limit, a lost connection or an error on Stripe\'s side stops the run at the first price', async () => {
  // None of these is about one price (stripe-node: 429 -> StripeRateLimitError, no answer ->
  // StripeConnectionError, 5xx -> StripeAPIError), and the next price would only wait and fail again.
  for (const type of ['StripeRateLimitError', 'StripeConnectionError', 'StripeAPIError']) {
    const stripe = fakeStripe({ ...liveLike(), archiveError: Object.assign(new Error(`${type} from the pretend Stripe`), { type }) })
    const lines = []
    await assert.rejects(setup({ stripe, apply: true, archiveLegacy: true, known: KNOWN, log: (l) => lines.push(l) }), new RegExp(type))
    assert.equal(stripe.calls.filter((c) => c.name === 'prices.update' && c.args[1].active === false).length, 1, type)
    assert.doesNotMatch(lines.join('\n'), /FAILED/, type)
    assert.ok(!stripe.calls.some((c) => c.name === 'webhookEndpoints.update'), type)
  }
})

test('--archive-legacy: a failure message never shows anything that looks like a key', async () => {
  const leak = Object.assign(new Error('Request made with sk_live_abcdEFGH1234 failed'), { type: 'StripeInvalidRequestError' })
  const lines = []
  const { problems } = await setup({ stripe: fakeStripe({ ...liveLike(), archiveError: leak }), apply: true, archiveLegacy: true, known: KNOWN, log: (l) => lines.push(l) })
  assert.ok(![...problems, ...lines].some((l) => l.includes('sk_live_abcd')))
  assert.match(problems[0], /\[redacted\]/)
  assert.match(lines.find((l) => l.includes('FAILED')), /\[redacted\]/)
})

test('--archive-legacy: a default move Stripe refuses is reported as that step, and the run carries on', async () => {
  const stripe = fakeStripe({ ...liveLike(), refuseProductUpdate: ['prod_dva'] })
  const lines = []
  const { env, problems } = await setup({ stripe, apply: true, archiveLegacy: true, known: KNOWN, log: (l) => lines.push(l) })
  const to = env.STRIPE_PRICE_DEVELOPER_ASSOCIATE_MONTHLY
  assert.deepEqual(problems, [`price_dva_once (developer-associate one-time $14.99) is still active: could not make ${to} the default price of prod_dva: Stripe refused to update prod_dva.`])
  assert.ok(lines.includes(`  FAILED make ${to} the default price of prod_dva: Stripe refused to update prod_dva.`), lines.filter((l) => l.includes('FAILED')).join('\n'))
  // The price is left alone: archiving it could only be refused
  assert.equal(stripe.s.prices.find((p) => p.id === 'price_dva_once').active, true)
  assert.ok(!stripe.calls.some((c) => c.name === 'prices.update' && c.args[0] === 'price_dva_once' && c.args[1].active === false))
  assert.equal(stripe.s.products.find((p) => p.id === 'prod_dva').default_price, 'price_dva_once')
  assert.equal(stripe.s.prices.find((p) => p.id === 'price_bash_once').active, false)
  assert.equal(stripe.s.products.find((p) => p.id === 'prod_dp').active, false)
  assert.ok(stripe.s.endpoints[0].enabled_events.includes(WEBHOOK_EVENT))
})

test('--archive-legacy: a Developer Path product Stripe won\'t archive is reported as that step, and the run carries on', async () => {
  const stripe = fakeStripe({ ...liveLike(), refuseProductUpdate: ['prod_dp'] })
  const lines = []
  const { problems } = await setup({ stripe, apply: true, archiveLegacy: true, known: KNOWN, log: (l) => lines.push(l) })
  assert.deepEqual(problems, ['price_dp (developer-path $59) is still active: could not archive product prod_dp: Stripe refused to update prod_dp.'])
  assert.ok(lines.includes('  FAILED archive product prod_dp: Stripe refused to update prod_dp.'), lines.filter((l) => l.includes('FAILED')).join('\n'))
  assert.equal(stripe.s.products.find((p) => p.id === 'prod_dp').active, true)
  assert.equal(stripe.s.prices.find((p) => p.id === 'price_dp').active, true)
  assert.equal(stripe.s.prices.find((p) => p.id === 'price_bash_once').active, false)
  assert.ok(stripe.s.endpoints[0].enabled_events.includes(WEBHOOK_EVENT))
})

test('--archive-legacy: a stale tagged price that is a sold product\'s default hands the default over; the product stays on sale', async () => {
  const state = liveLike()
  state.prices.push(price('price_cp_stale', 'prod_cp', 900, 'month', { plan: 'cloud-practitioner', interval: 'month' }))
  state.products.find((p) => p.id === 'prod_cp').default_price = 'price_cp_stale'
  const stripe = fakeStripe(state)
  const { env, problems } = await setup({ stripe, apply: true, archiveLegacy: true, known: KNOWN, log: quiet })
  assert.deepEqual(problems, [])
  const cp = stripe.s.products.find((p) => p.id === 'prod_cp')
  assert.equal(cp.active, true)
  assert.equal(cp.default_price, env.STRIPE_PRICE_CLOUD_PRACTITIONER_MONTHLY)
  assert.equal(stripe.s.prices.find((p) => p.id === 'price_cp_stale').active, false)
})

test('--archive-legacy: a stale Pro price that is the Pro default hands the default to the $199 price; Pro stays on sale', async () => {
  const proState = () => {
    const state = liveLike()
    state.prices.push(price('price_pro_old_run', 'prod_pro', 15000, 'year', { plan: 'all-access', interval: 'year' }))
    state.products.find((p) => p.id === 'prod_pro').default_price = 'price_pro_old_run'
    return state
  }
  const stripe = fakeStripe(proState())
  const { env, problems } = await setup({ stripe, apply: true, archiveLegacy: true, known: KNOWN, log: quiet })
  assert.deepEqual(problems, [])
  const pro = stripe.s.products.find((p) => p.id === 'prod_pro')
  assert.equal(pro.active, true)
  assert.equal(pro.default_price, env.STRIPE_PRICE_ALL_ACCESS_YEARLY)
  assert.equal(stripe.s.prices.find((p) => p.id === 'price_pro_old_run').active, false)
  assert.equal(stripe.s.prices.find((p) => p.id === 'price_pro_39').active, true)

  // The plan, made before the $199 price exists, names it for what it is: Pro has no monthly price
  const plan = fakeStripe(proState())
  const lines = []
  await setup({ stripe: plan, archiveLegacy: true, known: KNOWN, log: (l) => lines.push(l) })
  assert.deepEqual(plan.writes(), [])
  assert.match(lines.join('\n'), /WOULD make the new yearly price the default price of prod_pro \(it was price_pro_old_run/)
  assert.doesNotMatch(lines.join('\n'), /the new monthly price the default price of prod_pro/)
})

test('--archive-legacy: a default_price that came back expanded is handled the same', async () => {
  const state = liveLike()
  state.products.find((p) => p.id === 'prod_dva').default_price = { id: 'price_dva_once', object: 'price' }
  state.products.find((p) => p.id === 'prod_dp').default_price = { id: 'price_dp', object: 'price' }
  const stripe = fakeStripe(state)
  const { env, problems } = await setup({ stripe, apply: true, archiveLegacy: true, known: KNOWN, log: quiet })
  assert.deepEqual(problems, [])
  assert.equal(stripe.s.products.find((p) => p.id === 'prod_dva').default_price, env.STRIPE_PRICE_DEVELOPER_ASSOCIATE_MONTHLY)
  assert.equal(stripe.s.prices.find((p) => p.id === 'price_dva_once').active, false)
  assert.equal(stripe.s.products.find((p) => p.id === 'prod_dp').active, false)
  assert.equal(stripe.s.prices.find((p) => p.id === 'price_dp').active, true)
})

test('a stale tagged price (wrong amount from an earlier run) is replaced, and archived only with --archive-legacy', async () => {
  const state = liveLike()
  state.prices.push(price('price_pro_old_run', 'prod_pro', 15000, 'year', { plan: 'all-access', interval: 'year' }))
  const stripe = fakeStripe(state)
  const { env } = await setup({ stripe, apply: true, archiveLegacy: true, known: KNOWN, log: quiet })
  assert.notEqual(env.STRIPE_PRICE_ALL_ACCESS_YEARLY, 'price_pro_old_run')
  assert.equal(stripe.s.prices.find((p) => p.id === 'price_pro_old_run').active, false)
})

test('a portal that already matches and an endpoint sending every event are left alone', async () => {
  const first = fakeStripe({ endpoints: [endpoint({ enabled_events: ['*'] })] })
  await setup({ stripe: first, apply: true, log: quiet })
  assert.ok(!first.calls.some((c) => c.name === 'webhookEndpoints.update'))
  // Same products listed in another order still match.
  first.s.switchPortal.features.subscription_update.products.reverse()
  const again = fakeStripe(first.s)
  await setup({ stripe: again, apply: true, log: quiet })
  assert.deepEqual(again.writes(), [])
})

test('plan mode on a switch portal that already matches plans no portal update', async () => {
  // Live on 28 Nov 2026 every plan run said "WOULD update portal (interval switch)" because the
  // products came back unexpanded, so the comparison saw none.
  const first = fakeStripe({ endpoints: [endpoint({ enabled_events: ['*'] })] })
  await setup({ stripe: first, apply: true, log: quiet })
  const again = fakeStripe(first.s)
  const lines = []
  const { changes, problems } = await setup({ stripe: again, log: (l) => lines.push(l) })
  const out = lines.join('\n')
  assert.doesNotMatch(out, /WOULD update portal/)
  assert.match(out, /ok {4}bpc_switch \(interval switch, group 1 of 2: 10 products\)/)
  assert.match(out, /ok {4}bpc_switch2 \(interval switch, group 2 of 2: 3 products\)/)
  assert.equal(changes, 0)
  assert.deepEqual(problems, [])
  assert.deepEqual(again.calls.filter((c) => c.name === 'portal.retrieve').map((c) => [c.args[0], c.args[1].expand]),
    [['bpc_switch', [SWITCH_PORTAL_EXPAND]], ['bpc_switch2', [SWITCH_PORTAL_EXPAND]]])
})

test('a switch portal missing a product still plans an update', async () => {
  const first = fakeStripe({ endpoints: [endpoint({ enabled_events: ['*'] })] })
  await setup({ stripe: first, apply: true, log: quiet })
  first.s.switchPortal.features.subscription_update.products.pop()
  const again = fakeStripe(first.s)
  const lines = []
  const { changes } = await setup({ stripe: again, log: (l) => lines.push(l) })
  assert.match(lines.join('\n'), /WOULD update portal bpc_switch \(interval switch, group 1 of 2/)
  assert.equal(changes, 1)
  assert.deepEqual(again.writes(), [], 'plan mode changes nothing')
})

test('the switch portal made before groups existed becomes group 1, and a second group is created', async () => {
  const first = fakeStripe({ endpoints: [endpoint({ enabled_events: ['*'] })] })
  await setup({ stripe: first, apply: true, log: quiet })
  // As live Stripe has it today: one configuration with no group, and no second one
  first.s.switchPortal.metadata = { purpose: SWITCH_PORTAL_PURPOSE }
  first.s.moreSwitchPortals = []
  const again = fakeStripe(first.s)
  const { problems } = await setup({ stripe: again, apply: true, log: quiet })
  assert.deepEqual(problems, [])
  const updates = again.calls.filter((c) => c.name === 'portal.update')
  assert.deepEqual(updates.map((c) => [c.args[0], c.args[1].metadata.group]), [['bpc_switch', '1']])
  assert.deepEqual(again.calls.filter((c) => c.name === 'portal.create').map((c) => c.args[0].metadata.group), ['2'])
  assert.equal(first.s.switchPortal.metadata.plans.split(',').length, 10)
})

test('a switch configuration for a group that no longer exists is reported, never left silent', async () => {
  const first = fakeStripe({ endpoints: [endpoint({ enabled_events: ['*'] })] })
  await setup({ stripe: first, apply: true, log: quiet })
  first.s.moreSwitchPortals.push({ id: 'bpc_old3', is_default: false, metadata: { purpose: SWITCH_PORTAL_PURPOSE, group: '3', plans: 'x' }, features: {} })
  const { problems } = await setup({ stripe: fakeStripe(first.s), log: quiet })
  assert.deepEqual(problems, ['Interval-switch portal configuration bpc_old3 is for group 3, which no longer exists: deactivate it in the Dashboard'])
})

test('no webhook endpoint: reported as a problem, never created', async () => {
  const stripe = fakeStripe({ endpoints: [{ id: 'we_fb', url: 'https://us-central1-x.cloudfunctions.net/stripeWebhook', enabled_events: [] }] })
  const { problems } = await setup({ stripe, apply: true, log: quiet })
  assert.equal(problems.length, 1)
  assert.match(problems[0], /No webhook endpoint ending in \/stripe\/webhook/)
  assert.ok(!stripe.calls.some((c) => c.name.startsWith('webhookEndpoints')))
})

test('two plans pointing at one product is a problem, not a silent merge', async () => {
  const state = liveLike()
  state.products.find((p) => p.id === 'prod_js').name = 'Bash for AWS' // misnamed by hand
  state.products.find((p) => p.id === 'prod_bash').metadata = { plan: 'bash-for-aws' }
  state.products.find((p) => p.id === 'prod_js').metadata = { plan: 'bash-for-aws' }
  const stripe = fakeStripe(state)
  const { problems } = await setup({ stripe, known: KNOWN, log: quiet })
  assert.deepEqual(stripe.writes(), [])
  // prod_bash wins for bash; javascript finds nothing of its own and is planned as new, not merged.
  assert.deepEqual(problems, [])
  const both = fakeStripe(state)
  const { problems: p2 } = await setup({ stripe: both, known: { ...KNOWN, STRIPE_PRICE_JAVASCRIPT_COURSE: 'price_bash_once' }, log: quiet })
  assert.equal(p2.length, 1)
  assert.match(p2[0], /^javascript-for-aws: product prod_bash already belongs to bash-for-aws/)
})

test('follows Stripe pagination', async () => {
  const state = liveLike()
  for (let i = 0; i < 7; i++) state.products.unshift({ id: `prod_x${i}`, name: `Other ${i}`, active: true, metadata: {} })
  const stripe = fakeStripe({ ...state, pageSize: 2 })
  const { env } = await setup({ stripe, apply: true, known: KNOWN, log: quiet })
  assert.deepEqual(stripe.calls.filter((c) => c.name === 'products.create').map((c) => c.args[0].metadata.plan), ['tech-spanish', 'react-for-aws', 'understanding-gis', 'data-analytics-basics', 'tech-basics'])
  assert.ok(stripe.calls.filter((c) => c.name === 'products.list').length >= 9)
  assert.equal(env.STRIPE_PRICE_CLOUD_PRACTITIONER_MONTHLY, 'price_cp_month_hand')
})

test('prices and names stay in step with the hub', () => {
  assert.equal(hubPrices.cents(hubPrices.PRODUCT_MONTHLY), PRODUCT_MONTHLY_CENTS)
  assert.equal(hubPrices.cents(hubPrices.PRODUCT_YEARLY), PRODUCT_YEARLY_CENTS)
  assert.equal(hubPrices.cents(hubPrices.PRO_YEARLY), PRO_YEARLY_CENTS)
  assert.deepEqual([PRODUCT_MONTHLY_CENTS, PRODUCT_YEARLY_CENTS, PRO_YEARLY_CENTS], [1100, 6900, 19900])
  const courseTitles = [...COURSES.map((c) => [`${c.id}-for-aws`, c.title]), ...OTHER_COURSES.map((c) => [c.plan, c.title])]
  for (const [plan, title] of courseTitles) assert.equal(PRODUCTS.find((p) => p.plan === plan)?.name, title, plan)
  assert.equal(PRODUCTS.length, 13)
  assert.equal(PRO.plan, 'all-access')
})

test('keyProblem: live keys only, test keys only with --test-mode', () => {
  assert.match(keyProblem(undefined, false), /Set STRIPE_SECRET_KEY/)
  assert.equal(keyProblem('sk_live_abc', false), null)
  assert.equal(keyProblem('rk_live_abc', false), null)
  assert.match(keyProblem('sk_test_abc', false), /TEST key/)
  assert.equal(keyProblem('sk_test_abc', true), null)
  assert.match(keyProblem('sk_live_abc', true), /--test-mode needs a test key/)
  assert.match(keyProblem('pk_live_abc', false), /not a Stripe secret key/)
  assert.equal(scrub('Invalid API Key provided: sk_live_****wxyz and whsec_abc'), 'Invalid API Key provided: [redacted] and [redacted]')
})

test('mergeEnv replaces in place, drops duplicates, appends the rest, keeps everything else', () => {
  const before = [
    '# Stripe',
    'STRIPE_PRICE_ALL_ACCESS=price_old39',
    'STRIPE_PRICE_BASH_COURSE_MONTHLY=price_wrong',
    'OTHER=1',
    'STRIPE_PRICE_BASH_COURSE_MONTHLY=price_dupe',
    '',
  ].join('\n')
  const after = mergeEnv(before, { STRIPE_PRICE_BASH_COURSE_MONTHLY: 'price_m', STRIPE_PRICE_ALL_ACCESS_YEARLY: 'price_y' })
  assert.equal(after, [
    '# Stripe',
    'STRIPE_PRICE_ALL_ACCESS=price_old39',
    'STRIPE_PRICE_BASH_COURSE_MONTHLY=price_m',
    'OTHER=1',
    '',
    '# Subscription prices (scripts/stripe-subscription-setup.mjs)',
    'STRIPE_PRICE_ALL_ACCESS_YEARLY=price_y',
    '',
  ].join('\n'))
  assert.equal(mergeEnv(after, { STRIPE_PRICE_BASH_COURSE_MONTHLY: 'price_m', STRIPE_PRICE_ALL_ACCESS_YEARLY: 'price_y' }), after)
  assert.deepEqual(parseEnv(after), { STRIPE_PRICE_ALL_ACCESS: 'price_old39', STRIPE_PRICE_BASH_COURSE_MONTHLY: 'price_m', OTHER: '1', STRIPE_PRICE_ALL_ACCESS_YEARLY: 'price_y' })
  assert.throws(() => mergeEnv('', { STRIPE_PRICE_X: '"price_q"' }), /Refusing/)
  assert.throws(() => mergeEnv('', { STRIPE_PRICE_X: 'price_a\nEVIL=1' }), /Refusing/)
  assert.throws(() => mergeEnv('', { PATH: 'price_a' }), /Refusing/)
})

test('mergeEnv keeps a held-back course commented: new value, no live copy appended', () => {
  const values = {
    STRIPE_PRICE_BASH_COURSE_MONTHLY: 'price_m',
    STRIPE_PRICE_UNDERSTANDING_GIS_COURSE_MONTHLY: 'price_g',
    STRIPE_PRICE_UNDERSTANDING_GIS_COURSE_YEARLY: 'price_gy',
  }
  const before = [
    '# STRIPE_PRICE_BASH_COURSE_MONTHLY=price_older',
    'STRIPE_PRICE_BASH_COURSE_MONTHLY=price_live',
    '#STRIPE_PRICE_UNDERSTANDING_GIS_COURSE_MONTHLY=price_g0',
    '# STRIPE_PRICE_UNDERSTANDING_GIS_COURSE_YEARLY=price_gy',
    '',
  ].join('\n')
  const after = mergeEnv(before, values)
  assert.equal(after, [
    // A live line wins; an old value kept as a note stays as it was.
    '# STRIPE_PRICE_BASH_COURSE_MONTHLY=price_older',
    'STRIPE_PRICE_BASH_COURSE_MONTHLY=price_m',
    // Held back: updated, still commented, nothing appended.
    '# STRIPE_PRICE_UNDERSTANDING_GIS_COURSE_MONTHLY=price_g',
    '# STRIPE_PRICE_UNDERSTANDING_GIS_COURSE_YEARLY=price_gy',
    '',
  ].join('\n'))
  assert.equal(mergeEnv(after, values), after)
  assert.deepEqual(parseEnv(after), { STRIPE_PRICE_BASH_COURSE_MONTHLY: 'price_m' })
  // Launch day: the owner removes the `#`, and the next run keeps the line live, once.
  const launched = after.replace('# STRIPE_PRICE_UNDERSTANDING_GIS_COURSE_MONTHLY', 'STRIPE_PRICE_UNDERSTANDING_GIS_COURSE_MONTHLY')
  assert.equal(mergeEnv(launched, values), launched)
})

test('mergeEnv: any comment mark holds a course back; a comment without a price id does not', () => {
  const key = 'STRIPE_PRICE_UNDERSTANDING_GIS_COURSE_MONTHLY'
  for (const mark of ['#', '##', '# #', '#-', '  #  ']) {
    const after = mergeEnv(`A=1\n${mark} ${key}=price_old\n`, { [key]: 'price_new' })
    assert.equal(after, `A=1\n# ${key}=price_new\n`, `mark ${JSON.stringify(mark)}`)
    assert.deepEqual(envState(after, { [key]: 'price_new' }), { live: [], held: [key] })
  }
  // The plan's own placeholder (envLines before --apply) is a note, not a hold-back: the price goes live.
  const placeholder = envLines({ [key]: '' }).find((l) => l.includes(key))
  assert.match(placeholder, /^# .*\(created on --apply\)/)
  const after = mergeEnv(`${placeholder}\n`, { [key]: 'price_new' })
  assert.deepEqual(parseEnv(after), { [key]: 'price_new' })
  assert.deepEqual(envState(after, { [key]: 'price_new' }), { live: [key], held: [] })
})

test('writeEnvFile keeps the file mode and refuses a missing file', () => {
  const dir = mkdtempSync(join(tmpdir(), 'stripe-setup-'))
  const file = join(dir, '.env')
  writeFileSync(file, 'STRIPE_SECRET=x\n')
  chmodSync(file, 0o600)
  assert.equal(writeEnvFile(file, { STRIPE_PRICE_A_MONTHLY: 'price_1' }), true)
  assert.equal(readFileSync(file, 'utf8'), 'STRIPE_SECRET=x\n\n# Subscription prices (scripts/stripe-subscription-setup.mjs)\nSTRIPE_PRICE_A_MONTHLY=price_1\n')
  assert.equal(statSync(file).mode & 0o777, 0o600)
  assert.equal(writeEnvFile(file, { STRIPE_PRICE_A_MONTHLY: 'price_1' }), false)
  assert.throws(() => writeEnvFile(join(dir, 'missing.env'), { STRIPE_PRICE_A_MONTHLY: 'price_1' }), /does not exist/)
})

test('the command refuses a test key without --test-mode and never prints the key', () => {
  const run = (env, args = []) => {
    try {
      execFileSync(process.execPath, [SCRIPT, ...args], { env: { PATH: process.env.PATH, ...env }, encoding: 'utf8', stdio: 'pipe' })
      return { code: 0 }
    } catch (err) {
      return { code: err.status, out: `${err.stdout}${err.stderr}` }
    }
  }
  const secret = 'sk_test_51SecretValueDoNotPrint'
  const r = run({ STRIPE_SECRET_KEY: secret })
  assert.equal(r.code, 2)
  assert.match(r.out, /TEST key/)
  assert.ok(!r.out.includes(secret))
  assert.equal(run({}).code, 2)
  const w = run({ STRIPE_SECRET_KEY: secret }, ['--test-mode', '--write-env'])
  assert.equal(w.code, 2)
  assert.match(w.out, /--env-file/)
})

test('a portal that only lets members change their email gains address and tax ID, keeping what it had', async () => {
  const first = fakeStripe({ endpoints: [endpoint()] })
  await setup({ stripe: first, apply: true, log: quiet })
  first.s.portal.features.customer_update = { enabled: true, allowed_updates: ['email', 'phone'] }
  const again = fakeStripe(first.s)
  const lines = []
  await setup({ stripe: again, log: (l) => lines.push(l) })
  assert.deepEqual(again.writes(), [], 'plan mode changes nothing')
  assert.match(lines.join('\n'), /WOULD update portal bpc_new \(default\):.*address and tax ID/)
  await setup({ stripe: again, apply: true, log: quiet })
  assert.deepEqual(again.writes().map((c) => [c.name, c.args[0]]), [['portal.update', 'bpc_new']])
  assert.deepEqual(again.s.portal.features.customer_update.allowed_updates, ['email', 'phone', 'address', 'tax_id'])
})

test('Stripe Tax ready: reported, never changed, and no problem', async () => {
  const stripe = fakeStripe({ endpoints: [endpoint()] })
  const lines = []
  const { problems } = await setup({ stripe, apply: true, log: (l) => lines.push(l) })
  assert.deepEqual(problems, [])
  const out = lines.join('\n')
  assert.match(out, /ok {4}Stripe Tax is active/)
  assert.match(out, /default tax behavior: automatic \(USD prices: tax added on top\)/)
  assert.match(out, /registered to collect in US-MD, US-DC/)
  assert.match(out, /note {2}27 of 27 prices follow the default tax behavior\./)
  assert.ok(!stripe.calls.some((c) => c.name.startsWith('tax.')), 'the script never writes tax settings')
})

test('Stripe Tax not ready: each gap is a problem, in plan mode too', async () => {
  const cases = [
    [{ taxSettings: { status: 'pending', defaults: { tax_behavior: 'exclusive' } } }, /Stripe Tax is pending, not active/],
    [{ taxSettings: { status: 'active', defaults: { tax_behavior: null } } }, /no default tax behavior, and our prices set none/],
    [{ registrations: [] }, /No active Stripe Tax registration/],
    [{ registrations: [{ ...registration('MD'), status: 'expired' }] }, /No active Stripe Tax registration/],
    [{ taxSettings: Object.assign(new Error('This key lacks tax_settings_read'), { type: 'StripePermissionError' }) }, /Could not read the Stripe Tax settings \(This key lacks/],
  ]
  for (const [state, pattern] of cases) {
    const stripe = fakeStripe({ endpoints: [endpoint()], ...state })
    const { problems } = await setup({ stripe, log: quiet })
    assert.equal(problems.length, 1, `${pattern}: ${problems.join(' | ')}`)
    assert.match(problems[0], pattern)
  }
})

test('prices with their own tax behavior are counted apart', async () => {
  const live = liveLike()
  live.prices.find((p) => p.id === 'price_cp_month_hand').tax_behavior = 'inclusive'
  const lines = []
  await setup({ stripe: fakeStripe(live), known: KNOWN, log: (l) => lines.push(l) })
  assert.match(lines.join('\n'), /26 of 27 prices follow the default tax behavior, 1 set their own/)
})

test('a default portal that still switches plans gets switching turned off', async () => {
  const first = fakeStripe({ endpoints: [endpoint()] })
  await setup({ stripe: first, apply: true, log: quiet })
  first.s.portal.features.subscription_update = { ...first.s.switchPortal.features.subscription_update }
  const again = fakeStripe(first.s)
  await setup({ stripe: again, apply: true, log: quiet })
  assert.deepEqual(again.writes().map((c) => [c.name, c.args[0]]), [['portal.update', first.s.portal.id]])
  assert.equal(again.s.portal.features.subscription_update.enabled, false)
})
