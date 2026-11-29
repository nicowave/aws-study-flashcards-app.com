// gateway.ts: a pretend API Gateway for tests. It turns a request from the client
// into the event the function gets, and the function's answer into a response.
import type { APIGatewayProxyEventV2WithJWTAuthorizer, APIGatewayProxyStructuredResultV2 } from 'aws-lambda';
import type { Send } from './client.js';

type Handler = (event: APIGatewayProxyEventV2WithJWTAuthorizer) => Promise<APIGatewayProxyStructuredResultV2>;

/** A Send that calls the function directly, signed in as the user with this id. */
export function gateway(handler: Handler, sub: string): Send {
  return async (url, init) => {
    const path = new URL(url).pathname;
    const deck = path.match(/^\/progress\/([^/]+)$/);
    const routeKey = `${init.method} ${deck ? '/progress/{deckId}' : path}`;
    const now = new Date();
    const event: APIGatewayProxyEventV2WithJWTAuthorizer = {
      version: '2.0',
      routeKey,
      rawPath: path,
      rawQueryString: '',
      headers: { ...init.headers, host: 'api.example.com' },
      requestContext: {
        accountId: '111122223333',
        apiId: 'abc123',
        domainName: 'api.example.com',
        domainPrefix: 'api',
        http: { method: init.method, path, protocol: 'HTTP/1.1', sourceIp: '203.0.113.20', userAgent: 'end-to-end test' },
        requestId: 'JKJaXmPLvHcESHA=',
        routeKey,
        stage: '$default',
        time: now.toUTCString(),
        timeEpoch: now.getTime(),
        authorizer: { jwt: { claims: { sub, token_use: 'access' }, scopes: null } },
      },
      isBase64Encoded: false,
    };
    if (deck) event.pathParameters = { deckId: decodeURIComponent(deck[1]) };
    if (init.body !== undefined) event.body = init.body;

    const answer = await handler(event);
    const status = answer.statusCode ?? 200;
    return { ok: status >= 200 && status < 300, status, json: async () => JSON.parse(answer.body ?? 'null') };
  };
}
