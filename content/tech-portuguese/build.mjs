// Builds the glossary outputs from glossary.source.mjs + sources.mjs.
//   node build.mjs          → writes glossary.json, flashcards.json, GLOSSARY.md
//   node build.mjs --check  → only validates (exit 1 on any problem)
// Why one source: the readable doc, the flashcards and the course must never
// drift apart, so all of them are generated from the same entries.
import { mkdirSync, writeFileSync } from 'node:fs';
import { GROUPS, TERMS } from './glossary.source.mjs';
import { SOURCES, NOTES } from './sources.mjs';

const LEVELS = { 1: 'beginner', 2: 'intermediate', 3: 'advanced' }; // the games' difficulty names
const COURSE_DIR = '../../aws-coding-courses/src/courses/tech-portuguese';

import { termProblems, noteProblems, sourced } from './validate.mjs';

// ---------- validate ----------
const problems = [];
const seen = new Set();
for (const g of GROUPS) {
  if (!Array.isArray(TERMS[g.id])) { problems.push(`${g.id}: no terms`); continue; }
  problems.push(...termProblems(TERMS[g.id], g.id, seen));
}
problems.push(...noteProblems());
if (problems.length) { console.error(problems.join('\n')); process.exit(1); }
const total = GROUPS.reduce((n, g) => n + TERMS[g.id].length, 0);
if (process.argv.includes('--check')) { console.log(`OK: ${total} terms`); process.exit(0); }

// ---------- glossary.json: the clean, reusable data ----------
const entries = GROUPS.flatMap((g) => TERMS[g.id].map((t) => {
  const note = t.note ? (NOTES[t.note] ? { ...NOTES[t.note], key: t.note } : { text: t.note, sources: [] }) : null;
  return {
    id: t.id,
    group: g.id,
    en: t.en,
    pt: t.pt,
    definition: { en: t.def[0], pt: t.def[1] },
    register: { formal: t.reg[0], casual: t.reg[1], slang: t.reg[2] },
    atWork: t.work,
    falseFriend: t.ff ?? null,
    example: { en: t.ex[0], pt: t.ex[1] },
    note: note && { text: note.text, sources: note.sources, verify: note.verify ?? null },
    verify: !sourced(t),
    difficulty: LEVELS[t.lvl],
  };
}));
mkdirSync(COURSE_DIR, { recursive: true });
const glossaryJson = JSON.stringify({ version: 1, language: 'pt-BR', groups: GROUPS, sources: SOURCES, terms: entries }, null, 2) + '\n';
writeFileSync('glossary.json', glossaryJson);
// The course site reads its own copy (Vite won't import files outside the app);
// courses.test.js fails if the copy and this file ever differ.
writeFileSync(`${COURSE_DIR}/glossary.json`, glossaryJson);

// ---------- flashcards.json: {id, front, back, hint, tags, difficulty} ----------
// Two cards per term, one per direction, so learners practice both ways.
const first = (s) => s.split(' · ')[0].trim();
const cards = entries.flatMap((e) => {
  const extra = [e.falseFriend && 'false-friend', e.verify && 'to-verify'].filter(Boolean);
  const warn = e.falseFriend ? ` ⚠ ${e.falseFriend}` : '';
  return [
    { id: `tp-${e.id}-en-pt`, front: e.en, back: `${e.pt}. No time: ${e.atWork}. Ex.: "${e.example.pt}"${warn}`, hint: e.example.en, tags: [e.group, 'en-pt', ...extra], difficulty: e.difficulty },
    { id: `tp-${e.id}-pt-en`, front: first(e.pt), back: `${e.en}. E.g. "${e.example.en}"`, hint: e.example.pt, tags: [e.group, 'pt-en', ...extra], difficulty: e.difficulty },
  ];
});
writeFileSync('flashcards.json', JSON.stringify({
  deck: { id: 'tech-portuguese', name: 'Tech Portuguese ↔ Tech English', description: 'Vocabulário técnico de desenvolvimento, DevOps e AWS em português do Brasil e em inglês.', source: 'content/tech-portuguese/glossary.source.mjs' },
  cards,
}, null, 2) + '\n');

