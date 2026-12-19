import * as cdk from 'aws-cdk-lib';
import { Construct } from 'constructs';
import * as cognito from 'aws-cdk-lib/aws-cognito';
import * as dynamodb from 'aws-cdk-lib/aws-dynamodb';
import * as lambda from 'aws-cdk-lib/aws-lambda';
import * as apigwv2 from 'aws-cdk-lib/aws-apigatewayv2';
import { HttpLambdaIntegration } from 'aws-cdk-lib/aws-apigatewayv2-integrations';
import { HttpJwtAuthorizer } from 'aws-cdk-lib/aws-apigatewayv2-authorizers';
import * as secretsmanager from 'aws-cdk-lib/aws-secretsmanager';
import * as iam from 'aws-cdk-lib/aws-iam';
import * as events from 'aws-cdk-lib/aws-events';
import * as eventsTargets from 'aws-cdk-lib/aws-events-targets';
import * as scheduler from 'aws-cdk-lib/aws-scheduler';
import * as s3 from 'aws-cdk-lib/aws-s3';
import * as acm from 'aws-cdk-lib/aws-certificatemanager';
import * as route53 from 'aws-cdk-lib/aws-route53';
import * as route53Targets from 'aws-cdk-lib/aws-route53-targets';
import * as fs from 'fs';
import * as path from 'path';

const SITE_ORIGINS = [
  'https://aws-study-flashcards-app.com',
  'https://cloud.aws-study-flashcards-app.com',
  'https://ai.aws-study-flashcards-app.com',
  'https://saa.aws-study-flashcards-app.com',
  'https://dva.aws-study-flashcards-app.com',
  'https://architect.aws-study-flashcards-app.com',
  'https://developer.aws-study-flashcards-app.com',
  'https://bash.aws-study-flashcards-app.com',
  'https://python.aws-study-flashcards-app.com',
  'https://js.aws-study-flashcards-app.com',
  'https://typescript.aws-study-flashcards-app.com',
  'https://spanish.aws-study-flashcards-app.com',
  'https://react.aws-study-flashcards-app.com',
  'https://maps.aws-study-flashcards-app.com',
  'https://analytics.aws-study-flashcards-app.com',
  'https://tech.aws-study-flashcards-app.com',
  'https://work.aws-study-flashcards-app.com',
  'https://ai-security.aws-study-flashcards-app.com',
  'https://work-nonprofit.aws-study-flashcards-app.com',
  'https://ai-security-nonprofit.aws-study-flashcards-app.com',
  'https://work-finance.aws-study-flashcards-app.com',
  'https://ai-security-finance.aws-study-flashcards-app.com',
  'https://ai-security-healthcare.aws-study-flashcards-app.com',
  'https://ai-security-government.aws-study-flashcards-app.com',
  'https://work-corporate.aws-study-flashcards-app.com',
  'https://work-tech.aws-study-flashcards-app.com',
  'https://work-data.aws-study-flashcards-app.com',
  'https://portuguese.aws-study-flashcards-app.com',
  // Moving to levelupstudyhub.com: the new names sign in and call the API
  // too, while the old names above keep working during the move.
  'https://levelupstudyhub.com',
  'https://cloud.levelupstudyhub.com',
  'https://ai.levelupstudyhub.com',
  'https://architect.levelupstudyhub.com',
  'https://developer.levelupstudyhub.com',
  'https://bash.levelupstudyhub.com',
  'https://python.levelupstudyhub.com',
  'https://js.levelupstudyhub.com',
  'https://typescript.levelupstudyhub.com',
  'https://spanish.levelupstudyhub.com',
  'https://react.levelupstudyhub.com',
  'https://maps.levelupstudyhub.com',
  'https://analytics.levelupstudyhub.com',
  'https://tech.levelupstudyhub.com',
  'https://work.levelupstudyhub.com',
  'https://ai-security.levelupstudyhub.com',
  'https://work-nonprofit.levelupstudyhub.com',
  'https://ai-security-nonprofit.levelupstudyhub.com',
  'https://work-finance.levelupstudyhub.com',
  'https://ai-security-finance.levelupstudyhub.com',
  'https://ai-security-healthcare.levelupstudyhub.com',
  'https://ai-security-government.levelupstudyhub.com',
  'https://work-corporate.levelupstudyhub.com',
  'https://work-tech.levelupstudyhub.com',
  'https://work-data.levelupstudyhub.com',
  'https://portuguese.levelupstudyhub.com',
  'http://localhost:5173',
  'http://localhost:5174',
  'http://localhost:5175',
];

