/* ==========================================================================
   Q-SHIELD X | Landing Page Choreography, GSAP Scroll Storytelling & 3D Cards
   ========================================================================== */

(function (global) {
  'use strict';

  document.addEventListener('DOMContentLoaded', () => {
    const heroCanvas = document.getElementById('heroBodyStage');
    const storyCanvas = document.getElementById('storyBodyStage');
    const twinCanvas = document.getElementById('twinHubStage');

    let heroHolo = null;
    let storyHolo = null;

    // 1. Hero 3D Holographic Human Body + Cinematic Intro Sequence
    if (heroCanvas && global.QXHumanHologram) {
      heroHolo = new global.QXHumanHologram(heroCanvas, {
        interactive: true,
        autoRotate: true,
        cinematicIntro: false,
        showScanBeam: false,
        bodyModelUrls: {
          muscles: 'assets/models/human-muscles.glb',
          skeleton: 'assets/models/human-skeleton.glb'
        },
        heartModelUrl: 'assets/models/human-heart-cutaway.glb',
        onOrganSelect: (organId) => {
          location.href = `human-body.html?organ=${encodeURIComponent(organId)}`;
        }
      });

      // Hero quick camera focus triggers on floating cards
      document.querySelectorAll('[data-hero-focus]').forEach((card) => {
        card.addEventListener('click', () => {
          const organ = card.getAttribute('data-hero-focus');
          if (heroHolo && organ) heroHolo.focusOrgan(organ);
        });
      });

      document.getElementById('heroResetHolo')?.addEventListener('click', () => {
        heroHolo?.resetView();
      });
    }

    // 2. Digital Human Twin Center 3D Hub
    if (twinCanvas && global.QXQuantumScene) {
      new global.QXQuantumScene(twinCanvas, { mode: 'hub', accent: 0x00f0ff });
    }

    // 3. Six Core Module Cards unique 3D previews
    const cardColors = [0x00f0ff, 0x3b82f6, 0x8b5cf6, 0x10b981, 0xf59e0b, 0xf43f5e];
    document.querySelectorAll('.module-3d-preview').forEach((el, idx) => {
      if (global.QXQuantumScene) {
        new global.QXQuantumScene(el, { mode: 'card', accent: cardColors[idx % cardColors.length] });
      }
    });

    // 4. 9-Scene 3D Scroll Storytelling (GSAP ScrollTrigger + Three.js Sync)
    if (storyCanvas && global.QXHumanHologram) {
      storyHolo = new global.QXHumanHologram(storyCanvas, {
        interactive: false,
        autoRotate: false,
        compact: true
      });
    }

    const storyScenes = [
      { organ: null, label: 'SCENE 01 / EMERGENCE', desc: 'Holographic silhouette initializes from the midnight quantum field.' },
      { organ: 'brain', label: 'SCENE 02 / Q-NEURO', desc: 'Cranial cortical pathways illuminate with neural signal arcs.' },
      { organ: 'heart', label: 'SCENE 03 / Q-HEART', desc: 'Camera tracks to the myocardium — lub-dub pulse & ECG rhythm.' },
      { organ: 'lungs', label: 'SCENE 04 / Q-RESPIRA', desc: 'Bilateral pulmonary expansion illustrates respiratory cadence.' },
      { organ: 'skeleton', label: 'SCENE 05 / SYSTEM INTEGRATION', desc: 'Full internal anatomy, spine, and visceral organs align.' },
      { organ: 'nervous', label: 'SCENE 06 / QUANTUM COUPLING', desc: 'Particle fields bind peripheral pathways to quantum encoders.' },
      { organ: 'chest', label: 'SCENE 07 / Q-SHIELD CORE', desc: 'Multi-sensor telemetry converges inside the hybrid AI core.' },
      { organ: null, label: 'SCENE 08 / SIX MODULES', desc: 'Monitor, Reports, Hybrid Q-ML, Explain AI, Risk, and Q-Care.' },
      { organ: 'heart', label: 'SCENE 09 / PATIENT DASHBOARD', desc: 'Live clinical-ready dashboard transition with explainable alerts.' }
    ];

    const stepCards = document.querySelectorAll('.story-step-card');
    const overlayTitle = document.getElementById('storyOverlayTitle');
    const overlayDesc = document.getElementById('storyOverlayDesc');

    function activateStoryScene(index) {
      const idx = Math.max(0, Math.min(storyScenes.length - 1, index));
      stepCards.forEach((c, i) => c.classList.toggle('is-active', i === idx));
      const sceneMeta = storyScenes[idx];
      if (overlayTitle) overlayTitle.textContent = sceneMeta.label;
      if (overlayDesc) overlayDesc.textContent = sceneMeta.desc;
      if (storyHolo) {
        if (sceneMeta.organ) storyHolo.focusOrgan(sceneMeta.organ);
        else storyHolo.resetView();
      }
    }

    stepCards.forEach((card, idx) => {
      card.addEventListener('click', () => activateStoryScene(idx));
    });

    if (global.gsap && !global.QX?.isReducedMotion()) {
      if (global.ScrollTrigger) {
        global.gsap.registerPlugin(global.ScrollTrigger);
        stepCards.forEach((card, idx) => {
          global.ScrollTrigger.create({
            trigger: card,
            start: 'top 58%',
            end: 'bottom 42%',
            onEnter: () => activateStoryScene(idx),
            onEnterBack: () => activateStoryScene(idx)
          });
        });
      }

      // Hero Entrance Timeline
      global.gsap.from('.hero-content > *', {
        y: 22,
        opacity: 0,
        duration: 0.7,
        stagger: 0.09,
        ease: 'power3.out'
      });

      global.gsap.from('.hero-floating-card', {
        scale: 0.9,
        opacity: 0,
        duration: 0.65,
        stagger: 0.16,
        delay: 0.75,
        ease: 'back.out(1.4)'
      });
    } else if (stepCards.length && 'IntersectionObserver' in global) {
      const io = new IntersectionObserver(
        (entries) => {
          entries.forEach((entry) => {
            if (entry.isIntersecting) {
              const idx = Array.from(stepCards).indexOf(entry.target);
              if (idx >= 0) activateStoryScene(idx);
            }
          });
        },
        { threshold: 0.6 }
      );
      stepCards.forEach((c) => io.observe(c));
    }

    // 5. Hardware Telemetry Pipeline Pulse Animation
    const pipeNodes = document.querySelectorAll('.pipeline-node');
    if (pipeNodes.length && !global.QX?.isReducedMotion()) {
      let activePipe = 0;
      setInterval(() => {
        pipeNodes.forEach((n, i) => n.classList.toggle('is-active', i === activePipe));
        activePipe = (activePipe + 1) % pipeNodes.length;
      }, 1100);
    }
  });
})(window);
