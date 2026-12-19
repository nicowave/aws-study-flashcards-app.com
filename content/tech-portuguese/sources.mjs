// Sources read on the day (each entry says when), and the notes that cite them.
// Start here's were read on 2026-12-16, Module 1's on 2026-12-19 (the three Git
// sources were read again that day).
//
// Brazilian Portuguese only (pt-BR). Git's European Portuguese file (pt_PT.po)
// is cited once, as 'git-ptpt-po', only to show learners what a European
// translation looks like next to the Brazilian one. It never backs a term.
//
// Many AWS pt_br pages are machine-translated and say so ("As traduções são
// geradas por tradução automática"): Elastic Load Balancing, Lambda, Auto
// Scaling, IAM, security groups, subnets, CodeDeploy, CodePipeline and the
// endpoints page. They show which word AWS uses, not a standard. The S3,
// Regions, DynamoDB and CloudFormation copies read today had no such notice.
// Microsoft marks each page: the Pipelines, private endpoint, tokens and
// frameworks pages are human-translated, the libraries page machine-translated.
//
// A term whose form no source here backs is marked "to verify" ("por
// verificar") in every output. Until a native Brazilian reviewer and a source
// confirm it, the course presents it as common usage, never as a rule.

const checked = '2026-12-16';
const checkedM1 = '2026-12-19';

