'use strict';

const menu = document.querySelector('#menu');
const nav = document.querySelector('#navigation');
const mobile = window.matchMedia('(max-width: 850px)');

function syncMenu() {
  menu.hidden = !mobile.matches;
  nav.hidden = mobile.matches;
  menu.setAttribute('aria-expanded', 'false');
}

if (menu && nav) {
  syncMenu();
  mobile.addEventListener('change', syncMenu);
  menu.addEventListener('click', () => {
    nav.hidden = !nav.hidden;
    menu.setAttribute('aria-expanded', String(!nav.hidden));
  });
  nav.addEventListener('click', (event) => {
    if (mobile.matches && event.target.closest('a')) syncMenu();
  });
  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && mobile.matches && !nav.hidden) {
      syncMenu();
      menu.focus();
    }
  });
}

const check = document.querySelector('#checklist');
const suggestions = [
  'Softwarekosten- und Open-Source-Analyse',
  'Persönliche KI-Beratung',
  'Lokale Verarbeitung und Datenschutzkonzept',
  'Prozessautomatisierung',
  'Hardware- und Ressourcenanalyse',
];

if (check) {
  check.addEventListener('change', () => {
    const selected = [...check.querySelectorAll('input:checked')]
      .map((input) => suggestions[Number(input.value)]);
    document.querySelector('#recommendation').textContent = selected.length
      ? 'Mögliche Ansatzpunkte: ' + selected.join(' · ')
      : 'Wählen Sie mindestens einen Punkt für eine erste Orientierung.';
  });
}

const form = document.querySelector('#contact');

if (form) {
  const draft = document.querySelector('#draft');
  const status = document.querySelector('#contact-status');
  const emailField = document.querySelector('#contact-email');
  const emailError = document.querySelector('#contact-email-error');
  const submitButton = form.querySelector('button[type="submit"]');
  let isSubmitting = false;

  function setContactStatus(message, isError = false) {
    status.textContent = message;
    status.setAttribute('role', isError ? 'alert' : 'status');
  }

  function validateEmail() {
    const validity = emailField.validity;
    const message = validity.valueMissing
      ? 'Bitte geben Sie Ihre E-Mail-Adresse ein.'
      : validity.typeMismatch
        ? 'Bitte geben Sie eine gültige E-Mail-Adresse ein.'
        : validity.tooLong
          ? 'Die E-Mail-Adresse darf höchstens 254 Zeichen enthalten.'
          : '';
    emailError.textContent = message;
    emailError.hidden = !message;
    emailField.setAttribute('aria-invalid', String(Boolean(message)));
    return emailField.checkValidity();
  }

  emailField.addEventListener('invalid', validateEmail);
  emailField.addEventListener('input', () => {
    if (!emailError.hidden) validateEmail();
  });

  document.querySelector('#prepare').addEventListener('click', () => {
    draft.value = 'Guten Tag Mauswerk AI,\n\nich interessiere mich für eine kostenfreie Erstberatung.\nBereich: '
      + document.querySelector('#topic').value
      + '\nE-Mail: '
      + emailField.value.trim()
      + '\n\nMein Vorhaben:\n'
      + document.querySelector('#message').value.trim();
    setContactStatus('Anfrage lokal vorbereitet. Es wurde nichts versendet.');
  });

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    if (isSubmitting || !validateEmail() || !form.reportValidity()) return;

    isSubmitting = true;
    submitButton.disabled = true;
    setContactStatus('Anfrage wird an Formspree übermittelt.');

    try {
      const response = await fetch(form.action, {
        method: form.method.toUpperCase(),
        headers: { Accept: 'application/json' },
        body: new FormData(form),
      });
      let result = null;
      try {
        result = await response.json();
      } catch {
        result = null;
      }

      const errors = result && Array.isArray(result.errors)
        ? result.errors
          .map((error) => error && typeof error.message === 'string' ? error.message : '')
          .filter(Boolean)
        : [];
      if (!response.ok || (result && result.ok === false) || errors.length) {
        setContactStatus(
          errors.length
            ? `Formspree hat die Anfrage abgelehnt: ${errors.join(' ')}`
            : 'Formspree hat die Anfrage nicht angenommen. Ihre Eingaben bleiben erhalten; bitte versuchen Sie es erneut.',
          true,
        );
        return;
      }

      form.reset();
      setContactStatus('Formspree hat die Anfrage angenommen. Die E-Mail-Zustellung ist damit nicht bestätigt.');
    } catch {
      setContactStatus(
        'Die Verbindung zu Formspree ist fehlgeschlagen. Ihre Eingaben bleiben erhalten; bitte versuchen Sie es erneut.',
        true,
      );
    } finally {
      isSubmitting = false;
      submitButton.disabled = false;
    }
  });

  document.querySelector('#copy').addEventListener('click', async () => {
    if (!draft.value) {
      setContactStatus('Bitte zuerst eine Anfrage vorbereiten.');
      return;
    }
    try {
      await navigator.clipboard.writeText(draft.value);
      setContactStatus('Text kopiert.');
    } catch {
      draft.focus();
      draft.select();
      setContactStatus('Bitte den markierten Text manuell kopieren.');
    }
  });
}
