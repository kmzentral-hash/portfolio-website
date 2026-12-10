const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const test = require('node:test');
const vm = require('node:vm');

const source = fs.readFileSync(path.join(__dirname, '..', 'assets', 'main.js'), 'utf8');

function createHarness(fetchImpl, valid = true) {
  const listeners = new Map();
  const elements = {};
  const submitButton = { disabled: false };
  const form = {
    action: 'https://formspree.io/f/xgayorvl',
    method: 'post',
    resetCount: 0,
    addEventListener: (name, handler) => listeners.set(`form:${name}`, handler),
    querySelector: () => submitButton,
    reportValidity: () => valid,
    reset() {
      this.resetCount += 1;
    },
  };
  const menu = {
    hidden: true,
    addEventListener: (name, handler) => listeners.set(`menu:${name}`, handler),
    setAttribute() {},
  };
  const nav = {
    hidden: true,
    addEventListener: (name, handler) => listeners.set(`nav:${name}`, handler),
  };
  const draft = { value: '', focus() {}, select() {} };
  const status = {
    textContent: '',
    role: '',
    setAttribute(name, value) {
      if (name === 'role') this.role = value;
    },
  };
  const topic = { value: 'Lokale KI' };
  const message = { value: 'Bestehende Nachricht' };
  for (const [id, element] of Object.entries({
    menu,
    navigation: nav,
    checklist: null,
    contact: form,
    draft,
    'contact-status': status,
    prepare: {
      addEventListener: (name, handler) => listeners.set(`prepare:${name}`, handler),
    },
    copy: {
      addEventListener: (name, handler) => listeners.set(`copy:${name}`, handler),
    },
    topic,
    message,
  })) {
    elements[`#${id}`] = element;
  }

  class TestFormData {
    constructor(formElement) {
      this.form = formElement;
    }
  }

  const context = {
    document: {
      querySelector: (selector) => elements[selector] || null,
      addEventListener() {},
    },
    window: {
      matchMedia: () => ({ matches: false, addEventListener() {} }),
    },
    navigator: { clipboard: { writeText: async () => {} } },
    fetch: fetchImpl,
    FormData: TestFormData,
  };
  vm.runInNewContext(source, context);
  return { draft, form, listeners, message, status, submitButton, topic };
}

test('AJAX posts named form data and reports Formspree acceptance without claiming delivery', async () => {
  let request;
  const harness = createHarness(async (url, options) => {
    request = { url, options };
    return { ok: true, json: async () => ({ ok: true }) };
  });

  await harness.listeners.get('form:submit')({ preventDefault() {} });

  assert.equal(request.url, 'https://formspree.io/f/xgayorvl');
  assert.equal(request.options.method, 'POST');
  assert.equal(request.options.headers.Accept, 'application/json');
  assert.equal(request.options.body.form, harness.form);
  assert.equal(harness.form.resetCount, 1);
  assert.equal(harness.status.role, 'status');
  assert.match(harness.status.textContent, /E-Mail-Zustellung ist damit nicht bestätigt/);
  assert.equal(harness.submitButton.disabled, false);
});

test('Formspree failures keep the user input and expose an accessible error', async () => {
  const harness = createHarness(async () => ({
    ok: false,
    json: async () => ({ errors: [{ message: 'Invalid form' }] }),
  }));

  await harness.listeners.get('form:submit')({ preventDefault() {} });

  assert.equal(harness.form.resetCount, 0);
  assert.equal(harness.topic.value, 'Lokale KI');
  assert.equal(harness.message.value, 'Bestehende Nachricht');
  assert.equal(harness.status.role, 'alert');
  assert.match(harness.status.textContent, /Invalid form/);
  assert.equal(harness.submitButton.disabled, false);
});

test('network failures keep input and local draft preparation does not submit', async () => {
  let requestCount = 0;
  const harness = createHarness(async () => {
    requestCount += 1;
    throw new Error('network');
  });

  await harness.listeners.get('prepare:click')();
  assert.match(harness.draft.value, /Bestehende Nachricht/);
  assert.match(harness.status.textContent, /nichts versendet/);
  assert.equal(requestCount, 0);

  await harness.listeners.get('form:submit')({ preventDefault() {} });

  assert.equal(requestCount, 1);
  assert.equal(harness.form.resetCount, 0);
  assert.equal(harness.message.value, 'Bestehende Nachricht');
  assert.equal(harness.status.role, 'alert');
});

test('invalid form does not send anything to Formspree', async () => {
  const harness = createHarness(async () => assert.fail('Unexpected request'), false);
  await harness.listeners.get('form:submit')({ preventDefault() {} });
  assert.equal(harness.form.resetCount, 0);
  assert.equal(harness.submitButton.disabled, false);
});
