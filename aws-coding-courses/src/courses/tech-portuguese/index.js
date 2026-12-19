// Tech Portuguese ↔ Tech English: portuguese.levelupstudyhub.com (not live yet).
// The second bilingual course: the interface switches between Brazilian
// Portuguese and English (course.languages), and every text written with
// bothPt(en, pt) follows it. Terms come from glossary.json
// (content/tech-portuguese), never retyped here.
// House style: no em dashes and no semicolons in any text (modules.test.js checks).
import meta from './meta.json';
import { siblingsOf } from '../../shared/courseSites';
import { bothPt } from '../../engine/i18n';
import { pricingFaqPt } from '../../shared/pricingFaq';
import startHere from './tutorials/00-start-here';
import gitEveryday from './tutorials/01-git-everyday';

// Modules 1 to 8 ship one per pull request (content/tech-portuguese/COURSE-OUTLINE.md).
const tutorials = [startHere, gitEveryday];
// The sales copy counts the planned modules, so it reads right while they are written.
// The course is not live until all eight are in `tutorials` (docs/launch-tech-portuguese.md).
export const PLANNED_MODULES = 8;
const PAID = PLANNED_MODULES - 1;

const course = {
  ...meta,
  languages: ['pt', 'en'],
  defaultLanguage: 'pt',
  mark: 'ç',
  accent: '#2fbf71',
  eyebrow: bothPt('Course · Tech Portuguese ↔ Tech English', 'Curso · Tech Portuguese ↔ Tech English'),
  headline: bothPt('Talk tech in both languages, and sound like you belong.', 'Fale de tecnologia nos dois idiomas, e soe natural.'),
  lede: bothPt(
    'For Brazilians who work in English, and for people who learned tech in English and now work with Brazilian teams. Learn which word goes in a formal document, which one your team really says, and which one is slang: deploy, merge, bucket, plantão, LGTM and 200 more.',
    'Para brasileiros que trabalham em inglês e para quem aprendeu tecnologia em inglês e agora trabalha com times brasileiros. Aprenda qual palavra vai num documento formal, qual o seu time diz de verdade e qual é gíria: deploy, merge, bucket, plantão, LGTM e mais 200.',
  ),
  heroNote: bothPt(
    'Start here and Module 1 are free. Switch the interface between Portuguese and English at any time (top right).',
    '"Comece aqui" e o Módulo 1 são gratuitos. Troque a interface entre português e inglês quando quiser (no canto superior direito).',
  ),
  heroTerminal: `#deploys
ana   Já mergeou o PR do índice?
leo   Sim, com LGTM da Marta. Faço o
      deploy depois da daily.
ana   Show. Pro cliente: "Implantamos o
      índice secundário global na terça."
you   Got it: merged, deploying after
      stand-up. ✓`,
  outcomes: [
    bothPt('Pick the right word for the situation: **formal document**, **chat with the team** or **slang**', 'Escolher a palavra certa para cada situação: **documento formal**, **conversa com o time** ou **gíria**'),
    bothPt('Talk about Git, code reviews, pipelines and incidents in Portuguese and in English', 'Falar de Git, code review, pipelines e incidentes em português e em inglês'),
    bothPt('Describe an AWS architecture (Regions, VPCs, buckets, Lambda, DynamoDB) in both languages', 'Descrever uma arquitetura na AWS (Regiões, VPCs, buckets, Lambda, DynamoDB) nos dois idiomas'),
    bothPt('Avoid the false friends that confuse teams: *library*, *actually*, *eventually*', 'Evitar os falsos cognatos que confundem os times: *livraria*, *atualmente*, *eventualmente*'),
    bothPt('Tell Brazilian Portuguese from European Portuguese in docs and tools', 'Distinguir o português do Brasil do português de Portugal em documentações e ferramentas'),
    bothPt('Write the same change four ways: commit message, pull request, Slack message and client email', 'Contar a mesma mudança de quatro jeitos: mensagem de commit, pull request, mensagem no Slack e e-mail para o cliente'),
  ],
  labels: {
    'nav.tutorials': bothPt('Modules', 'Módulos'),
    'unit.name': bothPt('Module', 'Módulo'),
    'home.tutorials': bothPt('The modules', 'Os módulos'),
    'home.tutorialsLede': bothPt(
      'Each module starts from a real moment at work. Read a little, drill the words with flashcards, sort phrases by register, write a real message, then check yourself.',
      'Cada módulo parte de um momento real de trabalho. Leia um pouco, pratique as palavras com flashcards, classifique frases por registro, escreva uma mensagem de verdade e depois se teste.',
    ),
    'tut.finished': bothPt('🎉 Module finished', '🎉 Módulo concluído'),
    'app.unlocked': bothPt(() => 'Unlocked. Every module is open to you. Enjoy!', () => 'Desbloqueado. Todos os módulos estão abertos para você. Aproveite!'),
    'unlock.soon': bothPt('Purchases open very soon. The free modules are ready now.', 'As compras abrem em breve. Os módulos gratuitos já estão prontos.'),
    // count = every module, titles = the paid ones, so say which is which
    'unlock.allTutorials': bothPt(
      (count, titles) => `All ${count} modules: Module 1 is free, and unlocking opens the other ${PAID}: ${titles}`,
      (count, titles) => `Os ${count} módulos: o Módulo 1 é gratuito, e ao desbloquear você abre os outros ${PAID}: ${titles}`,
    ),
    'unlock.everyTask': bothPt('Every lesson, flashcard deck, register drill and writing task', 'Todas as lições, baralhos de flashcards, exercícios de registro e de escrita'),
    'unlock.project': bothPt('The final project: tell the same change in both languages, in the right register', 'O projeto final: contar a mesma mudança nos dois idiomas, no registro certo'),
  },
  pricingLede: bothPt(
    `All ${PLANNED_MODULES} modules plus Start here: 200+ terms with flashcards in both directions, register drills, writing tasks and the final project. Pay monthly or yearly and cancel anytime. Also included in Pro, with every other course and certification game.`,
    `Os ${PLANNED_MODULES} módulos e o "Comece aqui": mais de 200 termos com flashcards nas duas direções, exercícios de registro, de escrita e o projeto final. Pague por mês ou por ano e cancele quando quiser. Também está incluído no Pro, com todos os outros cursos e jogos de certificação.`,
  ),
  faq: [
    {
      q: bothPt('Who is this for?', 'Para quem é?'),
      a: bothPt(
        'Two kinds of people. Brazilians who work, or want to work, on English-speaking teams. And people who learned tech in English and now need to work in Portuguese with Brazilian clients or teams. You need everyday Portuguese or English already. This course teaches the tech vocabulary and when to use each form.',
        'Para dois tipos de pessoa. Brasileiros que trabalham, ou querem trabalhar, em times que falam inglês. E quem aprendeu tecnologia em inglês e agora precisa trabalhar em português com clientes ou times brasileiros. Você precisa já falar português ou inglês do dia a dia. O curso ensina o vocabulário técnico e quando usar cada forma.',
      ),
    },
    {
      q: bothPt('Brazil or Portugal?', 'Português do Brasil ou de Portugal?'),
      a: bothPt(
        'Brazil. Every term, example and writing task is Brazilian Portuguese. Start here shows how to spot European Portuguese in docs and tools (*ficheiro*, *utilizador*), so you don\'t copy it into a message for a Brazilian reader.',
        'Do Brasil. Todos os termos, exemplos e exercícios de escrita são em português do Brasil. O "Comece aqui" mostra como reconhecer o português de Portugal em documentações e ferramentas (*ficheiro*, *utilizador*), para você não copiá-lo numa mensagem para um leitor brasileiro.',
      ),
    },
    {
      q: bothPt('Are these the "official" translations?', 'Essas são as traduções "oficiais"?'),
      a: bothPt(
        'Often there is no single official translation. Git keeps *push* in English, VS Code says *Enviar por Push*, and GitHub says *enviar por push*. Where AWS\'s Brazilian documentation uses a term, we say so, and we note when AWS marks a page as machine-translated. Where usage is debated, we show the options and say which fits a formal document.',
        'Muitas vezes não existe uma única tradução oficial. O Git mantém *push* em inglês, o VS Code diz *Enviar por Push* e o GitHub diz *enviar por push*. Quando a documentação da AWS em português usa um termo, a gente avisa, e também avisa quando a AWS marca a página como tradução automática. Quando o uso é discutido, mostramos as opções e qual delas serve para um documento formal.',
      ),
    },
    {
      q: bothPt('Do I need to know how to code?', 'Preciso saber programar?'),
      a: bothPt(
        'It helps to work in or around tech (developer, IT, support, sales engineer, product), but you won\'t write code. You will write the messages people write at work: commit messages, pull requests, Slack updates and emails.',
        'Ajuda trabalhar com tecnologia ou perto dela (desenvolvimento, TI, suporte, pré-vendas, produto), mas você não vai programar. Você vai escrever as mensagens que se escrevem no trabalho: mensagens de commit, pull requests, avisos no Slack e e-mails.',
      ),
    },
    pricingFaqPt(),
    {
      q: bothPt('Is this an official AWS course?', 'É um curso oficial da AWS?'),
      a: bothPt(
        'No. Level Up Study Hub is an independent study site by Nico Tek Solutions. AWS is a trademark of Amazon.com, Inc.',
        'Não. O Level Up Study Hub é um site de estudo independente da Nico Tek Solutions. AWS é uma marca comercial da Amazon.com, Inc.',
      ),
    },
  ],
  afterCourse: bothPt(
    `**Next steps:**
- Use one new term from the course in your next daily or pull request.
- Study for an AWS certification with the [Cloud Practitioner study game](https://cloud.aws-study-flashcards-app.com): you now know the vocabulary in both languages.
- Keep the glossary handy: every term is in the flashcards of its module.`,
    `**Próximos passos:**
- Use um termo novo do curso na sua próxima daily ou pull request.
- Estude para uma certificação da AWS com o [jogo de estudo do Cloud Practitioner](https://cloud.aws-study-flashcards-app.com): agora você conhece o vocabulário nos dois idiomas.
- Deixe o glossário à mão: cada termo está nos flashcards do seu módulo.`,
  ),
  siblings: siblingsOf(meta.id),
  tutorials,
};

export default course;