// ---------- GLOSSARY.md: the readable document ----------
const cell = (s) => (s ?? '').replace(/\|/g, '\\|').replace(/\n/g, ' ');
const reg = (r) => [`**Formal:** ${r.formal}`, `**Time:** ${r.casual}`, r.slang && `**Gíria:** ${r.slang}`].filter(Boolean).join('<br>');
const short = (key) => SOURCES[key].title.split(' (')[0].split(': ')[0];
const notes = (e) => [
  e.falseFriend && `⚠️ ${e.falseFriend}`,
  e.note && `📚 ${e.note.text}${e.note.sources.length ? ' ' + e.note.sources.map((s) => `[${short(s)}](${SOURCES[s].url})`).join(', ') : ''}`,
  e.verify && '_(por verificar)_',
].filter(Boolean).join('<br>');

let md = `# Tech Portuguese ↔ Tech English: glossário

> ${total} termos em ${GROUPS.length} grupos · gerado por \`build.mjs\` a partir de \`glossary.source.mjs\` (não editar à mão) · português do Brasil

## Por que o português técnico mistura inglês

- **O vocabulário nasce em inglês.** As ferramentas, a documentação e as mensagens de erro chegam primeiro em inglês. Quando aparece uma tradução, o time já fala a palavra original há meses.
- **As traduções oficiais não batem entre si.** Para \`git push\`, a tradução do Git para o português do Brasil diz "fazer push", o VS Code diz "Enviar por Push" e o glossário do GitHub diz "efetuar push" (veja as Fontes).
- **O português adapta o que adota.** Os verbos ingleses ganham a terminação \`-ar\` (*commitar, mergear, deployar, debugar, printar*) e os substantivos ganham um gênero: *a* API, *a* VPC, *a* Lambda, *o* PR.
- **Resultado:** a mesma pessoa escreve "implantação" num documento para um cliente e diz "vou fazer o deploy depois da daily" na call com o time. Os dois estão certos no seu contexto.

## Quando usar cada forma

- **Documento formal, cliente, proposta, documentação pública:** o termo em português, com o inglês entre parênteses na primeira vez. Ex.: "Usamos um pipeline de integração contínua."
- **Conversa com o time, Slack, revisão de código:** o que o time fala, mesmo que seja inglês. Ex.: "Mergeia o PR que eu faço o deploy."
- **Gíria:** só entre colegas de confiança, nunca por escrito para um cliente. Ex.: "Deu ruim em prod, tá todo mundo apagando incêndio."

**Regra prática:** na dúvida, escreva em português e fale em inglês. E escolha uma forma (por exemplo, "implantação") e mantenha a mesma em todo o documento.

**Legenda:** ⚠️ falso amigo · 📚 nota e fonte · _(por verificar)_ = nenhuma fonte lida confirma ainda a forma em português. Um revisor nativo brasileiro deve conferir antes do lançamento.

`;

for (const g of GROUPS) {
  const rows = entries.filter((e) => e.group === g.id);
  md += `## ${g.pt} · ${g.en} (${rows.length})\n\n| English | Português | O que é | Registro | No time se diz | Exemplo | Notas |\n|---|---|---|---|---|---|---|\n`;
  for (const e of rows) {
    md += `| **${cell(e.en)}** | ${cell(e.pt)} | ${cell(e.definition.pt)} | ${cell(reg(e.register))} | ${cell(e.atWork)} | **EN** ${cell(e.example.en)}<br>**PT** ${cell(e.example.pt)} | ${cell(notes(e))} |\n`;
  }
  md += '\n';
}

const ff = entries.filter((e) => e.falseFriend);
md += `## Falsos amigos e armadilhas (${ff.length})\n\n${ff.map((e) => `- **${e.en}** → ${e.falseFriend}`).join('\n')}\n\n`;
md += `## Fontes (consultadas em ${Object.values(SOURCES)[0].checked})\n\nVárias páginas da AWS em português são traduzidas automaticamente (a própria página avisa): mostram que termo a AWS usa, não uma norma.\n\n${Object.values(SOURCES).map((s) => `- [${s.title}](${s.url}): "${s.quote}"`).join('\n')}\n\n`;
const open = [...new Set(entries.filter((e) => e.note?.verify).map((e) => e.note.verify))];
const unsourced = entries.filter((e) => e.verify).length;
md += `## Por verificar\n\n${unsourced} de ${total} termos ainda não têm uma fonte lida que confirme a forma em português. Até serem conferidos, o curso os apresenta como uso comum, nunca como regra oficial. Perguntas abertas:\n\n${open.map((p) => `- ${p}`).join('\n')}\n`;
writeFileSync('GLOSSARY.md', md);

console.log(`Wrote glossary.json (${entries.length} terms, ${unsourced} to verify), flashcards.json (${cards.length} cards), GLOSSARY.md`);
