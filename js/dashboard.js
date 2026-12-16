/* ==========================================================================
   Q-SHIELD X | Patient Dashboard Controller (dashboard.html)
   ========================================================================== */

(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const dashBodyStage = document.getElementById('dashMiniBodyStage');
    if (!dashBodyStage) return;

    const charts = global.QXCharts?.initDashboardCharts() || {};

    let miniHolo = null;
    if (global.QXHumanHologram) {
      miniHolo = new global.QXHumanHologram(dashBodyStage, {
        interactive: true,
        autoRotate: true,
        compact: true,
        showParticles: false,
        onOrganSelect: (id) => updateFocusLabel(id)
      });
    }

    const focusLabel = document.getElementById('dashOrganFocusLabel');
    function updateFocusLabel(organId) {
      if (!focusLabel) return;
      focusLabel.textContent = organId ? `Highlighted: ${organId.toUpperCase()}` : 'Full Body Overview';
    }

    document.querySelectorAll('[data-dash-organ]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const organ = btn.getAttribute('data-dash-organ');
        if (organ === 'reset') {
          miniHolo?.resetView();
          updateFocusLabel(null);
        } else {
          miniHolo?.focusOrgan(organ);
          updateFocusLabel(organ);
        }
      });
    });

    // Live Demo Telemetry Stream Simulation
    const hrVal = document.getElementById('kpiHeartRate');
    const spo2Val = document.getElementById('kpiSpO2');
    const hrvVal = document.getElementById('kpiHrv');
    const streamBtn = document.getElementById('toggleDemoStreamBtn');
    let streaming = true;

    if (streamBtn) {
      streamBtn.addEventListener('click', () => {
        streaming = !streaming;
        streamBtn.textContent = streaming ? 'Pause Demo Stream' : 'Resume Demo Stream';
        global.QX.toast(streaming ? 'Simulated telemetry stream active' : 'Simulated stream paused');
      });
    }

    setInterval(() => {
      if (!streaming) return;
      const bpm = 70 + Math.floor(Math.random() * 6);
      const spo2 = (98.1 + Math.random() * 0.7).toFixed(1);
      const hrv = 45 + Math.floor(Math.random() * 7);
      if (hrVal) hrVal.textContent = `${bpm} BPM`;
      if (spo2Val) spo2Val.textContent = `${spo2}%`;
      if (hrvVal) hrvVal.textContent = `${hrv} ms`;

      if (charts.heart) {
        const ds = charts.heart.data.datasets[0].data;
        ds[ds.length - 1] = bpm;
        charts.heart.update('none');
      }
    }, 2800);

    // Quick Q-Care mini widget on dashboard
    const quickForm = document.getElementById('dashQuickCareForm');
    const quickInput = document.getElementById('dashQuickCareInput');
    const quickReply = document.getElementById('dashQuickCareReply');
    if (quickForm && quickInput && quickReply) {
      quickForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const q = quickInput.value.trim();
        if (!q) return;
        const lower = q.toLowerCase();
        if (lower.includes('chest pain') || lower.includes('shortness of breath')) {
          quickReply.innerHTML = `<span class="badge badge-crimson">URGENT ESCALATION</span> If you are experiencing chest pain or difficulty breathing, contact emergency services immediately.`;
        } else {
          quickReply.innerHTML = `<span class="badge badge-cyan">Q-CARE DEMO</span> Query logged ("${global.QX.escapeHtml(q)}"). Open the full <a href="chatbot.html" style="color:var(--cyan);text-decoration:underline;">Q-Care Assistant</a> for guided non-diagnostic health info.`;
        }
        quickInput.value = '';
      });
    }
  });
})(window);
