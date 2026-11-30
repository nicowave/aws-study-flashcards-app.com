// The small part of Node.js the practice runner provides (Lambda-style code).

declare namespace NodeJS {
  interface ProcessEnv { [key: string]: string | undefined; }
  interface Process {
    env: ProcessEnv;
    argv: string[];
    exitCode: number | undefined;
    platform: string;
    version: string;
    cwd(): string;
    exit(code?: number): never;
  }
}

declare var process: NodeJS.Process;

declare module 'node:process' {
  const process: NodeJS.Process;
  export default process;
  export const env: NodeJS.ProcessEnv;
  export const argv: string[];
  export function exit(code?: number): never;
  export function cwd(): string;
}
declare module 'process' {
  export * from 'node:process';
  export { default } from 'node:process';
}

declare module 'node:crypto' {
  export function randomUUID(): string;
  export function getRandomValues<T extends ArrayBufferView>(array: T): T;
}
declare module 'crypto' {
  export * from 'node:crypto';
}

/** Lambda's context object, the handler's second argument. */
interface LambdaContext {
  functionName: string;
  functionVersion: string;
  invokedFunctionArn: string;
  memoryLimitInMB: string;
  awsRequestId: string;
  logGroupName: string;
  logStreamName: string;
  getRemainingTimeInMillis(): number;
}

// The event and context types from @types/aws-lambda (type-only: import type { ... } from 'aws-lambda')
declare module 'aws-lambda' {
  export interface Context extends LambdaContext {}
  export type Handler<TEvent = any, TResult = any> = (event: TEvent, context: Context) => Promise<TResult>;
  export interface APIGatewayProxyEventV2 {
    version: '2.0';
    routeKey: string;
    rawPath: string;
    rawQueryString: string;
    cookies?: string[];
    headers: Record<string, string | undefined>;
    queryStringParameters?: Record<string, string | undefined>;
    pathParameters?: Record<string, string | undefined>;
    body?: string;
    isBase64Encoded: boolean;
    requestContext: {
      accountId: string;
      apiId: string;
      domainName: string;
      domainPrefix: string;
      http: { method: string; path: string; protocol: string; sourceIp: string; userAgent: string };
      requestId: string;
      routeKey: string;
      stage: string;
      time: string;
      timeEpoch: number;
    };
  }
  export interface APIGatewayProxyEventV2WithJWTAuthorizer extends APIGatewayProxyEventV2 {
    requestContext: APIGatewayProxyEventV2['requestContext'] & {
      authorizer: { jwt: { claims: Record<string, string | number | boolean | string[]>; scopes: string[] | null } };
    };
  }
  export interface APIGatewayProxyStructuredResultV2 {
    statusCode?: number;
    headers?: Record<string, string | number | boolean>;
    body?: string;
    isBase64Encoded?: boolean;
    cookies?: string[];
  }
  export type APIGatewayProxyResultV2<T = never> = APIGatewayProxyStructuredResultV2 | string | T;
  export type APIGatewayProxyHandlerV2 = Handler<APIGatewayProxyEventV2, APIGatewayProxyResultV2>;
  export interface ScheduledEvent {
    version: string; id: string; 'detail-type': 'Scheduled Event'; source: 'aws.events' | 'aws.scheduler'; account: string;
    time: string; region: string; resources: string[]; detail: Record<string, unknown>;
  }
  // Amazon SQS, as @types/aws-lambda types it: a batch of records, and the partial batch response
  export interface SQSRecordAttributes {
    ApproximateReceiveCount: string;
    SentTimestamp: string;
    SenderId: string;
    ApproximateFirstReceiveTimestamp: string;
    AWSTraceHeader?: string;
    SequenceNumber?: string;
    MessageGroupId?: string;
    MessageDeduplicationId?: string;
    DeadLetterQueueSourceArn?: string;
  }
  export interface SQSMessageAttribute { stringValue?: string; binaryValue?: string; stringListValues?: string[]; binaryListValues?: string[]; dataType: string; }
  export type SQSMessageAttributes = Record<string, SQSMessageAttribute>;
  export interface SQSRecord {
    messageId: string;
    receiptHandle: string;
    body: string;
    attributes: SQSRecordAttributes;
    messageAttributes: SQSMessageAttributes;
    md5OfBody: string;
    md5OfMessageAttributes?: string;
    eventSource: string;
    eventSourceARN: string;
    awsRegion: string;
  }
  export interface SQSEvent { Records: SQSRecord[]; }
  export interface SQSBatchItemFailure { itemIdentifier: string; }
  export interface SQSBatchResponse { batchItemFailures: SQSBatchItemFailure[]; }
  export type SQSHandler = Handler<SQSEvent, SQSBatchResponse | void>;
  export interface S3Event {
    Records: {
      eventName: string; eventTime: string; awsRegion: string;
      s3: { bucket: { name: string; arn: string }; object: { key: string; size: number; eTag: string } };
    }[];
  }
}

