// test-events.ts: requests the way API Gateway hands them to the function
// (an HTTP API, payload format 2.0, with a JWT authorizer).
import type { APIGatewayProxyEventV2WithJWTAuthorizer } from 'aws-lambda';

export const ANA = 'f81a2c3e-7b54-4d0a-9c61-3e5d2b8a1f07';

// PUT /progress/{deckId}, signed in as `sub`, with `body` as the text that was sent
export function putProgress(deckId: string, body: string | undefined, sub = ANA): APIGatewayProxyEventV2WithJWTAuthorizer {
  return {
    version: '2.0',
    routeKey: 'PUT /progress/{deckId}',
    rawPath: `/progress/${deckId}`,
    rawQueryString: '',
    headers: { 'content-type': 'application/json' },
    requestContext: {
      accountId: '111122223333',
      apiId: 'abc123',
      authorizer: { jwt: { claims: { sub }, scopes: null } },
      domainName: 'abc123.execute-api.us-east-1.amazonaws.com',
      domainPrefix: 'abc123',
      http: { method: 'PUT', path: `/progress/${deckId}`, protocol: 'HTTP/1.1', sourceIp: '203.0.113.20', userAgent: 'test' },
      requestId: 'test-request',
      routeKey: 'PUT /progress/{deckId}',
      stage: '$default',
      time: '30/Nov/2026:09:00:00 +0000',
      timeEpoch: Date.UTC(2026, 10, 30, 9),
    },
    pathParameters: { deckId },
    body,
    isBase64Encoded: false,
  };
}
