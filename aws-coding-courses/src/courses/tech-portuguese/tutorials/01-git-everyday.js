// Module 1: Git e o dia a dia do desenvolvimento (free).
// Lessons: from commit to pull request, bugs, fixes and rollbacks, releases and
// the backlog. Translations come from the glossary (termTable, notes, traps,
// cardsFor). Every outside fact cites its page in the step's `sources` (Module
// 1's pages read 2026-12-19, listed in content/tech-portuguese/sources.mjs).
// House style: no em dashes and no semicolons in any text below.
import { bothPt, join } from '../../../engine/i18n';
import { termTable, traps, notes, cardsFor, sourcesFor, termSources, uniqueSources } from '../glossary';

const GIT = ['commit', 'branch', 'merge', 'push', 'pull', 'pull-request', 'fork', 'clone', 'repository'];
const BUGS = ['bug', 'debug', 'fix', 'patch', 'revert', 'rollback', 'edge-case'];
const WORK = ['release', 'backlog', 'sprint', 'feature', 'requirement', 'roadmap', 'mvp', 'tech-debt', 'workaround'];

// English words that give away an answer written in English when Portuguese was asked for
const ENGLISH_WORDS = ['the', 'this', 'and', 'with', 'we', 'it', "it's", 'when', 'once', 'how', 'for', 'without', 'users'];
// Portuguese words that give away an answer written in Portuguese when English was asked for
const PORTUGUESE_WORDS = ['os', 'um', 'uma', 'que', 'para', 'com', 'sem', 'nome', 'nao', 'teste', 'testes'];

