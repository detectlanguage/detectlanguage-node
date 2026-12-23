const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const pii = require('../src/pii');

const vectors = JSON.parse(fs.readFileSync(path.join(__dirname, 'pii_vectors.json'), 'utf8'));

describe('pii vectors', () => {
  vectors.forEach((v) => {
    it(v.id, () => {
      const got = pii.detect(v.text);
      assert.deepEqual(got.spans, v.spans);
      const red = pii.redact(v.text, got.spans);
      assert.equal(red.text, v.redacted_text);
      assert.deepEqual(red.restore, v.restore);
      const back = pii.restore(red.text, red.restore);
      assert.equal(back.text, v.text);
      assert.deepEqual(back.missing, []);
    });
  });

  it('adds a custom rule', () => {
    const red = pii.redact('Order ORD-20261221-8842 for help@acme.com', undefined, {
      extra: [{ type: 'order_id', pattern: /\bORD-\d{8}-\d+\b/g }],
    });
    assert.equal(red.text, 'Order [order_id:1] for [email:1]');
  });

  it('overrides a default rule', () => {
    const got = pii.detect('Mail help@acme.com or other@example.org', {
      override: [{ type: 'email', pattern: /help@acme\.com/g }],
    });
    assert.equal(got.spans.length, 1);
    assert.equal(got.spans[0].text, 'help@acme.com');
  });

  it('disables a default rule', () => {
    const got = pii.detect('Call +370 612 34567', { disable: ['phone'] });
    assert.deepEqual(got.spans, []);
  });

  it('reports rewritten placeholders', () => {
    const red = pii.redact('Card 4111 1111 1111 1111');
    const rewritten = red.text.replace('[credit_card:1]', '[Kreditkarte]');
    const back = pii.restore(rewritten, red.restore);
    assert.equal(back.text, rewritten);
    assert.deepEqual(back.missing, ['[credit_card:1]']);
  });
});