// The payments Lambda is uploaded as its folder, node_modules included
// (Code.fromAsset doesn't install anything). If lambda/callables/node_modules
// is missing a package, the upload still succeeds but the function crashes on
// every request ("Internal Server Error": checkout, portal and the Stripe
// webhook all down). Refuse to deploy instead. CI never deploys, so it skips this.
function assertLambdaDepsInstalled(dir: string): void {
  if (process.env.CI === 'true') return;
  const pkg = JSON.parse(fs.readFileSync(path.join(dir, 'package.json'), 'utf8'));
  const missing = Object.keys(pkg.dependencies || {}).filter(
    (name) => !fs.existsSync(path.join(dir, 'node_modules', name, 'package.json')),
  );
  if (missing.length) {
    throw new Error(
      `${dir} is missing ${missing.join(', ')}. Run: (cd ${dir} && npm ci), then deploy again.`,
    );
  }
}

// Every product sells monthly ($11) and yearly ($69); Pro sells yearly only.
// Old names (STRIPE_PRICE_ALL_ACCESS, STRIPE_PRICE_DEVELOPER_PATH, the one-time
// STRIPE_PRICE_<X>) are still passed through when present, so the webhook can
// recognise legacy purchases, but nothing sells them.
const PRICE_PRODUCTS = [
  'CLOUD_PRACTITIONER',
  'AI_PRACTITIONER',
  'SOLUTIONS_ARCHITECT',
  'DEVELOPER_ASSOCIATE',
  'BASH_COURSE',
  'PYTHON_COURSE',
  'JAVASCRIPT_COURSE',
  'TYPESCRIPT_COURSE',
  'TECH_SPANISH_COURSE',
  'REACT_COURSE',
  'UNDERSTANDING_GIS_COURSE',
  'DATA_ANALYTICS_BASICS_COURSE',
  'TECH_BASICS_COURSE',
];
const EXPECTED_PRICE_NAMES = [
  ...PRICE_PRODUCTS.flatMap((p) => [`STRIPE_PRICE_${p}_MONTHLY`, `STRIPE_PRICE_${p}_YEARLY`]),
  'STRIPE_PRICE_ALL_ACCESS_YEARLY',
];

// Stripe price IDs aren't secret, but they live in the untracked
// aws-backend/.env (STRIPE_PRICE_*=price_...). Refuse to deploy without them:
// empty prices would switch checkout off. CI only builds (never deploys), so
// it synthesizes without prices.
function loadPriceEnv(): Record<string, string> {
  const envPath = path.join(__dirname, '../.env');
  if (!fs.existsSync(envPath)) {
    if (process.env.CI === 'true') return {};
    throw new Error(`Missing ${envPath} (STRIPE_PRICE_* lines; copy it from the main checkout)`);
  }
  const out: Record<string, string> = {};
  for (const line of fs.readFileSync(envPath, 'utf8').split('\n')) {
    // Read lines as scripts/stripe-subscription-setup.mjs does (leading spaces and `export` allowed),
    // so a line its run reports as selling is one the deploy sells. `# ` lines are held back.
    const m = line.match(/^\s*(?:export\s+)?(STRIPE_PRICE_[A-Z_]+)\s*=(.*)$/);
    if (m) out[m[1]] = m[2].trim();
  }
  // Warn, don't throw: a missing price only shows that plan as "not available",
  // and prices can be added one at a time (e.g. a course that isn't live yet).
  const missing = EXPECTED_PRICE_NAMES.filter((name) => !out[name]);
  if (missing.length) {
    console.warn(
      `Warning: ${envPath} has no price for ${missing.join(', ')}. ` +
        'Checkout shows those plans as not available until you add them and deploy again.',
    );
  }
  return out;
}


