/* Anomalie de la salle 5 (Les Ponts) : après 60 s sans action, la page glitche une fois.
   Le déclenchement est écrit dans la sauvegarde globale (anomaly5) ; la fin de la salle 9 le lit.
   Le glitch ne change ni les énigmes ni la progression, et respecte « Mouvement : réduit ». */
(() => {
  'use strict';
  const CONFIG = {delai: 60, duree: 10, messages: {tagline: 'Tu es restée immobile. La pièce a continué sans toi.', status: 'Immobilité relevée. Le plan est en cours de réécriture.'}};
  const qp = new URLSearchParams(location.search);
  if (qp.get('delai') > 0) CONFIG.delai = +qp.get('delai');
  if (qp.get('duree') > 0) CONFIG.duree = +qp.get('duree');
  const SOUND_KEY = 'fun.impossible-room.sound.v1';
  const $ = id => document.getElementById(id);
  const rand = (a, b) => a + Math.random() * (b - a);
  const room = () => window.__room;
  const calm = () => { try { return !!(room() && room().calm()); } catch { return false; } };

  /* --- Habillage : calques et filtre créés ici, sans toucher au reste de la page --- */
  const style = document.createElement('style');
  style.textContent = '#gl-scan{position:fixed;inset:0;pointer-events:none;opacity:0;z-index:50;background:repeating-linear-gradient(0deg,rgba(0,0,0,.35) 0 1px,transparent 1px 3px);mix-blend-mode:multiply}.gl-tear{position:fixed;left:0;right:0;height:10px;pointer-events:none;opacity:0;z-index:51;mix-blend-mode:screen}#gl-tear1{background:rgba(70,230,255,.16)}#gl-tear2{background:rgba(255,70,200,.14)}.calm-glitch .shell{box-shadow:inset 0 0 0 1px rgba(255,90,200,.25),inset 0 0 80px rgba(70,230,255,.08)}';
  document.head.append(style);
  document.body.insertAdjacentHTML('beforeend',
    '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs><filter id="gl" x="-4%" y="-4%" width="108%" height="108%" color-interpolation-filters="sRGB"><feTurbulence id="gl-turb" type="fractalNoise" baseFrequency="0.001 0.3" numOctaves="1" seed="3" result="n"/><feDisplacementMap id="gl-disp" in="SourceGraphic" in2="n" scale="0" xChannelSelector="R" yChannelSelector="G" result="d"/><feColorMatrix in="d" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="r"/><feColorMatrix in="d" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="gg"/><feColorMatrix in="d" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="bb"/><feOffset id="gl-r" in="r" dx="0" dy="0" result="r2"/><feOffset id="gl-b" in="bb" dx="0" dy="0" result="b2"/><feBlend in="r2" in2="gg" mode="screen" result="rg"/><feBlend in="rg" in2="b2" mode="screen"/></filter></defs></svg>' +
    '<div id="gl-scan" aria-hidden="true"></div><div id="gl-tear1" class="gl-tear" aria-hidden="true"></div><div id="gl-tear2" class="gl-tear" aria-hidden="true"></div>');
  const shell = document.querySelector('.shell');
  const scan = $('gl-scan'), tear1 = $('gl-tear1'), tear2 = $('gl-tear2');
  const turb = $('gl-turb'), disp = $('gl-disp'), offR = $('gl-r'), offB = $('gl-b');
  const SECTIONS = ['.mast', '.intro', '.progress', '.view', '.console', 'footer'].map(s => document.querySelector(s));

  /* --- Son : préférence mémorisée, jamais avant un geste du joueur --- */
  let soundOn = true;
  try { soundOn = localStorage.getItem(SOUND_KEY) !== 'off'; } catch {}
  const sbtn = $('sound');
  function soundLabel() { if (!sbtn) return; sbtn.textContent = 'Son : ' + (soundOn ? 'activé' : 'coupé'); sbtn.setAttribute('aria-pressed', String(!soundOn)); }
  if (sbtn) { sbtn.addEventListener('click', () => { soundOn = !soundOn; try { localStorage.setItem(SOUND_KEY, soundOn ? 'on' : 'off'); } catch {} soundLabel(); }); soundLabel(); }
  let ac = null, master = null, crush = null, noiseBuf = null;
  function unlock() {
    try {
      if (!ac) {
        ac = new (window.AudioContext || window.webkitAudioContext)();
        master = ac.createGain(); master.gain.value = 0.5;
        const comp = ac.createDynamicsCompressor(); master.connect(comp); comp.connect(ac.destination);
        crush = ac.createWaveShaper(); const c = new Float32Array(512); for (let i = 0; i < 512; i++) { const x = i / 255.5 - 1; c[i] = Math.round(x * 5) / 5; } crush.curve = c; crush.connect(master);
        noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      }
      if (ac.state === 'suspended') ac.resume();
    } catch { ac = null; }
  }
  const snd = () => soundOn && ac && ac.state === 'running';
  function noiseBurst(dur, freq, q, vol, dest) {
    const t = ac.currentTime, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    s.buffer = noiseBuf; f.type = 'bandpass'; f.frequency.value = freq; f.Q.value = q;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.0005, t + dur);
    s.connect(f); f.connect(g); g.connect(dest || crush); s.start(t, Math.random() * 0.5); s.stop(t + dur + 0.02);
  }
  function sBurst(a) {
    if (!snd()) return;
    const t = ac.currentTime, d = rand(0.05, 0.22);
    noiseBurst(d, rand(300, 6500), rand(1, 5), 0.22 * a);
    if (Math.random() < 0.5) {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'square'; o.frequency.setValueAtTime(rand(80, 900), t); o.frequency.setValueAtTime(rand(80, 1400), t + d / 2);
      const step = rand(0.018, 0.04); for (let k = 0; k * step < d; k++) g.gain.setValueAtTime(k % 2 ? 0 : 0.11 * a, t + k * step);
      g.gain.setValueAtTime(0, t + d); o.connect(g); g.connect(crush); o.start(t); o.stop(t + d + 0.02);
    }
    if (Math.random() < 0.25) {
      const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(rand(600, 1200), t); o.frequency.exponentialRampToValueAtTime(rand(2000, 4200), t + d);
      g.gain.setValueAtTime(0.07 * a, t); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g); g.connect(master); o.start(t); o.stop(t + d + 0.02);
    }
  }
  function startHum() {
    if (!snd()) return null;
    const t = ac.currentTime, g = ac.createGain(), f = ac.createBiquadFilter(), os = [50, 100.7].map((fr, i) => { const o = ac.createOscillator(); o.type = i ? 'sawtooth' : 'square'; o.frequency.value = fr; o.connect(f); o.start(t); return o; });
    f.type = 'lowpass'; f.frequency.value = 260; g.gain.value = 0; f.connect(g); g.connect(master);
    const sw = ac.createOscillator(), sg = ac.createGain(); sw.type = 'sine'; sw.frequency.setValueAtTime(240, t); sw.frequency.exponentialRampToValueAtTime(38, t + 1.3); sg.gain.setValueAtTime(0.0001, t); sg.gain.linearRampToValueAtTime(0.2, t + 0.15); sg.gain.exponentialRampToValueAtTime(0.0005, t + 1.4); sw.connect(sg); sg.connect(master); sw.start(t); sw.stop(t + 1.5);
    return {set(env) { g.gain.setTargetAtTime(env * 0.075, ac.currentTime, 0.08); f.frequency.setTargetAtTime(200 + env * 500, ac.currentTime, 0.1); }, stop() { const n = ac.currentTime; g.gain.setTargetAtTime(0, n, 0.08); os.forEach(o => o.stop(n + 0.6)); }};
  }
  function sEnd() {
    if (!snd()) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = 'triangle'; o.frequency.setValueAtTime(520, t); o.frequency.exponentialRampToValueAtTime(130, t + 0.5);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.1, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0005, t + 0.6); o.connect(g); g.connect(master); o.start(t); o.stop(t + 0.65);
    noiseBurst(0.06, 2500, 1.5, 0.12, master);
  }

  /* --- Texte corrompu, pont fantôme, filtres --- */
  const GLYPHS = '▓▒░█▌▐▄▀#%&§¤¦∆Ξ¿?/\\|01';
  let textNodes = [], origText = new Map(), overrides = new Map(), phantom = null;
  function collectText() {
    textNodes = []; origText = new Map(); overrides = new Map();
    const roots = [...document.querySelectorAll('h1, .tagline, #panel-title, #panel-copy, .readout, figcaption span, .specimen, .progress li, .control, #panel-index, #status, footer span, .back')];
    const seen = new Set();
    roots.forEach(r => { const w = document.createTreeWalker(r, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) { if (!n.nodeValue.trim() || seen.has(n)) continue; seen.add(n); textNodes.push(n); origText.set(n, n.nodeValue); } });
    const tg = document.querySelector('.tagline'); if (tg && tg.firstChild) overrides.set(tg.firstChild, CONFIG.messages.tagline);
    const st = $('status'); if (st) { if (!st.firstChild) st.append(document.createTextNode(' ')); const nn = st.firstChild; origText.set(nn, nn.nodeValue); if (!textNodes.includes(nn)) textNodes.push(nn); overrides.set(nn, CONFIG.messages.status); }
  }
  function corrupt(p, peak) {
    textNodes.forEach(n => {
      if (!n.isConnected) return; let base = origText.get(n); if (peak && overrides.has(n)) base = overrides.get(n);
      if (p <= 0.001) { n.nodeValue = base; return; }
      let out = ''; for (let i = 0; i < base.length; i++) { const c = base[i]; out += (c === ' ' || Math.random() > p) ? c : GLYPHS[Math.floor(Math.random() * GLYPHS.length)]; }
      n.nodeValue = out;
    });
  }
  const restoreText = () => textNodes.forEach(n => { if (n.isConnected) n.nodeValue = origText.get(n); });
  function clearFx() {
    shell.style.filter = 'none'; SECTIONS.forEach(s => { if (s) s.style.transform = ''; });
    scan.style.opacity = 0; tear1.style.opacity = 0; tear2.style.opacity = 0;
  }
  function addPhantom() {
    const g = $('diagram'); if (!g || phantom) return;
    phantom = document.createElementNS('http://www.w3.org/2000/svg', 'line');
    for (const [k, v] of Object.entries({x1: 261, y1: 193, x2: 379, y2: 193, stroke: '#e07ac8', 'stroke-width': 3, 'stroke-linecap': 'round', 'stroke-dasharray': '2 5', opacity: 0})) phantom.setAttribute(k, v);
    g.append(phantom);
  }
  const envelope = (t, D) => t < 2 ? 0.25 + 0.25 * (t / 2) : t < D - 2.5 ? 0.78 + 0.22 * Math.sin(t * 1.3) : Math.max(0, 0.78 * (D - t) / 2.5);


  /* --- La page fond, puis un écran de type BIOS --- */
  function melt(p, still) {
    if (still) { shell.style.transition = 'none'; shell.style.opacity = String(1 - p); return; }
    const e = p * p;
    turb.setAttribute('baseFrequency', '0.006 0.0007'); disp.setAttribute('scale', String(30 + e * 260)); offR.setAttribute('dx', '0'); offB.setAttribute('dx', '0');
    shell.style.filter = 'url(#gl) blur(' + (p * 2.5).toFixed(2) + 'px)'; shell.style.opacity = String(1 - 0.85 * e);
    SECTIONS.forEach((s, i) => { if (!s) return; s.style.transformOrigin = '50% 0'; s.style.transform = 'translateY(' + (e * (30 + i * 22)) + 'px) scaleY(' + (1 + e * (0.5 + i * 0.12)) + ')'; });
    scan.style.opacity = 0.2;
  }
  function meltReset() { shell.style.filter = 'none'; shell.style.opacity = ''; shell.style.transition = ''; SECTIONS.forEach(s => { if (s) { s.style.transform = ''; s.style.transformOrigin = ''; } }); scan.style.opacity = 0; }
  function bios(still, done) {
    const ov = document.createElement('div');
    ov.id = 'gl-bios'; ov.setAttribute('role', 'dialog'); ov.setAttribute('aria-modal', 'true'); ov.setAttribute('aria-label', 'Écran de récupération');
    ov.style.cssText = 'position:fixed;inset:0;z-index:100;background:#000;color:#b8e8b0;font:15px/1.7 ui-monospace,Menlo,Consolas,monospace;padding:6vh 6vw;overflow:auto;letter-spacing:.04em';
    ov.innerHTML = '<div id="gb-log" style="white-space:pre-wrap"></div><div id="gb-menu" style="margin-top:22px;display:none;flex-direction:column;align-items:flex-start;gap:6px"></div>';
    document.body.append(ov);
    const log = ov.querySelector('#gb-log'), menu = ov.querySelector('#gb-menu');
    const lines = ['FUN FIRMWARE 0.5  —  MODE RÉCUPÉRATION', '', 'Test mémoire ............ OK', 'Table des salles 1 à 9 .. OK', 'Salle 5 (Les Ponts) ..... IMMOBILITÉ RELEVÉE', 'Plan du bâtiment ........ RÉÉCRITURE INTERROMPUE', 'Salle 10 (Side B) ....... SCELLÉE', ''];
    const btn = (label, fn) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = label; b.style.cssText = 'font:inherit;color:#b8e8b0;background:transparent;border:1px solid transparent;padding:8px 12px;min-height:44px;cursor:pointer;text-align:left'; b.onmouseenter = b.onfocus = () => { b.style.borderColor = '#b8e8b0'; b.style.background = '#0e2a0e'; }; b.onmouseleave = b.onblur = () => { b.style.borderColor = 'transparent'; b.style.background = 'transparent'; }; b.onclick = fn; return b; };
    const closeAll = () => { ov.remove(); document.removeEventListener('keydown', esc, true); done(); };
    const esc = e => { if (e.key === 'Escape') { e.preventDefault(); closeAll(); } };
    document.addEventListener('keydown', esc, true);
    function showMenu() {
      menu.style.display = 'flex'; menu.innerHTML = '';
      const go = btn('> Go to Room 10 Side B', () => {
        try { room().markAnomaly(); } catch {}
        menu.innerHTML = '';
        const m = document.createElement('div'); m.textContent = 'Accès enregistré. La salle 10 Side B restera scellée tant que la salle 9 n’est pas résolue.'; m.style.marginBottom = '10px'; menu.append(m);
        const back = btn('> Revenir à la salle', closeAll); menu.append(back); back.focus();
      });
      menu.append(go, btn('> Quitter (Échap)', closeAll)); go.focus();
    }
    if (still) { log.textContent = lines.join('\n'); showMenu(); return; }
    let i = 0; (function next() { if (!ov.isConnected) return; if (i >= lines.length) { showMenu(); return; } log.textContent += (i ? '\n' : '') + lines[i++]; if (snd()) noiseBurst(0.03, 3000, 2, 0.05, master); setTimeout(next, i < 2 ? 500 : 380); })();
  }

  /* --- Le glitch --- */
  let glitching = false, done = (()=>{ try { return !!room().anomaly(); } catch { return false; } })(), lastAction = performance.now();
  function startGlitch() {
    if (glitching || done) return;
    glitching = true; done = true;
    const focused = document.activeElement; shell.inert = true;
    document.body.classList.add('glitching');
    collectText();
    const D = CONFIG.duree, M = 3.5, t0 = performance.now(), still = calm();
    if (still) document.body.classList.add('calm-glitch');
    let burstUntil = 0, calmUntil = 0, lastTxt = 0; const hum = startHum();
    function frame(now) {
      const t = (now - t0) / 1000;
      if (t >= D + M) return end();
      if (t >= D) { melt((t - D) / M, still); if (hum) hum.set(Math.max(0, 0.6 * (1 - (t - D) / M))); raf = requestAnimationFrame(frame); return; }
      const env = envelope(t, D - 2.5 > 0 ? D : D), peak = t > 1.6 && t < D - 2; if (hum) hum.set(env);
      if (!still) {
        if (now > burstUntil && now > calmUntil) { if (Math.random() < env * 0.9) { burstUntil = now + rand(60, 220); sBurst(env); } else calmUntil = now + rand(80, 300) * (1.3 - env); }
        const active = now < burstUntil, amp = active ? env * rand(0.4, 1) : 0.04 * env;
        if (active) {
          turb.setAttribute('baseFrequency', '0.001 ' + rand(0.12, 0.55).toFixed(3)); turb.setAttribute('seed', String(Math.floor(rand(1, 99))));
          disp.setAttribute('scale', String(amp * 70)); offR.setAttribute('dx', String((Math.random() < 0.5 ? -1 : 1) * amp * 12)); offB.setAttribute('dx', String((Math.random() < 0.5 ? -1 : 1) * amp * 12)); offR.setAttribute('dy', String(rand(-1, 1) * amp * 3));
          shell.style.filter = 'url(#gl)';
          SECTIONS.forEach(s => { if (!s) return; if (Math.random() < 0.55) s.style.transform = 'translate(' + rand(-1, 1) * amp * 38 + 'px,' + (Math.random() < 0.2 ? rand(-1, 1) * amp * 10 : 0) + 'px) skewX(' + rand(-1, 1) * amp * 5 + 'deg)'; else s.style.transform = ''; });
          scan.style.opacity = 0.18 + amp * 0.35;
          tear1.style.opacity = Math.random() < 0.7 ? 1 : 0; tear1.style.top = rand(0, 95) + 'vh'; tear1.style.height = rand(3, 40) + 'px';
          tear2.style.opacity = Math.random() < 0.5 ? 1 : 0; tear2.style.top = rand(0, 95) + 'vh'; tear2.style.height = rand(2, 22) + 'px';
        } else clearFx();
        if (now - lastTxt > 70) { lastTxt = now; corrupt(active ? Math.min(0.55, amp * 0.5) : env * 0.04, peak); }
      } else if (now - lastTxt > 220) { lastTxt = now; corrupt(env * 0.18, peak); }
      raf = requestAnimationFrame(frame);
    }
    let raf = requestAnimationFrame(frame);
    function end() {
      if (hum) hum.stop(); sEnd(); clearFx(); restoreText(); meltReset();
      document.body.classList.remove('calm-glitch');
      bios(still, () => {
        document.body.classList.remove('glitching'); shell.inert = false;
        try { if (focused && document.contains(focused) && focused.focus) focused.focus({preventScroll: true}); } catch {}
        glitching = false;
      });
    }
  }

  /* --- Inactivité : seulement dans la salle 5, onglet visible, une fois par visite --- */
  const action = e => { if (e && e.type !== 'wheel') unlock(); lastAction = performance.now(); };
  ['pointerdown', 'keydown', 'touchstart', 'wheel'].forEach(ev => addEventListener(ev, action, {passive: true}));
  document.addEventListener('visibilitychange', () => { lastAction = performance.now(); });
  setInterval(() => {
    if (done || glitching || document.hidden) { if (document.hidden) lastAction = performance.now(); return; }
    let st = -1; try { st = room().stage(); } catch {}
    if (st !== 4) { lastAction = performance.now(); return; }
    if ((performance.now() - lastAction) / 1000 >= CONFIG.delai) startGlitch();
  }, 250);
  window.__glitch = {start: () => { const st = (() => { try { return room().stage(); } catch { return -1; } })(); if (st === 4) startGlitch(); }};
})();
