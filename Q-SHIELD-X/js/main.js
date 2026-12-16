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
    baseUrl: '', // Set to e.g. 'https://api.qshieldx.local/v1' for live backend integration
    async request(endpoint, options = {}) {
      if (!this.baseUrl) {
        return { ok: false, simulated: true, endpoint, data: null };
      }
      const res = await fetch(this.baseUrl + endpoint, {
        headers: { 'Content-Type': 'application/json', ...(options.headers || {}) },
        ...options
      });
      if (!res.ok) throw new Error(`API ${res.status}: ${res.statusText}`);
      return { ok: true, simulated: false, data: await res.json() };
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

  function initNavbar() {
    const navbar = document.querySelector('.qx-navbar');
    if (navbar) {
      const onScroll = () => {
        navbar.classList.toggle('scrolled', window.scrollY > 24);
      };
      onScroll();
      window.addEventListener('scroll', onScroll, { passive: true });
    }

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
    initLoader();
    initNavbar();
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
