// The Courses section's "go-to person" rows (GO_TO in catalog.js) with each course's state: live with its address,
// or coming soon (no link, no price). Plain Node-readable code: CodingCourses.jsx draws the rows, homePage.js writes
// them into the crawlers' copy and the game controller's wide box names them (GamepadScene.jsx), all in the same words.
// Not live unless a list says so: a course in NEW_COURSES or gis.js, not launched yet, is in none of these lists
// (catalog.test.js checks every id is a real course or certification). gis.js stays out of the home page's bundle.
import { GO_TO } from './catalog.js'
import { COURSES, OTHER_COURSES } from './courses.js'
import { certifications } from './certifications.js'

const stateOf = (id) => {
  const coding = COURSES.find((c) => c.id === id)
  if (coding) return { live: true, url: coding.url }
  const other = OTHER_COURSES.find((c) => c.id === id)
  if (other?.live) return { live: true, url: other.url }
  const cert = certifications.find((c) => c.id === id)
  if (cert?.status === 'available') return { live: true, url: cert.url }
  return { live: false }
}

// [{ task, id, title, live, url? }]
export const goToRows = () => GO_TO.map((row) => ({ ...row, ...stateOf(row.id) }))
