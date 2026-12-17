// Tech Portuguese ↔ Tech English glossary: the single source of truth.
// Brazilian Portuguese only (pt-BR). build.mjs turns this into glossary.json
// (clean data), flashcards.json (the games' card shape) and GLOSSARY.md.
//
// Each group's terms live in terms/<group>.mjs. Entry fields:
//   id     slug, unique in the glossary (the same ids as Tech Spanish where the term is the same)
//   en     English term
//   pt     Portuguese term(s) a careful writer would use, alternatives joined by " · "
//   def    [English, Portuguese]: what it is, in plain words, one short sentence each
//   reg    [formal document, with the team, slang or null]
//   work   what people really say at work in Brazil (often the English word)
//   ex     [English example, Portuguese example], AWS-flavored and realistic
//   ff     false-friend warning, in Portuguese, when relevant
//   note   a key into NOTES (sources.mjs), or free text. Only a NOTES key with
//          sources read on the day makes a term "sourced". Everything else is
//          shown as "to verify" (por verificar).
//   lvl    1 beginner · 2 intermediate · 3 advanced (for flashcards)
// House style: no em dashes and no semicolons in any text (build.mjs checks).
import dev from './terms/dev.mjs';
import code from './terms/code.mjs';
import devops from './terms/devops.mjs';
import cloud from './terms/cloud.mjs';
import data from './terms/data.mjs';
import security from './terms/security.mjs';
import team from './terms/team.mjs';

export const GROUPS = [
  { id: 'dev', en: 'Development basics', pt: 'O básico do desenvolvimento' },
  { id: 'code', en: 'Code and languages', pt: 'Código e linguagens' },
  { id: 'devops', en: 'DevOps and CI/CD', pt: 'DevOps e CI/CD' },
  { id: 'cloud', en: 'Cloud and AWS', pt: 'Nuvem e AWS' },
  { id: 'data', en: 'Data', pt: 'Dados' },
  { id: 'security', en: 'Security', pt: 'Segurança' },
  { id: 'team', en: 'Teamwork and meetings', pt: 'Trabalho em equipe e reuniões' },
];

export const TERMS = { dev, code, devops, cloud, data, security, team };
