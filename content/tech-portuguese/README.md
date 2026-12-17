# Tech Portuguese ↔ Tech English

The glossary behind the Tech Portuguese course (`aws-coding-courses/src/courses/tech-portuguese/`). Brazilian Portuguese only. One source, three outputs.

| File | What it is | Edit it? |
|---|---|---|
| `terms/<group>.mjs` | The terms of one group (English, Portuguese, definition, registers, example, false friends) | ✓ yes |
| `glossary.source.mjs` | The groups, and the field list | when the shape changes |
| `sources.mjs` | Sources read on the day, with exact quotes, and the notes that cite them | ✓ yes |
| `validate.mjs` | Checks for the term files (`node validate.mjs terms/code.mjs` checks one group) | when the shape changes |
| `build.mjs` | Validates and writes the files below | when the shape changes |
| `glossary.json` | Clean data for any app or course (also copied into the course folder) | no, generated |
| `flashcards.json` | `{id, front, back, hint, tags, difficulty}`, two cards per term (`en-pt`, `pt-en`) | no, generated |
| `GLOSSARY.md` | The readable document | no, generated |
| `COURSE-OUTLINE.md` | Modules and lessons, with one line of promise per module | ✓ yes |

```bash
cd content/tech-portuguese && node build.mjs
```

Rules:

- **Sources.** A term counts as sourced only when its `note` points to a NOTES entry whose sources were read on the day, with an exact quote in `sources.mjs`. Every other term is marked "to verify" (_por verificar_) in every output, and the course presents it as common usage, never as a rule.
- **Nothing is "official".** AWS's Brazilian pages are often machine-translated (they say so). Git, VS Code and GitHub disagree with each other. Say what each one uses.
- **Brazil, not Portugal.** Git's European Portuguese translation is cited once, to show the difference. It never backs a term.
- **House style.** No em dashes and no semicolons in any text (`validate.mjs` checks).
- **Review.** A native Brazilian reviewer checks terms and tone before launch.
