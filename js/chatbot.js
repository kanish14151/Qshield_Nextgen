/* ==========================================================================
   Q-SHIELD X | Q-CARE Holographic AI Assistant (chatbot.html)
   ========================================================================== */

(function (global) {
  'use strict';

  const RED_FLAGS = [
    'chest pain',
    'shortness of breath',
    'difficulty breathing',
    'can\'t breathe',
    'stroke',
    'face drooping',
    'slurred speech',
    'unconscious',
    'fainting',
    'severe bleeding',
    'heart attack',
    'suicide',
    'self harm'
  ];

  class QXHolographicAvatar {
    constructor(container) {
      if (!container || !global.THREE || !global.QX?.isWebGLAvailable()) {
        global.QX?.renderWebGLFallback(container, 'Q-CARE Holographic Neural Avatar');
        return;
      }

      const w = container.clientWidth || 320;
      const h = container.clientHeight || 300;
      this.scene = new THREE.Scene();
      this.camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 30);
      this.camera.position.set(0, 0.2, 3.3);
      this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      this.renderer.setSize(w, h);
      this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      container.innerHTML = '';
      container.appendChild(this.renderer.domElement);

      this.scene.add(new THREE.AmbientLight(0x38bdf8, 0.8));
      const light = new THREE.PointLight(0x00f0ff, 2, 10);
      light.position.set(2, 2, 3);
      this.scene.add(light);

      // Holographic Neural Core (not a cartoon robot)
      this.core = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.68, 2),
        new THREE.MeshPhysicalMaterial({
          color: 0x00f0ff,
          emissive: 0x0284c7,
          emissiveIntensity: 0.65,
          wireframe: true,
          transparent: true,
          opacity: 0.82
        })
      );
      this.scene.add(this.core);

      this.innerOrb = new THREE.Mesh(
        new THREE.SphereGeometry(0.36, 24, 24),
        new THREE.MeshPhysicalMaterial({
          color: 0x8b5cf6,
          emissive: 0x7c3aed,
          emissiveIntensity: 0.7,
          transparent: true,
          opacity: 0.85
        })
      );
      this.scene.add(this.innerOrb);

      this.halo = new THREE.Mesh(
        new THREE.TorusGeometry(1.02, 0.018, 12, 64),
        new THREE.MeshBasicMaterial({ color: 0x00f0ff, transparent: true, opacity: 0.7 })
      );
      this.halo.rotation.x = Math.PI / 2.4;
      this.scene.add(this.halo);

      this.speaking = false;
      this.clock = new THREE.Clock();

      window.addEventListener('resize', () => {
        const nw = container.clientWidth || 320;
        const nh = container.clientHeight || 300;
        this.camera.aspect = nw / nh;
        this.camera.updateProjectionMatrix();
        this.renderer.setSize(nw, nh);
      });

      const tick = () => {
        requestAnimationFrame(tick);
        const dt = Math.min(this.clock.getDelta(), 0.05);
        const t = this.clock.elapsedTime;
        if (!global.QX?.isReducedMotion()) {
          const speed = this.speaking ? 2.6 : 0.65;
          this.core.rotation.y += dt * speed;
          this.core.rotation.x += dt * 0.35;
          this.halo.rotation.z += dt * (this.speaking ? 1.8 : 0.45);
          const pulse = 1 + Math.sin(t * (this.speaking ? 10 : 2.5)) * (this.speaking ? 0.14 : 0.04);
          this.innerOrb.scale.setScalar(pulse);
        }
        this.renderer.render(this.scene, this.camera);
      };
      tick();
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    const messagesEl = document.getElementById('chatMessages');
    if (!messagesEl) return;

    const avatarStage = document.getElementById('chatAvatarStage');
    const avatar = new QXHolographicAvatar(avatarStage);

    const form = document.getElementById('chatForm');
    const input = document.getElementById('chatInput');
    const voiceBtn = document.getElementById('voiceInputBtn');
    const ttsToggle = document.getElementById('ttsToggleBtn');
    const clearBtn = document.getElementById('clearChatBtn');
    const emergencyBox = document.getElementById('emergencyBanner');

    let ttsEnabled = false;
    let history = [];

    try {
      const saved = localStorage.getItem(global.QX.STORAGE_KEYS.CHAT_HISTORY);
      if (saved) history = JSON.parse(saved);
    } catch (_) {
      history = [];
    }

    if (!history.length) {
      history = [
        {
          role: 'bot',
          text: 'Hello, I am Q-CARE. I can explain lab terms, vitals like HRV or SpO2, and share general first-aid or wellness guidance. I do not diagnose conditions or prescribe treatment.'
        }
      ];
    }

    function saveHistory() {
      try {
        localStorage.setItem(global.QX.STORAGE_KEYS.CHAT_HISTORY, JSON.stringify(history.slice(-30)));
      } catch (_) {
        /* ignore storage quota */
      }
    }

    function renderMessages() {
      messagesEl.innerHTML = history
        .map(
          (m) => `
          <div class="chat-msg ${m.role === 'user' ? 'user' : 'bot'}">
            <div style="font-family:var(--font-mono);font-size:0.65rem;color:${m.role === 'user' ? '#a5f3fc' : 'var(--cyan)'};margin-bottom:4px;">
              ${m.role === 'user' ? 'YOU' : 'Q-CARE ASSISTANT'}
            </div>
            <div>${global.QX.escapeHtml(m.text)}</div>
          </div>
        `
        )
        .join('');
      messagesEl.scrollTop = messagesEl.scrollHeight;
    }

    function speakText(text) {
      if (!ttsEnabled || !('speechSynthesis' in global)) return;
      global.speechSynthesis.cancel();
      const utter = new SpeechSynthesisUtterance(text);
      utter.rate = 1.02;
      utter.onstart = () => { if (avatar) avatar.speaking = true; };
      utter.onend = () => { if (avatar) avatar.speaking = false; };
      global.speechSynthesis.speak(utter);
    }

    function generateSafeReply(query) {
      const q = query.toLowerCase();

      if (RED_FLAGS.some((kw) => q.includes(kw))) {
        emergencyBox?.classList.add('visible');
        return 'URGENT SAFETY NOTICE: The symptoms you mentioned may require immediate medical evaluation. Please call your local emergency number (e.g., 112 / 911) or seek urgent clinical care right away rather than relying on an AI tool.';
      }

      if (q.includes('hrv') || q.includes('rmssd') || q.includes('heart')) {
        return 'Heart Rate Variability (HRV / RMSSD) reflects beat-to-beat timing variations regulated by the autonomic nervous system. Higher resting HRV generally aligns with recovery, while stress or poor sleep can lower it. Consistent AD8232 ECG or validated PPG data is needed for reliable readings.';
      }
      if (q.includes('spo2') || q.includes('oxygen') || q.includes('lung')) {
        return 'SpO2 estimates peripheral blood oxygen saturation via optical pulse oximetry (such as MAX30102). Typical sea-level resting values are around 95%–100%. Cold fingers, motion, or poor sensor contact can distort optical readings; persistent low readings should be evaluated clinically.';
      }
      if (q.includes('ldl') || q.includes('cholesterol') || q.includes('report') || q.includes('glucose')) {
        return 'You can upload your lab PDF or image in Q-Report Intelligence to organize markers alongside standard reference ranges. Borderline values like LDL > 100 mg/dL or fasting glucose trends are best reviewed with your primary physician alongside full clinical history.';
      }
      if (q.includes('first aid') || q.includes('burn') || q.includes('cut') || q.includes('fever')) {
        return 'General first-aid principles: for minor thermal burns, cool under running cool (not ice-cold) water for 10–20 minutes; for minor cuts, apply gentle pressure with clean gauze and rinse with clean water. Seek medical care for deep wounds, high persistent fever, or spreading redness.';
      }
      return 'Thank you for your question. Q-CARE provides general educational health information and terminology explanations—not medical diagnoses or prescriptions. You can explore your 3D anatomy in Q-SHIELD X, upload reports for OCR organization, or book a specialist via Doctor Discovery.';
    }

    async function handleUserQuery(text) {
      const clean = text.trim();
      if (!clean) return;

      history.push({ role: 'user', text: clean });
      saveHistory();
      renderMessages();

      // Show typing indicator
      const typingEl = document.createElement('div');
      typingEl.className = 'chat-msg bot';
      typingEl.innerHTML = `<div class="typing-indicator"><span></span><span></span><span></span></div>`;
      messagesEl.appendChild(typingEl);
      messagesEl.scrollTop = messagesEl.scrollHeight;
      if (avatar) avatar.speaking = true;

      let replyText = '';
      try {
        const res = await global.QX.api.request('/care/chat', {
          method: 'POST',
          body: JSON.stringify({ message: clean })
        });
        if (res.simulated) {
          replyText = generateSafeReply(clean);
        } else if (res.ok && typeof res.data?.reply === 'string' && res.data.reply.trim()) {
          replyText = res.data.reply.trim();
        } else {
          throw new Error('The chat service returned no reply.');
        }
      } catch (error) {
        console.error('Q-Care could not reach the live chat service.', error);
        replyText = error instanceof Error && error.name === 'Error'
          ? error.message
          : 'Q-Care cannot reach the live AI service right now. Check the server configuration and try again.';
      }

      setTimeout(() => {
        typingEl.remove();
        if (avatar) avatar.speaking = false;
        history.push({ role: 'bot', text: replyText });
        saveHistory();
        renderMessages();
        speakText(replyText);
      }, 650);
    }

    renderMessages();

    form?.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = input.value;
      input.value = '';
      handleUserQuery(val);
    });

    document.querySelectorAll('[data-suggested-q]').forEach((btn) => {
      btn.addEventListener('click', () => handleUserQuery(btn.getAttribute('data-suggested-q')));
    });

    ttsToggle?.addEventListener('click', () => {
      ttsEnabled = !ttsEnabled;
      ttsToggle.classList.toggle('active', ttsEnabled);
      global.QX.toast(ttsEnabled ? 'Voice output (TTS) enabled' : 'Voice output muted');
      if (!ttsEnabled && 'speechSynthesis' in global) global.speechSynthesis.cancel();
    });

    voiceBtn?.addEventListener('click', () => {
      const SR = global.SpeechRecognition || global.webkitSpeechRecognition;
      if (!SR) {
        global.QX.toast('Voice recognition is not supported in this browser', 'warn');
        return;
      }
      const recog = new SR();
      recog.lang = 'en-US';
      recog.interimResults = false;
      voiceBtn.classList.add('active');
      global.QX.toast('Listening... speak your health question');
      recog.onresult = (ev) => {
        const transcript = ev.results[0][0].transcript;
        if (input) input.value = transcript;
        handleUserQuery(transcript);
      };
      recog.onerror = () => global.QX.toast('Microphone access unavailable or cancelled', 'warn');
      recog.onend = () => voiceBtn.classList.remove('active');
      recog.start();
    });

    clearBtn?.addEventListener('click', () => {
      history = [
        {
          role: 'bot',
          text: 'Conversation cleared. Ask any general wellness, sensor, or medical report terminology question.'
        }
      ];
      emergencyBox?.classList.remove('visible');
      saveHistory();
      renderMessages();
    });
  });
})(window);