export default {
  slug: 'git-everyday',
  number: 1,
  free: true,
  title: bothPt('Git and everyday development', 'Git e o dia a dia do desenvolvimento'),
  situation: bothPt(
    'It\'s your first week on a team that builds a study app on AWS. Half the team is in Belo Horizonte and writes in Portuguese. The other half is in Toronto and writes in English. This morning you fix a bug in the export Lambda, and the Brazilian reviewers want the pull request description in Portuguese. This afternoon a deploy goes wrong, the team rolls it back, and someone has to tell the English-speaking channel what happened. That someone is you.',
    'É a sua primeira semana num time que constrói um app de estudos na AWS. Metade do time está em Belo Horizonte e escreve em português. A outra metade está em Toronto e escreve em inglês. De manhã você corrige um bug na Lambda de exportação, e quem revisa no Brasil quer a descrição do pull request em português. À tarde um deploy dá errado, o time faz rollback e alguém precisa contar ao canal em inglês o que aconteceu. Esse alguém é você.',
  ),
  overview: bothPt(
    'Git and the daily work of a dev team are where tech Portuguese borrows the most English: commit, push, merge, PR, deploy, rollback. In this module you learn each word in three registers (formal document, with the team, slang), what Git, VS Code and GitHub call it in Brazilian Portuguese, and the traps that trip up both sides, like *puxar*. Then you put it to work: a commit message in English, a Portuguese PR description from an English one, and an English Slack update about a bug and its rollback.',
    'É no Git e no trabalho diário de um time de desenvolvimento que o português técnico mais pega emprestado do inglês: commit, push, merge, PR, deploy, rollback. Neste módulo você aprende cada palavra em três registros (documento formal, com o time, gíria), como o Git, o VS Code e o GitHub chamam cada uma em português do Brasil, e as armadilhas que pegam os dois lados, como *puxar*. Depois você coloca tudo em prática: uma mensagem de commit em inglês, a descrição de um PR em português a partir de uma em inglês, e um aviso no Slack, em inglês, sobre um bug e o rollback.',
  ),
  level: bothPt('Beginner', 'Iniciante'),
  hours: 1,
  skills: ['commit', 'pull request', 'merge', 'rollback', 'release', 'backlog'],
  steps: [
    // ---------- Lesson 1: from commit to pull request ----------
    {
      id: 'commit-to-pr',
      kind: 'read',
      title: bothPt('From commit to pull request', 'Do commit ao pull request'),
      minutes: 6,
      body: join(
        bothPt(
          '**Why first.** Your work on shared code only counts once the team can see it, review it and merge it. On a bilingual team you hear every step of that journey twice: the English word, and a Portuguese one that changes with the tool and with who is talking.',
          '**Primeiro, o porquê.** O seu trabalho num código compartilhado só conta quando o time consegue ver, revisar e fazer o merge dele. Num time bilíngue você ouve cada passo desse caminho duas vezes: a palavra em inglês e uma em português que muda conforme a ferramenta e conforme quem está falando.',
        ),
        bothPt(
          '**The words, in plain terms:**\n\n- A **repository** (*repositório*, "o repo") is the project folder plus its whole history. You **clone** it (*clonar*) to get your own copy on your computer.\n- A **branch** is a separate line of work. Think of a draft copy of a shared document: you scribble on it without touching the final version.\n- A **commit** is one saved snapshot of your changes, with a message that says what changed and why.\n- **Push** sends your commits to the remote repository, the shared copy on GitHub, for example. **Pull** brings the remote\'s new commits into your copy.\n- A **pull request**, or PR, asks the team to review your branch and **merge** it into `main`, the shared branch everyone ships from.\n- A **fork** is your own copy, on GitHub, of someone else\'s repository, so you can propose changes to a project you can\'t write to.',
          '**As palavras, sem complicação:**\n\n- Um **repositório** (*repository*, "o repo") é a pasta do projeto com todo o histórico. Você **clona** o repositório (*clone*) para ter uma cópia no seu computador.\n- Uma **branch** é uma linha de trabalho separada. Pense no rascunho de um documento compartilhado: você rabisca à vontade sem mexer na versão final.\n- Um **commit** é um registro das suas alterações, com uma mensagem que diz o que mudou e por quê.\n- **Push** envia os seus commits para o repositório remoto, a cópia compartilhada no GitHub, por exemplo. **Pull** traz para a sua cópia os commits novos do remoto.\n- Um **pull request**, ou PR, pede que o time revise a sua branch e faça o **merge** dela na `main`, a branch compartilhada de onde tudo sai.\n- Um **fork** é a sua cópia, no GitHub, do repositório de outra pessoa, para propor mudanças num projeto em que você não pode escrever.',
        ),
        bothPt(
          '**Which Portuguese word?** It depends on the tool. Git\'s own Brazilian translation keeps the English terms on purpose: its glossary lists *commit / fazer commit*, *merge / fazer merge*, *push (fazer push)*, *pull (fazer pull)* and *o branch*, in the masculine. VS Code\'s Brazilian menus say *Commit*, *Enviar por Push*, *Efetuar Pull*, *Mesclar...* and *Criar Ramificação...*, yet the same menus also offer *Desfazer Última Confirmação* (undo last commit). GitHub\'s Brazilian glossary heads its entries *efetuar push*, *efetuar pull* and *bifurcação* (fork), then explains the fork entry with "Um fork é...". It uses *solicitação de pull* and *pull request* side by side. With the team, most people say *fazer commit* or *commitar*, *dar push*, *fazer o merge* or *mergear*, and *o PR*.',
          '**Qual palavra em português?** Depende da ferramenta. A tradução brasileira do próprio Git mantém os termos em inglês de propósito: o glossário dela registra *commit / fazer commit*, *merge / fazer merge*, *push (fazer push)*, *pull (fazer pull)* e *o branch*, no masculino. Os menus do VS Code em português do Brasil dizem *Commit*, *Enviar por Push*, *Efetuar Pull*, *Mesclar...* e *Criar Ramificação...*, mas os mesmos menus também oferecem *Desfazer Última Confirmação* (desfazer o último commit). O glossário do GitHub em português abre os verbetes com *efetuar push*, *efetuar pull* e *bifurcação* (fork), e explica o verbete do fork com "Um fork é...". Ele usa *solicitação de pull* e *pull request* lado a lado. Com o time, quase todo mundo diz *fazer commit* ou *commitar*, *dar push*, *fazer o merge* ou *mergear*, e *o PR*.',
        ),
        bothPt(
          '**The puxar trap.** *Puxar* sounds like *push* but means the opposite. The Michaelis dictionary defines it as "atrair a si com força": to draw something toward you. So when a Brazilian teammate says *puxa a main*, they mean **pull** main, not push to it. Think of a Brazilian door: *PUXE* means pull, *EMPURRE* means push. And none of the three tools above translates push as *empurrar*.',
          '**A armadilha do puxar.** *Puxar* parece *push*, mas quer dizer o contrário. O dicionário Michaelis define como "atrair a si com força". Então, quando um colega brasileiro diz *puxa a main*, ele quer dizer **pull** da main, e não push. Pense numa porta: *PUXE* é pull, *EMPURRE* é push. E nenhuma das três ferramentas acima traduz push como *empurrar*.',
        ),
        termTable(GIT),
        notes(GIT),
        traps(GIT),
        bothPt(
          '**In short:** commit saves, push sends, pull brings changes down, a PR asks for review, merge joins the branch to `main`. In Portuguese, Git keeps the English words, VS Code and GitHub translate some of them, and *puxar* is pull.',
          '**Resumindo:** o commit registra, o push envia, o pull traz as alterações, o PR pede revisão e o merge junta a branch à `main`. Em português, o Git mantém as palavras em inglês, o VS Code e o GitHub traduzem algumas, e *puxar* é pull.',
        ),
      ),
      sources: uniqueSources(sourcesFor('git-ptbr-po', 'vscode-git-ptbr', 'github-glossary-pt', 'michaelis-puxar'), termSources(GIT)),
    },
    {
      id: 'cards-git',
      kind: 'cards',
      title: bothPt('Flashcards: Git, from commit to PR', 'Flashcards: Git, do commit ao PR'),
      minutes: 7,
      body: bothPt(
        'Each term in both directions. Say the formal form and the team form out loud before you flip.',
        'Cada termo nas duas direções. Diga em voz alta a forma formal e a forma do time antes de virar o cartão.',
      ),
      cards: cardsFor(GIT),
    },
    {
      id: 'commit-message-en',
      kind: 'rewrite',
      title: bothPt('Write it: a commit message in English', 'Escreva: uma mensagem de commit em inglês'),
      minutes: 4,
      body: bothPt(
        'Your notes for the commit are in Portuguese, but this repository\'s history is in English. The usual convention: a short subject line in the imperative ("Fix...", "Add...", not "Fixed..."), a blank line, then one line that says what changed and why. Git\'s own guide for contributors asks for the imperative mood, "as if you are giving orders to the codebase".',
        'As suas anotações para o commit estão em português, mas o histórico deste repositório é em inglês. A convenção de costume: uma primeira linha curta no imperativo ("Fix...", "Add...", e não "Fixed..."), uma linha em branco e uma linha que diz o que mudou e por quê. O guia do próprio Git para quem contribui pede o modo imperativo, como se você desse ordens ao código.',
      ),
      target: 'en',
      source: `Corrige a exportação de CSV para usuários sem nome

Trata o nome vazio como "(sem nome)" e adiciona um teste para esse caso.`,
      task: bothPt(
        'Write this commit message in English: an imperative subject line, a blank line, and one body line that says how an empty name is handled and that you added a test.',
        'Escreva esta mensagem de commit em inglês: uma primeira linha no imperativo, uma linha em branco e uma linha de corpo que diga como o nome vazio é tratado e que você adicionou um teste.',
      ),
      minWords: 8,
      mustUse: [
        { any: ['fix', 'handle', 'correct', 'repair', 'prevent', 'avoid', 'treat', 'guard'], label: 'fix / handle' },
        { any: ['export*', 'csv'], label: 'export / CSV' },
        { any: ['empty', 'missing', 'blank', 'no name', 'no display name', 'without a name', 'without names', 'without name', 'without a display name', 'nameless', 'unnamed'], label: 'empty name' },
        { any: ['test*'], label: 'test' },
      ],
      avoid: [
        {
          any: PORTUGUESE_WORDS,
          why: bothPt(
            'Write the commit message in English: the repository\'s history is in English.',
            'Escreva a mensagem de commit em inglês: o histórico do repositório é em inglês.',
          ),
        },
        {
          any: ['fixed', 'fixes', 'fixing', 'handled', 'handles', 'handling', 'added', 'adds', 'adding', 'corrected', 'corrects', 'correcting', 'treated', 'treats', 'treating'],
          why: bothPt(
            'Commit messages use the imperative: "Fix...", "Handle...", "Add...", as if finishing the sentence "This commit will...".',
            'Mensagens de commit vão no imperativo: "Fix...", "Handle...", "Add...", como se completassem a frase "This commit will...".',
          ),
        },
      ],
      model: `Fix CSV export for users without a name

Write an empty name as "(no name)" and add a test for this case.`,
      sources: sourcesFor('git-submitting-patches'),
    },
    {
      id: 'pr-description-pt',
      kind: 'rewrite',
      title: bothPt('Write it: a PR description in Portuguese', 'Escreva: a descrição de um PR em português'),
      minutes: 8,
      body: bothPt(
        'The Belo Horizonte half of the team reviews PRs in Portuguese. A PR description stays in the repository\'s history, so write it like a short document: clear and professional, but it\'s fine to keep the words the team really uses (PR, branch, merge, deploy).',
        'A metade do time em Belo Horizonte revisa os PRs em português. A descrição de um PR fica no histórico do repositório, então escreva como um documento curto: claro e profissional, mas pode manter as palavras que o time usa de verdade (PR, branch, merge, deploy).',
      ),
      target: 'pt',
      source: `Fix CSV export for users without a name

This PR fixes a bug: the export Lambda crashed when a user had no display name, so the weekly report came out empty.

Changes:
- Handle the edge case: an empty name is written as "(no name)".
- Add a test for it.

How to test: pull this branch, run npm test and deploy to staging.

Once it's approved, I'll merge it into main. It ships in Friday's release.`,
      task: bothPt(
        'Write this PR description in Portuguese. Keep the same parts: title, the bug it fixes, the changes, how to test it, and what happens after approval (merge and release). Mention the edge case and the branch.',
        'Escreva esta descrição de PR em português. Mantenha as mesmas partes: título, o bug que ele corrige, as mudanças, como testar e o que acontece depois da aprovação (merge e versão). Mencione o caso extremo e a branch.',
      ),
      minWords: 40,
      mustUse: [
        { any: ['PR', 'PRs', 'pull request*', 'solicitacao de pull', 'solicitacao de alteracao', 'este pull', 'esta solicitacao'], label: 'PR / pull request' },
        { any: ['bug*', 'erro*', 'falha*', 'problema*', 'defeito*'], label: 'bug / erro / falha' },
        { any: ['corrig*', 'corrij*', 'correcao', 'conserta*', 'resolv*', 'arruma*', 'fix', 'o fix', 'hotfix'], label: 'corrige' },
        { any: ['caso extremo', 'casos extremos', 'caso limite', 'casos limite', 'caso de borda', 'casos de borda', 'situacao extrema', 'cenario extremo', 'edge case*'], label: 'caso extremo / edge case' },
        { any: ['branch*', 'ramificac*', 'ramo'], label: 'branch' },
        { any: ['test*'], label: 'testar / teste' },
        { any: ['implant*', 'deploy*'], label: 'implantar / deploy' },
        { any: ['merge*', 'mergea*', 'mergi*', 'mescl*', 'incorpor*'], label: 'merge / mesclar' },
        { any: ['versao', 'versoes', 'release*', 'lancamento*'], label: 'versão / release' },
      ],
      avoid: [
        {
          any: ENGLISH_WORDS,
          why: bothPt(
            'Write it in Portuguese: the Belo Horizonte reviewers read it in Portuguese.',
            'Escreva em português: quem revisa em Belo Horizonte lê em português.',
          ),
        },
        {
          any: ['puxe', 'puxa', 'puxar', 'puxem'],
          why: bothPt(
            '*Puxar a branch* is slang for pull. In a written PR, write *faça pull desta branch* or *baixe esta branch*.',
            '*Puxar a branch* é gíria para pull. Num PR escrito, escreva *faça pull desta branch* ou *baixe esta branch*.',
          ),
        },
        {
          any: ['fixa', 'fixamos', 'fixei', 'fixou', 'fixando', 'fixar'],
          why: bothPt(
            '*Fixar* for "fix" is a half-English verb, and in a written PR it reads as careless. Write *corrige* or *conserta*.',
            '*Fixar* no sentido de "fix" é um verbo meio inglês, e num PR escrito soa descuidado. Escreva *corrige* ou *conserta*.',
          ),
        },
        {
          any: ['empurr*'],
          why: bothPt(
            '*Empurrar* is a word-for-word push that none of the tools uses. Write *fazer push* or *enviar*.',
            '*Empurrar* é um push palavra por palavra que nenhuma das ferramentas usa. Escreva *fazer push* ou *enviar*.',
          ),
        },
      ],
      model: `Corrige a exportação de CSV para usuários sem nome

Este PR corrige um bug: a Lambda de exportação falhava quando um usuário não tinha nome de exibição, e o relatório semanal saía vazio.

Mudanças:
- Trata o caso extremo: um nome vazio é gravado como "(sem nome)".
- Adiciona um teste para esse caso.

Como testar: faça pull desta branch, rode npm test e faça o deploy em homologação.

Depois da aprovação, faço o merge na main. Entra na versão de sexta-feira.`,
      sources: sourcesFor('git-ptbr-po', 'vscode-git-ptbr', 'github-glossary-pt'),
    },

    // ---------- Lesson 2: bugs, fixes and rollbacks ----------
    {
      id: 'bugs-and-rollbacks',
      kind: 'read',
      title: bothPt('Bugs, fixes and rollbacks', 'Bugs, correções e rollbacks'),
      minutes: 6,
      body: join(
        bothPt(
          '**Why first.** Something broke in production. The team needs three answers fast: what broke, how you stopped the damage, and how it will really be fixed. Mix up *revert* and *rollback*, or call a workaround a fix, and people make the wrong call.',
          '**Primeiro, o porquê.** Algo quebrou em produção. O time precisa de três respostas rápidas: o que quebrou, como você conteve o estrago e como vai ser corrigido de verdade. Se você confundir *revert* com *rollback*, ou chamar uma solução provisória de correção, as pessoas vão decidir errado.',
        ),
        bothPt(
          '- A **bug** is a defect: the code does something it shouldn\'t. The Michaelis dictionary lists *bug* as a masculine noun, *o bug*: "falha ou erro no código de um programa". In a formal document, *erro* or *falha* say the same thing. With the team: *deu bug*. As slang: *tá bugado*.\n- To **debug** is to hunt down the cause: logs, a breakpoint (a line where the code pauses so you can look inside), a test that reproduces it. Formal: *depurar*. Michaelis lists *debugar* and points to *depurar*.\n- A **fix** (*correção*) solves the cause. A **hotfix** is an urgent fix that goes to production outside the normal release cycle. Formal: *correção urgente*.\n- A **patch** is a small change on top of an existing version, often for security. With the team: *aplicar o patch*.\n- To **revert** is a Git action: a new commit that undoes an earlier one. The mistake stays in the history next to its undo, like a correction printed in the next day\'s newspaper. Git\'s Brazilian glossary lists *revert (fazer revert)*. On GitHub, reverting a pull request opens a new pull request with a commit that undoes the merge.\n- A **rollback** puts the previous version back in front of users. AWS\'s Brazilian CodeDeploy page (machine-translated) calls it *reversão* and says deployments can be reverted automatically or manually. Each CodeDeploy rollback is technically a new deployment. With a Lambda function, AWS\'s Brazilian page (machine-translated too) calls an alias "um ponteiro para uma versão da função" and says you can update it to use a new version. Pointing it back at the previous version is a rollback with no new deployment. With the team: *fazer rollback*.\n- An **edge case** is an unusual input at the edges: an empty file, a user with no name, a date on February 29. Formal: *caso extremo* or *caso limite*.',
          '- Um **bug** é um defeito: o código faz algo que não deveria. O dicionário Michaelis registra *bug* como substantivo masculino, *o bug*: "falha ou erro no código de um programa". Num documento formal, *erro* ou *falha* dizem o mesmo. Com o time: *deu bug*. Na gíria: *tá bugado*.\n- **Depurar** (*debug*) é caçar a causa: logs, um breakpoint (uma linha onde o código para, para você olhar por dentro), um teste que reproduz o problema. Com o time: *debugar*. O Michaelis registra *debugar* e remete a *depurar*.\n- Uma **correção** (*fix*) resolve a causa. Um **hotfix** é uma correção urgente que vai para produção fora do ciclo normal de versões. Formal: *correção urgente*.\n- Um **patch** é uma mudança pequena em cima de uma versão existente, muitas vezes de segurança. Com o time: *aplicar o patch*.\n- **Reverter** (*revert*) é uma ação do Git: um commit novo que desfaz um anterior. O erro fica no histórico ao lado do commit que o desfaz, como a errata publicada no jornal do dia seguinte. O glossário brasileiro do Git registra *revert (fazer revert)*. No GitHub, reverter um pull request abre um pull request novo, com um commit que desfaz o merge.\n- Um **rollback** coloca a versão anterior de volta na frente dos usuários. A página do CodeDeploy da AWS em português (traduzida automaticamente) chama isso de *reversão* e diz que as implantações podem ser revertidas automática ou manualmente. No CodeDeploy, cada rollback é, tecnicamente, uma implantação nova. Com uma função do Lambda, a página da AWS em português (também traduzida automaticamente) chama o alias de "um ponteiro para uma versão da função" e diz que dá para atualizá-lo para usar uma versão nova. Apontar o alias de novo para a versão anterior é um rollback sem implantação nova. Com o time: *fazer rollback*.\n- Um **caso extremo** (*edge case*) é uma entrada fora do comum, nas bordas: um arquivo vazio, um usuário sem nome, uma data em 29 de fevereiro. Também se diz *caso limite*. Com o time: *edge case*.',
        ),
        bothPt(
          'The usual story: bug, rollback, debugging, then a fix with a test for the edge case.',
          'A história de costume: bug, rollback, depuração e, no fim, uma correção com um teste para o caso extremo.',
        ),
        termTable(BUGS),
        notes(BUGS),
        traps(BUGS),
        bothPt(
          '**In short:** a rollback stops the damage, a fix solves the cause, a revert undoes a commit, and a patch is a small change on top of a version. Say which one you did.',
          '**Resumindo:** o rollback contém o estrago, a correção resolve a causa, o revert desfaz um commit e o patch é uma mudança pequena em cima de uma versão. Diga qual deles você fez.',
        ),
      ),
      sources: uniqueSources(
        sourcesFor('michaelis-bug', 'michaelis-debugar', 'git-ptbr-po', 'github-glossary-pt', 'aws-codedeploy-rollback', 'aws-lambda-aliases'),
        termSources(BUGS),
      ),
    },
    {
      id: 'cards-bugs',
      kind: 'cards',
      title: bothPt('Flashcards: bugs, fixes and rollbacks', 'Flashcards: bugs, correções e rollbacks'),
      minutes: 6,
      body: bothPt(
        'Pay attention to the formal form: it\'s the one that goes in an incident report or a client email.',
        'Preste atenção na forma formal: é a que vai num relatório de incidente ou num e-mail para o cliente.',
      ),
      cards: cardsFor(BUGS),
    },
    {
      id: 'bug-update-en',
      kind: 'rewrite',
      title: bothPt('Write it: a Slack update about a rollback', 'Escreva: um aviso no Slack sobre um rollback'),
      minutes: 8,
      body: bothPt(
        'Your notes from the afternoon are in Portuguese. The #releases channel is in English, and Toronto is waiting for news.',
        'As suas anotações da tarde estão em português. O canal #releases é em inglês, e Toronto está esperando notícias.',
      ),
      target: 'en',
      source: `Anotações do incidente (para avisar no #releases):
- 15h10: implantamos a versão 4.1 da API de login.
- 15h25: os erros 500 disparam. Um bug: o login falha para e-mails com letra maiúscula (um caso extremo que os testes não cobriam).
- 15h32: fizemos rollback para a 4.0 (o alias da Lambda voltou a apontar para a versão anterior). Os erros zeraram.
- Agora: o Rafael está debugando. A correção vai num PR novo, com um teste para esse caso.
- Enquanto isso: nada de merge na main até sair a correção.`,
      task: bothPt(
        'Write the update for the team channel in English, in a team register: what was deployed, what broke and why (it was an edge case), what you did (the rollback), who is debugging it, and what comes next (the fix in a new PR, no merges to main until then). Short sentences are fine.',
        'Escreva o aviso para o canal do time em inglês, no registro do time: o que foi implantado, o que quebrou e por quê (era um caso extremo), o que vocês fizeram (o rollback), quem está debugando e o que vem depois (a correção num PR novo, nada de merge na main até lá). Pode usar frases curtas.',
      ),
      minWords: 40,
      mustUse: [
        { any: ['deploy*', 'released', 'shipped', 'pushed', 'put out', 'rolled out', 'went out', 'went live', 'went to prod*'], label: 'deployed' },
        { any: ['bug*', 'issue*', 'defect*', 'error*', 'broke*', 'break*'], label: 'bug' },
        { any: ['edge case*', 'corner case*'], label: 'edge case' },
        { any: ['rolled back', 'rolling back', 'roll back', 'rollback*'], label: 'rolled back' },
        { any: ['debug*', 'investigat*', 'troubleshoot*', 'looking into', 'digging into', 'working on', 'root cause'], label: 'debugging' },
        { any: ['fix*', 'hotfix*', 'patch*'], label: 'fix' },
        { any: ['PR', 'PRs', 'pull request*'], label: 'PR' },
        { any: ['merge*', 'merging'], label: 'merge' },
      ],
      avoid: [
        {
          any: ['os', 'um', 'uma', 'que', 'para', 'nada', 'fizemos', 'agora', 'erros'],
          why: bothPt(
            'Write the update in English: the #releases channel reads English.',
            'Escreva o aviso em inglês: o canal #releases é lido em inglês.',
          ),
        },
        {
          any: ['realiz* the deploy*', 'realiz* a deploy*', 'realiz* the release', 'realiz* the rollback', 'realis* the deploy*', 'realis* a deploy*'],
          why: bothPt(
            'In English, *realize* means to notice ("we realized errors were spiking"). For *realizamos o deploy*, write "we deployed". The Michaelis dictionary gives *realizar* first as making something real and putting it into practice, and marks the "notice" sense as an anglicism.',
            'Em inglês, *realize* quer dizer perceber ("we realized errors were spiking"). Para *realizamos o deploy*, escreva "we deployed". O dicionário Michaelis dá *realizar* primeiro como tornar real e pôr em prática, e marca o sentido de perceber como anglicismo.',
          ),
        },
        {
          any: ['rollbacked', 'rollbacking', 'made rollback', 'made a rollback', 'did rollback', 'did a rollback'],
          why: bothPt(
            'The verb is two words: "we rolled back", "we\'re rolling back". *Rollback* in one word is the noun ("the rollback worked"), and *fizemos rollback* is not "we made rollback".',
            'O verbo são duas palavras: "we rolled back", "we\'re rolling back". *Rollback* numa palavra só é o substantivo ("the rollback worked"), e *fizemos rollback* não é "we made rollback".',
          ),
        },
      ],
      model: `Heads up, team: login API issue, now under control.

At 15:10 we deployed v4.1 of the login API. At 15:25, 500 errors spiked: a bug made sign-in fail for emails with capital letters, an edge case our tests didn't cover.

At 15:32 we rolled back to v4.0 (the Lambda alias points to the previous version again) and errors dropped to zero.

Rafael is debugging it now. The fix goes in a new PR with a test for that case. Until it lands, please don't merge to main.`,
      sources: sourcesFor('michaelis-realizar'),
    },

    // ---------- Lesson 3: releases and the backlog ----------
    {
      id: 'releases-and-backlog',
      kind: 'read',
      title: bothPt('Releases and the backlog', 'Versões e o backlog'),
      minutes: 7,
      body: join(
        bothPt(
          '**Why first.** Half of every daily stand-up answers two questions: what is going out, and what is waiting. Those answers decide what the client hears, so you need the formal word as much as the team word.',
          '**Primeiro, o porquê.** Metade de toda daily responde a duas perguntas: o que vai sair e o que está esperando. Essas respostas decidem o que o cliente vai ouvir, então você precisa da palavra formal tanto quanto da palavra do time.',
        ),
        bothPt(
          '**Shipping.** To deploy is to put a build into an environment, such as staging or production. A **release** (*versão*, *lançamento*) is a version you decide to publish. You can deploy ten times a day and release once a week. GitHub\'s Brazilian glossary translates release as *versão*. With the team, *a release* is common.',
          '**Colocar no ar.** Fazer o deploy é colocar um build num ambiente, como homologação ou produção. Uma **versão** ou **lançamento** (*release*) é o que você decide publicar. Dá para fazer dez deploys por dia e lançar uma versão por semana. O glossário do GitHub em português traduz release como *versão*. Com o time, *a release* é comum.',
        ),
        bothPt(
          '**Planning.**\n\n- The **backlog** is the ordered list of everything waiting. A **sprint** is a short, fixed period in which the team takes on part of it. The Brazilian translation of the Scrum Guide (2020) keeps *Sprint*, *Product Backlog* and *Sprint Backlog* in English, treats the word as feminine (*a Sprint*), and describes Sprints as fixed-length events of one month or less.\n- A **feature** (*funcionalidade*) is something the product can do. A **requirement** (*requisito*) is a condition it must meet.\n- The **roadmap** is the plan for the coming months. An **MVP** (*produto mínimo viável*) is the smallest version real users can try.',
          '**Planejamento.**\n\n- O **backlog** é a lista ordenada de tudo o que está esperando. Uma **sprint** é um período curto e fixo em que o time pega uma parte dele. A tradução brasileira do Guia do Scrum (2020) mantém *Sprint*, *Product Backlog* e *Sprint Backlog* em inglês, trata a palavra no feminino (*a Sprint*) e descreve as Sprints como eventos de duração fixa de um mês ou menos.\n- Uma **funcionalidade** (*feature*) é algo que o produto sabe fazer. Um **requisito** (*requirement*) é uma condição que ele precisa cumprir.\n- O **roadmap** é o plano dos próximos meses. Um **MVP** (*produto mínimo viável*) é a menor versão que usuários reais conseguem testar.',
        ),
        bothPt(
          '**Requisito, not requerimento.** The Michaelis dictionary defines *requisito* as an essential condition, and *requerimento* as a written request to a public authority. A *requerimento* is what you file at city hall, not what a system must do.',
          '**Requisito, não requerimento.** O dicionário Michaelis define *requisito* como uma condição ou exigência imprescindível, e *requerimento* como um pedido por escrito a uma autoridade pública. *Requerimento* é o que você protocola na prefeitura, e não o que um sistema precisa fazer.',
        ),
        bothPt(
          '**Debt and shortcuts.**\n\n- **Technical debt** (*dívida técnica*) works like a loan: a shortcut saves time today, and every later change pays interest until you pay it back.\n- A **workaround** (*solução provisória*) avoids a problem without fixing it, like a detour while the road is being repaired. With the team you will hear *gambiarra*. The Michaelis dictionary has no software meaning for *gambiarra*: it lists an extension cord with a lamp at the end, a row of stage lights in a theater, and, as slang, botched electrical work. Teams stretched it to any improvised fix. It sounds belittling, so never use it with a client.',
          '**Dívidas e atalhos.**\n\n- A **dívida técnica** (*technical debt*) funciona como um empréstimo: um atalho economiza tempo hoje, e cada mudança depois paga juros até você quitar.\n- Uma **solução provisória** (*workaround*) contorna um problema sem resolver, como um desvio enquanto consertam a estrada. Com o time você vai ouvir *gambiarra*. O dicionário Michaelis não registra um sentido de software para *gambiarra*: dá uma extensão elétrica com uma lâmpada na ponta, um conjunto de refletores de teatro e, na gíria, um serviço elétrico malfeito. Os times esticaram o sentido para qualquer solução improvisada. Soa depreciativo, então nunca use com um cliente.',
        ),
        termTable(WORK),
        notes(WORK),
        traps(WORK),
        bothPt(
          '**In short:** you deploy often and release on purpose, the backlog waits and the sprint picks from it, a requirement is a *requisito*, and a *gambiarra* never goes in a client email.',
          '**Resumindo:** o deploy é frequente e a versão é uma decisão, o backlog espera e a sprint escolhe uma parte, requirement é *requisito*, e *gambiarra* nunca vai num e-mail para o cliente.',
        ),
      ),
      sources: uniqueSources(
        sourcesFor('github-glossary-pt', 'scrum-guide-ptbr', 'michaelis-requisito', 'michaelis-requerimento', 'michaelis-gambiarra'),
        termSources(WORK),
      ),
    },
    {
      id: 'cards-releases',
      kind: 'cards',
      title: bothPt('Flashcards: releases and the backlog', 'Flashcards: versões e o backlog'),
      minutes: 8,
      body: bothPt(
        'A bigger deck. Many of these stay in English with the team (backlog, sprint, roadmap), so the formal Portuguese form is the one to learn.',
        'Um baralho maior. Muitas destas palavras ficam em inglês com o time (backlog, sprint, roadmap), então a forma que vale aprender é a formal em português.',
      ),
      cards: cardsFor(WORK),
    },

    // ---------- Register ----------
    {
      id: 'register-everyday',
      kind: 'register',
      title: bothPt('Formal, team or slang?', 'Formal, time ou gíria?'),
      minutes: 6,
      body: bothPt(
        'Phrases from real Slack messages, client emails, docs and meetings, in both languages. Decide where each one fits best.',
        'Frases de mensagens no Slack, e-mails para clientes, documentos e reuniões, nos dois idiomas. Decida onde cada uma se encaixa melhor.',
      ),
      items: [
        {
          text: 'A versão 2.4 inclui a correção do erro de login e será implantada na quinta-feira.',
          context: bothPt('Release notes for a client', 'Notas de versão para um cliente'),
          answer: 'formal',
          explain: bothPt(
            'Every term is in its formal form: *versão* (release), *correção* (fix), *erro* (bug) and *implantar* (deploy). The passive *será implantada* also reads like a document.',
            'Cada termo está na forma formal: *versão* (release), *correção* (fix), *erro* (bug) e *implantar* (deploy). A voz passiva *será implantada* também soa como documento.',
          ),
        },
        {
          text: 'Abri um PR com o fix do bug da Lambda, alguém consegue revisar?',
          context: bothPt('Slack, team channel', 'Slack, canal do time'),
          answer: 'team',
          explain: bothPt(
            '*PR*, *fix* and *bug* are the forms the team uses every day. Fine on Slack. In a client email it would be *pull request*, *correção* and *erro*.',
            '*PR*, *fix* e *bug* são as formas que o time usa todo dia. Perfeito no Slack. Num e-mail para o cliente seria *pull request*, *correção* e *erro*.',
          ),
        },
        {
          text: 'Deu ruim no deploy, dei rollback e tô debugando 🔥',
          context: bothPt('Direct message, late at night', 'Mensagem direta, de madrugada'),
          answer: 'slang',
          explain: bothPt(
            '*Deu ruim* (it went wrong), *dei rollback* and *tô* (the spoken *estou*) are hallway talk. With the team: *o deploy falhou e fizemos rollback*. In a report: *a implantação falhou e foi revertida para a versão anterior*.',
            '*Deu ruim*, *dei rollback* e *tô* (o *estou* falado) são conversa de corredor. Com o time: *o deploy falhou e fizemos rollback*. Num relatório: *a implantação falhou e foi revertida para a versão anterior*.',
          ),
        },
        {
          text: 'Como solução provisória, recomenda-se reverter para a versão anterior até a publicação da correção.',
          context: bothPt('Incident report', 'Relatório de incidente'),
          answer: 'formal',
          explain: bothPt(
            '*Reverter para a versão anterior* is the formal rollback, *solução provisória* the formal workaround, and *correção* the formal fix. With the team you would hear *fazer rollback*, *um workaround* and *o fix*.',
            '*Reverter para a versão anterior* é o rollback formal, *solução provisória* é o workaround formal, e *correção* é o fix formal. Com o time você ouviria *fazer rollback*, *um workaround* e *o fix*.',
          ),
        },
        {
          text: 'Hoje à tarde faço o merge e o deploy, o resto fica no backlog da próxima sprint.',
          context: bothPt('Daily stand-up', 'Daily'),
          answer: 'team',
          explain: bothPt(
            '*Fazer o merge*, *o deploy*, *o backlog* and *a sprint* are the normal team forms. Hardly anyone says *lista de pendências* out loud in a daily.',
            '*Fazer o merge*, *o deploy*, *o backlog* e *a sprint* são as formas normais do time. Quase ninguém diz *lista de pendências* em voz alta numa daily.',
          ),
        },
        {
          text: 'Fiz uma gambiarra pra segurar até segunda.',
          context: bothPt('Chat with a close teammate', 'Conversa com um colega próximo'),
          answer: 'slang',
          explain: bothPt(
            '*Gambiarra* (an improvised fix) and *pra* (the spoken *para*) are slang, and *gambiarra* sounds belittling. With the team: *um workaround*. In a document: *uma solução provisória*.',
            '*Gambiarra* e *pra* (o *para* falado) são gíria, e *gambiarra* soa depreciativo. Com o time: *um workaround*. Num documento: *uma solução provisória*.',
          ),
        },
        {
          text: 'O sistema legado acumula dívida técnica. Propomos refatorá-lo na próxima iteração.',
          context: bothPt('Architecture proposal for management', 'Proposta de arquitetura para a diretoria'),
          answer: 'formal',
          explain: bothPt(
            '*Sistema legado*, *dívida técnica* and *refatorar* are formal forms, *iteração* is a translated, formal-sounding word for sprint, and the pronoun in *refatorá-lo* reads like a document. The team would say *mexer no legado na próxima sprint*.',
            '*Sistema legado*, *dívida técnica* e *refatorar* são formas formais, *iteração* é uma tradução de sprint com cara de documento, e o pronome em *refatorá-lo* soa como documento. O time diria *mexer no legado na próxima sprint*.',
          ),
        },
        {
          text: 'This release addresses a defect in the sign-in flow. No action is required on your part.',
          context: bothPt('Email to a client', 'E-mail para um cliente'),
          answer: 'formal',
          explain: bothPt(
            '*Addresses a defect* and *no action is required* are document English. On Slack the same news is "Shipped a fix for the sign-in bug".',
            '*Addresses a defect* e *no action is required* são inglês de documento. No Slack, a mesma notícia seria "Shipped a fix for the sign-in bug".',
          ),
        },
        {
          text: 'Heads up: I reverted the commit that broke the build. Fix coming in a new PR.',
          context: bothPt('Slack, team channel', 'Slack, canal do time'),
          answer: 'team',
          explain: bothPt(
            '*Heads up*, *the build*, *PR* and the missing subject in *Fix coming* are relaxed but clear: the normal team register on Slack.',
            '*Heads up*, *the build*, *PR* e a frase sem sujeito *Fix coming* são descontraídos, mas claros: o registro normal do time no Slack.',
          ),
        },
        {
          text: 'prod\'s on fire lol, rolling back 🔥',
          context: bothPt('Slack, late at night', 'Slack, de madrugada'),
          answer: 'slang',
          explain: bothPt(
            '*Prod\'s on fire* and *lol* are slang. Fine with close teammates, never in an incident report. There: "Production is degraded. We are rolling back to the previous version."',
            '*Prod\'s on fire* e *lol* são gíria. Tudo bem com colegas próximos, nunca num relatório de incidente. Lá: "Production is degraded. We are rolling back to the previous version."',
          ),
        },
      ],
    },

    // ---------- Final check ----------
    {
      id: 'quiz-git-everyday',
      kind: 'quiz',
      title: bothPt('Check: Git and everyday development', 'Teste: Git e o dia a dia do desenvolvimento'),
      minutes: 6,
      questions: [
        {
          q: bothPt(
            'A Brazilian teammate writes: "Puxa a main antes de começar." What should you do?',
            'Um colega escreve: "Puxa a main antes de começar." O que você tem que fazer?',
          ),
          options: [
            bothPt('Push your branch to main', 'Fazer push da sua branch para a main'),
            bothPt('Bring main\'s latest commits into your copy', 'Trazer para a sua cópia os commits mais recentes da main'),
            bothPt('Open a pull request against main', 'Abrir um pull request contra a main'),
            bothPt('Fork the repository', 'Fazer um fork do repositório'),
          ],
          answer: 1,
          explain: bothPt(
            '*Puxar* means to draw toward you (Michaelis: "atrair a si com força"), so *puxa a main* is a pull. It sounds like push, but it\'s the opposite: think of *PUXE* on a door.',
            '*Puxar* é trazer para si (Michaelis: "atrair a si com força"), então *puxa a main* é um pull. Parece push, mas é o contrário: pense no *PUXE* da porta.',
          ),
        },
        {
          q: bothPt(
            'In VS Code\'s Brazilian Portuguese menus, what is the command that undoes your last commit called?',
            'Nos menus do VS Code em português do Brasil, como se chama o comando que desfaz o seu último commit?',
          ),
          options: ['Desfazer Último Commit', 'Desfazer Última Confirmação', 'Reverter Commit', 'Efetuar Revert'],
          answer: 1,
          explain: bothPt(
            'VS Code says *Desfazer Última Confirmação*, even though its main button says *Commit*. One tool, two words for the same thing: that is why you pick one form per document.',
            'O VS Code diz *Desfazer Última Confirmação*, mesmo com o botão principal dizendo *Commit*. Uma ferramenta, duas palavras para a mesma coisa: por isso você escolhe uma forma por documento.',
          ),
        },
        {
          q: bothPt(
            'Production broke after a deploy. You put the previous version back for users while the team looks for the cause. What did you do?',
            'A produção quebrou depois de um deploy. Você colocou a versão anterior de volta para os usuários enquanto o time procura a causa. O que você fez?',
          ),
          options: [bothPt('a rollback', 'um rollback'), bothPt('a revert', 'um revert'), bothPt('a hotfix', 'um hotfix'), bothPt('a refactor', 'um refactor')],
          answer: 0,
          explain: bothPt(
            'Putting the previous version back is a rollback (AWS\'s Brazilian CodeDeploy page: *reversão*). A revert is a Git commit that undoes another commit, and a hotfix is the urgent fix that comes after.',
            'Colocar a versão anterior de volta é um rollback (a página do CodeDeploy da AWS em português diz *reversão*). Revert é um commit do Git que desfaz outro commit, e hotfix é a correção urgente que vem depois.',
          ),
        },
        {
          q: bothPt(
            'Which sentence fits a formal release note for a client?',
            'Qual frase serve para uma nota de versão formal para um cliente?',
          ),
          options: [
            'Fizemos rollback e subimos um fix.',
            'A implantação foi revertida para a versão anterior, e uma correção foi publicada.',
            'Deu ruim, mas a gente já arrumou.',
            'Rollbackamos e fixamos o bug.',
          ],
          answer: 1,
          explain: bothPt(
            '*Reverter para a versão anterior* and *correção* are the formal forms of rollback and fix. The first option is team talk, the third is slang, and the last is a mix no one should send to a client.',
            '*Reverter para a versão anterior* e *correção* são as formas formais de rollback e fix. A primeira opção é conversa de time, a terceira é gíria, e a última é uma mistura que ninguém deveria mandar para um cliente.',
          ),
        },
        {
          q: bothPt(
            'You are writing a spec in Portuguese. Which word for *requirement* fits?',
            'Você está escrevendo uma especificação em português. Que palavra para *requirement* serve?',
          ),
          options: ['requerimento', 'requisito', 'requisição', 'exigência legal'],
          answer: 1,
          explain: bothPt(
            '*Requisito*: Michaelis defines it as an essential condition. A *requerimento* is a written request to a public authority, a false friend.',
            '*Requisito*: o Michaelis define como uma condição ou exigência imprescindível. *Requerimento* é um pedido por escrito a uma autoridade pública, um falso cognato.',
          ),
        },
        {
          q: bothPt(
            'In the Brazilian translation of the Scrum Guide (2020), how does "sprint" appear?',
            'Na tradução brasileira do Guia do Scrum (2020), como aparece "sprint"?',
          ),
          options: [
            bothPt('*A Sprint*, in English, feminine', '*A Sprint*, em inglês, no feminino'),
            bothPt('*O Sprint*, in English, masculine', '*O Sprint*, em inglês, no masculino'),
            bothPt('*A iteração*, translated', '*A iteração*, traduzida'),
            bothPt('*A corrida*, translated', '*A corrida*, traduzida'),
          ],
          answer: 0,
          explain: bothPt(
            'The guide keeps *Sprint* in English and makes it feminine (*Criar um plano para a Sprint*). It keeps *Product Backlog* and *Sprint Backlog* in English too.',
            'O guia mantém *Sprint* em inglês e no feminino (*Criar um plano para a Sprint*). Também mantém *Product Backlog* e *Sprint Backlog* em inglês.',
          ),
        },
        {
          q: bothPt(
            'Your English commit message starts with a subject line. Which one uses the imperative mood that Git\'s own guide asks for?',
            'A sua mensagem de commit em inglês começa com uma linha de assunto. Qual usa o modo imperativo que o guia do próprio Git pede?',
          ),
          options: [
            'Fixed the login bug for uppercase emails',
            'Fix login for emails with capital letters',
            'I fixed the login',
            'Fixing stuff',
          ],
          answer: 1,
          explain: bothPt(
            'Git\'s guide asks for the imperative mood, as if giving orders to the codebase: "Fix...", not "Fixed..." or "I fixed...". "Fixing stuff" says nothing about what changed.',
            'O guia do Git pede o modo imperativo, como se você desse ordens ao código: "Fix...", e não "Fixed..." ou "I fixed...". "Fixing stuff" não diz nada sobre o que mudou.',
          ),
        },
        {
          q: bothPt(
            'You email a Brazilian client to say the workaround stays until Monday. Which word goes in the email?',
            'Você escreve para um cliente brasileiro dizendo que o workaround fica até segunda. Que palavra vai no e-mail?',
          ),
          options: ['gambiarra', 'solução provisória', 'remendo', 'workaround'],
          answer: 1,
          explain: bothPt(
            '*Solução provisória* is the formal word. *Gambiarra* is team slang and sounds belittling (Michaelis has no software meaning for it, and its slang meaning is botched electrical work), *remendo* sounds just as careless, and *workaround* is team English.',
            '*Solução provisória* é a palavra formal. *Gambiarra* é gíria de time e soa depreciativo (o Michaelis não registra um sentido de software, e o de gíria é um serviço elétrico malfeito), *remendo* soa igualmente descuidado, e *workaround* é inglês de time.',
          ),
        },
      ],
      sources: sourcesFor('michaelis-puxar', 'vscode-git-ptbr', 'aws-codedeploy-rollback', 'michaelis-requisito', 'michaelis-requerimento', 'scrum-guide-ptbr', 'git-submitting-patches', 'michaelis-gambiarra'),
    },
  ],
};
