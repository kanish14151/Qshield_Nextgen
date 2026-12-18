/* ==========================================================================
   Q-SHIELD X | Core Application Shell, Navigation, State & Backend Adapter
   ========================================================================== */

(function (global) {
  'use strict';

  const STORAGE_KEYS = {
    REDUCED_MOTION: 'qx_reduced_motion',
    SESSION: 'qx_user_session',
    CHAT_HISTORY: 'qx_care_chat_history',
    REPORTS: 'qx_uploaded_reports'
  };

  /**
   * Backend-ready API client scaffold.
   * Currently returns structured sample payloads when no live API base URL is configured.
   */
  const api = {
    baseUrl: '/api', // Provider API keys belong on the backend, never in browser code.
    async request(endpoint, options = {}) {
      if (!this.baseUrl) {
        return { ok: false, simulated: true, endpoint, data: null };
      }
      const url = `${this.baseUrl.replace(/\/$/, '')}/${String(endpoint).replace(/^\//, '')}`;
      const headers = new Headers(options.headers || {});
      if (options.body != null && !headers.has('Content-Type') && !(options.body instanceof FormData)) {
        headers.set('Content-Type', 'application/json');
      }
      const res = await fetch(url, { ...options, headers });
      const contentType = res.headers.get('content-type') || '';
      const data = contentType.includes('application/json')
        ? await res.json().catch(() => null)
        : await res.text().catch(() => '');
      if (!res.ok) {
        const detail = data?.detail ?? data?.error ?? data?.message;
        let message;
        if (typeof detail === 'string') {
          message = detail;
        } else if (Array.isArray(detail)) {
          message = detail.map((item) => {
            const field = Array.isArray(item?.loc) ? item.loc.filter((part) => part !== 'body').join('.') : '';
            return `${field ? `${field}: ` : ''}${item?.msg || 'Invalid value'}`;
          }).join('; ');
        } else if (typeof data === 'string' && data.trim()) {
          message = data.trim();
        }
        throw new Error(message || `API ${res.status}: ${res.statusText}`);
      }
      return { ok: true, simulated: false, data };
    }
  };

  function toast(message, type = 'info') {
    let container = document.getElementById('qx-toast-container');
    if (!container) {
      container = document.createElement('div');
      container.id = 'qx-toast-container';
      document.body.appendChild(container);
    }
    const el = document.createElement('div');
    el.className = 'qx-toast';
    const iconName = type === 'warn' ? 'alert-triangle' : type === 'success' ? 'check-circle-2' : 'sparkles';
    const color = type === 'warn' ? 'var(--amber)' : type === 'success' ? 'var(--emerald)' : 'var(--cyan)';
    el.innerHTML = `<i data-lucide="${iconName}" style="width:18px;height:18px;color:${color};flex-shrink:0;"></i><span>${escapeHtml(message)}</span>`;
    container.appendChild(el);
    refreshIcons(el);
    setTimeout(() => {
      el.style.opacity = '0';
      el.style.transform = 'translateY(10px)';
      el.style.transition = 'all 0.25s ease';
      setTimeout(() => el.remove(), 260);
    }, 3400);
  }

  function escapeHtml(str) {
    return String(str)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function refreshIcons(root = document) {
    if (global.lucide && typeof global.lucide.createIcons === 'function') {
      global.lucide.createIcons({ root });
    }
  }

  // Google Website Translator handles the full page, including content generated
  // after load. The choice is stored by Google's translation cookie across pages.
  function initLanguageControl() {
    if (document.getElementById('qx-language-control')) return;
    const control = document.createElement('label');
    control.id = 'qx-language-control';
    control.className = 'qx-language-control';
    control.title = 'Translations use Google Translate. Page text may be processed by Google.';
    control.innerHTML = '<span aria-hidden="true">文</span><span class="qx-language-label">Language</span><select aria-label="Choose display language"><option value="en">English</option></select>';
    const host = document.querySelector('.nav-actions') || document.querySelector('.nav-inner') || document.body;
    host.appendChild(control);
    const select = control.querySelector('select');
    select.addEventListener('change', () => {
      if (select.value === 'en') {
        document.cookie = 'googtrans=;path=/;max-age=0';
        document.cookie = 'googtrans=;path=/;domain=' + location.hostname + ';max-age=0';
        location.reload();
        return;
      }
      const combo = document.querySelector('.goog-te-combo');
      if (combo) {
        combo.value = select.value;
        combo.dispatchEvent(new Event('change'));
      } else {
        document.cookie = `googtrans=/en/${select.value};path=/;max-age=31536000`;
        location.reload();
      }
    });
    global.googleTranslateElementInit = () => {
      new global.google.translate.TranslateElement({
        pageLanguage: 'en',
        autoDisplay: false
      }, 'qx-google-translate');
      // Use Google's complete language catalog, not a hand-picked subset.
      let attempts = 0;
      const syncLanguages = setInterval(() => {
        const combo = document.querySelector('.goog-te-combo');
        if (combo && combo.options.length > 1) {
          const selected = /googtrans=\/en\/([^;]+)/.exec(document.cookie)?.[1] || 'en';
          select.replaceChildren(new Option('English', 'en'));
          Array.from(combo.options).forEach((option) => {
            if (option.value && option.value !== 'en') {
              select.add(new Option(option.textContent, option.value));
            }
          });
          select.value = selected;
          clearInterval(syncLanguages);
        } else if (++attempts >= 50) clearInterval(syncLanguages);
      }, 200);
    };
    const mount = document.createElement('div');
    mount.id = 'qx-google-translate';
    mount.hidden = true;
    document.body.appendChild(mount);
    const script = document.createElement('script');
    script.src = 'https://translate.google.com/translate_a/element.js?cb=googleTranslateElementInit';
    script.async = true;
    document.head.appendChild(script);
  }

  function isWebGLAvailable() {
    try {
      const canvas = document.createElement('canvas');
      return !!(
        global.WebGLRenderingContext &&
        (canvas.getContext('webgl') || canvas.getContext('experimental-webgl') || canvas.getContext('webgl2'))
      );
    } catch (_) {
      return false;
    }
  }

  function renderWebGLFallback(container, label = 'Interactive 3D Hologram Fallback') {
    if (!container) return;
    container.innerHTML = `
      <div class="webgl-fallback">
        <svg width="120" height="190" viewBox="0 0 120 190" fill="none" aria-hidden="true">
          <circle cx="60" cy="24" r="14" stroke="#00f0ff" stroke-width="1.6" fill="rgba(0,240,255,0.08)"/>
          <path d="M40 48 C40 42 80 42 80 48 L86 105 L74 105 L70 178 M50 178 L46 105 L34 105 Z" stroke="#00f0ff" stroke-width="1.5" fill="rgba(37,99,235,0.1)"/>
          <circle cx="63" cy="68" r="8" stroke="#f43f5e" stroke-width="1.6" fill="rgba(244,63,94,0.22)"/>
          <ellipse cx="49" cy="67" rx="8" ry="13" stroke="#38bdf8" stroke-width="1.2" fill="rgba(56,189,248,0.12)"/>
          <ellipse cx="71" cy="67" rx="8" ry="13" stroke="#38bdf8" stroke-width="1.2" fill="rgba(56,189,248,0.12)"/>
        </svg>
        <div class="badge badge-cyan">Illustrative Static Fallback</div>
        <p style="font-size:0.84rem;color:var(--text-secondary);max-width:280px;">${escapeHtml(label)} — WebGL is unavailable or disabled on this device. Use the accessible organ buttons and telemetry panels to explore.</p>
      </div>
    `;
  }

  function initLoader() {
    const loader = document.getElementById('qx-loader');
    if (!loader) return;
    const fill = loader.querySelector('.loader-bar-fill');
    const status = loader.querySelector('.loader-status');
    const stages = [
      { pct: 32, msg: 'CALIBRATING QUANTUM FIELD MATRIX...' },
      { pct: 68, msg: 'SYNTHESIZING 3D ANATOMICAL HOLOGRAM...' },
      { pct: 100, msg: 'Q-SHIELD X INTELLIGENCE READY' }
    ];
    let step = 0;
    const timer = setInterval(() => {
      if (step < stages.length) {
        if (fill) fill.style.width = stages[step].pct + '%';
        if (status) status.textContent = stages[step].msg;
        step++;
      } else {
        clearInterval(timer);
        setTimeout(() => loader.classList.add('is-hidden'), 180);
      }
    }, 180);

    // Safety guarantee
    setTimeout(() => loader.classList.add('is-hidden'), 2200);
  }

  function initModuleSidebar() {
    const path = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    if (path === 'human-body.html' || path === 'login.html' || !document.querySelector('.qx-navbar')) return;

    const sidebar = document.createElement('aside');
    sidebar.className = 'qx-module-sidebar';
    sidebar.setAttribute('aria-label', 'Module overview navigation');
    sidebar.innerHTML = `
      <div class="qx-module-sidebar-heading"><i data-lucide="layout-grid" aria-hidden="true"></i><span>MODULE OVERVIEW</span></div>
      <div class="qx-module-sidebar-group">
        <div class="qx-module-sidebar-label">OVERVIEW</div>
        <a href="dashboard.html" data-module-page="dashboard.html"><i data-lucide="layout-dashboard"></i><span>Health Overview</span></a>
        <a href="human-body.html" data-module-page="human-body.html"><i data-lucide="scan-face"></i><span>3D Human Explorer</span></a>
        <a href="heartbeat.html" data-module-page="heartbeat.html"><i data-lucide="heart-pulse"></i><span>Heartbeat &amp; Sensors</span></a>
      </div>
      <div class="qx-module-sidebar-group">
        <div class="qx-module-sidebar-label">INTELLIGENCE</div>
        <a href="reports.html" data-module-page="reports.html"><i data-lucide="file-text"></i><span>Medical Reports</span></a>
        <a href="risk-engine.html" data-module-page="risk-engine.html"><i data-lucide="shield-alert"></i><span>Q-Risk Overview</span></a>
        <a href="explain-ai.html" data-module-page="explain-ai.html"><i data-lucide="brain-circuit"></i><span>AI Explanations</span></a>
        <a href="quantum-ai.html" data-module-page="quantum-ai.html"><i data-lucide="atom"></i><span>Quantum ML Lab</span></a>
      </div>
      <div class="qx-module-sidebar-group">
        <div class="qx-module-sidebar-label">CARE &amp; SUPPORT</div>
        <a href="chatbot.html" data-module-page="chatbot.html"><i data-lucide="bot"></i><span>Q-Care Assistant</span></a>
        <a href="doctors.html" data-module-page="doctors.html"><i data-lucide="stethoscope"></i><span>Doctor Discovery</span></a>
      </div>
      <div class="qx-module-sidebar-group">
        <div class="qx-module-sidebar-label">SYSTEM</div>
        <a href="db-status.html" data-module-page="db-status.html"><i data-lucide="database"></i><span>Database Status</span></a>
      </div>`;

    const activeLink = sidebar.querySelector(`[data-module-page="${path}"]`);
    if (activeLink) {
      activeLink.classList.add('active');
      activeLink.setAttribute('aria-current', 'page');
    }

    if (path === 'dashboard.html' && document.querySelector('.dash-sidebar')) {
      const dashboardSidebar = document.querySelector('.dash-sidebar');
      const systemGroup = sidebar.querySelector('.qx-module-sidebar-group:last-child');
      dashboardSidebar.appendChild(systemGroup);
      const systemLabel = systemGroup.querySelector('.qx-module-sidebar-label');
      systemLabel.className = 'dash-nav-label';
      systemGroup.className = 'dash-nav-group';
      const statusLink = systemGroup.querySelector('a');
      statusLink.className = 'dash-nav-link';
      statusLink.querySelector('i').setAttribute('style', 'width:17px;height:17px;');
      return;
    }

    sidebar.classList.add('qx-module-sidebar-fixed');
    document.body.classList.add('has-qx-module-sidebar');
    document.body.insertBefore(sidebar, document.body.firstChild);
    global.QX?.refreshIcons(sidebar);
  }

  function initNavbar() {
    const navbar = document.querySelector('.qx-navbar');
    if (navbar) {
      const onScroll = () => {
        navbar.classList.toggle('scrolled', window.scrollY > 24);
      };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }

    // Q-Care is a first-class, standalone module in the primary navigation.
    const navLinks = document.querySelector('.nav-links');
    if (navLinks && !navLinks.querySelector(':scope > li > a[href="chatbot.html"]')) {
      const item = document.createElement('li');
      const link = document.createElement('a');
      link.href = 'chatbot.html';
      link.textContent = 'Q-Care Assistant';
      item.appendChild(link);
      const modules = navLinks.querySelector('.nav-dropdown');
      navLinks.insertBefore(item, modules || null);
    }
    navLinks?.querySelectorAll('.nav-dropdown-menu a[href="chatbot.html"]').forEach((link) => {
      link.parentElement.remove();
    });

    // Active link highlighting
    const current = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    document.querySelectorAll('.nav-links a, .nav-dropdown-menu a, .mobile-drawer a').forEach((link) => {
      const href = (link.getAttribute('href') || '').split('#')[0].toLowerCase();
      if (href === current) link.classList.add('active');
    });

    // Dropdown toggle for touch/click
    document.querySelectorAll('.nav-dropdown').forEach((dd) => {
      const trigger = dd.querySelector('.nav-dropdown-trigger');
      if (!trigger) return;
      trigger.addEventListener('click', (e) => {
        e.stopPropagation();
        dd.classList.toggle('open');
      });
    });
    document.addEventListener('click', () => {
      document.querySelectorAll('.nav-dropdown.open').forEach((dd) => dd.classList.remove('open'));
    });

    // Mobile drawer
    const menuBtn = document.getElementById('mobileMenuBtn');
    const drawer = document.getElementById('mobileDrawer');
    if (menuBtn && drawer) {
      menuBtn.addEventListener('click', () => {
        const open = drawer.classList.toggle('open');
        menuBtn.setAttribute('aria-expanded', String(open));
      });
      drawer.querySelectorAll('a').forEach((a) => {
        a.addEventListener('click', () => drawer.classList.remove('open'));
      });
    }

    // Reduced motion toggle
    const motionBtn = document.getElementById('reducedMotionBtn');
    const savedReduced = localStorage.getItem(STORAGE_KEYS.REDUCED_MOTION) === '1';
    if (savedReduced) document.body.classList.add('reduced-motion');
    if (motionBtn) {
      motionBtn.classList.toggle('active', savedReduced);
      motionBtn.setAttribute('aria-pressed', String(savedReduced));
      motionBtn.addEventListener('click', () => {
        const next = !document.body.classList.contains('reduced-motion');
        document.body.classList.toggle('reduced-motion', next);
        localStorage.setItem(STORAGE_KEYS.REDUCED_MOTION, next ? '1' : '0');
        motionBtn.classList.toggle('active', next);
        motionBtn.setAttribute('aria-pressed', String(next));
        toast(next ? 'Reduced motion enabled' : 'Full cinematic motion enabled');
      });
    }

    // Sync session badge if signed in
    try {
      const raw = localStorage.getItem(STORAGE_KEYS.SESSION);
      if (raw) {
        const user = JSON.parse(raw);
        const authLinks = document.querySelectorAll('[data-auth-link]');
        authLinks.forEach((el) => {
          el.textContent = user.name ? user.name.split(' ')[0] : 'Profile';
          el.title = `Signed in as ${user.email || 'Guest User'}`;
        });
      }
    } catch (_) {
      /* ignore malformed storage */
    }
  }

  function isReducedMotion() {
    return (
      document.body.classList.contains('reduced-motion') ||
      (global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches)
    );
  }

  function initRevealFallback() {
    const items = document.querySelectorAll('.reveal-up');
    if (!items.length) return;
    if ('IntersectionObserver' in global) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              entry.target.classList.add('is-visible');
              io.unobserve(entry.target);
            }
          });
        },
        { threshold: 0.12 }
      );
      items.forEach((el) => io.observe(el));
    } else {
      items.forEach((el) => el.classList.add('is-visible'));
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    initLanguageControl();
    initLoader();
    initNavbar();
    initModuleSidebar();
    initRevealFallback();
    refreshIcons();
  });

  global.QX = {
    STORAGE_KEYS,
    api,
    toast,
    escapeHtml,
    refreshIcons,
    isWebGLAvailable,
    renderWebGLFallback,
    isReducedMotion
  };
})(window);
