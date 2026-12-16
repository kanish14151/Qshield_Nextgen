/* ==========================================================================
   Q-SHIELD X | 3D Human Body Explorer Page Controller (human-body.html)
   ========================================================================== */

(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const viewport = document.getElementById('humanViewportCanvas');
    if (!viewport || !global.QXOrgans) return;

    const organListEl = document.getElementById('organList');
    const organSearchEl = document.getElementById('organSearch');
    const infoPanelEl = document.getElementById('organInfoPanel');
    const hotspotLayerEl = document.getElementById('hotspotLayer');
    const returnBtn = document.getElementById('returnFullBodyBtn');
    const explorerShell = document.getElementById('explorerShell');
    const activeStatusEl = document.getElementById('activeFocusBadge');

    // Check URL parameter ?organ=heart etc.
    const params = new URLSearchParams(location.search);
    const initialOrgan = params.get('organ');

    let currentOrganId = initialOrgan || null;
    let hologram = null;

    function renderOrganList(filterText = '') {
      if (!organListEl) return;
      const q = filterText.trim().toLowerCase();
      const filtered = global.QXOrgans.LIST.filter(
        (o) => o.name.toLowerCase().includes(q) || o.module.toLowerCase().includes(q) || o.region.toLowerCase().includes(q)
      );

      organListEl.innerHTML = filtered
        .map(
          (o) => `
          <button type="button" class="organ-btn ${currentOrganId === o.id ? 'active' : ''}" data-organ="${o.id}">
            <div class="organ-btn-main">
              <span class="organ-btn-name">${global.QX.escapeHtml(o.name)}</span>
              <span class="organ-btn-sub">${global.QX.escapeHtml(o.module)}</span>
            </div>
            <i data-lucide="chevron-right" style="width:16px;height:16px;color:var(--text-muted);"></i>
          </button>
        `
        )
        .join('');

      organListEl.querySelectorAll('.organ-btn').forEach((btn) => {
        btn.addEventListener('click', () => selectOrgan(btn.dataset.organ));
      });
      global.QX.refreshIcons(organListEl);
    }

    function renderInfoPanel(organId) {
      if (!infoPanelEl) return;
      if (!organId) {
        infoPanelEl.innerHTML = `
          <div class="organ-header-card">
            <div class="organ-module-tag">FULL HOLOGRAPHIC SCAN</div>
            <h2>Q-SHIELD X Anatomy</h2>
            <p style="font-size:0.85rem;color:var(--text-secondary);">
              Click any glowing organ, hotspot, or sidebar structure to zoom in, inspect biological function, and view connected AI modules.
            </p>
          </div>
          <div class="organ-section-box">
            <h4>INTERACTIVE CONTROLS</h4>
            <ul>
              <li>Drag to rotate 360° around the holographic body.</li>
              <li>Scroll or use Dock controls to zoom in/out.</li>
              <li>Toggle Skeletal, Nervous, or Body Shell layers.</li>
              <li>Click any organ for Q-SHIELD X module intelligence.</li>
            </ul>
          </div>
          <div class="disclaimer-banner">
            <i data-lucide="info" style="width:18px;height:18px;flex-shrink:0;"></i>
            <span>Illustrative 3D procedural anatomy & simulated telemetry. Not a substitute for medical imaging or clinical diagnosis.</span>
          </div>
        `;
        global.QX.refreshIcons(infoPanelEl);
        return;
      }

      const o = global.QXOrgans.getById(organId);
      infoPanelEl.innerHTML = `
        <div class="organ-header-card">
          <div class="organ-module-tag">${global.QX.escapeHtml(o.module)}</div>
          <h2>${global.QX.escapeHtml(o.name)}</h2>
          <span class="badge badge-cyan" style="margin-top:4px;">${global.QX.escapeHtml(o.region)}</span>
        </div>

        <div class="organ-section-box">
          <h4>BIOLOGICAL FUNCTION</h4>
          <p>${global.QX.escapeHtml(o.functionDesc)}</p>
        </div>

        <div class="organ-param-grid">
          ${o.parameters
            .map(
              (p) => `
            <div class="organ-param-box">
              <div class="organ-param-lbl">${global.QX.escapeHtml(p.label)}</div>
              <div class="organ-param-val">${global.QX.escapeHtml(p.value)}</div>
            </div>
          `
            )
            .join('')}
        </div>

        <div class="organ-section-box">
          <h4>MONITORING & INTELLIGENCE</h4>
          <ul>
            ${o.details.map((d) => `<li>${global.QX.escapeHtml(d)}</li>`).join('')}
          </ul>
        </div>

        <div class="organ-section-box">
          <h4>CONNECTED Q-SHIELD X MODULES</h4>
          <div style="display:flex;flex-wrap:wrap;gap:6px;margin-top:6px;">
            ${o.modules.map((m) => `<span class="badge badge-purple">${global.QX.escapeHtml(m)}</span>`).join('')}
          </div>
        </div>

        <div style="display:flex;gap:10px;margin-top:auto;">
          <a href="${o.exploreUrl}" class="btn btn-primary" style="flex:1;">
            <span>Explore More</span>
            <i data-lucide="arrow-up-right" style="width:16px;height:16px;"></i>
          </a>
          <button type="button" class="btn btn-secondary" id="panelResetBtn" title="Return to Full Body">
            <i data-lucide="maximize-2" style="width:16px;height:16px;"></i>
          </button>
        </div>
      `;

      const resetInline = infoPanelEl.querySelector('#panelResetBtn');
      if (resetInline) resetInline.addEventListener('click', returnToFullBody);
      global.QX.refreshIcons(infoPanelEl);
    }

    function selectOrgan(organId) {
      currentOrganId = organId;
      if (hologram) hologram.focusOrgan(organId);
      renderOrganList(organSearchEl ? organSearchEl.value : '');
      renderInfoPanel(organId);
      if (returnBtn) returnBtn.classList.add('visible');
      if (activeStatusEl) {
        const o = global.QXOrgans.getById(organId);
        activeStatusEl.textContent = `FOCUS: ${o.name.toUpperCase()} (${o.module})`;
      }
    }

    function returnToFullBody() {
      currentOrganId = null;
      if (hologram) hologram.resetView();
      renderOrganList(organSearchEl ? organSearchEl.value : '');
      renderInfoPanel(null);
      if (returnBtn) returnBtn.classList.remove('visible');
      if (activeStatusEl) activeStatusEl.textContent = 'MODE: FULL HOLOGRAPHIC BODY';
    }

    // Build clickable hotspots synced to 3D projection
    const hotspotIds = ['brain', 'heart', 'lungs', 'liver', 'stomach', 'kidneys'];
    const hotspotEls = {};
    if (hotspotLayerEl) {
      hotspotIds.forEach((id) => {
        const o = global.QXOrgans.getById(id);
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'organ-hotspot';
        btn.innerHTML = `<span class="hotspot-dot"></span><span>${o.name}</span>`;
        btn.addEventListener('click', () => selectOrgan(id));
        hotspotLayerEl.appendChild(btn);
        hotspotEls[id] = btn;
      });
    }

    function updateHotspotsLoop() {
      if (hologram && hologram.getProjectedHotspots && hotspotLayerEl) {
        const showHotspots = document.getElementById('toggleHotspots')?.checked ?? true;
        hotspotLayerEl.style.display = showHotspots ? 'block' : 'none';
        if (showHotspots) {
          const pts = hologram.getProjectedHotspots();
          pts.forEach((pt) => {
            const el = hotspotEls[pt.id];
            if (!el) return;
            el.style.left = pt.x + 'px';
            el.style.top = pt.y + 'px';
            el.classList.toggle('active', currentOrganId === pt.id);
          });
        }
      }
      requestAnimationFrame(updateHotspotsLoop);
    }

    // Initialize 3D Hologram
    hologram = new global.QXHumanHologram(viewport, {
      interactive: true,
      autoRotate: !initialOrgan,
      initialOrgan: initialOrgan,
      onOrganSelect: (id) => selectOrgan(id)
    });

    renderOrganList();
    renderInfoPanel(initialOrgan);
    if (initialOrgan) {
      if (returnBtn) returnBtn.classList.add('visible');
      if (activeStatusEl) {
        const o = global.QXOrgans.getById(initialOrgan);
        activeStatusEl.textContent = `FOCUS: ${o.name.toUpperCase()} (${o.module})`;
      }
    }
    updateHotspotsLoop();

    // Search filter
    if (organSearchEl) {
      organSearchEl.addEventListener('input', (e) => renderOrganList(e.target.value));
    }

    // Layer toggles
    const layerMap = [
      { id: 'toggleShell', layer: 'shell' },
      { id: 'toggleSkeleton', layer: 'skeleton' },
      { id: 'toggleNervous', layer: 'nervous' }
    ];
    layerMap.forEach(({ id, layer }) => {
      const cb = document.getElementById(id);
      if (cb) {
        cb.addEventListener('change', () => {
          if (hologram) hologram.setLayerVisible(layer, cb.checked);
        });
      }
    });

    // Return to Full Body & Dock Controls
    if (returnBtn) returnBtn.addEventListener('click', returnToFullBody);
    document.getElementById('btnRotateLeft')?.addEventListener('click', () => hologram?.rotateBy(0.45));
    document.getElementById('btnRotateRight')?.addEventListener('click', () => hologram?.rotateBy(-0.45));
    document.getElementById('btnZoomIn')?.addEventListener('click', () => hologram?.zoomBy(0.8));
    document.getElementById('btnZoomOut')?.addEventListener('click', () => hologram?.zoomBy(1.25));
    document.getElementById('btnViewFront')?.addEventListener('click', () => hologram?.setViewPreset('front'));
    document.getElementById('btnViewBack')?.addEventListener('click', () => hologram?.setViewPreset('back'));
    document.getElementById('btnResetPose')?.addEventListener('click', returnToFullBody);
    document.getElementById('btnFullscreen')?.addEventListener('click', () => {
      explorerShell?.classList.toggle('is-fullscreen');
      setTimeout(() => hologram?._onResize?.(), 80);
    });
  });
})(window);
