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
    let patientEmail = null;

    try {
      const sessionRaw = localStorage.getItem(global.QX.STORAGE_KEYS.SESSION);
      if (sessionRaw) {
        const session = JSON.parse(sessionRaw);
        if (typeof session.email === 'string' && session.email.trim()) {
          patientEmail = session.email.trim().toLowerCase();
        }
      }
    } catch (error) {
      console.error('Unable to read the signed-in demo profile.', error);
      global.QX.toast('Your profile could not be read. Sign in again to manage saved conditions.', 'warn');
    }

    const conditionStorageKey = patientEmail
      ? `qx_health_conditions_v1:${encodeURIComponent(patientEmail)}`
      : null;

    function loadConditionRecords() {
      try {
        const raw = localStorage.getItem(conditionStorageKey);
        if (!raw) return [];
        const records = JSON.parse(raw);
        if (
          !Array.isArray(records) ||
          records.some((record) =>
            !record ||
            typeof record.id !== 'string' ||
            typeof record.organId !== 'string' ||
            typeof record.condition !== 'string' ||
            typeof record.recordedAt !== 'string'
          )
        ) {
          throw new Error('Saved condition data has an invalid format.');
        }
        return records;
      } catch (error) {
        console.error('Unable to read saved condition records.', error);
        global.QX.toast('Saved conditions could not be read. No records were changed.', 'warn');
        return null;
      }
    }

    function renderConditionsSection(organId) {
      if (!patientEmail) {
        return `
          <div class="organ-section-box condition-record-section">
            <h4>MY HEALTH CONDITIONS</h4>
            <p>Sign in or create an account to record an existing diagnosis for a selected body area.</p>
            <a class="btn btn-primary condition-auth-link" href="login.html">Sign in / Register</a>
            <p class="condition-storage-note">Demo records are stored in this browser only. Do not enter information you need to keep private.</p>
          </div>
        `;
      }

      const records = loadConditionRecords();
      if (!records) {
        return `
          <div class="organ-section-box condition-record-section">
            <h4>MY HEALTH CONDITIONS</h4>
            <p role="alert">Saved conditions could not be read, so this record was not changed.</p>
          </div>
        `;
      }

      const selectedRecords = organId
        ? records.filter((record) => record.organId === organId)
        : [];
      const recordList = selectedRecords.length
        ? `<ul class="condition-record-list">${selectedRecords
            .map(
              (record) => `
                <li class="condition-record-item">
                  <span>${global.QX.escapeHtml(record.condition)}</span>
                  <button type="button" class="condition-edit-btn" data-condition-edit="${global.QX.escapeHtml(record.id)}">Edit</button>
                  <button type="button" class="condition-remove-btn" data-condition-remove="${global.QX.escapeHtml(record.id)}" aria-label="Remove ${global.QX.escapeHtml(record.condition)}">Remove</button>
                </li>
              `
            )
            .join('')}</ul>`
        : `<p>${organId ? 'No conditions recorded for this area yet.' : 'Tap or click a body area to select it and manage its conditions.'}</p>`;

      return `
        <div class="organ-section-box condition-record-section">
          <h4>MY HEALTH CONDITIONS${organId ? ` · ${global.QX.escapeHtml(global.QXOrgans.getById(organId).name)}` : ''}</h4>
          ${recordList}
          ${organId ? `
            <form id="conditionRecordForm" class="condition-record-form">
              <label for="conditionName">Existing diagnosis</label>
              <input id="conditionName" name="condition" type="text" maxlength="120" required placeholder="e.g. asthma" autocomplete="off" />
              <input name="recordId" type="hidden" />
              <label class="condition-confirm-label">
                <input name="confirmed" type="checkbox" required />
                <span>This is an existing diagnosis from a healthcare professional, not a request for diagnosis.</span>
              </label>
              <button type="submit" class="btn btn-primary" id="conditionSubmitBtn">Save condition</button>
            </form>
          ` : ''}
          <p class="condition-storage-note">Demo records are stored in this browser only and are not sent to a healthcare provider. Do not enter information you need to keep private.</p>
        </div>
      `;
    }

    function bindConditionControls(organId) {
      const form = infoPanelEl.querySelector('#conditionRecordForm');
      if (form) {
        form.addEventListener('submit', (event) => {
          event.preventDefault();
          const input = form.elements.condition;
          const condition = input.value.trim();
          if (!condition || !organId) return;

          const records = loadConditionRecords();
          if (!records) return;
          const recordId = form.elements.recordId.value;
          if (recordId) {
            const record = records.find((item) => item.id === recordId && item.organId === organId);
            if (!record) {
              global.QX.toast('That condition could not be found. Refresh and try again.', 'warn');
              return;
            }
            record.condition = condition;
          } else {
            const id = global.crypto && typeof global.crypto.randomUUID === 'function'
              ? global.crypto.randomUUID()
              : `${Date.now()}-${Math.floor(Math.random() * 1000000)}`;
            records.push({
              id,
              organId,
              condition,
              recordedAt: new Date().toISOString()
            });
          }
          try {
            localStorage.setItem(conditionStorageKey, JSON.stringify(records));
            global.QX.toast(recordId ? 'Condition updated.' : 'Condition saved to this browser profile.', 'success');
            renderInfoPanel(currentOrganId);
          } catch (error) {
            console.error('Unable to save condition records.', error);
            global.QX.toast('Condition could not be saved in this browser.', 'warn');
          }
        });
      }

      infoPanelEl.querySelectorAll('[data-condition-edit]').forEach((button) => {
        button.addEventListener('click', () => {
          const records = loadConditionRecords();
          if (!records) return;
          const record = records.find((item) => item.id === button.dataset.conditionEdit && item.organId === organId);
          if (!record || !form) return;
          form.elements.condition.value = record.condition;
          form.elements.recordId.value = record.id;
          form.querySelector('#conditionSubmitBtn').textContent = 'Update condition';
          form.elements.condition.focus();
        });
      });

      infoPanelEl.querySelectorAll('[data-condition-remove]').forEach((button) => {
        button.addEventListener('click', () => {
          const records = loadConditionRecords();
          if (!records) return;
          const remaining = records.filter((record) => record.id !== button.dataset.conditionRemove);
          try {
            localStorage.setItem(conditionStorageKey, JSON.stringify(remaining));
            global.QX.toast('Condition removed from this browser profile.', 'success');
            renderInfoPanel(currentOrganId);
          } catch (error) {
            console.error('Unable to update condition records.', error);
            global.QX.toast('Condition could not be removed from this browser.', 'warn');
          }
        });
      });
    }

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
              Tap or click a 3D body area, hotspot, or sidebar structure to explore it and record an existing diagnosis.
            </p>
          </div>
          <div class="organ-section-box">
            <h4>INTERACTIVE CONTROLS</h4>
            <ul>
              <li>Drag to rotate 360° around the holographic body.</li>
              <li>Scroll or use Dock controls to zoom in/out.</li>
              <li>Toggle the body surface, muscle, or skeletal layers.</li>
              <li>Tap or click a body area to select it and record an existing diagnosis.</li>
            </ul>
          </div>
          ${renderConditionsSection(null)}
          <div class="disclaimer-banner">
            <i data-lucide="info" style="width:18px;height:18px;flex-shrink:0;"></i>
            <span>3D anatomy models are for education and illustration only. Not a substitute for medical imaging or clinical diagnosis.</span>
          </div>
        `;
        bindConditionControls(null);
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

        ${renderConditionsSection(organId)}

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
      bindConditionControls(organId);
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
      if (activeStatusEl) {
        activeStatusEl.textContent = 'MODE: FULL ANATOMICAL MODEL';
      }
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
      showScanBeam: false,
      bodyModelUrls: {
        muscles: 'assets/models/human-muscles.glb',
        skeleton: 'assets/models/human-skeleton.glb'
      },
      heartModelUrl: 'assets/models/human-heart-cutaway.glb',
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
      { id: 'toggleMuscles', layer: 'muscles' },
      { id: 'toggleSkeleton', layer: 'skeleton' }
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
