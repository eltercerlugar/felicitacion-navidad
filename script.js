(() => {
  'use strict';

  const nameEl = document.getElementById('name');
  const overlay = document.getElementById('overlay');
  const startButton = document.getElementById('start');
  const toastEl = document.getElementById('toast');
  const hintEl = document.getElementById('hint');
  const canvas = document.getElementById('snow');
  const ctx = canvas.getContext('2d');
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  /* Recipient name --------------------------------------------------------- */
  function readRecipient() {
    let raw = null;
    try {
      raw = new URLSearchParams(window.location.search).get('nombre');
    } catch (_) {
      raw = null;
    }
    const clean = (raw || '').replace(/\s+/g, ' ').trim().slice(0, 32);
    return clean || 'familia';
  }

  const recipient = readRecipient();
  nameEl.textContent = recipient;
  document.title = `Feliz Navidad, ${recipient}`;

  /* Toast ------------------------------------------------------------------ */
  let toastTimer = 0;
  function toast(message) {
    toastEl.textContent = message;
    toastEl.classList.add('is-visible');
    window.clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => {
      toastEl.classList.remove('is-visible');
    }, 5600);
  }

  /* Blow hint -------------------------------------------------------------- */
  let hintTimer = 0;
  let hintVisible = false;
  let hasBlown = false;

  function showHint() {
    if (hasBlown) return;
    hintVisible = true;
    hintEl.classList.add('is-visible');
    window.clearTimeout(hintTimer);
    hintTimer = window.setTimeout(hideHint, 14000);
  }

  function hideHint() {
    if (!hintVisible) return;
    hintVisible = false;
    window.clearTimeout(hintTimer);
    hintEl.classList.remove('is-visible');
  }

  /* Snow ------------------------------------------------------------------- */
  const flakes = [];
  let width = 0;
  let height = 0;

  function flakeCount() {
    if (reduceMotion) return 36;
    return Math.round(Math.min(170, Math.max(70, (width * height) / 9000)));
  }

  function resetFlake(flake, anywhere) {
    flake.x = Math.random() * width;
    flake.y = anywhere ? Math.random() * height : -8 - Math.random() * 30;
    flake.r = 0.8 + Math.random() * 2.2;
    flake.fall = 14 + Math.random() * 38;
    flake.sway = Math.random() * Math.PI * 2;
    flake.swaySpeed = 0.5 + Math.random() * 1.1;
    flake.drift = -7 + Math.random() * 14;
    flake.alpha = 0.4 + Math.random() * 0.55;
    return flake;
  }

  function resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = window.innerWidth;
    height = window.innerHeight;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    canvas.style.width = width + 'px';
    canvas.style.height = height + 'px';
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    const count = flakeCount();
    while (flakes.length < count) flakes.push(resetFlake({}, true));
    flakes.length = count;
  }

  /* Wind (microphone) ------------------------------------------------------ */
  const wind = { strength: 0, target: 0, dir: 1 };
  let audioCtx = null;
  let analyser = null;
  let freqData = null;
  let micStream = null;
  let blowing = false;
  let loudUntil = 0;

  async function startMicrophone() {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      throw new Error('unsupported');
    }

    micStream = await navigator.mediaDevices.getUserMedia({
      audio: {
        echoCancellation: false,
        noiseSuppression: false,
        autoGainControl: false,
      },
    });

    const Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) throw new Error('unsupported');

    audioCtx = new Ctx();
    if (audioCtx.state === 'suspended') await audioCtx.resume();

    const source = audioCtx.createMediaStreamSource(micStream);
    analyser = audioCtx.createAnalyser();
    analyser.fftSize = 512;
    analyser.smoothingTimeConstant = 0.45;
    freqData = new Uint8Array(analyser.frequencyBinCount);
    source.connect(analyser);
  }

  function updateBlow(now) {
    if (!analyser || document.hidden) return;

    analyser.getByteFrequencyData(freqData);
    let low = 0;
    const bins = 7;
    for (let i = 1; i <= bins; i += 1) low += freqData[i];
    low = low / bins / 255;

    if (!blowing && low > 0.5) {
      blowing = true;
      hasBlown = true;
      hideHint();
      wind.dir = Math.random() < 0.5 ? -1 : 1;
    }
    if (low > 0.3) loudUntil = now + 220;
    if (blowing && now > loudUntil) blowing = false;
  }

  /* Movement (orientation + pointer fallback) ------------------------------ */
  const tilt = { x: 0, y: 0, tx: 0, ty: 0 };
  let hasOrientation = false;
  let betaBase = null;

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function onOrientation(event) {
    const gamma = typeof event.gamma === 'number' ? event.gamma : 0;
    const beta = typeof event.beta === 'number' ? event.beta : 0;
    if (betaBase === null) betaBase = beta;
    hasOrientation = true;
    tilt.tx = clamp(gamma / 30, -1, 1);
    tilt.ty = clamp((beta - betaBase) / 35, -1, 1);
  }

  window.addEventListener('pointermove', (event) => {
    if (hasOrientation) return;
    tilt.tx = (event.clientX / window.innerWidth) * 2 - 1;
    tilt.ty = (event.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  const layers = Array.from(document.querySelectorAll('[data-depth]')).map((el) => ({
    el,
    depth: Number(el.dataset.depth) || 1,
  }));

  /* Surprise reveals ------------------------------------------------------- */
  const santaReveal = document.querySelector('.reveal--santa');
  const cathedralReveal = document.querySelector('.reveal--cathedral');
  const REVEAL_START = 0.12;
  const REVEAL_FULL = 0.62;

  function revealAmount(value) {
    const t = clamp((value - REVEAL_START) / (REVEAL_FULL - REVEAL_START), 0, 1);
    return t * t * (3 - 2 * t);
  }

  /* Animation loop --------------------------------------------------------- */
  let last = performance.now();

  function frame(now) {
    const dt = Math.min(0.05, Math.max(0, (now - last) / 1000));
    last = now;

    if (!document.hidden) {
      updateBlow(now);

      wind.target = blowing ? wind.dir : 0;
      wind.strength += (wind.target - wind.strength) * Math.min(1, dt * 3);

      const gust = wind.strength;
      const gustX = wind.dir * (120 + Math.sin(now / 75) * 45) * gust;

      const ease = reduceMotion ? 1 : Math.min(1, dt * 5);
      tilt.x += (tilt.tx - tilt.x) * ease;
      tilt.y += (tilt.ty - tilt.y) * ease;

      const leftReveal = revealAmount(-tilt.x);
      const rightReveal = revealAmount(tilt.x);
      santaReveal.style.transform = `translate3d(${((leftReveal - 1) * 108).toFixed(2)}%, 0, 0)`;
      cathedralReveal.style.transform = `translate3d(${((1 - rightReveal) * 108).toFixed(2)}%, 0, 0)`;

      if (!reduceMotion) {
        const idleX = Math.sin(now / 5200) * 0.08;
        const idleY = Math.cos(now / 6100) * 0.06;
        for (const layer of layers) {
          const x = ((tilt.x + idleX) * layer.depth * 34).toFixed(2);
          const y = ((tilt.y + idleY) * layer.depth * 23).toFixed(2);
          layer.el.style.transform = `translate3d(${x}px, ${y}px, 0)`;
        }
      }

      ctx.clearRect(0, 0, width, height);
      ctx.fillStyle = '#ffffff';

      for (const flake of flakes) {
        flake.sway += flake.swaySpeed * dt;
        flake.x += (
          flake.drift +
          Math.sin(flake.sway) * 12 +
          gustX * (0.55 + flake.r * 0.2) +
          tilt.x * 14
        ) * dt;
        flake.y += (flake.fall + gust * 18) * dt;

        if (flake.y > height + 8) {
          resetFlake(flake, false);
        } else if (flake.x < -24) {
          flake.x = width + 20;
        } else if (flake.x > width + 24) {
          flake.x = -20;
        }

        ctx.globalAlpha = flake.alpha;
        ctx.beginPath();
        ctx.arc(flake.x, flake.y, flake.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.globalAlpha = 1;
    }

    window.requestAnimationFrame(frame);
  }

  /* Start / permissions ---------------------------------------------------- */
  let started = false;

  async function begin() {
    if (started) return;
    started = true;

    startButton.disabled = true;
    overlay.classList.add('is-hidden');
    window.setTimeout(() => {
      overlay.hidden = true;
    }, 520);

    let motionAllowed = true;
    try {
      const DOE = window.DeviceOrientationEvent;
      if (DOE && typeof DOE.requestPermission === 'function') {
        motionAllowed = (await DOE.requestPermission()) === 'granted';
      }
    } catch (_) {
      motionAllowed = false;
    }

    if (motionAllowed) {
      window.addEventListener('deviceorientation', onOrientation, true);
    }

    let micAllowed = false;
    try {
      await startMicrophone();
      micAllowed = true;
    } catch (_) {
      micAllowed = false;
    }

    if (!micAllowed && !motionAllowed) {
      toast('Sin permisos: la postal se ve igual, pero no reacciona a los sensores.');
    } else if (!micAllowed) {
      toast('Sin micrófono: mueve el móvil para mirar. Para soplar, permite el micrófono y recarga.');
    } else if (!motionAllowed) {
      toast('Sin sensores de movimiento: arrastra el dedo para mirar.');
    }

    if (micAllowed) {
      window.setTimeout(showHint, 900);
    }
  }

  startButton.addEventListener('click', begin);

  window.addEventListener('pagehide', () => {
    if (micStream) micStream.getTracks().forEach((track) => track.stop());
    if (audioCtx && audioCtx.state !== 'closed') audioCtx.close().catch(() => {});
  });

  /* Boot ------------------------------------------------------------------- */
  resize();
  window.addEventListener('resize', resize);
  window.requestAnimationFrame(frame);
})();
