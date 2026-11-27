/* QYVEN QR Studio — QR state and live preview behavior */
(() => {
  const $ = (selector) => document.querySelector(selector);
  const qrHost = $('#qrCanvas');
  const status = $('#statusMessage');
  if (typeof QRCodeStyling === 'undefined') {
    status.textContent = 'QR library load aagala. Internet connection check pannunga.';
    return;
  }

  const defaultContent = 'https://qyven.com';
  const state = { mode: 'text', style: 'square', corner: 'square', logo: '', fileData: '' };
  const initialData = ($('#contentInput') && $('#contentInput').value.trim()) || defaultContent;

  const qr = new QRCodeStyling({
    width: 420,
    height: 420,
    type: 'canvas',
    data: initialData,
    margin: 12,
    qrOptions: { errorCorrectionLevel: 'H' },
    dotsOptions: { color: '#000000', type: 'square' },
    cornersSquareOptions: { color: '#000000', type: 'square' },
    cornersDotOptions: { color: '#000000', type: 'square' },
    backgroundOptions: { color: '#ffffff' }
  });
  qr.append(qrHost);

  // Contrast ratio protects scan reliability; low contrast disables downloads.
  function luminance(hex) {
    const rgb = hex.match(/[a-f\d]{2}/gi).map((v) => parseInt(v, 16) / 255).map((v) => v <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4);
    return .2126 * rgb[0] + .7152 * rgb[1] + .0722 * rgb[2];
  }
  function contrast(a, b) {
    const values = [luminance(a), luminance(b)].sort((x, y) => y - x);
    return (values[0] + .05) / (values[1] + .05);
  }
  function qrData() {
    if (state.mode === 'image') return state.fileData || $('#imageUrl').value.trim();
    return $('#contentInput').value.trim();
  }

  function getCornerOptions(cornerStyle, fg) {
    if (cornerStyle === 'extra-rounded') {
      return {
        cornersSquareOptions: { color: fg, type: 'extra-rounded' },
        cornersDotOptions: { color: fg, type: 'dot' }
      };
    }
    if (cornerStyle === 'dot') {
      return {
        cornersSquareOptions: { color: fg, type: 'dot' },
        cornersDotOptions: { color: fg, type: 'dot' }
      };
    }
    return {
      cornersSquareOptions: { color: fg, type: 'square' },
      cornersDotOptions: { color: fg, type: 'square' }
    };
  }

  function update() {
    const actualData = qrData();
    // Live preview always shows a scannable QR code even while experimenting with styles
    const data = actualData || defaultContent;
    const fg = $('#fgColor').value;
    const bg = $('#bgColor').value;
    const ratio = contrast(fg, bg);
    $('#fgHex').textContent = fg.toUpperCase();
    $('#bgHex').textContent = bg.toUpperCase();
    const safe = ratio >= 4.5;
    $('#contrastNote').textContent = safe ? `● High contrast · ${ratio.toFixed(1)}:1 · ready to scan` : `● Low contrast (${ratio.toFixed(1)}:1) · choose darker dots or lighter background`;
    $('#contrastNote').classList.toggle('low', !safe);
    $('#downloadPng').disabled = !safe || !actualData;
    $('#downloadSvg').disabled = !safe || !actualData;
    status.textContent = '';

    if (!actualData) {
      status.textContent = 'Previewing default link (https://qyven.com). Type or paste your own content to customize.';
    }
    if (data.length > 2900) {
      status.textContent = 'Content romba perusu. Shorten pannunga; long image data scan aagaadhu.';
      return;
    }
    if (!safe) return;
    try {
      const corners = getCornerOptions(state.corner, fg);
      qr.update({
        data,
        dotsOptions: { color: fg, type: state.style },
        cornersSquareOptions: corners.cornersSquareOptions,
        cornersDotOptions: corners.cornersDotOptions,
        backgroundOptions: { color: bg },
        image: state.logo || undefined,
        imageOptions: { hideBackgroundDots: true, imageSize: .22, margin: 5, crossOrigin: 'anonymous' }
      });
      $('#previewCaption').textContent = data.startsWith('http') ? 'Scan me. Your link is one tap away.' : state.mode === 'image' ? 'Scan me to open the image.' : 'Scan me. Your message is ready.';
    } catch (error) {
      status.textContent = 'Indha content QR-la fit aagala. Shorter link/text use pannunga.';
    }
  }

  // Content edit and tabs
  $('#contentInput').addEventListener('input', () => {
    $('#charCount').textContent = `${$('#contentInput').value.length.toLocaleString()} / 2,900`;
    update();
  });
  document.querySelectorAll('.tab').forEach((tab) => tab.addEventListener('click', () => {
    state.mode = tab.dataset.mode;
    document.querySelectorAll('.tab').forEach((item) => {
      const active = item === tab;
      item.classList.toggle('active', active);
      item.setAttribute('aria-selected', String(active));
    });
    $('#textPane').classList.toggle('hidden', state.mode !== 'text');
    $('#imagePane').classList.toggle('hidden', state.mode !== 'image');
    state.fileData = '';
    update();
  }));
  $('#imageUrl').addEventListener('input', () => {
    state.fileData = '';
    $('#fileName').textContent = 'Browse';
    update();
  });
  $('#imageFile').addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      status.textContent = 'Max image size 5 MB. Smaller file try pannunga.';
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      state.fileData = String(reader.result);
      $('#imageUrl').value = '';
      $('#fileName').textContent = file.name;
      update();
    };
    reader.onerror = () => {
      status.textContent = 'Image read panna mudiyala. Vera file select pannunga.';
    };
    reader.readAsDataURL(file);
  });

  // Color controls with immediate live updates
  ['fgColor', 'bgColor'].forEach((id) => $(`#${id}`).addEventListener('input', update));
  $('#swapColors').addEventListener('click', () => {
    const fg = $('#fgColor').value;
    $('#fgColor').value = $('#bgColor').value;
    $('#bgColor').value = fg;
    update();
  });

  // Module style choices with immediate live updates
  document.querySelectorAll('.style-choice').forEach((button) => button.addEventListener('click', () => {
    state.style = button.dataset.style;
    document.querySelectorAll('.style-choice').forEach((item) => item.classList.toggle('selected', item === button));
    update();
  }));

  // Corner eye choices with immediate live updates
  document.querySelectorAll('.corner-choice').forEach((button) => button.addEventListener('click', () => {
    state.corner = button.dataset.corner;
    document.querySelectorAll('.corner-choice').forEach((item) => item.classList.toggle('selected', item === button));
    update();
  }));

  // Logo upload and removal with immediate live updates
  $('#logoFile').addEventListener('change', (event) => {
    const file = event.target.files[0];
    if (!file) return;
    if (file.size > 5 * 1024 * 1024) {
      status.textContent = 'Logo file 5 MB-kku keezha irukkanum.';
      event.target.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      state.logo = String(reader.result);
      $('#logoName').textContent = file.name;
      $('#removeLogo').classList.remove('hidden');
      update();
    };
    reader.onerror = () => {
      status.textContent = 'Logo read panna mudiyala.';
    };
    reader.readAsDataURL(file);
  });
  $('#removeLogo').addEventListener('click', () => {
    state.logo = '';
    $('#logoFile').value = '';
    $('#logoName').textContent = 'Choose a logo or image';
    $('#removeLogo').classList.add('hidden');
    update();
  });

  // Save a generated Blob directly; report blocked/failed downloads in the page.
  async function saveQr(extension) {
    const button = extension === 'png' ? $('#downloadPng') : $('#downloadSvg');
    button.disabled = true;
    status.textContent = 'QR file prepare aagudhu...';
    try {
      const blob = await qr.getRawData(extension);
      if (!blob) throw new Error('QR output empty');
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `qyven-qr.${extension}`;
      link.style.display = 'none';
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1500);
      status.textContent = 'Download start aayiduchu. Browser downloads folder check pannunga.';
    } catch (error) {
      console.error('QR download failed:', error);
      status.textContent = 'Download fail aachu. Page-ai normal browser tab-la open panni retry pannunga.';
    } finally {
      button.disabled = !qrData() || contrast($('#fgColor').value, $('#bgColor').value) < 4.5;
    }
  }
  $('#downloadPng').addEventListener('click', () => saveQr('png'));
  $('#downloadSvg').addEventListener('click', () => saveQr('svg'));

  // Initial trigger for live render on first page open
  if ($('#contentInput')) {
    $('#charCount').textContent = `${$('#contentInput').value.length.toLocaleString()} / 2,900`;
  }
  update();
})();
