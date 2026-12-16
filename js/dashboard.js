/* ==========================================================================
   Q-SHIELD X | Patient Dashboard Controller (dashboard.html)
   ========================================================================== */

(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    global.QXCharts?.initDashboardCharts();

    // Simulated telemetry stream
    const hrVal = document.getElementById('kpiHeartRate');
    const spo2Val = document.getElementById('kpiSpO2');
    const hrvVal = document.getElementById('kpiHrv');
    const streamBtn = document.getElementById('toggleTelemetryStreamBtn');
    let streaming = true;

    if (streamBtn) {
      streamBtn.addEventListener('click', () => {
        streaming = !streaming;
        streamBtn.textContent = streaming ? 'Pause Telemetry' : 'Resume Telemetry';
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
    }, 2800);

    const detailsForm = document.getElementById('dashDetailsForm');
    const detailsStatus = document.getElementById('dashDetailsStatus');
    if (detailsForm && detailsStatus) {
      const submitButton = detailsForm.querySelector('button[type="submit"]');
      detailsForm.addEventListener('submit', async (event) => {
        event.preventDefault();
        const formData = new FormData(detailsForm);
        const value = (name) => formData.get(name)?.toString().trim() || '';
        const payload = {
          name: value('name'),
          age: Number(value('age')),
          gender: value('gender'),
          conditions: value('conditions'),
          allergies: value('allergies'),
          medications: value('medications'),
          consent: formData.get('consent') === 'on'
        };

        if (submitButton) submitButton.disabled = true;
        detailsStatus.textContent = 'Saving details to MySQL...';
        try {
          const response = await global.QX.api.request('/patient-details', {
            method: 'POST',
            body: JSON.stringify(payload)
          });
          detailsForm.reset();
          detailsStatus.textContent = response.data?.message || 'Details saved to MySQL.';
          global.QX.toast('Details saved to MySQL', 'success');
        } catch (error) {
          const message = error instanceof Error
            ? error.message
            : 'Unable to save details. Check the server and MySQL connection.';
          detailsStatus.textContent = message;
          global.QX.toast(message, 'warn');
        } finally {
          if (submitButton) submitButton.disabled = false;
        }
      });
    }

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
          quickReply.innerHTML = `<span class="badge badge-cyan">Q-CARE</span> Open the full <a href="chatbot.html" style="color:var(--cyan);text-decoration:underline;">Q-Care Assistant</a> for guided non-diagnostic health information about this topic.`;
        }
        quickInput.value = '';
      });
    }
  });
})(window);
