import Client from './client';
import * as pii from './pii';

class API {
  constructor(apiKey, options = {}) {
    this.client = new Client(apiKey, options);
    this.redactPii = Boolean(options.redactPii);
    this.piiRules = options.piiRules;
  }

  async detect(text, options = {}) {
    if (Array.isArray(text)) {
      process.emitWarning(
        'detect() called with an array is deprecated. Use detectBatch() instead.',
        'DeprecationWarning',
        'DETECT_ARRAY_DEPRECATION',
      );
      return this.detectBatch(text, options);
    }

    const q = this.shouldRedact(options) ? pii.redactText(text, this.rulesFor(options)) : text;
    return this.client.post('detect', { q });
  }

  async detectBatch(texts, options = {}) {
    const q = this.shouldRedact(options)
      ? texts.map((text) => pii.redactText(text, this.rulesFor(options)))
      : texts;
    return this.client.post('detect-batch', { q });
  }

  rulesFor(options) {
    return options.piiRules || this.piiRules;
  }

  async detectCode(text, options = {}) {
    const results = await this.detect(text, options);

    return results[0]?.language || null;
  }

  shouldRedact(options) {
    if (Object.prototype.hasOwnProperty.call(options, 'redactPii')) {
      return Boolean(options.redactPii);
    }
    return this.redactPii;
  }

  async languages() {
    return this.client.get('languages');
  }

  async accountStatus() {
    return this.client.get('account/status');
  }

  // @deprecated
  async userStatus() {
    process.emitWarning(
      'userStatus() is deprecated. Use accountStatus() instead.',
      'DeprecationWarning',
      'USER_STATUS_DEPRECATION',
    );

    return this.accountStatus();
  }
}

API.pii = pii;

module.exports = API;
