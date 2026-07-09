/**
 * @fileoverview Main Application Controller v2.0
 *
 * Orchestrates the Antigravity App frontend: initialises modules,
 * manages panel navigation, animated particles, live clock,
 * and handles global keyboard shortcuts.
 *
 * ACCESSIBILITY: All panel switches update `aria-current`, `hidden`,
 * and manage focus so that screen readers announce the new context.
 */

/* ------------------------------------------------------------------ */
/*  Particle Background                                                */
/* ------------------------------------------------------------------ */

/**
 * Initialises the ambient particle system on the background canvas.
 *
 * Creates a field of slowly drifting dots that connect when near
 * each other, giving a data-flow / network aesthetic that matches
 * the "command center" theme.
 */
function initParticles() {
  var canvas = document.getElementById('particle-canvas');
  if (!canvas) return;

  var ctx = canvas.getContext('2d');
  var particles = [];
  var PARTICLE_COUNT = 50;
  var CONNECTION_DISTANCE = 120;

  function resize() {
    canvas.width = window.innerWidth;
    canvas.height = window.innerHeight;
  }
  resize();
  window.addEventListener('resize', resize);

  /* Create particles with random positions and velocities */
  for (var i = 0; i < PARTICLE_COUNT; i++) {
    particles.push({
      x: Math.random() * canvas.width,
      y: Math.random() * canvas.height,
      vx: (Math.random() - 0.5) * 0.4,
      vy: (Math.random() - 0.5) * 0.4,
      radius: Math.random() * 1.5 + 0.5,
      opacity: Math.random() * 0.4 + 0.1,
    });
  }

  function animate() {
    ctx.clearRect(0, 0, canvas.width, canvas.height);

    particles.forEach(function (p) {
      p.x += p.vx;
      p.y += p.vy;

      /* Wrap around edges */
      if (p.x < 0) p.x = canvas.width;
      if (p.x > canvas.width) p.x = 0;
      if (p.y < 0) p.y = canvas.height;
      if (p.y > canvas.height) p.y = 0;

      /* Draw particle */
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.radius, 0, Math.PI * 2);
      ctx.fillStyle = 'rgba(20, 184, 166, ' + p.opacity + ')';
      ctx.fill();
    });

    /* Draw connections between nearby particles */
    for (var i = 0; i < particles.length; i++) {
      for (var j = i + 1; j < particles.length; j++) {
        var dx = particles[i].x - particles[j].x;
        var dy = particles[i].y - particles[j].y;
        var dist = Math.sqrt(dx * dx + dy * dy);

        if (dist < CONNECTION_DISTANCE) {
          var alpha = (1 - dist / CONNECTION_DISTANCE) * 0.08;
          ctx.beginPath();
          ctx.moveTo(particles[i].x, particles[i].y);
          ctx.lineTo(particles[j].x, particles[j].y);
          ctx.strokeStyle = 'rgba(20, 184, 166, ' + alpha + ')';
          ctx.lineWidth = 0.5;
          ctx.stroke();
        }
      }
    }

    requestAnimationFrame(animate);
  }

  animate();
}

/* ------------------------------------------------------------------ */
/*  Live Clock                                                         */
/* ------------------------------------------------------------------ */

/**
 * Updates the live clock display in the header every second.
 * Uses 24-hour format to match the operational command center theme.
 */
function initLiveClock() {
  var clockEl = document.getElementById('live-clock');
  if (!clockEl) return;

  function update() {
    var now = new Date();
    clockEl.textContent =
      String(now.getHours()).padStart(2, '0') + ':' +
      String(now.getMinutes()).padStart(2, '0') + ':' +
      String(now.getSeconds()).padStart(2, '0');
  }

  update();
  setInterval(update, 1000);
}

/* ------------------------------------------------------------------ */
/*  Panel Navigation                                                   */
/* ------------------------------------------------------------------ */

/**
 * Initialises the tab-style panel navigation system.
 *
 * Each navigation button has a `data-panel` attribute that maps
 * to a panel section's ID. Clicking a button:
 * 1. Hides all panels (sets `hidden` attribute).
 * 2. Shows the target panel (removes `hidden`, adds `active`).
 * 3. Updates `aria-current` on navigation buttons.
 * 4. Moves focus to the panel heading for screen readers.
 */
function initNavigation() {
  var navButtons = document.querySelectorAll('.nav-btn');
  var panels = document.querySelectorAll('.panel');

  navButtons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var targetPanelId = 'panel-' + btn.getAttribute('data-panel');

      /* Deactivate all buttons and panels */
      navButtons.forEach(function (b) {
        b.classList.remove('active');
        b.removeAttribute('aria-current');
      });

      panels.forEach(function (p) {
        p.classList.remove('active');
        p.setAttribute('hidden', '');
      });

      /* Activate the target */
      btn.classList.add('active');
      btn.setAttribute('aria-current', 'page');

      var targetPanel = document.getElementById(targetPanelId);
      if (targetPanel) {
        targetPanel.classList.add('active');
        targetPanel.removeAttribute('hidden');

        /**
         * Move focus to the panel's heading for screen reader users.
         * The heading has tabindex="-1" set programmatically so it
         * can receive focus without being in the tab order.
         */
        var heading = targetPanel.querySelector('h2');
        if (heading) {
          heading.setAttribute('tabindex', '-1');
          heading.focus();
        }
      }
    });
  });
}