export const SOURCES = {
  'aws-s3': { title: 'O que é o Amazon S3? (pt_br)', url: 'https://docs.aws.amazon.com/pt_br/AmazonS3/latest/userguide/Welcome.html', quote: 'Por padrão, os buckets do S3 e os objetos deles são privados.', checked },
  'aws-az': { title: 'Regiões e zonas de disponibilidade: Amazon EC2 (pt_br)', url: 'https://docs.aws.amazon.com/pt_br/AWSEC2/latest/UserGuide/using-regions-availability-zones.html', quote: 'Esses locais são compostos por Regiões da AWS, zonas de disponibilidade, zonas locais, AWS Outposts e zonas do Wavelength.', checked },
  'aws-elb': { title: 'O que é Elastic Load Balancing? (pt_br)', url: 'https://docs.aws.amazon.com/pt_br/elasticloadbalancing/latest/userguide/what-is-load-balancing.html', quote: 'Você pode configurar seu balanceador de carga para direcionar o tráfego para suas EC2 instâncias.', checked },
  'aws-lambda': { title: 'O que é AWS Lambda? (pt_br)', url: 'https://docs.aws.amazon.com/pt_br/lambda/latest/dg/welcome.html', quote: 'AWS Lambda é um serviço de computação sem servidor.', checked },
  'aws-autoscaling': { title: 'O que é o Amazon EC2 Auto Scaling? (pt_br)', url: 'https://docs.aws.amazon.com/pt_br/autoscaling/ec2/userguide/what-is-amazon-ec2-auto-scaling.html', quote: 'Você pode especificar o número mínimo de instâncias em cada grupo do Auto Scaling', checked },
  'aws-iam-roles': { title: 'Perfis do IAM (pt_br)', url: 'https://docs.aws.amazon.com/pt_br/IAM/latest/UserGuide/id_roles.html', quote: 'Um perfil do IAM é uma identidade do IAM que você pode criar em sua conta que tem permissões específicas. Uma função do IAM é semelhante a um usuário do IAM', checked },
  'aws-sg': { title: 'Grupos de segurança: Amazon VPC (pt_br)', url: 'https://docs.aws.amazon.com/pt_br/vpc/latest/userguide/vpc-security-groups.html', quote: 'Um grupo de segurança controla o tráfego que tem permissão para acessar e sair dos recursos aos quais está associado.', checked },
  'aws-subnets': { title: 'Sub-redes para sua VPC (pt_br)', url: 'https://docs.aws.amazon.com/pt_br/vpc/latest/userguide/configure-subnets.html', quote: 'Uma sub-rede consiste em um intervalo de endereços IP na VPC.', checked },
  'aws-ddb-core': { title: 'Componentes principais do Amazon DynamoDB (pt_br)', url: 'https://docs.aws.amazon.com/pt_br/amazondynamodb/latest/developerguide/HowItWorks.CoreComponents.html', quote: 'O primeiro atributo é a chave de partição, e o segundo atributo é a chave de classificação.', checked },
  'aws-ddb-gsi': { title: 'Como usar índices secundários globais no DynamoDB (pt_br)', url: 'https://docs.aws.amazon.com/pt_br/amazondynamodb/latest/developerguide/GSI.html', quote: 'Como usar índices secundários globais no DynamoDB', checked },
  'aws-ddb-scan': { title: 'Verificar tabelas no DynamoDB (pt_br)', url: 'https://docs.aws.amazon.com/pt_br/amazondynamodb/latest/developerguide/Scan.html', quote: 'Uma operação Scan no Amazon DynamoDB lê cada item de uma tabela ou de um índice secundário.', checked },
  'aws-cfn-stacks': { title: 'Pilhas do CloudFormation (pt_br)', url: 'https://docs.aws.amazon.com/pt_br/AWSCloudFormation/latest/UserGuide/stacks.html', quote: 'Uma pilha é um conjunto de recursos da AWS que você pode gerenciar como uma unidade.', checked },
  'aws-codedeploy': { title: 'O que é CodeDeploy? (pt_br)', url: 'https://docs.aws.amazon.com/pt_br/codedeploy/latest/userguide/welcome.html', quote: 'CodeDeploy é um serviço de implantação que automatiza implantações de aplicativos', checked },
  'aws-codedeploy-deployments': { title: 'Trabalhando com implantações em CodeDeploy (pt_br)', url: 'https://docs.aws.amazon.com/pt_br/codedeploy/latest/userguide/deployments.html', quote: 'Em CodeDeploy, uma implantação é o processo e os componentes envolvidos no processo de instalação de conteúdo em uma ou mais instâncias.', checked },
  'aws-codepipeline': { title: 'CodePipeline conceitos (pt_br)', url: 'https://docs.aws.amazon.com/pt_br/codepipeline/latest/userguide/concepts.html', quote: 'Um pipeline é uma estrutura de fluxo de trabalho que descreve como as alterações de software passam pelo processo de lançamento.', checked },
  'aws-endpoints': { title: 'AWS endpoints de serviço: Referência geral (pt_br)', url: 'https://docs.aws.amazon.com/pt_br/general/latest/gr/rande.html', quote: 'Um endpoint é a URL do ponto de entrada de um serviço AWS web.', checked },
  'aws-apigw': { title: 'O que é o Amazon API Gateway? (pt_br)', url: 'https://docs.aws.amazon.com/pt_br/apigateway/latest/developerguide/welcome.html', quote: 'O Amazon API Gateway é um produto da AWS para criação, publicação, manutenção, monitoramento e proteção de APIs REST e WebSocket em qualquer escala.', checked },
  'vscode-git-ptbr': { title: 'VS Code, pacote de idioma pt-BR: comandos do Git', url: 'https://raw.githubusercontent.com/microsoft/vscode-loc/main/i18n/vscode-language-pack-pt-BR/translations/extensions/vscode.git.i18n.json', quote: 'push → "Enviar por Push", pull → "Efetuar Pull", commit → "Commit", merge → "Mesclar..."', checked: checkedM1 },
  'git-ptbr-po': { title: 'Tradução do Git para o português do Brasil (po/pt_BR.po)', url: 'https://raw.githubusercontent.com/git/git/master/po/pt_BR.po', quote: 'Termos técnicos do Git são mantidos em inglês quando são também o nome de um comando, opção ou conceito que o usuário digita ou lê na documentação.', checked: checkedM1 },
  'git-ptpt-po': { title: 'Tradução do Git para o português de Portugal (po/pt_PT.po), só para comparação', url: 'https://raw.githubusercontent.com/git/git/master/po/pt_PT.po', quote: 'No untracked files. → Nenhuns ficheiros desmonitorizados. (pt_BR: Nenhum arquivo não rastreado.)', checked },
  'github-glossary-pt': { title: 'Glossário do GitHub (Português do Brasil)', url: 'https://docs.github.com/pt/get-started/learning-about-github/github-glossary', quote: 'Enviar por push significa enviar as alterações confirmadas para um repositório remoto no GitHub.com.', checked: checkedM1 },
  'ms-pipelines': { title: 'O que é o Azure Pipelines? (pt-br)', url: 'https://learn.microsoft.com/pt-br/azure/devops/pipelines/get-started/what-is-azure-pipelines', quote: 'Se você configurar o Servidor MCP do Azure DevOps, poderá explorar e gerenciar seus pipelines usando linguagem natural.', checked },
  'ms-private-endpoint': { title: 'O que é um ponto de extremidade privado? (pt-br)', url: 'https://learn.microsoft.com/pt-br/azure/private-link/private-endpoint-overview', quote: 'Um ponto de extremidade privado é uma adaptador de rede que usa um endereço IP privado de sua rede virtual.', checked },
  'ms-tokens': { title: 'Tokens de acesso na plataforma de identidade da Microsoft (pt-br)', url: 'https://learn.microsoft.com/pt-br/entra/identity-platform/access-tokens', quote: 'Os tokens de acesso são um tipo de token de segurança projetado para autorização', checked },
  'ms-frameworks': { title: 'Estruturas de destino em projetos no estilo SDK (pt-br)', url: 'https://learn.microsoft.com/pt-br/dotnet/standard/frameworks', quote: 'Você especifica a estrutura de destino no arquivo do projeto usando um identificador de estrutura de destino (TFM).', checked },
  'ms-libraries': { title: 'Visão geral das bibliotecas principais do .NET (pt-br)', url: 'https://learn.microsoft.com/pt-br/dotnet/standard/class-library-overview', quote: 'O uso de padrões de nomenclatura para agrupar tipos relacionados em namespaces é uma maneira útil de criar e documentar bibliotecas de classes.', checked },
  'michaelis-deletar': { title: 'Michaelis, Dicionário Brasileiro: deletar', url: 'https://michaelis.uol.com.br/moderno-portugues/busca/portugues-brasileiro/deletar/', quote: 'Apagar, cancelar, suprimir (texto, arquivo, documento)', checked },
  'michaelis-printar': { title: 'Michaelis, Dicionário Brasileiro: printar', url: 'https://michaelis.uol.com.br/moderno-portugues/busca/portugues-brasileiro/printar/', quote: 'V imprimir , acepção 3.', checked },
  'michaelis-eventual': { title: 'Michaelis, Dicionário Brasileiro: eventual', url: 'https://michaelis.uol.com.br/moderno-portugues/busca/portugues-brasileiro/eventual/', quote: 'Que é casual ou fortuito, podendo ou não ocorrer', checked },
  'michaelis-atual': { title: 'Michaelis, Dicionário Brasileiro: atual', url: 'https://michaelis.uol.com.br/moderno-portugues/busca/portugues-brasileiro/atual/', quote: 'Que existe ou está em ação no momento presente', checked },
  'michaelis-livraria': { title: 'Michaelis, Dicionário Brasileiro: livraria', url: 'https://michaelis.uol.com.br/moderno-portugues/busca/portugues-brasileiro/livraria/', quote: 'Estabelecimento comercial onde se vendem livros', checked },
  'michaelis-debugar': { title: 'Michaelis, Dicionário Brasileiro: debugar', url: 'https://michaelis.uol.com.br/moderno-portugues/busca/portugues-brasileiro/debugar/', quote: 'V depurar , acepção 4.', checked },
  // Module 1 (read 2026-12-19)
  'git-submitting-patches': { title: 'Git: SubmittingPatches (how to describe your changes)', url: 'https://git-scm.com/docs/SubmittingPatches', quote: 'Describe your changes in imperative mood, e.g. "make xyzzy do frotz"', checked: checkedM1 },
  'aws-lambda-aliases': { title: 'Criar um alias para uma função do Lambda (pt_br)', url: 'https://docs.aws.amazon.com/pt_br/lambda/latest/dg/configuration-aliases.html', quote: 'Um alias do Lambda é um ponteiro para uma versão da função que pode ser atualizada.', checked: checkedM1 },
  'aws-codedeploy-rollback': { title: 'Reimplante e reverta uma implantação com CodeDeploy (pt_br)', url: 'https://docs.aws.amazon.com/pt_br/codedeploy/latest/userguide/deployments-rollback-and-redeploy.html', quote: 'Implantações podem ser revertidas automaticamente ou manualmente.', checked: checkedM1 },
  'scrum-guide-ptbr': { title: 'O Guia do Scrum 2020, tradução para o português do Brasil (PDF)', url: 'https://scrumguides.org/docs/scrumguide/v2020/2020-Scrum-Guide-PortugueseBR-3.0.pdf', quote: 'Criar um plano para a Sprint, o Sprint Backlog', checked: checkedM1 },
  'michaelis-bug': { title: 'Michaelis, Dicionário Brasileiro: bug', url: 'https://michaelis.uol.com.br/moderno-portugues/busca/portugues-brasileiro/bug/', quote: 'Falha ou erro no código de um programa de computador que impede sua execução correta', checked: checkedM1 },
  'michaelis-puxar': { title: 'Michaelis, Dicionário Brasileiro: puxar', url: 'https://michaelis.uol.com.br/moderno-portugues/busca/portugues-brasileiro/puxar/', quote: 'Atrair a si com força', checked: checkedM1 },
  'michaelis-gambiarra': { title: 'Michaelis, Dicionário Brasileiro: gambiarra', url: 'https://michaelis.uol.com.br/moderno-portugues/busca/portugues-brasileiro/gambiarra/', quote: 'Serviço elétrico malfeito, especialmente com a finalidade de obter energia elétrica de maneira ilegal', checked: checkedM1 },
  'michaelis-requerimento': { title: 'Michaelis, Dicionário Brasileiro: requerimento', url: 'https://michaelis.uol.com.br/moderno-portugues/busca/portugues-brasileiro/requerimento/', quote: 'Ação ou efeito de requerer mediante petição por escrito', checked: checkedM1 },
  'michaelis-realizar': { title: 'Michaelis, Dicionário Brasileiro: realizar', url: 'https://michaelis.uol.com.br/moderno-portugues/busca/portugues-brasileiro/realizar/', quote: 'Pôr em ação ou em prática; efetivar, efetuar', checked: checkedM1 },
  'michaelis-requisito': { title: 'Michaelis, Dicionário Brasileiro: requisito', url: 'https://michaelis.uol.com.br/moderno-portugues/busca/portugues-brasileiro/requisito/', quote: 'Condição ou exigência imprescindível a que se deve satisfazer para alcançar determinado fim', checked: checkedM1 },
};

