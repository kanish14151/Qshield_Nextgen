/* ==========================================================================
   Q-SHIELD X | Chart.js Healthcare, ECG, Quantum & Explainability Charts
   ========================================================================== */

(function (global) {
  'use strict';

  function baseOptions(extra = {}) {
    return {
      responsive: true,
      maintainAspectRatio: false,
      plugins: {
        legend: {
          labels: { color: '#94a3b8', font: { family: 'Inter, sans-serif', size: 11 } }
        },
        tooltip: {
          backgroundColor: 'rgba(4, 11, 26, 0.94)',
          borderColor: 'rgba(0, 240, 255, 0.4)',
          borderWidth: 1,
          titleColor: '#f8fafc',
          bodyColor: '#cbd5e1'
        }
      },
      scales: {
        x: {
          ticks: { color: '#64748b', font: { size: 10 } },
          grid: { color: 'rgba(148, 163, 184, 0.08)' }
        },
        y: {
          ticks: { color: '#64748b', font: { size: 10 } },
          grid: { color: 'rgba(148, 163, 184, 0.08)' }
        }
      },
      ...extra
    };
  }

  function initDashboardCharts() {
    if (!global.Chart) return {};
    const instances = {};

    const heartCtx = document.getElementById('dashHeartChart');
    if (heartCtx) {
      instances.heart = new Chart(heartCtx, {
        type: 'line',
        data: {
          labels: ['00:00', '04:00', '08:00', '12:00', '16:00', '20:00', 'Now'],
          datasets: [
            {
              label: 'Heart Rate (BPM - Simulated)',
              data: [62, 59, 71, 78, 74, 70, 72],
              borderColor: '#00f0ff',
              backgroundColor: 'rgba(0, 240, 255, 0.14)',
              fill: true,
              tension: 0.38,
              pointRadius: 3
            },
            {
              label: 'HRV RMSSD (ms - Simulated)',
              data: [54, 58, 49, 44, 46, 50, 48],
              borderColor: '#8b5cf6',
              backgroundColor: 'rgba(139, 92, 246, 0.08)',
              fill: false,
              tension: 0.38,
              pointRadius: 3
            }
          ]
        },
        options: baseOptions()
      });
    }

    const riskCtx = document.getElementById('dashRiskChart');
    if (riskCtx) {
      instances.risk = new Chart(riskCtx, {
        type: 'bar',
        data: {
          labels: ['Cardio', 'Respira', 'Metabolic', 'Renal', 'Neuro'],
          datasets: [
            {
              label: 'Simulated Risk Index (%)',
              data: [14, 9, 18, 11, 12],
              backgroundColor: [
                'rgba(244, 63, 94, 0.68)',
                'rgba(0, 240, 255, 0.68)',
                'rgba(245, 158, 11, 0.68)',
                'rgba(16, 185, 129, 0.68)',
                'rgba(139, 92, 246, 0.68)'
              ],
              borderRadius: 6
            }
          ]
        },
        options: baseOptions({
          scales: {
            x: { ticks: { color: '#94a3b8' }, grid: { display: false } },
            y: { max: 100, ticks: { color: '#64748b' }, grid: { color: 'rgba(148,163,184,0.08)' } }
          }
        })
      });
    }

    return instances;
  }

  function initHeartbeatCharts() {
    if (!global.Chart) return null;

    const ecgCtx = document.getElementById('liveEcgChart');
    const histCtx = document.getElementById('pulseHistoryChart');
    let ecgChart = null;

    if (ecgCtx) {
      // Single realistic P-QRS-T synthetic waveform cycle
      const pqrst = [0, 0.02, 0.08, 0.04, 0, -0.08, 0.95, -0.25, 0.02, 0.06, 0.22, 0.14, 0.03, 0, 0, 0];
      const buffer = [];
      for (let i = 0; i < 64; i++) buffer.push(pqrst[i % pqrst.length]);

      ecgChart = new Chart(ecgCtx, {
        type: 'line',
        data: {
          labels: buffer.map((_, idx) => idx),
          datasets: [
            {
              label: 'Simulated ECG Lead-I Trace (Illustrative)',
              data: buffer,
              borderColor: '#00f0ff',
              borderWidth: 2,
              pointRadius: 0,
              tension: 0.22
            }
          ]
        },
        options: {
          ...baseOptions(),
          animation: false,
          scales: {
            x: { display: false },
            y: { min: -0.45, max: 1.15, ticks: { color: '#64748b' }, grid: { color: 'rgba(148,163,184,0.08)' } }
          }
        }
      });

      let cursor = 0;
      setInterval(() => {
        if (global.QX?.isReducedMotion()) return;
        cursor = (cursor + 1) % pqrst.length;
        const d = ecgChart.data.datasets[0].data;
        d.shift();
        d.push(pqrst[cursor] + (Math.random() - 0.5) * 0.02);
        ecgChart.update('none');
      }, 95);
    }

    if (histCtx) {
      new Chart(histCtx, {
        type: 'line',
        data: {
          labels: ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'],
          datasets: [
            {
              label: 'Resting HR (BPM - Simulated)',
              data: [68, 70, 69, 73, 71, 67, 72],
              borderColor: '#f43f5e',
              backgroundColor: 'rgba(244, 63, 94, 0.14)',
              fill: true,
              tension: 0.35
            },
            {
              label: 'SpO2 (%)',
              data: [98, 98.5, 98.2, 97.9, 98.4, 98.8, 98.4],
              borderColor: '#10b981',
              tension: 0.35
            }
          ]
        },
        options: baseOptions()
      });
    }

    return ecgChart;
  }

  function initQuantumCharts() {
    if (!global.Chart) return null;
    const accuracyCtx = document.getElementById('quantumAccuracyChart');
    const lossCtx = document.getElementById('quantumLossChart');
    if (!accuracyCtx || !lossCtx) return null;

    const commonLineOptions = {
      responsive: true,
      maintainAspectRatio: false,
      interaction: { mode: 'index', intersect: false },
      plugins: {
        legend: { labels: { color: '#cbd5e1', font: { family: 'Inter, sans-serif', size: 11 } } },
        tooltip: { backgroundColor: 'rgba(4, 11, 26, 0.94)', borderColor: 'rgba(0, 240, 255, 0.4)', borderWidth: 1, titleColor: '#f8fafc', bodyColor: '#cbd5e1' }
      },
      scales: {
        x: { title: { display: true, text: 'Training epoch', color: '#94a3b8' }, ticks: { color: '#94a3b8', precision: 0 }, grid: { color: 'rgba(148, 163, 184, 0.08)' } },
        y: { min: 0, max: 1, ticks: { color: '#94a3b8', callback: (value) => `${Math.round(value * 100)}%` }, grid: { color: 'rgba(148, 163, 184, 0.1)' } }
      }
    };
    const makeDataset = (label, color) => ({
      label,
      data: [],
      borderColor: color,
      backgroundColor: color,
      pointRadius: 3,
      pointHoverRadius: 5,
      borderWidth: 2,
      tension: 0.2,
      fill: false
    });

    const accuracy = new Chart(accuracyCtx, {
      type: 'line',
      data: { labels: [], datasets: [makeDataset('Training accuracy', '#22d3ee'), makeDataset('Validation accuracy', '#a78bfa')] },
      options: commonLineOptions
    });
    const loss = new Chart(lossCtx, {
      type: 'line',
      data: { labels: [], datasets: [makeDataset('Training MSE', '#22d3ee'), makeDataset('Validation MSE', '#fbbf24')] },
      options: {
        ...commonLineOptions,
        scales: {
          ...commonLineOptions.scales,
          y: { beginAtZero: true, ticks: { color: '#94a3b8', callback: (value) => Number(value).toFixed(2) }, grid: { color: 'rgba(148, 163, 184, 0.1)' } }
        }
      }
    });
    return { accuracy, loss };
  }

  function initExplainCharts() {
    if (!global.Chart) return {};
    const shapCtx = document.getElementById('shapChart');
    const limeCtx = document.getElementById('limeChart');
    const out = {};

    if (shapCtx) {
      out.shap = new Chart(shapCtx, {
        type: 'bar',
        data: {
          labels: ['Resting HR (72 bpm)', 'HRV RMSSD (48 ms)', 'Systolic BP (118)', 'Fasting Glucose (94)', 'LDL Cholesterol (108)', 'SpO2 (98.4%)'],
          datasets: [
            {
              label: 'SHAP Contribution (Simulated log-odds)',
              data: [-0.08, -0.14, -0.11, -0.05, 0.09, -0.07],
              backgroundColor: (c) => (c.raw >= 0 ? 'rgba(244, 63, 94, 0.75)' : 'rgba(16, 185, 129, 0.75)'),
              borderRadius: 6
            }
          ]
        },
        options: {
          ...baseOptions(),
          indexAxis: 'y'
        }
      });
    }

    if (limeCtx) {
      out.lime = new Chart(limeCtx, {
        type: 'bar',
        data: {
          labels: ['HRV > 42 ms', 'BP < 125/80', 'SpO2 >= 97%', 'LDL > 100 mg/dL', 'Sleep 7.4h'],
          datasets: [
            {
              label: 'LIME Local Weight (Simulated)',
              data: [-0.22, -0.19, -0.15, 0.12, -0.09],
              backgroundColor: (c) => (c.raw >= 0 ? 'rgba(245, 158, 11, 0.78)' : 'rgba(0, 240, 255, 0.72)'),
              borderRadius: 6
            }
          ]
        },
        options: {
          ...baseOptions(),
          indexAxis: 'y'
        }
      });
    }

    return out;
  }

  function initRiskChart() {
    const ctx = document.getElementById('riskConfidenceChart');
    if (!ctx || !global.Chart) return null;
    return new Chart(ctx, {
      type: 'line',
      data: {
        labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Current'],
        datasets: [
          {
            label: 'Estimated Risk % (Simulated)',
            data: [19, 17, 16, 15, 14],
            borderColor: '#00f0ff',
            backgroundColor: 'rgba(0, 240, 255, 0.12)',
            fill: true,
            tension: 0.35
          },
          {
            label: 'Upper Uncertainty Bound (95% CI)',
            data: [25, 23, 21, 20, 19],
            borderColor: 'rgba(245, 158, 11, 0.7)',
            borderDash: [5, 5],
            tension: 0.35
          }
        ]
      },
      options: baseOptions()
    });
  }

  global.QXCharts = {
    initDashboardCharts,
    initHeartbeatCharts,
    initQuantumCharts,
    initExplainCharts,
    initRiskChart
  };
})(window);