// Hidden test builds of each app live at /next/ (./deploy.sh next).
const TEST_PATH = '/next/';

export class StudyHubBackendStack extends cdk.Stack {
  constructor(scope: Construct, id: string, props?: cdk.StackProps) {
    super(scope, id, props);

    // -----------------------------------------------------------------
    // DynamoDB — single-table design.
    //   PK = USER#<sub>            SK = PROFILE
    //   PK = USER#<sub>            SK = PROGRESS#<certId>
    //   PK = USER#<sub>            SK = ENTITLEMENTS
    //   (Phase 4 adds CERT#<id> / QUESTION#... items for premium content)
    // -----------------------------------------------------------------
    const table = new dynamodb.Table(this, 'StudyHubTable', {
      partitionKey: { name: 'PK', type: dynamodb.AttributeType.STRING },
      sortKey: { name: 'SK', type: dynamodb.AttributeType.STRING },
      billingMode: dynamodb.BillingMode.PAY_PER_REQUEST,
      pointInTimeRecoverySpecification: { pointInTimeRecoveryEnabled: true },
      encryption: dynamodb.TableEncryption.AWS_MANAGED,
      removalPolicy: cdk.RemovalPolicy.RETAIN, // never delete customer data on stack teardown
      deletionProtection: true, // AWS refuses to delete the table, even by hand, until this is turned off
    });

    // -----------------------------------------------------------------
    // Pre-token-generation Lambda — injects entitlements from DynamoDB
    // into every issued JWT (the AWS analog of Firebase custom claims).
    // -----------------------------------------------------------------
    const preTokenFn = new lambda.Function(this, 'PreTokenGenerationFn', {
      runtime: lambda.Runtime.NODEJS_24_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda/pre-token')),
      environment: { TABLE_NAME: table.tableName },
      timeout: cdk.Duration.seconds(5),
      memorySize: 128,
    });
    table.grantReadWriteData(preTokenFn); // writes EMAIL#<email> links

    // User-migration + pre-sign-up Lambda — moves old Firebase password
    // accounts on password reset, and guards their emails until then
    const migrateUserFn = new lambda.Function(this, 'MigrateUserFn', {
      runtime: lambda.Runtime.NODEJS_24_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda/migrate-user')),
      environment: { TABLE_NAME: table.tableName },
      timeout: cdk.Duration.seconds(10),
      memorySize: 128,
    });
    table.grantReadData(migrateUserFn); // pre-sign-up checks EMAIL# links

    // -----------------------------------------------------------------
    // Cognito user pool
    // -----------------------------------------------------------------
    const userPool = new cognito.UserPool(this, 'StudyHubUserPool', {
      selfSignUpEnabled: true,
      signInAliases: { email: true },
      autoVerify: { email: true },
      // Sign-up sends a link (like Firebase did), not a code to type in.
      userVerification: {
        emailStyle: cognito.VerificationEmailStyle.LINK,
        emailSubject: 'Verify your Level Up Study Hub email',
        emailBody: 'Welcome to Level Up Study Hub! {##Click here to verify your email##}, then come back and sign in.',
      },
      standardAttributes: {
        email: { required: true, mutable: true },
      },
      // Same rule as Firebase (6+ characters), so every Firebase password can
      // move over: Cognito rejects migrated passwords that break its policy.
      passwordPolicy: {
        minLength: 6,
        requireLowercase: false,
        requireDigits: false,
        requireUppercase: false,
        requireSymbols: false,
      },
      accountRecovery: cognito.AccountRecovery.EMAIL_ONLY,
      lambdaTriggers: { preTokenGeneration: preTokenFn, userMigration: migrateUserFn, preSignUp: migrateUserFn },
      // The device limit below (session tracking) needs Essentials or Plus.
      // Before deploying, check the live tier:
      //   aws cognito-idp describe-user-pool --user-pool-id <id> --query UserPool.UserPoolTier
      // If it says LITE, this deploy moves the pool to Essentials, which is
      // billed differently above the free monthly active users (see
      // https://aws.amazon.com/cognito/pricing/). If it says PLUS, change this
      // to PLUS first, or the deploy downgrades the pool.
      featurePlan: cognito.FeaturePlan.ESSENTIALS,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
      deletionProtection: true, // every account lives here: AWS refuses to delete the pool until this is turned off
    });

    // Device limit: an account stays signed in on at most 3 devices. At the
    // cap the next sign-in still succeeds, and Cognito revokes the least
    // recently used token session (its refresh token stops working). Covers
    // every app, since they all share the one WebClient below.
    // https://docs.aws.amazon.com/cognito/latest/developerguide/managing-user-sessions.html
    const sessionLimit = new cognito.CfnUserPoolSessionConfigurationAttachment(this, 'SessionLimit', {
      userPoolId: userPool.userPoolId,
      userSessionTracking: 'ENABLED',
      tokenSession: { maxPerUser: 3 },
    });
    // The synth-time validator's resource list predates this type (Nov 2026)
    cdk.Validations.of(sessionLimit).acknowledge({
      id: 'CloudFormation-Validate::F3006',
      reason: 'AWS::Cognito::UserPoolSessionConfigurationAttachment is newer than the validator',
    });

    // Hosted UI domain (Cognito-managed). A custom domain such as
    // auth.aws-study-flashcards-app.com can replace this in Phase 2
    // (requires an ACM cert in us-east-1 + a Route53 alias).
    // NOTE: Cognito domain prefixes may not contain "aws", "amazon", or "cognito".
    const domainPrefix = this.node.tryGetContext('cognitoDomainPrefix') ?? 'study-hub-auth-418272768335';
    const userPoolDomain = userPool.addDomain('HostedUiDomain', {
      cognitoDomain: { domainPrefix },
      // Managed login, not the classic hosted UI: Cognito refuses the device
      // limit (session tracking) while any domain of the pool serves the classic pages.
      managedLoginVersion: cognito.ManagedLoginVersion.NEWER_MANAGED_LOGIN,
    });

    // Branded sign-in address, so Google's consent screen shows our domain.
    // Uses the existing *.aws-study-flashcards-app.com certificate (us-east-1).
    const authDomainName = 'auth.aws-study-flashcards-app.com';
    const authDomain = userPool.addDomain('AuthCustomDomain', {
      customDomain: {
        domainName: authDomainName,
        certificate: acm.Certificate.fromCertificateArn(
          this,
          'WildcardCert',
          'arn:aws:acm:us-east-1:418272768335:certificate/9c5abd7d-76d2-4506-9f2b-1f067e761abc',
        ),
      },
      managedLoginVersion: cognito.ManagedLoginVersion.NEWER_MANAGED_LOGIN, // see HostedUiDomain
    });
    const hostedZone = route53.HostedZone.fromHostedZoneAttributes(this, 'SiteZone', {
      hostedZoneId: 'Z03018293W2CBVCSFY7I2',
      zoneName: 'aws-study-flashcards-app.com',
    });
    new route53.ARecord(this, 'AuthDomainAlias', {
      zone: hostedZone,
      recordName: 'auth',
      target: route53.RecordTarget.fromAlias(new route53Targets.UserPoolDomainTarget(authDomain)),
    });

    // "Sign in with Google". The OAuth client lives in Google Cloud (project
    // aws-study-hub); scripts/google-signin-to-aws.sh stores its ID and secret
    // in "study-hub/google-oauth". CloudFormation resolves both at deploy time.
    const googleSecretId = 'study-hub/google-oauth';
    const googleProvider = new cognito.UserPoolIdentityProviderGoogle(this, 'GoogleProvider', {
      userPool,
      clientId: cdk.SecretValue.secretsManager(googleSecretId, { jsonField: 'clientId' }).unsafeUnwrap(),
      clientSecretValue: cdk.SecretValue.secretsManager(googleSecretId, { jsonField: 'clientSecret' }),
      scopes: ['openid', 'email', 'profile'],
      attributeMapping: {
        email: cognito.ProviderAttribute.GOOGLE_EMAIL,
        emailVerified: cognito.ProviderAttribute.GOOGLE_EMAIL_VERIFIED,
        fullname: cognito.ProviderAttribute.GOOGLE_NAME,
        givenName: cognito.ProviderAttribute.GOOGLE_GIVEN_NAME,
        familyName: cognito.ProviderAttribute.GOOGLE_FAMILY_NAME,
        profilePicture: cognito.ProviderAttribute.GOOGLE_PICTURE,
      },
    });

    // SPA client: no secret. Email/password uses USER_PASSWORD_AUTH (the
    // migration trigger needs the password); Google uses the hosted code flow.
    const webClient = userPool.addClient('WebClient', {
      authFlows: { userSrp: true, userPassword: true },
      preventUserExistenceErrors: true,
      supportedIdentityProviders: [
        cognito.UserPoolClientIdentityProvider.COGNITO,
        cognito.UserPoolClientIdentityProvider.GOOGLE,
      ],
      oAuth: {
        flows: { authorizationCodeGrant: true },
        scopes: [cognito.OAuthScope.EMAIL, cognito.OAuthScope.OPENID, cognito.OAuthScope.PROFILE],
        callbackUrls: [
          ...SITE_ORIGINS.map((o) => `${o}/`),
          ...SITE_ORIGINS.filter((o) => o.startsWith('https://')).map((o) => `${o}${TEST_PATH}`),
        ],
        logoutUrls: SITE_ORIGINS.map((o) => `${o}/`),
      },
      accessTokenValidity: cdk.Duration.hours(1),
      idTokenValidity: cdk.Duration.hours(1),
      refreshTokenValidity: cdk.Duration.days(30),
      // The default, set explicitly: the device limit revokes evicted sessions'
      // refresh tokens, and the apps revoke their own old tokens with RevokeToken.
      enableTokenRevocation: true,
    });
    webClient.node.addDependency(googleProvider);

    // Managed login shows its pages only to an app client with a style. Google
    // sign-in goes straight to Google, but error and logout pages still render,
    // so give the one web client Cognito's default style.
    new cognito.CfnManagedLoginBranding(this, 'WebClientLoginStyle', {
      userPoolId: userPool.userPoolId,
      clientId: webClient.userPoolClientId,
      useCognitoProvidedValues: true,
    });
    // Both domains must be on managed login before the device limit switches on.
    sessionLimit.node.addDependency(userPoolDomain, authDomain);

    // -----------------------------------------------------------------
    // HTTP API + Lambda skeleton
    // -----------------------------------------------------------------
    const apiFn = new lambda.Function(this, 'ApiFn', {
      runtime: lambda.Runtime.NODEJS_24_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda/api')),
      environment: { TABLE_NAME: table.tableName, USER_POOL_ID: userPool.userPoolId },
      timeout: cdk.Duration.seconds(10),
      memorySize: 256,
    });
    table.grantReadWriteData(apiFn);
    userPool.grant(apiFn, 'cognito-idp:AdminDeleteUser'); // DELETE /v1/me

    const httpApi = new apigwv2.HttpApi(this, 'StudyHubApi', {
      corsPreflight: {
        allowOrigins: SITE_ORIGINS,
        allowMethods: [
          apigwv2.CorsHttpMethod.GET,
          apigwv2.CorsHttpMethod.PUT,
          apigwv2.CorsHttpMethod.PATCH,
          apigwv2.CorsHttpMethod.DELETE,
          apigwv2.CorsHttpMethod.POST,
          apigwv2.CorsHttpMethod.OPTIONS,
        ],
        allowHeaders: ['Authorization', 'Content-Type'],
        maxAge: cdk.Duration.hours(1),
      },
    });

    const integration = new HttpLambdaIntegration('ApiIntegration', apiFn);
    const authorizer = new HttpJwtAuthorizer('JwtAuthorizer', userPool.userPoolProviderUrl, {
      jwtAudience: [webClient.userPoolClientId],
    });

    // Public
    httpApi.addRoutes({
      path: '/v1/health',
      methods: [apigwv2.HttpMethod.GET],
      integration,
    });

    // The email list: the homepage's readiness check (score plus a study
    // plan) and the newsletter sign-up box, sent from nico@nico-tek.com (a
    // verified identity)
    const leadRoutes = ['/v1/leads', '/v1/newsletter', '/v1/leads/unsubscribe'].flatMap((p) =>
      httpApi.addRoutes({ path: p, methods: [apigwv2.HttpMethod.POST], integration })
    );
    apiFn.addToRolePolicy(
      new iam.PolicyStatement({
        actions: ['ses:SendEmail'],
        resources: [`arn:aws:ses:${this.region}:${this.account}:identity/nico-tek.com`],
      })
    );
    // Keep the public form from being hammered
    const stage = httpApi.defaultStage!.node.defaultChild as apigwv2.CfnStage;
    stage.addPropertyOverride('RouteSettings', {
      'POST /v1/leads': { ThrottlingRateLimit: 5, ThrottlingBurstLimit: 10 },
      'POST /v1/newsletter': { ThrottlingRateLimit: 5, ThrottlingBurstLimit: 10 },
    });
    leadRoutes.forEach((r) => stage.node.addDependency(r)); // the route must exist first

    // Follow-up emails to the readiness list (lambda/api/campaigns.js), sent
    // once each at 9:00 Eastern (14:00 UTC after daylight saving ends)
    const sesSend = new iam.PolicyStatement({
      actions: ['ses:SendEmail'],
      resources: [`arn:aws:ses:${this.region}:${this.account}:identity/nico-tek.com`],
    });
    const leadEmailsFn = new lambda.Function(this, 'LeadEmailsFn', {
      runtime: lambda.Runtime.NODEJS_24_X,
      handler: 'campaigns.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda/api')),
      environment: { TABLE_NAME: table.tableName, API_URL: httpApi.apiEndpoint },
      timeout: cdk.Duration.minutes(10),
      memorySize: 256,
      reservedConcurrentExecutions: 1, // one run at a time
    });
    table.grantReadWriteData(leadEmailsFn);
    leadEmailsFn.addToRolePolicy(sesSend);
    for (const { id, day } of [
      { id: 'day3', day: '4' }, // Wednesday
      { id: '48-hours', day: '5' }, // Thursday
      { id: 'last-day', day: '6' }, // Friday
    ]) {
      new events.Rule(this, `LeadEmails-${id}`, {
        description: `Readiness list follow-up email: ${id}`,
        schedule: events.Schedule.cron({ minute: '0', hour: '14', day, month: '11', year: '2026' }),
        targets: [new eventsTargets.LambdaFunction(leadEmailsFn, { event: events.RuleTargetInput.fromObject({ campaign: id }) })],
      });
    }
    new cdk.CfnOutput(this, 'LeadEmailsFunctionName', { value: leadEmailsFn.functionName });

    // Weekly newsletter (lambda/api/newsletter.js). Issues are Markdown files
    // uploaded by `./deploy.sh newsletter`; Monday's run emails Nico a preview
    // (or a reminder), Tuesday's sends the issue that's due.
    const newsletterBucket = new s3.Bucket(this, 'NewsletterBucket', {
      blockPublicAccess: s3.BlockPublicAccess.BLOCK_ALL,
      encryption: s3.BucketEncryption.S3_MANAGED,
      enforceSSL: true,
      versioned: true,
      removalPolicy: cdk.RemovalPolicy.RETAIN,
    });
    const newsletterFn = new lambda.Function(this, 'NewsletterFn', {
      runtime: lambda.Runtime.NODEJS_24_X,
      handler: 'newsletter.handler',
      code: lambda.Code.fromAsset(path.join(__dirname, '../lambda/api')),
      environment: { TABLE_NAME: table.tableName, API_URL: httpApi.apiEndpoint, NEWSLETTER_BUCKET: newsletterBucket.bucketName },
      timeout: cdk.Duration.minutes(15),
      memorySize: 256,
      reservedConcurrentExecutions: 1, // one run at a time
    });
    table.grantReadWriteData(newsletterFn);
    newsletterBucket.grantRead(newsletterFn);
    newsletterFn.addToRolePolicy(sesSend);
    const schedulerRole = new iam.Role(this, 'NewsletterSchedulerRole', {
      assumedBy: new iam.ServicePrincipal('scheduler.amazonaws.com'),
    });
    newsletterFn.grantInvoke(schedulerRole);
    for (const { id, day, action } of [
      { id: 'NewsletterRemind', day: 'MON', action: 'remind' },
      { id: 'NewsletterSend', day: 'TUE', action: 'send' },
    ]) {
      new scheduler.CfnSchedule(this, id, {
        description: `Weekly newsletter: ${action}`,
        scheduleExpression: `cron(0 9 ? * ${day} *)`,
        scheduleExpressionTimezone: 'America/New_York',
        flexibleTimeWindow: { mode: 'OFF' },
        target: {
          arn: newsletterFn.functionArn,
          roleArn: schedulerRole.roleArn,
          input: JSON.stringify({ action }),
          retryPolicy: { maximumRetryAttempts: 2 },
        },
      });
    }
    new cdk.CfnOutput(this, 'NewsletterBucketName', { value: newsletterBucket.bucketName });
    new cdk.CfnOutput(this, 'NewsletterFunctionName', { value: newsletterFn.functionName });

    // Authenticated
    for (const route of [
      { path: '/v1/me', methods: [apigwv2.HttpMethod.GET, apigwv2.HttpMethod.PATCH, apigwv2.HttpMethod.DELETE] },
      { path: '/v1/progress/{certId}', methods: [apigwv2.HttpMethod.GET, apigwv2.HttpMethod.PUT] },
    ]) {
      httpApi.addRoutes({ ...route, integration, authorizer });
    }

    // -----------------------------------------------------------------
    // Payments (Stripe checkout, billing portal, webhook). The apps send their
    // Cognito ID token; purchases and entitlements are stored in the table.
    // Secret "study-hub/billing" = { stripeApiKey, stripeWebhookSecret },
    // populated by the owner, never in git.
    // -----------------------------------------------------------------
    const billingSecret = secretsmanager.Secret.fromSecretNameV2(this, 'BillingSecret', 'study-hub/billing');
    const callablesDir = path.join(__dirname, '../lambda/callables');
    assertLambdaDepsInstalled(callablesDir);
    const callablesFn = new lambda.Function(this, 'CallablesFn', {
      runtime: lambda.Runtime.NODEJS_22_X,
      handler: 'index.handler',
      code: lambda.Code.fromAsset(callablesDir),
      environment: {
        SECRET_ID: 'study-hub/billing',
        TABLE_NAME: table.tableName,
        USER_POOL_ID: userPool.userPoolId,
        USER_POOL_CLIENT_ID: webClient.userPoolClientId,
        ...loadPriceEnv(),
      },
      timeout: cdk.Duration.seconds(20),
      memorySize: 512,
    });
    billingSecret.grantRead(callablesFn);
    table.grantReadWriteData(callablesFn);

    const callablesIntegration = new HttpLambdaIntegration('CallablesIntegration', callablesFn);
    httpApi.addRoutes({
      path: '/callable/{name}',
      methods: [apigwv2.HttpMethod.POST],
      integration: callablesIntegration,
    });
    httpApi.addRoutes({
      path: '/stripe/webhook',
      methods: [apigwv2.HttpMethod.POST],
      integration: callablesIntegration,
    });

    // -----------------------------------------------------------------
    // Outputs — the frontends consume these in Phase 2
    // -----------------------------------------------------------------
    new cdk.CfnOutput(this, 'UserPoolId', { value: userPool.userPoolId });
    new cdk.CfnOutput(this, 'UserPoolClientId', { value: webClient.userPoolClientId });
    new cdk.CfnOutput(this, 'HostedUiBaseUrl', { value: userPoolDomain.baseUrl() });
    new cdk.CfnOutput(this, 'AuthBaseUrl', { value: `https://${authDomainName}` });
    new cdk.CfnOutput(this, 'GoogleRedirectUri', { value: `https://${authDomainName}/oauth2/idpresponse` });
    new cdk.CfnOutput(this, 'ApiUrl', { value: httpApi.apiEndpoint });
    new cdk.CfnOutput(this, 'TableName', { value: table.tableName });
    new cdk.CfnOutput(this, 'CallableBaseUrl', { value: `${httpApi.apiEndpoint}/callable` });
    new cdk.CfnOutput(this, 'StripeWebhookUrl', { value: `${httpApi.apiEndpoint}/stripe/webhook` });
  }
}
