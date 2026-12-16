# Q-SHIELD X — Hybrid Quantum AI Healthcare Intelligence

A futuristic 3D holographic human anatomy and healthcare intelligence multi-page frontend built strictly with **HTML5**, **CSS3**, **Vanilla JavaScript**, **Three.js**, **GSAP**, **Chart.js**, and **Lucide**.

## Running in VS Code
1. Open the `Q-SHIELD-X` folder in VS Code.
2. Install or use the **Live Server** extension (Right-click `index.html` → **Open with Live Server**), or run a local static server from terminal:
   ```bash
   npx serve .
   ```
   (or `python -m http.server 5500`)
3. Open `http://localhost:5500/index.html`.

## Architecture & Modules
- `index.html`: Cinematic 3D holographic human hero, Digital Human Intelligence hub, 9-scene GSAP + Three.js scroll storytelling, Six Core Modules, and Hardware-to-Hologram pipeline.
- `human-body.html`: Full interactive 3D Human Body Explorer with 13 selectable anatomical structures/organs (`brain`, `heart`, `lungs`, `liver`, `kidneys`, `stomach`, `skeleton`, `head`, `neck`, `chest`, `abdomen`, `arms`, `legs`), layer toggles, projected 3D hotspots, camera dock, and **RETURN TO FULL BODY**.
- `dashboard.html`: Patient health intelligence console with Chart.js trends, 3D mini human twin, demo telemetry stream, notifications, and report history.
- `heartbeat.html`: Q-HEART & Q-HEALTH MONITOR with live simulated ECG trace, 3D beating heart focus, and MAX30102/AD8232 hardware distinction.
- `quantum-ai.html`: 3D Quantum circuit & qubit visualization with simulated VQC and Quantum Kernel benchmarks.
- `reports.html`: Q-REPORT INTELLIGENCE with drag-and-drop PDF/image upload, 3D document laser scanner, simulated OCR stages, and structured lab range table.
- `explain-ai.html` & `risk-engine.html`: Connected SHAP/LIME explainability and calibrated risk estimation simulator with uncertainty bounds and limitations.
- `chatbot.html`: Q-CARE holographic AI assistant with Web Speech API voice input, TTS, typing indicator, local history, and emergency red-flag escalation.
- `doctors.html` & `login.html`: Specialist directory and client-validated Sign In / Registration portal.

## Important Disclaimers
- The 3D human anatomy is a procedural Three.js prototype (optional `.glb` assets can be placed in `assets/models/`).
- Telemetry, ECG waveforms, OCR extractions, SHAP/LIME values, and Quantum ML benchmarks are simulated demonstration data until connected to a live backend (`QX.api.baseUrl` in `js/main.js`) and validated medical hardware.
- Not a medical device; never intended for clinical diagnosis or emergency decision-making.
