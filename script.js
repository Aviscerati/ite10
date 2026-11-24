// Active Navigation Scrollspy
(function () {
  const navLinks = Array.from(document.querySelectorAll('nav a[href^="#"]'));
  const sections = navLinks
    .map((link) => {
      const id = link.getAttribute('href').slice(1);
      return document.getElementById(id);
    })
    .filter(Boolean);

  function updateActiveNav() {
    const scrollY = window.scrollY || window.pageYOffset;
    const windowHeight = window.innerHeight;
    const docHeight = document.documentElement.scrollHeight;

    // In hero section or near the very top, clear active highlight
    if (scrollY < 180) {
      navLinks.forEach((link) => link.classList.remove('active'));
      return;
    }

    // Near bottom of page, activate last navigation link
    if (scrollY + windowHeight >= docHeight - 40) {
      navLinks.forEach((link, idx) => {
        link.classList.toggle('active', idx === navLinks.length - 1);
      });
      return;
    }

    const navOffset = 70;
    let activeId = '';

    for (const section of sections) {
      const rect = section.getBoundingClientRect();
      if (rect.top <= navOffset + 80 && rect.bottom > navOffset) {
        activeId = section.id;
      }
    }

    navLinks.forEach((link) => {
      const targetId = link.getAttribute('href').slice(1);
      link.classList.toggle('active', Boolean(activeId && targetId === activeId));
    });
  }

  window.addEventListener('scroll', updateActiveNav, { passive: true });
  window.addEventListener('resize', updateActiveNav, { passive: true });
  updateActiveNav();
})();

// Progressive Enhancement for Feedback Form
(function () {
  const form = document.querySelector('form');
  if (!form) return;

  const submitBtn = form.querySelector('button[type="submit"]');

  form.addEventListener('submit', async function (event) {
    if (!form.checkValidity()) {
      return; // Fallback to native HTML5 constraint validation tooltips
    }

    event.preventDefault();

    // Check honeypot field (anti-spam)
    const honeypot = form.querySelector('input[name="website"]');
    if (honeypot && honeypot.value.trim() !== '') {
      form.reset();
      window.location.hash = '#feedback-sent';
      return;
    }

    const formData = new FormData(form);
    const body = new URLSearchParams(formData);
    let targetHash = '#feedback-sent';

    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.textContent = 'Submitting...';
    }

    try {
      await fetch(form.action, {
        method: 'POST',
        mode: 'no-cors',
        headers: {
          'Content-Type': 'application/x-www-form-urlencoded'
        },
        body: body.toString()
      });

      targetHash = '#feedback-sent';
      form.reset();
    } catch {
      targetHash = '#feedback-error';
    } finally {
      if (submitBtn) {
        submitBtn.disabled = false;
        submitBtn.textContent = 'Submit';
      }
    }

    window.location.hash = targetHash;

    const statusEl = document.querySelector(targetHash);
    if (statusEl) {
      statusEl.setAttribute('tabindex', '-1');
      statusEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
      statusEl.focus({ preventScroll: true });
    }
  });
})();