// node:test and node:assert, the parts the practice runner has (see nodeTest.js)
declare module 'node:test' {
  type Done = (error?: unknown) => void;
  type TestFn = (t: TestContext, done: Done) => void | Promise<void>;
  type SuiteFn = () => void | Promise<void>;
  type HookFn = (t: { name: string }, done: Done) => unknown;
  interface TestOptions {
    /** true, or the reason why */
    skip?: boolean | string;
    todo?: boolean | string;
    /** Milliseconds after which the test fails */
    timeout?: number;
  }
  interface TestContext {
    readonly name: string;
    readonly fullName: string;
    /** Mocks made here are put back when the test ends */
    readonly mock: MockTracker;
    /** node:assert's functions (equal() and deepEqual() compare with ==, as in node:assert) */
    readonly assert: Omit<typeof import('node:assert/strict').default, 'strict' | 'AssertionError'>;
    skip(message?: string): void;
    todo(message?: string): void;
    diagnostic(message: string): void;
  }
  interface Register<F> {
    (name: string, fn?: F): Promise<void>;
    (name: string, options: TestOptions, fn?: F): Promise<void>;
    (fn: F): Promise<void>;
    (options: TestOptions, fn?: F): Promise<void>;
    skip: Register<F>;
    todo: Register<F>;
  }

  interface MockCall<A extends unknown[] = any[], R = any> {
    arguments: A;
    result: R | undefined;
    error: unknown;
    stack: Error;
    target: unknown;
    this: unknown;
  }
  interface MockFunctionContext<F extends (...args: any[]) => any> {
    readonly calls: MockCall<Parameters<F>, ReturnType<F>>[];
    callCount(): number;
    mockImplementation(implementation: F): void;
    mockImplementationOnce(implementation: F, onCall?: number): void;
    resetCalls(): void;
    restore(): void;
  }
  type Mock<F extends (...args: any[]) => any> = F & { mock: MockFunctionContext<F> };
  interface MockOptions { times?: number; }
  interface MockTracker {
    fn<F extends (...args: any[]) => any = (...args: any[]) => any>(original?: F, options?: MockOptions): Mock<F>;
    fn<F extends (...args: any[]) => any>(original: F, implementation: F, options?: MockOptions): Mock<F>;
    method<T extends object, K extends keyof T>(object: T, methodName: K, options?: MockOptions): T[K] extends (...args: any[]) => any ? Mock<T[K]> : never;
    method<T extends object, K extends keyof T>(object: T, methodName: K, implementation: (...args: any[]) => any, options?: MockOptions): T[K] extends (...args: any[]) => any ? Mock<T[K]> : never;
    /** Puts every mocked method back and forgets the mocks */
    reset(): void;
    restoreAll(): void;
  }

