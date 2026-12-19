# Tech Portuguese ↔ Tech English: course outline

> One course, two doors in: Brazilians who work in tech and want to sound natural in English, and people who learned tech in English and now work with Brazilian teams. Every lesson uses the terms in `glossary.json`, so the course, the flashcards and the glossary never drift apart. Brazilian Portuguese only.

**Each lesson:** a short read (the why first) → flashcards both ways → "formal, team or slang?" → a real writing task (a Slack message, an email, a PR comment) → a quiz.

**Size:** Start here plus 8 modules, about 9 hours, like Tech Spanish. Start here and Module 1 are free. $11 a month or $69 a year, included in Pro.

**Status:** Start here and Module 1 are written. Modules 2 to 8 follow, one per pull request, each with three passes: author, an independent test pass, a fact-check against the cited sources. A native Brazilian reviewer checks terms and tone before launch.

## Module 0 · Comece aqui (free)

Promise: you see why Brazilian tech talk mixes English, and you know which of three registers a sentence belongs to.

1. **Why tech Portuguese mixes English.** Words born in English, translations that don't agree (`git push` is "fazer push" in Git's own Brazilian translation, "Enviar por Push" in VS Code, "efetuar push" on GitHub), the `-ar` ending (*commitar, mergear, deployar*) and borrowed gender (*a* API, *a* Lambda, *o* PR).
2. **The three registers.** Formal document, with the team, slang. Pick one form and keep it in a document.
3. **Brazil or Portugal?** The same Git message in both translations: *arquivo / ficheiro*, *usuário / utilizador*, *diretório / pasta*, and *commit / memória*. How to spot a European translation and why the course teaches Brazilian usage only.

## Module 1 · Git e o dia a dia do desenvolvimento (free)

Promise: you can tell your team what you committed, pushed and merged, and write a commit message and a PR description in both languages.

1. **From commit to PR.** commit, branch, merge, push (and the *puxar* trap), pull, pull request, fork.
2. **Bugs, fixes and rollbacks.** bug, debug (*debugar*), fix, hotfix, patch, revert, rollback.
3. **Releases and the backlog.** release, backlog, sprint, feature, requirement, roadmap, MVP, tech debt, workaround (*gambiarra*).

## Module 2 · Falando de código

Promise: you can read code aloud in a review and name its parts in either language.

1. **Types and structures.** string, array, list, integer, boolean, object, class.
2. **Functions and flow.** function, method, parameter and argument, return, loop, exception.
3. **The ecosystem.** framework, library (false friend: *livraria*), dependency, package, SDK, API, endpoint, runtime.
4. **Async out loud.** callback, promise, async.

## Module 3 · DevOps e CI/CD

Promise: you can explain a pipeline and write the Slack update when something breaks in production.

1. **The pipeline.** CI, CD, build, artifact, environments (*homologação*), production.
2. **Containers and infrastructure as code.** container, image, cluster, orchestration, IaC, provisioning.
3. **Shipping without fear.** rollout, blue/green, canary, feature flag.
4. **When it breaks.** on-call (*plantão, sobreaviso*), incident, outage, alert, logs, postmortem, SLA.

## Module 4 · Nuvem e AWS

Promise: you can describe an AWS architecture in Portuguese the way AWS's own Brazilian docs do, and the way your team says it.

1. **Where everything lives.** Region, Availability Zone, edge location, account, console, CLI.
2. **Compute.** instance (false friend: *instância*), virtual machine, server, serverless (*sem servidor*), Lambda function, scaling.
3. **Network.** VPC, subnet (*sub-rede*), security group, gateway, load balancer (*balanceador de carga*), CDN, DNS.
4. **Storage and stacks.** bucket (never *balde*), object and key, stack (*pilha*), resource, tag.
5. **Cost and availability.** pay-as-you-go, Reserved and Spot, billing, quotas and throttling, high availability, fault tolerance, disaster recovery, shared responsibility.

## Module 5 · Dados

Promise: you can talk about a database, DynamoDB keys and an AI model without mixing up *registro*, *recorde* and *record*.

1. **Databases.** database, table, row and column, query, primary key, schema, transaction, record.
2. **DynamoDB in Portuguese.** item, attribute, partition key, sort key (*chave de classificação*), GSI, scan versus query.
3. **Copies and data movement.** backup, restore, replica, migration, ETL, stream, data lake.
4. **Data and AI.** dataset, big data, machine learning, LLM, prompt, inference.

## Module 6 · Segurança

Promise: you can explain who can do what in an AWS account, and why, without the *política* trap.

1. **Who you are and what you can do.** authentication versus authorization, sign in (*fazer login*), credentials, password (*senha*), MFA, root user.
2. **Secrets and encryption.** token, API key, secret, encryption, at rest and in transit, certificate.
3. **Permissions and threats.** IAM role (*perfil* or *função*), policy, least privilege, firewall, vulnerability, phishing, audit and compliance.

## Module 7 · Trabalho em equipe e reuniões

Promise: you can run a daily, leave a kind code review and say "eventually" without promising the wrong thing.

1. **Agile rituals.** daily, planning, retro, story points, estimate, kickoff.
2. **Code review with the right tone.** code review, LGTM, nit, feedback, blocker.
3. **Deadlines and priorities.** deadline (*prazo*), ETA, priority, scope, follow-up, heads-up, stakeholder, PM and PO, *alinhar*.
4. **Remote work.** remote, time zones, onboarding, pair programming, and the false friends *eventually / eventualmente* and *actually / atualmente*.

## Module 8 · Projeto final

Promise: you can tell one real change four ways, in both languages, each in the right register.

1. **Tell it twice.** One change ("we added a GSI and deployed with CDK"): the commit message, the PR description, the Slack update for the team and the formal email to the client.
2. **The technical interview.** Answer three common questions aloud ("walk me through your architecture", "how do you handle an incident?", "what is serverless?") in the language that isn't yours.
