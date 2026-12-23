const assert = require('node:assert/strict');
const http = require('node:http');
const DetectLanguage = require('../src');

describe('detect redactPii', () => {
  let server;
  let lastBody;
  let port;

  before(async () => {
    server = http.createServer((req, res) => {
      const chunks = [];
      req.on('data', (c) => chunks.push(c));
      req.on('end', () => {
        lastBody = JSON.parse(Buffer.concat(chunks).toString('utf8'));
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify([{ language: 'en', score: 0.9 }]));
      });
    });
    await new Promise((resolve) => {
      server.listen(0, '127.0.0.1', resolve);
    });
    port = server.address().port;
  });

  after(() => server.close());

  it('sends placeholders instead of raw PII', async () => {
    const client = new DetectLanguage('test-key', {
      protocol: 'http',
      host: `127.0.0.1:${port}`,
      apiVersion: 'v3',
      redactPii: true,
    });
    await client.detect('Email help@acme.com about the invoice');
    assert.equal(lastBody.q.includes('help@acme.com'), false);
    assert.equal(lastBody.q.includes('[email:1]'), true);
  });

  it('leaves PII in place when the flag is off', async () => {
    const client = new DetectLanguage('test-key', {
      protocol: 'http',
      host: `127.0.0.1:${port}`,
      apiVersion: 'v3',
    });
    await client.detect('Email help@acme.com about the invoice');
    assert.equal(lastBody.q.includes('help@acme.com'), true);
  });
});
