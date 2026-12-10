// The home page's structured data and the copy crawlers see (crawlers that don't run JavaScript: most AI search
// bots, link previews). Plain Node-readable code with no Vite in it, so vite.config.js builds index.html with it
// and src/data/catalog.test.js can check it. React replaces the copy on load; it uses the same words as the page.
import { certifications } from './certifications.js'
import { COURSES, OTHER_COURSES, courseSize } from './courses.js'
import { PRODUCT_MONTHLY, PRODUCT_YEARLY, PRO_YEARLY, PRO_TRIAL_DAYS } from './prices.js'
import { FAQ } from './faq.js'
import { HERO_SLIDES } from './heroSlides.js'
import { TRACKS, NEW_COURSES, GIS_CARD, GO_TO_LINE, trackOf } from './catalog.js'
import { goToRows } from './goTo.js'

export const SITE = 'https://levelupstudyhub.com'
const live = certifications.filter((c) => c.status === 'available')

export const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')
const dollars = (price) => price.replace('$', '')
// Words for the crawler copy, same as the live cards
const PRODUCT_PRICE_TEXT = `${PRODUCT_MONTHLY} a month or ${PRODUCT_YEARLY} a year`

// Every certification and course is a subscription, monthly or yearly: one Offer with a
// price per billing period (schema.org UnitPriceSpecification; P1M / P1Y are ISO 8601 durations).
const subscriptionOffer = (url) => ({
  '@type': 'Offer',
  category: 'Subscription',
  price: dollars(PRODUCT_MONTHLY),
  priceCurrency: 'USD',
  url,
  priceSpecification: [
    { '@type': 'UnitPriceSpecification', price: dollars(PRODUCT_MONTHLY), priceCurrency: 'USD', billingDuration: 'P1M' },
    { '@type': 'UnitPriceSpecification', price: dollars(PRODUCT_YEARLY), priceCurrency: 'USD', billingDuration: 'P1Y' },
  ],
})