// Keys used by `note` in the term files. A note with no sources, or with a
// `verify` line, is shown as "to verify".
export const NOTES = {
  'deploy': { sources: ['aws-codedeploy', 'aws-codedeploy-deployments'], text: 'A AWS em português usa "implantação" e "implantar" (a página do CodeDeploy tem um único "implementação" escapado no meio de dezenas de "implantação"). No time, todo mundo diz "deploy" e "fazer o deploy".', verify: 'Se algum guia de estilo brasileiro prefere "implantação" ou "implementação".' },
  'git-ui': { sources: ['git-ptbr-po', 'vscode-git-ptbr', 'github-glossary-pt'], text: 'Não existe uma tradução única. A tradução do próprio Git para o português do Brasil mantém os termos em inglês: "fazer commit", "fazer merge", "fazer push", "fazer pull", "o branch". O VS Code mistura "Enviar por Push", "Efetuar Pull", "Mesclar" e "Commit". O glossário do GitHub mistura "efetuar push", "bifurcação", "solicitação de pull" e "pull request".' },
  'git-branch': { sources: ['git-ptbr-po', 'vscode-git-ptbr', 'github-glossary-pt'], text: 'A tradução do Git usa "o branch" (masculino). O VS Code diz "Ramificação" e também "um branch". O GitHub usa "branch" no masculino e no feminino, "ramificação" e "ramo". Nos times brasileiros, "a branch" é muito comum.', verify: 'Confirmar com um revisor nativo qual gênero é mais comum hoje.' },
  'git-stage': { sources: ['git-ptbr-po'], text: 'A tradução do Git diz "preparar" e "remover do stage". No time se diz "adicionar no stage" ou "dar git add".' },
  'aws-terms': { sources: ['aws-az', 'aws-elb', 'aws-lambda', 'aws-autoscaling', 'aws-sg', 'aws-subnets', 'aws-ddb-core', 'aws-ddb-gsi', 'aws-cfn-stacks'], text: 'Forma usada pela documentação da AWS em português. Várias dessas páginas são traduzidas automaticamente: em caso de dúvida, vale a versão em inglês.' },
  'aws-role': { sources: ['aws-iam-roles'], text: 'A AWS não é coerente: a página diz "perfil do IAM" no título e "função do IAM" logo na frase seguinte. No time se diz "role" ("a role da Lambda").' },
  'aws-policy': { sources: ['aws-iam-roles'], text: 'A documentação do IAM em português fala em "políticas de permissão".' },
  'aws-instance': { sources: ['aws-autoscaling', 'aws-elb'], text: 'A AWS em português diz "instâncias do EC2". "Instância" aqui é uma cópia de um servidor em execução, não uma etapa de um processo judicial.' },
  'aws-scaling': { sources: ['aws-autoscaling'], text: 'O nome do serviço fica em inglês ("grupo do Auto Scaling"). Para o conceito, a mesma página usa "ajuste de escala automático" e "escalabilidade automática".' },
  'aws-sortkey': { sources: ['aws-ddb-core'], text: 'A AWS em português diz "chave de classificação". No time se diz "sort key".' },
  'aws-scan': { sources: ['aws-ddb-scan'], text: 'A página do Scan diz "verificar" e "verificação", mas mantém o nome da operação: "operação Scan". No time se diz "fazer um scan".' },
  'aws-bucket': { sources: ['aws-s3'], text: 'A AWS em português diz "bucket" em toda a página do S3 e nunca "balde" nem "depósito".' },
  'aws-serverless': { sources: ['aws-lambda'], text: 'A AWS em português diz "computação sem servidor". No time se diz "serverless".' },
  'aws-lb': { sources: ['aws-elb'], text: 'A mesma página diz "balanceador de carga" e também "load balancer", em inglês. As duas formas convivem.' },
  'aws-monitoring': { sources: ['aws-apigw'], text: 'A AWS em português diz "monitoramento" (forma brasileira).' },
  'endpoint': { sources: ['aws-endpoints', 'ms-private-endpoint'], text: 'A AWS em português mantém "endpoint". A Microsoft diz "ponto de extremidade". No time, todo mundo diz "endpoint".' },
  'pipeline': { sources: ['aws-codepipeline', 'ms-pipelines'], text: 'A AWS e a Microsoft em português dizem "pipeline", em inglês. Ninguém traduz.' },
  'token': { sources: ['ms-tokens'], text: '"Token" fica em inglês, inclusive na documentação da Microsoft em português.' },
  'framework': { sources: ['ms-frameworks'], text: 'A Microsoft traduz "target framework" como "estrutura de destino", mas a mesma página diz "frameworks-alvo". Na prática, "framework" fica em inglês.' },
  'library': { sources: ['ms-libraries', 'michaelis-livraria'], text: '"Library" é "biblioteca". O Michaelis define "livraria" primeiro como a loja onde se vendem livros (bookstore).' },
  'eventually-ff': { sources: ['michaelis-eventual', 'michaelis-atual'], text: 'O Michaelis define "eventual" como "casual ou fortuito, podendo ou não ocorrer", e "atual" como o que existe "no momento presente". Por isso "eventualmente" não é "eventually" e "atualmente" não é "actually".' },
  'br-pt': { sources: ['git-ptbr-po', 'git-ptpt-po'], text: 'O Git tem duas traduções. A do Brasil diz "arquivo", "usuário", "diretório de trabalho", "arquivo excluído" e "commit". A de Portugal diz "ficheiro", "utilizador", "pasta-trabalho", "ficheiro eliminado" e até "memória" para commit. Se um texto técnico soar estranho, pode ser português de Portugal.' },
  'deletar': { sources: ['michaelis-deletar'], text: 'O Michaelis registra "deletar" no sentido de apagar um texto ou arquivo. Num documento formal, "excluir" ou "apagar" soa mais cuidado.', verify: 'Confirmar no VOLP da Academia Brasileira de Letras (a busca não abriu sem navegador).' },
  'printar': { sources: ['michaelis-printar'], text: 'O Michaelis registra "printar" e remete a "imprimir". No time, "printar" também é "tirar um print" (captura de tela) ou "dar um print" (mostrar no console).' },
  'debugar': { sources: ['michaelis-debugar'], text: 'O Michaelis registra "debugar" e remete a "depurar".' },
  'bug': { sources: ['michaelis-bug'], text: 'O Michaelis registra "bug" como substantivo masculino da informática: falha ou erro no código de um programa. Num documento formal, "erro" ou "falha" dizem o mesmo.' },
  'git-revert': { sources: ['git-ptbr-po', 'github-glossary-pt', 'vscode-git-ptbr'], text: 'A tradução do Git registra "revert (fazer revert)" e escreve "reverter commits". O glossário do GitHub diz "reverter", e o VS Code, "Reverter Alteração".' },
  'rollback': { sources: ['aws-codedeploy-rollback'], text: 'A página do CodeDeploy em português (traduzida automaticamente) chama o rollback de "reversão" e diz que as implantações "podem ser revertidas automaticamente ou manualmente". No time se diz "fazer rollback".' },
  'release': { sources: ['github-glossary-pt'], text: 'O glossário do GitHub em português traduz "release" como "versão".' },
  'scrum': { sources: ['scrum-guide-ptbr'], text: 'A tradução brasileira do Guia do Scrum (2020) mantém "Sprint", "Product Backlog" e "Sprint Backlog" em inglês e trata a Sprint no feminino ("a Sprint").', verify: 'Confirmar se "iteração" e "lista de pendências" aparecem em documentos formais brasileiros.' },
  'requirement': { sources: ['michaelis-requisito', 'michaelis-requerimento'], text: 'O Michaelis define "requisito" como condição ou exigência imprescindível, e "requerimento" como um pedido por escrito a uma autoridade pública. Para "requirement", diga "requisito".' },
  'gambiarra': { sources: ['michaelis-gambiarra'], text: 'O Michaelis registra "gambiarra" como extensão elétrica com uma lâmpada na ponta e, na gíria, como serviço elétrico malfeito. Nos times, virou qualquer solução improvisada. Soa depreciativo: nunca use com um cliente.', verify: 'Confirmar com um revisor nativo o uso de "gambiarra" para código.' },
};