/* ------------------------------------------------------------------ */
/*  Preference Chips (Route Preference radio buttons)                  */
/* ------------------------------------------------------------------ */

/**
 * Syncs the visual chip radio buttons with the hidden select element
 * for form submission compatibility.
 */
function initPreferenceChips() {
  var chips = document.querySelectorAll('.chip');
  var hiddenSelect = document.getElementById('route-preference');

  chips.forEach(function (chip) {
    var radio = chip.querySelector('input[type="radio"]');
    if (!radio) return;

    radio.addEventListener('change', function () {
      chips.forEach(function (c) { c.classList.remove('chip--active'); });
      chip.classList.add('chip--active');
      if (hiddenSelect) hiddenSelect.value = radio.value;
    });
  });
}

/* ------------------------------------------------------------------ */
/*  Zone Swap Button                                                   */
/* ------------------------------------------------------------------ */

/**
 * Swaps the origin and destination zones in the navigation form.
 */
function initSwapButton() {
  var swapBtn = document.getElementById('btn-swap-zones');
  if (!swapBtn) return;

  swapBtn.addEventListener('click', function () {
    var origin = document.getElementById('route-origin');
    var dest = document.getElementById('route-destination');
    if (origin && dest) {
      var temp = origin.value;
      origin.value = dest.value;
      dest.value = temp;
    }
  });
}

/* ------------------------------------------------------------------ */
/*  Quick Prompts                                                      */
/* ------------------------------------------------------------------ */

/**
 * Binds click handlers to the quick prompt buttons in the chat.
 * Clicking a prompt inserts the text and submits the chat form.
 */
function initQuickPrompts() {
  var buttons = document.querySelectorAll('.quick-prompt-btn');
  buttons.forEach(function (btn) {
    btn.addEventListener('click', function () {
      var chatInput = document.getElementById('chat-input');
      if (chatInput) {
        chatInput.value = btn.textContent;
        var chatForm = document.getElementById('chat-form');
        if (chatForm) {
          chatForm.dispatchEvent(new Event('submit', { cancelable: true }));
        }
      }
    });
  });
}

/* ------------------------------------------------------------------ */
/*  Keyboard Navigation                                                */
/* ------------------------------------------------------------------ */

/**
 * Registers global keyboard shortcuts.
 *
 * - Alt+1: Switch to Dashboard panel
 * - Alt+2: Switch to Navigation panel
 * - Alt+3: Switch to Fan Assistant panel
 */
function initKeyboardShortcuts() {
  document.addEventListener('keydown', function (event) {
    if (!event.altKey) return;

    var panelMap = {
      '1': 'nav-dashboard',
      '2': 'nav-navigation',
      '3': 'nav-assistant',
    };

    var targetBtnId = panelMap[event.key];
    if (targetBtnId) {
      event.preventDefault();
      var btn = document.getElementById(targetBtnId);
      if (btn) btn.click();
    }
  });
}

/* ------------------------------------------------------------------ */
/*  API Helper                                                         */
/* ------------------------------------------------------------------ */

/**
 * Makes an API request to the backend.
 *
 * Centralised here so that all frontend modules use the same
 * error handling and response parsing logic.
 *
 * @param {string} endpoint — API path (e.g., '/api/crowd/analyze').
 * @param {object} [options] — Fetch options override.
 * @returns {Promise<object>} Parsed JSON response.
 */
async function apiRequest(endpoint, options) {
  var defaultOptions = {
    headers: {
      'Content-Type': 'application/json',
    },
  };

  var mergedOptions = Object.assign({}, defaultOptions, options);

  try {
    var response = await fetch(endpoint, mergedOptions);
    var data = await response.json();

    if (!data.success) {
      throw new Error(data.message || 'An unexpected error occurred.');
    }

    return data;
  } catch (error) {
    console.error('[API Error]', endpoint, error.message);
    throw error;
  }
}

/**
 * Escapes HTML entities to prevent XSS when inserting
 * dynamic content into the DOM.
 *
 * @param {string} text — Raw text to escape.
 * @returns {string} HTML-safe text.
 */
function escapeHtml(text) {
  var div = document.createElement('div');
  div.textContent = text;
  return div.innerHTML;
}

/* ------------------------------------------------------------------ */
/*  Initialisation                                                     */
/* ------------------------------------------------------------------ */

/**
 * Bootstraps the application when the DOM is ready.
 */
document.addEventListener('DOMContentLoaded', function () {
  /* Core UI */
  initParticles();
  initLiveClock();
  initNavigation();
  initKeyboardShortcuts();
  initPreferenceChips();
  initSwapButton();
  initQuickPrompts();

  /* Module initialisations (defined in their own files) */
  if (typeof initCrowdDashboard === 'function') initCrowdDashboard();
  if (typeof initMapManager === 'function') initMapManager();
  if (typeof initFanAssistant === 'function') initFanAssistant();
});