// Structured data: who we are, the site, every course we sell, and the FAQ.
export function structuredData() {
  // The maker is the firm nico-tek.com describes. Same @id and url as there, so search engines and AI answers
  // see one company behind both sites instead of two firms with the same name.
  const org = {
    '@type': 'Organization',
    '@id': 'https://nico-tek.com/#organization',
    name: 'Nico Tek Solutions',
    url: 'https://nico-tek.com/',
    logo: 'https://nico-tek.com/assets/nico-tek-icon-512.png',
    sameAs: ['https://nico-tek.com/study-hub'],
  }
  const course = ({ name, description, url, hours }) => ({
    '@type': 'Course',
    '@id': `${url}/#course`,
    name,
    description,
    url,
    provider: { '@id': org['@id'] },
    isAccessibleForFree: false,
    offers: subscriptionOffer(url),
    hasCourseInstance: { '@type': 'CourseInstance', courseMode: 'Online', ...(hours && { courseWorkload: `PT${hours}H` }) },
  })
  // Courses first, then the AWS certifications, as on the page
  const courses = [
    ...COURSES.map((c) => course({ name: c.title, description: c.blurb, url: c.url, hours: c.hours })),
    // Only live sites: crawlers shouldn't be sent to an address that doesn't answer yet
    ...OTHER_COURSES.filter((c) => c.live).map((c) => course({ name: c.title, description: c.blurb, url: c.url, hours: c.hours })),
    ...live.map((c) => course({
      name: `${c.name} (${c.code}) practice exam and flashcards`,
      description: `${c.description} Quiz game, flashcards, study guide and a ${c.questions.split(' ')[0]}-question, ${c.examLength.replace(' minutes', '-minute')} timed exam simulator.`,
      url: c.url,
    })),
  ]
  return {
    '@context': 'https://schema.org',
    '@graph': [
      org,
      { '@type': 'WebSite', '@id': `${SITE}/#website`, name: 'Level Up Study Hub', url: `${SITE}/`, publisher: { '@id': org['@id'] } },
      ...courses,
      {
        '@type': 'ItemList',
        name: 'Level Up Study Hub courses and certification practice exams',
        itemListElement: courses.map((c, i) => ({ '@type': 'ListItem', position: i + 1, url: c.url })),
      },
      {
        '@type': 'FAQPage',
        mainEntity: FAQ.map(({ q, a }) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
      },
    ],
  }
}

// The courses of one track, as the Courses section shows them: live courses with their link, size and price,
// the rest as "coming soon" with no link and no price (crawlers shouldn't be sent to a site that doesn't answer yet).
function trackCourses(trackId) {
  const items = []
  for (const c of NEW_COURSES.filter((x) => x.track === trackId && !OTHER_COURSES.some((o) => o.id === x.id))) {
    items.push(`
        <li><strong>${esc(c.title)}</strong> (coming soon): ${esc(c.blurb)}</li>`)
  }
  if (GIS_CARD.track === trackId) {
    items.push(`
        <li><a href="${GIS_CARD.href}"><strong>${esc(GIS_CARD.title)}</strong></a> (coming soon): ${esc(GIS_CARD.blurb)}</li>`)
  }
  for (const c of COURSES.filter((x) => trackOf(x) === trackId)) {
    items.push(`
        <li><a href="${c.url}"><strong>${esc(c.title)}</strong></a>: ${esc(c.blurb)} ${c.tutorials} tutorials, about ${c.hours} hours. ${PRODUCT_PRICE_TEXT}.</li>`)
  }
  items.push(...otherCourses(trackId))
  return items.join('')
}

// Courses from OTHER_COURSES in a track: live ones with their link, size and price
function otherCourses(trackId) {
  return OTHER_COURSES.filter((c) => trackOf(c) === trackId).map((c) => {
    if (!c.live) return `
        <li><strong>${esc(c.title)}</strong> (coming soon): ${esc(c.blurb)}</li>`
    const size = courseSize(c)
    return `
        <li><a href="${c.url}"><strong>${esc(c.title)}</strong></a>: ${esc(c.blurb)}${size ? ` ${size.count}, about ${size.hours} hours.` : ''} ${PRODUCT_PRICE_TEXT}.</li>`
  })
}

// What crawlers that don't run JavaScript (most AI search bots, link previews)
// see. React replaces it on load; it uses the same words as the live page, in the same order:
// the hero's first slide (the page's h1), the courses by track, the plans, then the AWS certifications.
export function staticPage() {
  const hero = HERO_SLIDES[0]
  const tracks = TRACKS.map((t) => {
    const items = trackCourses(t.id)
    return items ? `
      <h3>${esc(t.title)}</h3>
      <p>${esc(t.blurb)}</p>
      <ul>${items}
      </ul>` : ''
  }).join('')
  const goTo = goToRows().map((r) => `
        <li>${esc(r.task)}: ${r.live ? `<a href="${r.url}">${esc(r.title)}</a>` : `${esc(r.title)} (coming soon)`}</li>`).join('')
  const certItems = live.map((c) => `
        <li><a href="${c.url}"><strong>${esc(c.name)} (${c.code})</strong></a>: ${esc(c.description)}
          ${c.questions}, ${c.examLength}, pass mark ${c.passingScore}. ${PRODUCT_PRICE_TEXT}.</li>`).join('')
  const faqItems = FAQ.map(({ q, a }) => `
        <h3>${esc(q)}</h3>
        <p>${esc(a)}</p>`).join('')
  return `
    <div class="static-page">
      <h1>${esc(hero.before + hero.highlight + hero.after)}</h1>
      <p>${esc(hero.subtitle)}</p>
      <h2>Courses for the Job You Have</h2>
      <p>${esc(GO_TO_LINE.before + GO_TO_LINE.highlight + GO_TO_LINE.after)}</p>
      <ul>${goTo}
      </ul>${tracks}
      <h2>Plans</h2>
      <p>Start free. Each live course and each certification is ${PRODUCT_PRICE_TEXT}. Pro unlocks every course and every
        certification for ${PRO_YEARLY} a year, with a ${PRO_TRIAL_DAYS}-day free trial for first-time members. Subscriptions
        renew automatically; cancel anytime. Prices are in US dollars.</p>
      <h2>AWS Certifications</h2>
      <p>Exam-style practice questions, flashcards and full-length timed exam simulators for people working toward an AWS
        certification. Try it free, no account needed.</p>
      <ul>${certItems}
      </ul>
      <h2>Questions People Ask</h2>${faqItems}
      <p>Made by <a href="https://nico-tek.com/study-hub">Nico Tek Solutions</a> · <a href="/terms.html">Terms of Service</a> · <a href="/privacy.html">Privacy Policy</a></p>
      <p>Not affiliated with Amazon Web Services. AWS and all related marks are trademarks of Amazon.com, Inc.</p>
    </div>
  `
}
