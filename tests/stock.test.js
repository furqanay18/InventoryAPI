const { test, describe, before, after } = require('node:test');
const assert = require('node:assert');

const app = require('../server');
const { calculateRemaining, ValidationError } = require('../stock');

describe('calculateRemaining', () => {
  test('valid case: quantity 100, sold 30 gives remaining 70', () => {
    assert.strictEqual(calculateRemaining(100, 30), 70);
  });

  test('invalid case: quantity 10, sold 15 throws a validation error', () => {
    assert.throws(() => calculateRemaining(10, 15), ValidationError);
  });

  test('boundary cases: everything sold, and zero stock', () => {
    assert.strictEqual(calculateRemaining(50, 50), 0);
    assert.strictEqual(calculateRemaining(0, 0), 0);
  });
});

describe('HTTP API', () => {
  let server;
  let baseUrl;

  before(async () => {
    // Port 0 picks any free port, so tests work even if port 3000 is in use.
    await new Promise((resolve) => {
      server = app.listen(0, resolve);
    });
    baseUrl = `http://localhost:${server.address().port}`;
  });

  after(() => {
    server.close();
    server.closeAllConnections();
  });

  // Sends a raw string body to POST /stock.
  function postStock(body) {
    return fetch(`${baseUrl}/stock`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
    });
  }

  test('GET /health returns 200 and running status', async () => {
    const response = await fetch(`${baseUrl}/health`);

    assert.strictEqual(response.status, 200);
    assert.deepStrictEqual(await response.json(), { status: 'running' });
  });

  test('POST /stock returns 200 and the remaining stock', async () => {
    const response = await postStock('{"quantity": 100, "sold": 30}');

    assert.strictEqual(response.status, 200);
    assert.deepStrictEqual(await response.json(), {
      quantity: 100,
      sold: 30,
      remaining: 70,
    });
  });

  // Each entry: [description, request body, expected error message]
  const invalidCases = [
    ['sold exceeds quantity', '{"quantity": 10, "sold": 15}', 'sold cannot exceed quantity'],
    ['quantity is missing', '{"sold": 5}', 'quantity is required'],
    ['sold is missing', '{"quantity": 10}', 'sold is required'],
    ['decimal value', '{"quantity": 10.5, "sold": 5}', 'quantity must be a non-negative integer'],
    ['string value', '{"quantity": "10", "sold": 5}', 'quantity must be a non-negative integer'],
    ['null value', '{"quantity": 10, "sold": null}', 'sold must be a non-negative integer'],
    ['negative value', '{"quantity": 10, "sold": -1}', 'sold must be a non-negative integer'],
    ['malformed JSON', '{"quantity": 10,', 'Request body must be valid JSON'],
    ['empty body', '', 'quantity is required'],
  ];

  for (const [description, body, expectedError] of invalidCases) {
    test(`POST /stock returns 400: ${description}`, async () => {
      const response = await postStock(body);

      assert.strictEqual(response.status, 400);
      assert.deepStrictEqual(await response.json(), { error: expectedError });
    });
  }
});
