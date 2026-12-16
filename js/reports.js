(function () {
  'use strict';

  const MAX_FILE_BYTES = 15 * 1024 * 1024;
  const MAX_PDF_PAGES = 8;
  const MAX_ANALYSIS_CHARS = 14000;
  const PDF_WORKER_URL = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';

  window.QX.reportAnalysisEnabled = true;
  if (window.pdfjsLib) {
    window.pdfjsLib.GlobalWorkerOptions.workerSrc = PDF_WORKER_URL;
  }

  document.addEventListener('DOMContentLoaded', function () {
    const stage = document.getElementById('docScanner3D');
    let scanSpeed = 1.6;
    if (stage && window.THREE && window.QX.isWebGLAvailable()) {
      const width = stage.clientWidth || 500;
      const height = stage.clientHeight || 290;
      const scene = new THREE.Scene();
      const camera = new THREE.PerspectiveCamera(42, width / height, 0.1, 30);
      camera.position.set(0, 0.7, 3.6);
      camera.lookAt(0, 0, 0);
      const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
      renderer.setSize(width, height);
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      stage.appendChild(renderer.domElement);
      scene.add(new THREE.AmbientLight(0x38bdf8, 0.75));

      const documentGroup = new THREE.Group();
      scene.add(documentGroup);
      const sheet = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 2, 0.03),
        new THREE.MeshPhysicalMaterial({
          color: 0x0ea5e9,
          emissive: 0x0369a1,
          emissiveIntensity: 0.35,
          transparent: true,
          opacity: 0.32
        })
      );
      documentGroup.add(sheet);

      for (let index = 0; index < 8; index++) {
        const line = new THREE.Mesh(
          new THREE.BoxGeometry(1.05 - (index % 3) * 0.18, 0.04, 0.04),
          new THREE.MeshBasicMaterial({
            color: index === 2 ? 0xf59e0b : 0x00f0ff,
            transparent: true,
            opacity: 0.72
          })
        );
        line.position.set(-0.08, 0.7 - index * 0.2, 0.01);
        documentGroup.add(line);
      }

      const laser = new THREE.Mesh(
        new THREE.PlaneGeometry(1.85, 0.08),
        new THREE.MeshBasicMaterial({
          color: 0x00f0ff,
          side: THREE.DoubleSide,
          transparent: true,
          opacity: 0.85
        })
      );
      laser.position.z = 0.06;
      documentGroup.add(laser);

      const clock = new THREE.Clock();
      const animate = () => {
        requestAnimationFrame(animate);
        if (!window.QX.isReducedMotion()) {
          documentGroup.rotation.y = Math.sin(clock.elapsedTime * 0.5) * 0.28;
          laser.position.y = Math.sin(clock.elapsedTime * scanSpeed) * 0.92;
        }
        renderer.render(scene, camera);
      };
      animate();
    } else if (stage) {
      window.QX.renderWebGLFallback(stage, '3D Document Scanner');
    }

    const dropzone = document.getElementById('reportDropzone');
    const fileInput = document.getElementById('reportFileInput');
    const statusLabel = document.getElementById('ocrStatusLabel');
    const percentLabel = document.getElementById('ocrPercentLabel');
    const progressFill = document.getElementById('ocrBarFill');
    const previewMeta = document.getElementById('docPreviewMeta');
    const previewImage = document.getElementById('docPreviewImg');
    const historyList = document.getElementById('reportHistoryList');
    const historyBadge = document.getElementById('historyCountBadge');
    const consentCheckbox = document.getElementById('reportAnalysisConsent');
    const analyzeButton = document.getElementById('analyzeReportBtn');
    const textReview = document.getElementById('reportTextReview');
    const extractedTextPreview = document.getElementById('reportExtractedText');
    const analysisStatus = document.getElementById('reportAnalysisStatus');
    const analysisResult = document.getElementById('reportAnalysisResult');

    let extractedText = '';
    let isBusy = false;
    let previewObjectUrl = '';
    let ocrWorkerPromise = null;
    const scans = [];

    function setProgress(percent, message) {
      const boundedPercent = Math.max(0, Math.min(100, Math.round(percent)));
      statusLabel.textContent = message;
      percentLabel.textContent = boundedPercent + '%';
      progressFill.style.width = boundedPercent + '%';
    }

    function updateControls() {
      analyzeButton.disabled = isBusy || !extractedText || !consentCheckbox.checked;
      fileInput.disabled = isBusy;
      dropzone.setAttribute('aria-disabled', isBusy ? 'true' : 'false');
      analyzeButton.textContent = isBusy && extractedText ? 'Generating Summary…' : 'Generate Report Summary';
    }

    function normalizeText(text) {
      return String(text || '')
        .replace(/\u0000/g, '')
        .replace(/\r\n?/g, '\n')
        .replace(/[^\S\n]+/g, ' ')
        .replace(/\n{3,}/g, '\n\n')
        .trim();
    }

    function addScan(name, note) {
      scans.unshift({
        name: name,
        date: new Date().toISOString().slice(0, 10),
        note: note
      });
      if (scans.length > 8) scans.pop();

      historyBadge.textContent = scans.length + ' This Session';
      historyList.replaceChildren();
      scans.forEach((scan) => {
        const row = document.createElement('div');
        row.className = 'organ-param-box';
        row.style.cssText = 'display:flex;justify-content:space-between;align-items:center;gap:10px;';

        const details = document.createElement('div');
        const name = document.createElement('strong');
        name.textContent = scan.name;
        const note = document.createElement('div');
        note.style.cssText = 'font-size:0.75rem;color:var(--text-secondary);';
        note.textContent = scan.date + ' • ' + scan.note;
        details.append(name, note);

        const state = document.createElement('span');
        state.className = 'badge badge-cyan';
        state.textContent = scan.note === 'Explanation generated' ? 'Explained' : 'Text extracted';
        row.append(details, state);
        historyList.appendChild(row);
      });
    }

    function clearPreviousResult() {
      extractedText = '';
      consentCheckbox.checked = false;
      textReview.hidden = true;
      extractedTextPreview.textContent = '';
      analysisResult.hidden = true;
      analysisResult.textContent = '';
      analysisStatus.textContent = 'Upload a report and review the extracted text to begin.';
      updateControls();
    }

    function getOcrWorker() {
      if (!window.Tesseract) {
        throw new Error('The OCR library did not load. Check your internet connection and reload the page.');
      }
      if (!ocrWorkerPromise) {
        ocrWorkerPromise = window.Tesseract.createWorker('eng', 1, {
          logger: function (message) {
            if (message.status === 'recognizing text' && typeof message.progress === 'number') {
              setProgress(20 + message.progress * 55, 'OCR STATUS: READING REPORT IMAGE...');
            }
          }
        }).catch((error) => {
          ocrWorkerPromise = null;
          throw error;
        });
      }
      return ocrWorkerPromise;
    }

    async function recognizeCanvas(canvas) {
      const worker = await getOcrWorker();
      const result = await worker.recognize(canvas);
      return result.data.text;
    }

    async function createImageCanvas(file) {
      if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
      previewObjectUrl = URL.createObjectURL(file);
      previewImage.src = previewObjectUrl;
      previewImage.style.display = 'block';

      const image = new Image();
      image.src = previewObjectUrl;
      if (typeof image.decode === 'function') {
        await image.decode();
      } else {
        await new Promise((resolve, reject) => {
          image.onload = resolve;
          image.onerror = () => reject(new Error('The image could not be opened.'));
        });
      }

      const scale = Math.min(1, 2400 / Math.max(image.naturalWidth, image.naturalHeight));
      const canvas = document.createElement('canvas');
      canvas.width = Math.max(1, Math.round(image.naturalWidth * scale));
      canvas.height = Math.max(1, Math.round(image.naturalHeight * scale));
      const context = canvas.getContext('2d', { willReadFrequently: true });
      if (!context) throw new Error('This browser could not prepare the image for OCR.');
      context.fillStyle = '#ffffff';
      context.fillRect(0, 0, canvas.width, canvas.height);
      context.drawImage(image, 0, 0, canvas.width, canvas.height);
      return canvas;
    }

    async function readPdf(file) {
      if (!window.pdfjsLib) {
        throw new Error('The PDF reader did not load. Check your internet connection and reload the page.');
      }
      setProgress(5, 'OCR STATUS: OPENING PDF...');
      const pdf = await window.pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
      const pageCount = Math.min(pdf.numPages, MAX_PDF_PAGES);
      let embeddedText = '';

      for (let pageNumber = 1; pageNumber <= pageCount; pageNumber++) {
        setProgress(5 + (pageNumber / pageCount) * 15, 'OCR STATUS: EXTRACTING PDF TEXT...');
        const page = await pdf.getPage(pageNumber);
        const content = await page.getTextContent();
        embeddedText += content.items.map((item) => item.str || '').join(' ') + '\n';
      }

      if (normalizeText(embeddedText).length >= 60) {
        return {
          text: embeddedText,
          truncated: pdf.numPages > MAX_PDF_PAGES,
          method: 'PDF text extraction'
        };
      }

      let recognizedText = '';
      for (let pageNumber = 1; pageNumber <= pageCount; pageNumber++) {
        const page = await pdf.getPage(pageNumber);
        const initialViewport = page.getViewport({ scale: 1.5 });
        const scale = Math.min(1, 2400 / Math.max(initialViewport.width, initialViewport.height));
        const viewport = page.getViewport({ scale: 1.5 * scale });
        const canvas = document.createElement('canvas');
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        const context = canvas.getContext('2d', { willReadFrequently: true });
        if (!context) throw new Error('This browser could not prepare the PDF for OCR.');
        context.fillStyle = '#ffffff';
        context.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: context, viewport: viewport }).promise;
        setProgress(20 + ((pageNumber - 1) / pageCount) * 55, 'OCR STATUS: READING PDF PAGE ' + pageNumber + '...');
        recognizedText += await recognizeCanvas(canvas) + '\n';
        canvas.width = 0;
        canvas.height = 0;
      }
      return {
        text: recognizedText,
        truncated: pdf.numPages > MAX_PDF_PAGES,
        method: 'OCR'
      };
    }

    async function extractReportText(file) {
      const isPdf = file.type === 'application/pdf' || /\.pdf$/i.test(file.name);
      if (isPdf) return readPdf(file);
      const isImage = ['image/png', 'image/jpeg'].includes(file.type) || /\.(png|jpe?g)$/i.test(file.name);
      if (!isImage) throw new Error('Choose a PDF, PNG, or JPEG health report.');

      setProgress(15, 'OCR STATUS: PREPARING IMAGE...');
      const canvas = await createImageCanvas(file);
      const text = await recognizeCanvas(canvas);
      canvas.width = 0;
      canvas.height = 0;
      return { text: text, truncated: false, method: 'OCR' };
    }

    async function handleFile(file) {
      if (!file || isBusy) return;
      clearPreviousResult();
      if (!file.size || file.size > MAX_FILE_BYTES) {
        previewMeta.textContent = 'File rejected. Choose a non-empty PDF or image no larger than 15 MB.';
        setProgress(0, 'OCR STATUS: FILE REJECTED');
        window.QX.toast('Choose a non-empty report file no larger than 15 MB.', 'warn');
        return;
      }

      isBusy = true;
      previewMeta.textContent = 'Reading ' + file.name + '…';
      analysisStatus.textContent = 'Extracting report text locally in your browser.';
      scanSpeed = 4.2;
      updateControls();

      try {
        if (!file.type.startsWith('image/')) {
          if (previewObjectUrl) URL.revokeObjectURL(previewObjectUrl);
          previewObjectUrl = '';
          previewImage.removeAttribute('src');
          previewImage.style.display = 'none';
        }
        const extracted = await extractReportText(file);
        let text = normalizeText(extracted.text);
        if (extracted.truncated) {
          text += '\n\n[Only the first ' + MAX_PDF_PAGES + ' pages were processed.]';
        }
        if (text.length > MAX_ANALYSIS_CHARS) {
          text = text.slice(0, MAX_ANALYSIS_CHARS) + '\n\n[Extracted text truncated for analysis.]';
        }
        if (text.replace(/\s/g, '').length < 30) {
          throw new Error('Very little readable text was found. Try a clearer image or a text-based PDF.');
        }

        extractedText = text;
        previewMeta.textContent = file.name + ' — ' + extracted.method + ' complete.';
        extractedTextPreview.textContent = text;
        textReview.hidden = false;
        analysisStatus.textContent = 'Text extracted. Review it above, then agree before requesting an explanation.';
        setProgress(100, 'OCR STATUS: TEXT EXTRACTION COMPLETE');
        addScan(file.name, 'Text extracted');
      } catch (error) {
        previewMeta.textContent = file.name + ' could not be processed.';
        analysisStatus.textContent = error.message || 'The report could not be processed.';
        setProgress(0, 'OCR STATUS: EXTRACTION FAILED');
        window.QX.toast(error.message || 'The report could not be processed.', 'warn');
      } finally {
        scanSpeed = 1.6;
        isBusy = false;
        updateControls();
      }
    }

    async function analyzeReport() {
      if (!extractedText || !consentCheckbox.checked || isBusy) return;
      isBusy = true;
      analysisStatus.textContent = 'Generating an educational explanation. This may take a little while.';
      analysisResult.hidden = true;
      updateControls();

      try {
        const response = await window.QX.api.request('/report/analyze', {
          method: 'POST',
          body: JSON.stringify({ reportText: extractedText, consent: true })
        });
        if (!response.data || typeof response.data.summary !== 'string' || !response.data.summary.trim()) {
          throw new Error('The AI service returned no summary.');
        }
        analysisResult.textContent = response.data.summary;
        analysisResult.hidden = false;
        analysisStatus.textContent = 'Explanation ready. Review it with your clinician; it may contain errors.';
        if (scans.length) scans[0].note = 'Explanation generated';
        if (scans.length) addScan(scans.shift().name, 'Explanation generated');
      } catch (error) {
        analysisStatus.textContent = error.message || 'Unable to analyze this report. Please try again later.';
        window.QX.toast(analysisStatus.textContent, 'warn');
      } finally {
        isBusy = false;
        updateControls();
      }
    }

    dropzone.addEventListener('click', () => {
      if (!isBusy) fileInput.click();
    });
    dropzone.addEventListener('keydown', (event) => {
      if (!isBusy && (event.key === 'Enter' || event.key === ' ')) {
        event.preventDefault();
        fileInput.click();
      }
    });
    fileInput.addEventListener('change', (event) => {
      const file = event.target.files[0];
      fileInput.value = '';
      handleFile(file);
    });
    dropzone.addEventListener('dragover', (event) => {
      event.preventDefault();
      if (!isBusy) dropzone.classList.add('dragover');
    });
    dropzone.addEventListener('dragleave', () => dropzone.classList.remove('dragover'));
    dropzone.addEventListener('drop', (event) => {
      event.preventDefault();
      dropzone.classList.remove('dragover');
      if (!isBusy) handleFile(event.dataTransfer.files[0]);
    });
    consentCheckbox.addEventListener('change', updateControls);
    analyzeButton.addEventListener('click', analyzeReport);
  });
})();
