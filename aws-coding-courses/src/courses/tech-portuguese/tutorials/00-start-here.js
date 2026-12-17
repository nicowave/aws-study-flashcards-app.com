// Module 0: Start here. Why tech Portuguese mixes English, the three registers,
// and Brazilian Portuguese next to European Portuguese. Free, short, before the
// vocabulary modules. Every outside fact cites its page in the step's `sources`
// (read 2026-12-16, listed in content/tech-portuguese/sources.mjs).
// House style: no em dashes and no semicolons in any text below.
import { bothPt, join } from '../../../engine/i18n';
import { termTable, traps, notes, cardsFor, sourcesFor, termSources, uniqueSources } from '../glossary';

const LESSON_1 = ['deploy', 'merge', 'push', 'api', 'vpc', 'lambda-function', 'query'];
const LESSON_2 = ['library', 'eventually-ff'];
const LESSON_3 = ['commit', 'branch', 'repository', 'debug'];

export default {
  slug: 'start-here',
  number: 0,
  free: true,
  title: bothPt('Start here', 'Comece aqui'),
  situation: bothPt(
    'Your team is split between São Paulo and Recife. In Slack, Júlia writes: "mergeei o PR do checkout, a gente sobe pra prod na quinta depois da daily. se a lambda der ruim a gente faz rollback e pronto 👍". Everyone understands. Then your manager asks you to tell the client the same thing in a formal email, and the person reading it is the client\'s IT lead in Porto Alegre. Same news, different words.',
    'Seu time está dividido entre São Paulo e Recife. No Slack, a Júlia escreve: "mergeei o PR do checkout, a gente sobe pra prod na quinta depois da daily. se a lambda der ruim a gente faz rollback e pronto 👍". Todo mundo entende. Aí a sua gestora pede para você contar a mesma coisa ao cliente num e-mail formal, e quem vai ler é o responsável de TI do cliente em Porto Alegre. A mesma notícia, outras palavras.',
  ),
  overview: bothPt(
    'Before the vocabulary modules, three ideas that make the rest easier. Why tech Portuguese is full of English, and why one Git command has several translations. The three registers you switch between every day: formal document, with the team, slang. And how to tell Brazilian Portuguese from European Portuguese, because this course teaches Brazilian. Then you turn Júlia\'s Slack message into a note for the client and check yourself with a short quiz.',
    'Antes dos módulos de vocabulário, três ideias que facilitam todo o resto. Por que o português técnico é cheio de inglês, e por que um mesmo comando do Git tem várias traduções. Os três registros entre os quais você alterna todo dia: documento formal, com o time, gíria. E como reconhecer o português do Brasil e o de Portugal, porque este curso ensina o do Brasil. Depois você transforma a mensagem da Júlia numa nota para o cliente e se testa com um quiz curto.',
  ),
  level: bothPt('Beginner', 'Iniciante'),
  hours: 0.5,
  skills: ['deploy', 'merge', 'library', 'commit'],
  steps: [
    // ---------- Lesson 1 ----------
    {
      id: 'why-english',
      kind: 'read',
      title: bothPt('Why tech Portuguese mixes English', 'Por que o português técnico mistura inglês'),
      minutes: 4,
      body: join(
        bothPt(
          '**Why first.** Almost every tool you use at work, from Git to AWS, got its name in English first. Brazilian teams had to talk about these tools long before anyone agreed on a translation. So three things happened at once. Some words were translated, some were borrowed as they are, and some became Portuguese verbs.',
          '**Primeiro, o porquê.** Quase toda ferramenta que você usa no trabalho, do Git à AWS, ganhou nome primeiro em inglês. Os times brasileiros precisaram falar dessas ferramentas muito antes de alguém combinar uma tradução. Então três coisas aconteceram ao mesmo tempo. Algumas palavras foram traduzidas, outras foram emprestadas do jeito que são, e outras viraram verbos em português.',
        ),
        bothPt(
          '**One command, several translations.** `git push` sends the commits you made on your computer to the shared remote repository. Git\'s own Brazilian translation keeps the English word on purpose: its glossary lists push as *push (fazer push)*. VS Code\'s Brazilian interface labels the button *Enviar por Push*. GitHub\'s Brazilian glossary says *enviar por push*. None of them is wrong. They are different teams\' choices. At work you will mostly hear *fazer push*, *dar push* and *pushar*.',
          '**Um comando, várias traduções.** `git push` envia os commits que você fez no seu computador para o repositório remoto compartilhado. A tradução brasileira do próprio Git mantém a palavra em inglês de propósito: o glossário dela registra push como *push (fazer push)*. A interface do VS Code em português do Brasil chama o botão de *Enviar por Push*. O glossário do GitHub em português diz *enviar por push*. Nenhuma está errada. São escolhas de times diferentes. No trabalho você vai ouvir mais *fazer push*, *dar push* e *pushar*.',
        ),
        bothPt(
          '**The -ar factory.** Add *-ar* to an English verb and you get a regular Portuguese verb: *commitar*, *mergear*, *deployar*, *debugar*. They conjugate like any other verb (*mergeei o PR*, *você já deployou?*). The Michaelis dictionary already lists *debugar*, pointing to *depurar*. Natural with the team, out of place in a contract.',
          '**A fábrica do -ar.** Junte *-ar* a um verbo em inglês e você ganha um verbo regular em português: *commitar*, *mergear*, *deployar*, *debugar*. Eles se conjugam como qualquer outro verbo (*mergeei o PR*, *você já deployou?*). O dicionário Michaelis já registra *debugar* e remete a *depurar*. Naturais com o time, fora de lugar num contrato.',
        ),
        bothPt(
          '**Borrowed gender.** English nouns have no gender, so a borrowed noun usually takes the gender of the Portuguese word people have in mind: *a API* (a interface), *a VPC* (a nuvem privada virtual), *a Lambda* (a função), *a query* (a consulta). Think of a guest who takes the seat already reserved for the Portuguese word. When two Portuguese words fit, both genders appear. Git\'s translation writes *o branch*, while GitHub\'s glossary uses *branch* both ways.',
          '**Gênero emprestado.** Substantivos em inglês não têm gênero, então a palavra emprestada costuma ficar com o gênero da palavra em português que as pessoas têm em mente: *a API* (a interface), *a VPC* (a nuvem privada virtual), *a Lambda* (a função), *a query* (a consulta). Pense num convidado que senta na cadeira já reservada para a palavra em português. Quando duas palavras em português servem, os dois gêneros aparecem. A tradução do Git escreve *o branch*, e o glossário do GitHub usa *branch* nos dois gêneros.',
        ),
        termTable(LESSON_1),
        notes(LESSON_1),
        traps(LESSON_1),
        bothPt(
          '**In short:** tech Portuguese borrows, translates and invents verbs at the same time. Expect several right answers for one English word, and give a borrowed noun the gender of its Portuguese equivalent.',
          '**Resumindo:** o português técnico empresta, traduz e inventa verbos ao mesmo tempo. Espere várias respostas certas para uma palavra em inglês, e dê à palavra emprestada o gênero da equivalente em português.',
        ),
      ),
      sources: uniqueSources(sourcesFor('git-ptbr-po', 'vscode-git-ptbr', 'github-glossary-pt', 'michaelis-debugar'), termSources(LESSON_1)),
    },
    {
      id: 'cards-borrowed',
      kind: 'cards',
      title: bothPt('Flashcards: borrowed words', 'Flashcards: palavras emprestadas'),
      minutes: 4,
      body: bothPt(
        'Seven words you will hear in your first week. Say the Portuguese, and for nouns the gender, before you flip.',
        'Sete palavras que você vai ouvir na primeira semana. Diga o português, e para substantivos o gênero, antes de virar o cartão.',
      ),
      cards: cardsFor(LESSON_1),
    },

    // ---------- Lesson 2 ----------
    {
      id: 'three-registers',
      kind: 'read',
      title: bothPt('The three registers', 'Os três registros'),
      minutes: 4,
      body: join(
        bothPt(
          '**Why first.** The same team says the same thing three ways in one day. "Subo pra prod" in a direct message, "vamos fazer o deploy?" in the daily, "implantaremos a versão 2.3" in the client email. Use the wrong one and you sound either stiff with your team or careless with the client.',
          '**Primeiro, o porquê.** O mesmo time diz a mesma coisa de três jeitos num só dia. "Subo pra prod" numa mensagem direta, "vamos fazer o deploy?" na daily, "implantaremos a versão 2.3" no e-mail para o cliente. Escolha errado e você soa duro com o time ou descuidado com o cliente.',
        ),
        bothPt(
          'A **register** is the level of formality of your words. This course uses three. **Formal document**: contracts, client emails, design docs, runbooks, release notes. Portuguese words where they exist (*implantar*, *biblioteca*, *consulta*). **With the team**: Slack, the daily, pull request comments. English mixed in (*fazer o deploy*, *a query*). **Slang**: quick messages between close teammates (*subir pra prod*, *a lib*, *deu ruim*). Registers work like clothes. A suit for the client meeting, jeans at the office, a hoodie at the hackathon. None is better. Each fits a place.',
          'Um **registro** é o nível de formalidade das suas palavras. Este curso usa três. **Documento formal**: contratos, e-mails para clientes, documentos de arquitetura, runbooks, notas de versão. Palavras em português quando existem (*implantar*, *biblioteca*, *consulta*). **Com o time**: Slack, a daily, comentários em pull requests. Com inglês misturado (*fazer o deploy*, *a query*). **Gíria**: mensagens rápidas entre colegas próximos (*subir pra prod*, *a lib*, *deu ruim*). Registros funcionam como roupa. Terno para a reunião com o cliente, jeans no escritório, moletom no hackathon. Nenhum é melhor. Cada um tem seu lugar.',
        ),
        bothPt(
          '**How to pick:** ask who reads it and whether it will be kept or forwarded. If it might reach a client or an auditor, go formal. **One form per document.** AWS\'s Brazilian CodeDeploy page, which AWS marks as machine-translated, says *implantação* dozens of times and *implementação* once. Pick one word and keep it, so no reader wonders whether they are two different things.',
          '**Como escolher:** pergunte quem vai ler e se o texto vai ser guardado ou encaminhado. Se pode chegar a um cliente ou a um auditor, use o formal. **Uma forma por documento.** A página do CodeDeploy da AWS em português, que a própria AWS marca como tradução automática, diz *implantação* dezenas de vezes e *implementação* uma vez. Escolha uma palavra e mantenha, para nenhum leitor achar que são duas coisas diferentes.',
        ),
        bothPt(
          '**Your first false friends.** A false friend looks like a translation and isn\'t. *Library* is *biblioteca*. The Michaelis dictionary defines *livraria* first as a shop that sells books. *Eventually* is *no fim* or *com o tempo*. Michaelis defines *eventual* as something that may or may not happen. *Actually* is *na verdade*. Michaelis defines *atual* as what exists at the present moment, so *atualmente* means "currently".',
          '**Seus primeiros falsos cognatos.** Um falso cognato parece tradução e não é. *Library* é *biblioteca*. O dicionário Michaelis define *livraria* primeiro como a loja onde se vendem livros. *Eventually* é *no fim* ou *com o tempo*. O Michaelis define *eventual* como algo que pode ou não ocorrer. *Actually* é *na verdade*. O Michaelis define *atual* como o que existe no momento presente, então *atualmente* quer dizer "currently".',
        ),
        termTable(LESSON_2),
        traps(LESSON_2),
        bothPt(
          '**In short:** match the register to the reader (formal, team or slang), keep one form per document, and in anything formal write *biblioteca*, *no fim* and *na verdade*.',
          '**Resumindo:** combine o registro com o leitor (formal, time ou gíria), mantenha uma forma por documento e, em tudo que for formal, escreva *biblioteca*, *no fim* e *na verdade*.',
        ),
      ),
      sources: sourcesFor('aws-codedeploy', 'michaelis-livraria', 'michaelis-eventual', 'michaelis-atual'),
    },

    // ---------- Lesson 3 ----------
    {
      id: 'brazil-portugal',
      kind: 'read',
      title: bothPt('Brazil, not Portugal', 'Brasil, não Portugal'),
      minutes: 4,
      body: join(
        bothPt(
          '**Why first.** Search for a Portuguese error message and you will land on pages from Brazil and from Portugal. Both are Portuguese, but tech vocabulary differs a lot between them. This course teaches Brazilian Portuguese, so you need to spot the European version when you meet it, and not copy it into a message for a Brazilian client.',
          '**Primeiro, o porquê.** Pesquise uma mensagem de erro em português e você vai cair em páginas do Brasil e de Portugal. As duas são português, mas o vocabulário técnico muda bastante entre elas. Este curso ensina o português do Brasil, então você precisa reconhecer a versão europeia quando topar com ela, e não copiá-la numa mensagem para um cliente brasileiro.',
        ),
        bothPt(
          '**Git shows it best.** Git has two separate translations, one for Brazil and one for Portugal. The same English message comes out like this:\n\n- *No untracked files.* Brazil: *Nenhum arquivo não rastreado.* Portugal: *Nenhuns ficheiros desmonitorizados.*\n- *let the user edit the list of commits to rebase.* Brazil: *permitir que o usuário edite a lista de commits para fazer rebase.* Portugal: *deixar o utilizador editar a lista de memórias a rebasear.*',
          '**O Git mostra isso melhor que ninguém.** O Git tem duas traduções separadas, uma do Brasil e uma de Portugal. A mesma mensagem em inglês sai assim:\n\n- *No untracked files.* Brasil: *Nenhum arquivo não rastreado.* Portugal: *Nenhuns ficheiros desmonitorizados.*\n- *let the user edit the list of commits to rebase.* Brasil: *permitir que o usuário edite a lista de commits para fazer rebase.* Portugal: *deixar o utilizador editar a lista de memórias a rebasear.*',
        ),
        bothPt(
          '**The tells.** *Ficheiro* instead of *arquivo*, *utilizador* instead of *usuário*, and translated Git words like *memória* for commit. The Brazilian file keeps Git\'s terms in English when they are the name of a command or concept the user types or reads in the docs. That is the habit of Brazilian teams too: *o commit*, *fazer rebase*, *o branch*.',
          '**Os sinais.** *Ficheiro* em vez de *arquivo*, *utilizador* em vez de *usuário*, e palavras do Git traduzidas, como *memória* para commit. A tradução brasileira mantém os termos do Git em inglês quando eles são o nome de um comando ou conceito que o usuário digita ou lê na documentação. É o hábito dos times brasileiros também: *o commit*, *fazer rebase*, *o branch*.',
        ),
        bothPt(
          '**What to do:** if a translated page sounds strange, check whether it is from Portugal before you copy a word. Neither variety is wrong. They are like British and American English: *lift* and *elevator* both get you upstairs, but your Brazilian client expects *elevador*.',
          '**O que fazer:** se uma página traduzida soar estranha, veja se ela é de Portugal antes de copiar uma palavra. Nenhuma das duas variedades está errada. É como o inglês britânico e o americano: *lift* e *elevator* levam você lá para cima, mas o seu cliente brasileiro espera *elevador*.',
        ),
        termTable(LESSON_3),
        notes(LESSON_3),
        bothPt(
          '**In short:** this course is Brazilian. *Ficheiro*, *utilizador* and *memória* for commit are European tells, and Brazilian teams keep Git\'s English words.',
          '**Resumindo:** este curso é brasileiro. *Ficheiro*, *utilizador* e *memória* para commit são sinais de Portugal, e os times brasileiros mantêm as palavras do Git em inglês.',
        ),
      ),
      sources: uniqueSources(sourcesFor('git-ptbr-po', 'git-ptpt-po'), termSources(LESSON_3)),
    },
    {
      id: 'cards-false-friends-git',
      kind: 'cards',
      title: bothPt('Flashcards: false friends and Git words', 'Flashcards: falsos cognatos e palavras do Git'),
      minutes: 3,
      body: bothPt(
        'Your first false friends (library, eventually, actually) and four words you will use with Git every day.',
        'Seus primeiros falsos cognatos (library, eventually, actually) e quatro palavras que você vai usar com o Git todo dia.',
      ),
      cards: cardsFor([...LESSON_2, ...LESSON_3]),
    },

    // ---------- Practice ----------
    {
      id: 'pick-register',
      kind: 'register',
      title: bothPt('Formal, team or slang?', 'Formal, time ou gíria?'),
      minutes: 4,
      body: bothPt(
        'Eight phrases from everyday work, in both languages. Decide where each one fits best.',
        'Oito frases do dia a dia de trabalho, nos dois idiomas. Decida onde cada uma se encaixa melhor.',
      ),
      items: [
        {
          text: 'Amanhã implantaremos a nova versão da API no ambiente de produção.',
          context: bothPt('Email to a client', 'E-mail para um cliente'),
          answer: 'formal',
          explain: bothPt(
            '*Implantar* is the word AWS\'s Brazilian pages use, and *ambiente de produção* spells out what the team calls *prod*. Future tense, no slang: right for a client.',
            '*Implantar* é a palavra das páginas da AWS em português, e *ambiente de produção* escreve por extenso o que o time chama de *prod*. Futuro, sem gíria: certo para um cliente.',
          ),
        },
        {
          text: 'Você consegue fazer o deploy da Lambda depois da daily?',
          context: bothPt('Team Slack channel', 'Canal do time no Slack'),
          answer: 'team',
          explain: bothPt(
            '*Fazer o deploy*, *a Lambda* and *a daily* are what teams say every day. A document would say *implantar a função do Lambda*.',
            '*Fazer o deploy*, *a Lambda* e *a daily* são o que os times dizem todo dia. Um documento diria *implantar a função do Lambda*.',
          ),
        },
        {
          text: 'Subo pra prod assim que o pipeline passar 🚀',
          context: bothPt('Direct message to a teammate', 'Mensagem direta para um colega'),
          answer: 'slang',
          explain: bothPt(
            '*Subir pra prod* is slang for deploying to production, and *pra* is the spoken form of *para*. Fine between teammates, never in a client email.',
            '*Subir pra prod* é gíria para implantar em produção, e *pra* é a forma falada de *para*. Tudo bem entre colegas, nunca num e-mail para cliente.',
          ),
        },
        {
          text: 'A gente usa a biblioteca boto3 para falar com o S3.',
          context: bothPt('Reply in a team thread', 'Resposta numa thread do time'),
          answer: 'team',
          explain: bothPt(
            '*Biblioteca* is the right word, but *a gente* (we) is everyday speech. Natural with the team. A design doc would say *Usamos a biblioteca boto3*.',
            '*Biblioteca* é a palavra certa, mas *a gente* é fala do dia a dia. Natural com o time. Um documento de arquitetura diria *Usamos a biblioteca boto3*.',
          ),
        },
        {
          text: 'Roda os testes no env de homolog e me avisa.',
          context: bothPt('Quick direct message', 'Mensagem rápida'),
          answer: 'slang',
          explain: bothPt(
            '*O env* and *homolog* are slang for *o ambiente de homologação* (staging). A runbook would say *Execute os testes no ambiente de homologação*.',
            '*O env* e *homolog* são gíria para *o ambiente de homologação* (staging). Um runbook diria *Execute os testes no ambiente de homologação*.',
          ),
        },
        {
          text: 'O ambiente de testes é monitorado com o Amazon CloudWatch.',
          context: bothPt('Operations runbook', 'Runbook de operações'),
          answer: 'formal',
          explain: bothPt(
            'Full words and the passive voice. *Monitorado* is the Brazilian form, and AWS\'s Brazilian pages say *monitoramento*.',
            'Palavras completas e voz passiva. *Monitorado* é a forma brasileira, e as páginas da AWS em português dizem *monitoramento*.',
          ),
        },
        {
          text: 'Can you push your branch before stand-up? I\'ll merge it after lunch.',
          context: bothPt('Team Slack, English-speaking team', 'Slack de um time que trabalha em inglês'),
          answer: 'team',
          explain: bothPt(
            'Plain, friendly and direct: normal team English. A formal report would say *the changes were merged into the main branch*.',
            'Simples, simpático e direto: inglês normal de time. Um relatório formal diria *the changes were merged into the main branch*.',
          ),
        },
        {
          text: 'The update was deployed to the production environment on March 3 with no downtime.',
          context: bothPt('Release notes for customers', 'Notas de versão para clientes'),
          answer: 'formal',
          explain: bothPt(
            'Passive voice, full words (*production environment*, not *prod*) and an exact date: formal English for customers.',
            'Voz passiva, palavras completas (*production environment*, não *prod*) e data exata: inglês formal para clientes.',
          ),
        },
      ],
    },
    {
      id: 'slack-to-client',
      kind: 'rewrite',
      title: bothPt('From Slack to the client', 'Do Slack para o cliente'),
      minutes: 6,
      target: 'pt',
      source: 'mergeei o PR do checkout, a gente sobe pra prod na quinta depois da daily. se a lambda der ruim a gente faz rollback e pronto 👍',
      task: bothPt(
        'Rewrite Júlia\'s message as a short formal note in Portuguese for the client. Say that the pull request was merged, when the new version will be deployed to production, and what happens if something fails. Use formal verbs (*implantar*, *mesclar* or *incorporar*) and write *produção* in full.',
        'Reescreva a mensagem da Júlia como uma nota formal e curta em português para o cliente. Diga que o pull request foi mesclado, quando a nova versão será implantada em produção e o que acontece se algo falhar. Use verbos formais (*implantar*, *mesclar* ou *incorporar*) e escreva *produção* por extenso.',
      ),
      minWords: 30,
      mustUse: [
        { any: ['implant*'], label: 'implantar / implantação' },
        { any: ['mescl*', 'incorpor*', 'integramos', 'integrado', 'integrada', 'integradas', 'integrados'], label: 'mesclar / incorporar' },
        { any: ['pull request', 'pull requests', 'solicitacao de alteracao', 'solicitacao de alteracoes', 'solicitacao de pull', 'solicitacao de mudanca', 'solicitacao de mudancas'], label: 'pull request / solicitação de alteração' },
        { any: ['producao'], label: 'produção' },
      ],
      avoid: [
        { any: ['deploy*'], why: bothPt('*Deployar* is team talk. Write *implantar*.', '*Deployar* é conversa de time. Escreva *implantar*.') },
        { any: ['merge*', 'mergea*'], why: bothPt('*Mergear* is team talk. Write *mesclar* or *incorporar*.', '*Mergear* é conversa de time. Escreva *mesclar* ou *incorporar*.') },
        { any: ['pr', 'prs'], why: bothPt('*O PR* is team talk. Write *pull request* or *solicitação de alteração*.', '*O PR* é conversa de time. Escreva *pull request* ou *solicitação de alteração*.') },
        { any: ['prod'], why: bothPt('*Prod* is slang. Write *produção* or *ambiente de produção*.', '*Prod* é gíria. Escreva *produção* ou *ambiente de produção*.') },
        { any: ['pra'], why: bothPt('*Pra* is spoken Portuguese. Write *para*.', '*Pra* é português falado. Escreva *para*.') },
        { any: ['a gente'], why: bothPt('*A gente* is everyday speech. In a formal note, write *nós* or use the verb alone (*implantaremos*).', '*A gente* é fala do dia a dia. Numa nota formal, escreva *nós* ou use só o verbo (*implantaremos*).') },
        { any: ['der ruim', 'deu ruim', 'dar ruim'], why: bothPt('*Dar ruim* is slang. Write *se houver algum erro* or *se algo falhar*.', '*Dar ruim* é gíria. Escreva *se houver algum erro* ou *se algo falhar*.') },
        { any: ['rollback*'], why: bothPt('*Fazer rollback* is team talk. Write *reverter para a versão anterior*.', '*Fazer rollback* é conversa de time. Escreva *reverter para a versão anterior*.') },
        { any: ['daily'], why: bothPt('*A daily* is team talk. Write *a reunião diária*, or give a time.', '*A daily* é conversa de time. Escreva *a reunião diária*, ou dê um horário.') },
        { any: ['the', 'we', 'will', 'and'], why: bothPt('Write the note in Portuguese.', 'Escreva a nota em português.') },
      ],
      model: 'Prezados, informamos que o pull request do novo processo de pagamento foi mesclado. Implantaremos a nova versão no ambiente de produção na quinta-feira, depois da nossa reunião diária. Se a função do Lambda apresentar algum erro, reverteremos imediatamente para a versão anterior. Ficamos à disposição para qualquer dúvida. Atenciosamente.',
    },

    // ---------- Check ----------
    {
      id: 'quiz',
      kind: 'quiz',
      title: bothPt('Check yourself', 'Teste você mesmo'),
      minutes: 4,
      questions: [
        {
          q: bothPt(
            'In VS Code\'s Brazilian Portuguese interface, what is the `git push` command called?',
            'Na interface do VS Code em português do Brasil, como se chama o comando `git push`?',
          ),
          options: ['Enviar por Push', 'Efetuar Push', 'Empurrar', 'Subir'],
          answer: 0,
          explain: bothPt(
            'VS Code says *Enviar por Push*, and GitHub\'s Brazilian glossary says *enviar por push* too. Git\'s own Brazilian translation keeps *push* in English (*fazer push*). That is why tech Portuguese has more than one right answer.',
            'O VS Code diz *Enviar por Push*, e o glossário do GitHub em português também diz *enviar por push*. A tradução brasileira do próprio Git mantém *push* em inglês (*fazer push*). Por isso o português técnico tem mais de uma resposta certa.',
          ),
        },
        {
          q: bothPt(
            'A teammate writes: "Eventualmente a gente migra para o DynamoDB." In its dictionary meaning, what does *eventualmente* say?',
            'Um colega escreve: "Eventualmente a gente migra para o DynamoDB." No sentido do dicionário, o que *eventualmente* diz?',
          ),
          options: [
            bothPt('That it may or may not happen', 'Que pode ou não acontecer'),
            bothPt('That it will definitely happen in the end', 'Que vai acontecer com certeza, no fim'),
            bothPt('That it is happening right now', 'Que está acontecendo agora'),
            bothPt('That it will never happen', 'Que nunca vai acontecer'),
          ],
          answer: 0,
          explain: bothPt(
            'Michaelis defines *eventual* as casual or chance, something that may or may not happen. If you mean *eventually*, write *no fim* or *com o tempo*. If it matters, ask what your teammate meant.',
            'O Michaelis define *eventual* como casual ou fortuito, algo que pode ou não ocorrer. Se você quer dizer *eventually*, escreva *no fim* ou *com o tempo*. Se fizer diferença, pergunte o que o colega quis dizer.',
          ),
        },
        {
          q: bothPt(
            'You are writing a design doc in Portuguese about boto3. Which word for *library* fits?',
            'Você está escrevendo um documento de arquitetura em português sobre o boto3. Que palavra para *library* serve?',
          ),
          options: ['biblioteca', 'livraria', 'lib', 'library'],
          answer: 0,
          explain: bothPt(
            '*Biblioteca* is the formal form. *Livraria* is a shop that sells books, a false friend, and *lib* is slang.',
            '*Biblioteca* é a forma formal. *Livraria* é a loja que vende livros, um falso cognato, e *lib* é gíria.',
          ),
        },
        {
          q: bothPt(
            'You find the message "Nenhuns ficheiros desmonitorizados." Where is this translation from?',
            'Você encontra a mensagem "Nenhuns ficheiros desmonitorizados." De onde é essa tradução?',
          ),
          options: [
            bothPt('Git\'s European Portuguese translation', 'Da tradução do Git para o português de Portugal'),
            bothPt('Git\'s Brazilian Portuguese translation', 'Da tradução do Git para o português do Brasil'),
            bothPt('A typo in the Brazilian translation', 'De um erro de digitação na tradução brasileira'),
            bothPt('Git\'s Spanish translation', 'Da tradução do Git para o espanhol'),
          ],
          answer: 0,
          explain: bothPt(
            'It is Git\'s European Portuguese file: *ficheiro* is a European tell. The Brazilian file says *Nenhum arquivo não rastreado.*',
            'É o arquivo do Git para o português de Portugal: *ficheiro* é um sinal europeu. O arquivo brasileiro diz *Nenhum arquivo não rastreado.*',
          ),
        },
        {
          q: bothPt(
            'Paragraph 1 of your client report says *implantar*. What should paragraph 4 say?',
            'O parágrafo 1 do seu relatório para o cliente diz *implantar*. O que o parágrafo 4 deve dizer?',
          ),
          options: [
            bothPt('*Implantar* again', '*Implantar* de novo'),
            bothPt('*Implementar*, to avoid repetition', '*Implementar*, para não repetir'),
            bothPt('*Deployar*, since everyone says it', '*Deployar*, porque todo mundo fala'),
            bothPt('*Fazer o deploy*', '*Fazer o deploy*'),
          ],
          answer: 0,
          explain: bothPt(
            'One form per document. Switching makes a reader wonder whether they are two different things. *Deployar* and *fazer o deploy* are team talk.',
            'Uma forma por documento. Trocar faz o leitor pensar que são duas coisas diferentes. *Deployar* e *fazer o deploy* são conversa de time.',
          ),
        },
        {
          q: bothPt(
            'Which article goes with *API* in "___ API retorna JSON"?',
            'Qual artigo vai com *API* em "___ API retorna JSON"?',
          ),
          options: ['A', 'O', 'Os', 'As'],
          answer: 0,
          explain: bothPt(
            '*A API*: the borrowed noun takes the gender of the Portuguese word people have in mind, *a interface*.',
            '*A API*: a palavra emprestada fica com o gênero da palavra em português que as pessoas têm em mente, *a interface*.',
          ),
        },
      ],
      sources: sourcesFor('vscode-git-ptbr', 'github-glossary-pt', 'git-ptbr-po', 'michaelis-eventual', 'michaelis-livraria', 'git-ptpt-po'),
    },
  ],
};