  export const test: Register<TestFn>;
  export const it: Register<TestFn>;
  export const describe: Register<SuiteFn>;
  export const suite: Register<SuiteFn>;
  export function before(fn: HookFn): void;
  export function after(fn: HookFn): void;
  export function beforeEach(fn: HookFn): void;
  export function afterEach(fn: HookFn): void;
  export const mock: MockTracker;
  export type { TestContext, TestOptions, Mock, MockCall, MockFunctionContext, MockTracker };
  export default test;
}

declare module 'node:assert/strict' {
  type Expected = RegExp | (new (...args: any[]) => unknown) | ((error: any) => boolean) | Record<string, unknown> | Error;
  class AssertionError extends Error {
    code: 'ERR_ASSERTION';
    actual: unknown;
    expected: unknown;
    operator: string;
    generatedMessage: boolean;
  }
  interface Assert {
    (value: unknown, message?: string | Error): asserts value;
    ok(value: unknown, message?: string | Error): asserts value;
    equal<T>(actual: unknown, expected: T, message?: string | Error): asserts actual is T;
    strictEqual<T>(actual: unknown, expected: T, message?: string | Error): asserts actual is T;
    notEqual(actual: unknown, expected: unknown, message?: string | Error): void;
    notStrictEqual(actual: unknown, expected: unknown, message?: string | Error): void;
    deepEqual<T>(actual: unknown, expected: T, message?: string | Error): asserts actual is T;
    deepStrictEqual<T>(actual: unknown, expected: T, message?: string | Error): asserts actual is T;
    notDeepEqual(actual: unknown, expected: unknown, message?: string | Error): void;
    notDeepStrictEqual(actual: unknown, expected: unknown, message?: string | Error): void;
    throws(fn: () => unknown, message?: string | Error): void;
    throws(fn: () => unknown, expected: Expected, message?: string | Error): void;
    doesNotThrow(fn: () => unknown, message?: string | Error): void;
    rejects(promiseFn: Promise<unknown> | (() => Promise<unknown>), message?: string | Error): Promise<void>;
    rejects(promiseFn: Promise<unknown> | (() => Promise<unknown>), expected: Expected, message?: string | Error): Promise<void>;
    doesNotReject(promiseFn: Promise<unknown> | (() => Promise<unknown>), message?: string | Error): Promise<void>;
    match(value: string, regexp: RegExp, message?: string | Error): void;
    doesNotMatch(value: string, regexp: RegExp, message?: string | Error): void;
    fail(message?: string | Error): never;
    AssertionError: typeof AssertionError;
    strict: Assert;
  }
  const assert: Assert;
  export default assert;
  export { AssertionError };
  export const ok: Assert['ok'];
  export const equal: Assert['equal'];
  export const strictEqual: Assert['strictEqual'];
  export const notEqual: Assert['notEqual'];
  export const notStrictEqual: Assert['notStrictEqual'];
  export const deepEqual: Assert['deepEqual'];
  export const deepStrictEqual: Assert['deepStrictEqual'];
  export const notDeepEqual: Assert['notDeepEqual'];
  export const notDeepStrictEqual: Assert['notDeepStrictEqual'];
  export const throws: Assert['throws'];
  export const doesNotThrow: Assert['doesNotThrow'];
  export const rejects: Assert['rejects'];
  export const doesNotReject: Assert['doesNotReject'];
  export const match: Assert['match'];
  export const doesNotMatch: Assert['doesNotMatch'];
  export const fail: Assert['fail'];
  export const strict: Assert;
}
declare module 'assert/strict' {
  export * from 'node:assert/strict';
  export { default } from 'node:assert/strict';
}
// Plain node:assert compares with == in equal() and deepEqual(); the types are the same
declare module 'node:assert' {
  export * from 'node:assert/strict';
  export { default } from 'node:assert/strict';
}
declare module 'assert' {
  export * from 'node:assert/strict';
  export { default } from 'node:assert/strict';
}
