/* Progressive enhancement only: the page still works without this file. */
(() => {
  'use strict';

  const $ = (sel, root = document) => root.querySelector(sel);
  const $$ = (sel, root = document) => [...root.querySelectorAll(sel)];
  const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const buzz = (pattern) => { if ('vibrate' in navigator) navigator.vibrate(pattern); };

  const init = () => {
    /* 1. Let the page draw under notches and set the browser bar colour */
    const viewport = $('meta[name="viewport"]');
    if (viewport && !/viewport-fit/.test(viewport.content)) {
      viewport.content += ', viewport-fit=cover';
    }
    [['(prefers-color-scheme: light)', '#0A3331'], ['(prefers-color-scheme: dark)', '#04201F']]
      .forEach(([media, color]) => {
        const meta = document.createElement('meta');
        meta.name = 'theme-color';
        meta.media = media;
        meta.content = color;
        document.head.append(meta);
      });

    /* 2. Keep the layout clear of the on-screen keyboard (iOS keeps the layout viewport full height) */
    const vv = window.visualViewport;
    if (vv) {
      const syncKeyboard = () => {
        const covered = Math.max(0, window.innerHeight - vv.height - vv.offsetTop);
        document.documentElement.style.setProperty('--kb', `${Math.round(covered)}px`);
      };
      vv.addEventListener('resize', syncKeyboard);
      vv.addEventListener('scroll', syncKeyboard);
    }

    /* 3. Table: restore table semantics (CSS cards remove them) and build grade seals */
    const table = $('table');
    if (table) {
      table.setAttribute('role', 'table');
      $$('tbody', table).forEach((el) => el.setAttribute('role', 'rowgroup'));
      $$('tr', table).forEach((el) => el.setAttribute('role', 'row'));
      $$('th', table).forEach((el) => el.setAttribute('role', 'columnheader'));
      $$('td', table).forEach((el) => el.setAttribute('role', 'cell'));

      $$('td:nth-child(3)', table).forEach((cell) => {
        const match = cell.textContent.trim().match(/^(\d+(?:\.\d+)?)\s*,\s*(.+)$/);
        if (!match) return;
        const grade = document.createElement('span');
        const note = document.createElement('span');
        grade.className = 'grade';
        grade.textContent = match[1];
        note.className = 'grade-note';
        note.textContent = match[2];
        cell.textContent = '';
        cell.append(grade, note);
      });
    }

    /* 4. Form */
    const form = $('form');
    if (!form) return;

    const nameField = $('#name', form);
    const emailField = $('#email', form);
    const feedback = $('#feedback', form);
    const button = $('button[type="submit"]', form);
    const MAX_FEEDBACK = 500;

    // Right keyboard, autofill and capitalisation on phones
    const attrs = (el, map) => el && Object.entries(map).forEach(([k, v]) => el.setAttribute(k, v));
    attrs(nameField, { autocomplete: 'name', autocapitalize: 'words', enterkeyhint: 'next' });
    attrs(emailField, { autocomplete: 'email', inputmode: 'email', autocapitalize: 'off', spellcheck: 'false', enterkeyhint: 'next' });
    attrs(feedback, { autocapitalize: 'sentences', enterkeyhint: 'enter', maxlength: String(MAX_FEEDBACK) });

    // Inline messages that don't shift the layout
    const addNote = (field, withCount) => {
      const wrap = document.createElement('div');
      const msg = document.createElement('span');
      wrap.className = 'field-note';
      msg.className = 'msg';
      msg.id = `${field.id}-note`;
      msg.setAttribute('aria-live', 'polite');
      wrap.append(msg);
      field.setAttribute('aria-describedby', msg.id);

      let count = null;
      if (withCount) {
        count = document.createElement('span');
        count.className = 'count';
        wrap.append(count);
      }
      field.insertAdjacentElement('afterend', wrap);

      // Use .validity (not checkValidity) so we don't re-fire the invalid event
      const check = () => {
        const ok = field.validity.valid;
        msg.textContent = ok ? '' : field.validationMessage;
        field.setAttribute('aria-invalid', String(!ok));
      };
      const update = () => {
        if (count) count.textContent = `${field.value.length} / ${MAX_FEEDBACK}`;
        if (field.hasAttribute('data-touched')) check();
      };

      field.addEventListener('input', update);
      field.addEventListener('blur', () => { field.setAttribute('data-touched', ''); check(); });
      field.addEventListener('invalid', () => { field.setAttribute('data-touched', ''); check(); });
      update();
    };

    [nameField, emailField].forEach((f) => f && addNote(f, false));
    if (feedback) addNote(feedback, true);

    // Textarea grows with its content
    if (feedback) {
      const grow = () => {
        feedback.style.blockSize = 'auto';
        feedback.style.blockSize = `${feedback.scrollHeight + 4}px`;
      };
      feedback.addEventListener('input', grow);
    }

    // Bring the focused field into view once the keyboard has opened
    if (matchMedia('(pointer: coarse)').matches) {
      $$('input, textarea', form).forEach((field) => {
        field.addEventListener('focus', () => {
          setTimeout(() => field.scrollIntoView({ block: 'center', behavior: reduceMotion ? 'auto' : 'smooth' }), 320);
        });
      });
    }

    if (!button) return;

    // Touch ripple origin
    button.addEventListener('pointerdown', (e) => {
      const r = button.getBoundingClientRect();
      button.style.setProperty('--x', `${e.clientX - r.left}px`);
      button.style.setProperty('--y', `${e.clientY - r.top}px`);
    });

    // One light buzz when something needs fixing
    let buzzTimer;
    form.addEventListener('invalid', () => {
      clearTimeout(buzzTimer);
      buzzTimer = setTimeout(() => buzz([30, 40, 30]), 0);
    }, true);

    // Stop double taps from sending twice; submit still goes through normally
    const idleLabel = button.textContent;
    form.addEventListener('submit', () => {
      button.disabled = true;
      button.textContent = 'Sending…';
      form.setAttribute('aria-busy', 'true');
      buzz(15);
    });

    // Back/forward cache can restore the page mid-"Sending…"
    window.addEventListener('pageshow', (e) => {
      if (!e.persisted) return;
      button.disabled = false;
      button.textContent = idleLabel;
      form.removeAttribute('aria-busy');
    });
  };

  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();