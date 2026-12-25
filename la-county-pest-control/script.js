/* ==========================================================================
   Pacific Shield Pest Control — shared site script
   - Mobile navigation toggle
   - Quote form validation + submission (FormSubmit or demo mode)
   - FAQ accordion
   - Footer year
   No external requests. Vanilla JS only.
   ========================================================================== */

'use strict';

/* --------------------------------------------------------------------------
   QUOTE FORM ENDPOINT
   --------------------------------------------------------------------------
   BUYER: swap YOUR-EMAIL-HERE below for the inbox that should receive quote
   requests, e.g.:

       const FORM_ENDPOINT = 'https://formsubmit.co/ajax/YOUR-EMAIL-HERE';

   Then open that inbox and click the activation link in FormSubmit's
   confirmation email (sent after the first real submission attempt).
   While YOUR-EMAIL-HERE is still in place, the form runs in DEMO MODE: it
   still validates every field and shows the styled success message, but
   nothing leaves the visitor's browser. See README.md for the full steps.
   -------------------------------------------------------------------------- */
const FORM_ENDPOINT = 'https://formsubmit.co/ajax/YOUR-EMAIL-HERE';

document.addEventListener('DOMContentLoaded', function () {
  initMobileNav();
  initQuoteForms();
  initFaq();
  initFooterYear();
});

/* Mobile navigation ------------------------------------------------------ */
function initMobileNav() {
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.querySelector('.main-nav');
  if (!toggle || !nav) return;

  toggle.addEventListener('click', function () {
    var open = nav.classList.toggle('open');
    toggle.setAttribute('aria-expanded', open ? 'true' : 'false');
    toggle.setAttribute('aria-label', open ? 'Close menu' : 'Open menu');
  });

  nav.addEventListener('click', function (e) {
    if (e.target.closest('a')) {
      nav.classList.remove('open');
      toggle.setAttribute('aria-expanded', 'false');
      toggle.setAttribute('aria-label', 'Open menu');
    }
  });
}

/* Footer year ------------------------------------------------------------ */
function initFooterYear() {
  document.querySelectorAll('[data-year]').forEach(function (el) {
    el.textContent = new Date().getFullYear();
  });
}

/* FAQ accordion ---------------------------------------------------------- */
function initFaq() {
  document.querySelectorAll('.faq-item').forEach(function (item) {
    var btn = item.querySelector('.faq-q');
    if (!btn) return;
    btn.addEventListener('click', function () {
      var open = item.classList.toggle('open');
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
    });
  });
}

/* Quote forms ------------------------------------------------------------ */
var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function initQuoteForms() {
  document.querySelectorAll('form[data-quote-form]').forEach(function (form) {
    var fields = {
      name: form.querySelector('[name="name"]'),
      phone: form.querySelector('[name="phone"]'),
      email: form.querySelector('[name="email"]'),
      service: form.querySelector('[name="service"]'),
      message: form.querySelector('[name="message"]')
    };

    // Live-clear errors as the visitor fixes each field.
    Object.keys(fields).forEach(function (key) {
      var input = fields[key];
      if (!input) return;
      input.addEventListener('input', function () { clearError(input); });
      input.addEventListener('change', function () { clearError(input); });
    });

    form.addEventListener('submit', function (e) {
      e.preventDefault();
      if (!validateForm(form, fields)) return;
      submitForm(form, fields);
    });
  });
}

function fieldRow(input) {
  return input.closest('.field');
}

function setError(input, message) {
  var row = fieldRow(input);
  if (!row) return;
  row.classList.add('invalid');
  var err = row.querySelector('.field-error');
  if (err) err.textContent = message;
  input.setAttribute('aria-invalid', 'true');
}

function clearError(input) {
  var row = fieldRow(input);
  if (!row) return;
  row.classList.remove('invalid');
  input.removeAttribute('aria-invalid');
}

function digitsOnly(str) {
  return (str || '').replace(/\D/g, '');
}

function validateField(key, input) {
  var value = (input.value || '').trim();

  if (key === 'name') {
    if (value.length < 2) { setError(input, 'Please enter your full name.'); return false; }
    return true;
  }

  if (key === 'phone') {
    var digits = digitsOnly(value);
    if (digits.length === 11 && digits.charAt(0) === '1') digits = digits.slice(1);
    if (digits.length !== 10) {
      setError(input, 'Please enter a 10-digit phone number so we can reach you.');
      return false;
    }
    return true;
  }

  if (key === 'email') {
    // Email is optional on the compact form; required on the full form.
    var required = input.hasAttribute('required');
    if (!value && !required) return true;
    if (!EMAIL_RE.test(value)) { setError(input, 'Please enter a valid email address.'); return false; }
    return true;
  }

  if (key === 'service') {
    if (!value) { setError(input, 'Please choose the service you need.'); return false; }
    return true;
  }

  if (key === 'message') {
    // Optional everywhere; cap length to keep notes readable.
    if (value.length > 2000) { setError(input, 'Please keep your note under 2,000 characters.'); return false; }
    return true;
  }

  return true;
}

function validateForm(form, fields) {
  var ok = true;
  var firstBad = null;
  Object.keys(fields).forEach(function (key) {
    var input = fields[key];
    if (!input) return;
    if (!validateField(key, input)) {
      ok = false;
      if (!firstBad) firstBad = input;
    }
  });
  if (firstBad) firstBad.focus();
  return ok;
}

function formPayload(fields) {
  var data = {
    name: fields.name ? fields.name.value.trim() : '',
    phone: fields.phone ? fields.phone.value.trim() : '',
    email: fields.email ? fields.email.value.trim() : '',
    service: fields.service ? fields.service.value : '',
    message: fields.message ? fields.message.value.trim() : '',
    _subject: 'New quote request — Pacific Shield Pest Control',
    _template: 'table'
  };
  return data;
}

function submitForm(form, fields) {
  var demoMode = FORM_ENDPOINT.indexOf('YOUR-EMAIL-HERE') !== -1;
  var button = form.querySelector('button[type="submit"]');
  var originalLabel = button ? button.textContent : '';

  if (demoMode) {
    // Demo mode: skip the network entirely, show the styled success state.
    showSuccess(form, true, firstNameOf(fields));
    return;
  }

  if (button) {
    button.disabled = true;
    button.textContent = 'Sending…';
  }

  fetch(FORM_ENDPOINT, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Accept': 'application/json' },
    body: JSON.stringify(formPayload(fields))
  }).then(function (res) {
    if (!res.ok) throw new Error('submission failed');
    showSuccess(form, false, firstNameOf(fields));
  }).catch(function () {
    // If the endpoint fails (ad blocker, network), keep the visitor's data
    // and show a clear next step instead of a dead end.
    if (button) {
      button.disabled = false;
      button.textContent = originalLabel;
    }
    var fail = form.querySelector('.form-fail');
    if (fail) fail.classList.add('show');
  });
}

function firstNameOf(fields) {
  var name = fields.name ? (fields.name.value || '').trim() : '';
  return name ? name.split(/\s+/)[0] : 'there';
}

function showSuccess(form, demoMode, firstName) {
  var success = form.parentElement.querySelector('.form-success');
  if (!success) return;
  form.style.display = 'none';
  success.querySelector('.success-name').textContent = firstName;
  var pill = success.querySelector('.demo-pill');
  if (pill) pill.style.display = demoMode ? 'inline-block' : 'none';
  success.classList.add('show');
  success.scrollIntoView({ behavior: 'smooth', block: 'center' });
}
