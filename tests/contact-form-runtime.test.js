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
  const topic = { name: 'topic', value: 'Lokale KI' };
  const email = {
    name: 'email',
    value: 'visitor@example.com',
    validity: { valueMissing: false, typeMismatch: false, tooLong: false },
    attributes: {},
    addEventListener: (name, handler) => listeners.set(`email:${name}`, handler),
    checkValidity() {
      return !this.validity.valueMissing && !this.validity.typeMismatch && !this.validity.tooLong;
    },
    setAttribute(name, value) {
      this.attributes[name] = value;
    },
  };
  const message = { name: 'message', value: 'Bestehende Nachricht' };
  const emailError = { hidden: true, textContent: '' };
  const form = {
    action: 'https://formspree.io/f/xgayorvl',
    method: 'post',
    resetCount: 0,
    fields: { topic, email, message },
    addEventListener: (name, handler) => listeners.set(`form:${name}`, handler),
    querySelector: () => submitButton,
    reportValidity: () => valid && email.checkValidity(),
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
  for (const [id, element] of Object.entries({
    menu,
    navigation: nav,
    checklist: null,
    contact: form,
    draft,
    'contact-status': status,
    'contact-email': email,
    'contact-email-error': emailError,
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
      this.values = Object.fromEntries(
        Object.entries(formElement.fields).map(([name, field]) => [name, field.value]),
      );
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
  return { draft, email, emailError, form, listeners, message, status, submitButton, topic };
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
  assert.equal(request.options.body.values.email, 'visitor@example.com');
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

test('missing email displays an accessible field error and blocks submission', async () => {
  const harness = createHarness(async () => assert.fail('Unexpected request'));
  harness.email.value = '';
  harness.email.validity.valueMissing = true;

  harness.listeners.get('email:invalid')();
  await harness.listeners.get('form:submit')({ preventDefault() {} });

  assert.equal(harness.emailError.hidden, false);
  assert.equal(harness.emailError.textContent, 'Bitte geben Sie Ihre E-Mail-Adresse ein.');
  assert.equal(harness.email.attributes['aria-invalid'], 'true');
  assert.equal(harness.form.resetCount, 0);
});

test('malformed email displays an accessible field error and blocks submission', async () => {
  const harness = createHarness(async () => assert.fail('Unexpected request'));
  harness.email.value = 'not-an-email';
  harness.email.validity.typeMismatch = true;

  harness.listeners.get('email:invalid')();
  await harness.listeners.get('form:submit')({ preventDefault() {} });

  assert.equal(harness.emailError.hidden, false);
  assert.equal(harness.emailError.textContent, 'Bitte geben Sie eine gültige E-Mail-Adresse ein.');
  assert.equal(harness.email.attributes['aria-invalid'], 'true');
  assert.equal(harness.form.resetCount, 0);

  harness.email.value = 'visitor@example.com';
  harness.email.validity.typeMismatch = false;
  harness.listeners.get('email:input')();
  assert.equal(harness.emailError.hidden, true);
  assert.equal(harness.email.attributes['aria-invalid'], 'false');
});
