/* Wilderist — Look F (Cave Journal)
 * Plain-JS export of the design-tool page. The Component class below is the original page logic,
 * kept close to as-is; a tiny shim (DCLogic + boot) replaces the design tool's runtime.
 * See CLAUDE.md for how the scene is built and the flicker history.
 */

// ---- Settings (these were the "Tweaks" in the design tool) ----
const CONFIG = {
  headingFont: 'Barlow Condensed',   // 'Barlow Condensed' | 'Space Grotesk' | 'Fraunces' | 'Newsreader'
  dimPages: false,                   // dark scrim + dimmer lamp on pages other than the entrance
  scrollDescend: true,               // scroll/swipe past a page edge to travel to the next page
  timeOfDay: 'Auto',                 // 'Auto' | 'Morning' | 'Midday' | 'Evening' | 'Night' (accent/glow colour)
  tilt: 32,                          // max scene tilt (degrees) following the cursor
  parallax: 1.5,                     // parallax travel multiplier
  dioramaScale: 1.15,                // overall scale of the 3D backdrop
  idleDrift: true,                   // lamp drifts on its own when the cursor is idle
  driftSpeed: 1,
  travelHint: true,                  // while the camera travels, ask the browser to keep layer rasters (smoother; text sharpens on arrival)
  // Lighter scene for phones and tablets: 7 rock sheets instead of 12, half the embers, no contour lines, a lower-res
  // lamp. 'auto' = small screens or touch-only devices; true / false to force it (try ?lite=1 / ?lite=0 in the URL).
  lite: 'auto',
  tiltLamp: true,                    // phones: tilt the phone to move the lamp (see setupTilt)
  reduceMotion: !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches)
};

// ---- Minimal stand-in for the design tool's component base class ----
class DCLogic {
  constructor(){ this.props = {}; this.state = {}; }
  setState(patch){ Object.assign(this.state, typeof patch === 'function' ? patch(this.state) : patch); if(this.componentDidUpdate) this.componentDidUpdate(); }
  forceUpdate(){ if(this.componentDidUpdate) this.componentDidUpdate(); }
}

// ================= Page logic =================
class Component extends DCLogic {
  state = { scene: 'home' };

  num(v, d){ return (v === undefined || v === null || v === '') ? d : Number(v); }
  autoTod(){ const h = new Date().getHours(); if(h>=5&&h<11) return 'morning'; if(h>=11&&h<17) return 'midday'; if(h>=17&&h<21) return 'evening'; return 'night'; }
  rgba(hex, a){ const v = String(hex).replace('#',''); const r=parseInt(v.slice(0,2),16), g=parseInt(v.slice(2,4),16), b=parseInt(v.slice(4,6),16); return 'rgba('+r+','+g+','+b+','+a+')'; }
  rnd(){ this._s = (this._s * 1664525 + 1013904223) % 4294967296; return this._s / 4294967296; }

  // A full-screen plane at depth z that moves with the cursor in proportion to its depth.
  layer(host, z){
    // Planes nearer than the logo (z 74) go in the front group so they always draw over it (see index.html).
    if(z > 74 && this.fxFront) host = this.fxFront;
    const px = Math.round((z/170) * 150), py = Math.round(px * 0.62);
    const el = document.createElement('div');
    // Transform is written every frame by render() (parallax offset = cursor * px/py).
    el.className = 'wv-layer';
    el.style.cssText = 'position:absolute;inset:0;transform-style:preserve-3d;pointer-events:none;transform:translateZ('+z+'px)';
    host.appendChild(el);
    (this._layers || (this._layers = [])).push({ el, z, px, py, op: 1 });
    return el;
  }

  buildFx(){
    const host = this.root && this.root.querySelector('[data-fx]');
    if(!host) return;
    host.innerHTML = '';
    this.fxFront = this.root.querySelector('[data-fx-front]');
    if(this.fxFront) this.fxFront.innerHTML = '';
    this._layers = []; this._anims = [];
    this._s = 20240601;
    const rnd = () => this.rnd();
    const NS = 'http://www.w3.org/2000/svg';

    // ---- Pages live in the cave: each page sits deeper down the tunnel; the camera travels to it ----
    // Depth of each page down the tunnel (readout = depth * 0.12 m). The two game pages are chambers just past
    // The Work. Main levels: Entrance 0 m, The Work 120 m, Studio 240 m, Contact 300 m.
    // Game pages (from games.js) sit between The Work and Studio, alternating between two depths so that going from
    // one game to the next is always a short trip, however many games there are.
    const games = window.WILDERIST_GAMES || [];
    this.PAGES = ['home', 'work', ...games.map(g => g.id), 'studio', 'contact'];
    this.PAGEZ = { home: 0, work: -1000, studio: -2000, contact: -2500 };
    this.NAVGROUP = {};                                       // game pages light up 'The Work' in the nav
    this.TITLES = { work: 'Games', studio: 'Studio', contact: 'Contact' };
    games.forEach((g, i) => { this.PAGEZ[g.id] = i % 2 ? -1700 : -1350; this.NAVGROUP[g.id] = 'work'; this.TITLES[g.id] = g.title; });
    this.CAVEK = 0.336;                                     // how far the cave moves per page travelled (max 840px, as before)
    // Keep every plane far from the camera (perspective 1300px + tilt): fade from 270px, gone by 380px.
    this.NEARZ0 = 270; this.NEARZ1 = 380;

    // ---- Heading font (Tweaks) ----
    this.applyExtra = (p, r) => {
      const F = {
        'Barlow Condensed': ["'Barlow Condensed'", 700, 'uppercase', '.005em', 1],
        'Space Grotesk':    ["'Space Grotesk'", 600, 'none', '-.035em', .74],
        'Fraunces':         ["'Fraunces'", 600, 'none', '-.025em', .78],
        'Newsreader':       ["'Newsreader'", 500, 'none', '-.025em', .84]
      };
      const f = F[p.headingFont] || F['Barlow Condensed'];
      r.style.setProperty('--hf', f[0]); r.style.setProperty('--hw', String(f[1]));
      this.SCRIM = p.dimPages ? 0.72 : 0;
      r.style.setProperty('--hc', f[2]); r.style.setProperty('--hl', f[3]); r.style.setProperty('--hs', String(f[4]));
    };

    // ---- The tunnel: rock sheets with ragged openings, receding and bending into the dark.
    //      Depth reads through colour fog (no blur filters: they made the GPU flash). ----
    const lerp = (a, b, t) => a + (b - a) * t;
    const mix = (c1, c2, t) => 'rgb(' + [0,1,2].map(i => Math.round(lerp(c1[i], c2[i], t))).join(',') + ')';
    const NEAR = [8,13,20], MID = [26,38,54], FAR = [46,61,80];
    const lite = this.isLite();
    const n = lite ? 7 : 12, zNear = 240, zFar = -2100;
    // Sheet sizing (GPU memory). The cave is drawn in a 1600x1000 space scaled to *cover* the window (fixed 16:10
    // shape: outer walls run off-screen on other aspect ratios instead of the tunnel being stretched). Each sheet is
    // only as big as it must be: its own opening, plus what can be seen through the opening of the sheet in front
    // of it, plus a full-screen cover if the camera can travel far enough that it becomes the front-most sheet.
    // (Every sheet used to be ~9 screens of pixels; ~110 megapixels of layers in total overflowed the browser's
    // GPU tile budget, so it skipped tiles: part of the logo went missing, and likely part of the old flicker.)
    const Wv = window.innerWidth, Hv = window.innerHeight;
    // Portrait screens (phones) get a tall cave: a 1000x1600 space with a tall, narrower opening. With the wide cave
    // a phone only saw the middle fifth of it (inside the first opening, so no walls and no sense of a tunnel).
    const portrait = Wv < Hv;
    const SW = portrait ? 1000 : 1600, SH = portrait ? 1600 : 1000;       // cave space
    const W = portrait ? 240 : 533, H = portrait ? 500 : 333;             // opening half-size (front sheet)
    const CX = SW / 2, CY = SH / 2, BEND = portrait ? 70 : 120;
    const S = Math.max(1.5 * Wv / SW, 1.5 * Hv / SH);                     // px per cave unit
    const ox = -0.25 * Wv + (1.5 * Wv - SW * S) / 2, oy = -0.25 * Hv + (1.5 * Hv - SH * S) / 2;
    const ds = this.num(this.props && this.props.dioramaScale, 1.15);
    const camMax = Math.max(...Object.values(this.PAGEZ).map(v => -v)) * this.CAVEK;
    // Margins (cave units) for cursor tilt and parallax: the tilt pivots the whole diorama around z=0, so sheets far
    // behind the pivot swing further sideways.
    const screenHalf = (m, z) => { const pad = (0.3 * Math.max(Wv, Hv) + 0.65 * Math.abs(z)) / S; return [(Wv / 2) / (S * m * ds) + pad, (Hv / 2) / (S * m * ds) + pad]; };
    let prev = null;
    for(let i = 0; i < n; i++){
      const t = i / (n - 1);
      const z = Math.round(lerp(zNear, zFar, Math.pow(t, 0.9)));
      const sc = 1300 / (1300 - z);
      const fw = lerp(1.02, 0.14, Math.pow(t, 0.7));
      const fh = fw * 1.04 + 0.02;
      const rx = fw * W / sc, ry = fh * H / sc;
      const cx = CX + Math.sin(t * 3.6 + 0.5) * BEND * t / sc;
      const cy = CY * 0.94 + Math.sin(t * 2.4 + 1.1) * 60 * t / sc;
      const fill = t < 0.4 ? mix(NEAR, MID, t / 0.4) : mix(MID, FAR, (t - 0.4) / 0.6);
      const edge = t > 0.6 ? '#8ba6c0' : (t > 0.28 ? '#9aab6b' : 'var(--accent)');
      const eo = 0.5 * (1 - t * 0.6);

      const L = this.layer(host, z);
      const p1 = rnd()*6.28, p2 = rnd()*6.28, p3 = rnd()*6.28, p4 = rnd()*6.28;
      const f1 = 3 + Math.floor(rnd()*3), f2 = 7 + Math.floor(rnd()*4);
      const ring = (scale) => {
        let d = '';
        for(let k = 0; k <= 160; k++){
          const a = (k / 160) * Math.PI * 2, s = Math.sin(a);
          let m = 1 - 0.09*Math.sin(f1*a + p1) - 0.075*Math.abs(Math.sin(f2*a + p2)) - 0.025*Math.sin(23*a + p3);
          if(s < 0) m -= 0.12 * Math.pow(Math.max(0, Math.sin(13*a + p4)), 6) * -s;
          const yr = ry * (s > 0 ? 0.86 : 1.04);
          d += (k ? 'L' : 'M') + (cx + Math.cos(a)*rx*m*scale).toFixed(1) + ',' + (cy + s*yr*m*scale).toFixed(1);
        }
        return d + 'Z';
      };
      const hole = ring(1);
      // This sheet's extent in cave units (see 'Sheet sizing' above).
      const b = [Infinity, Infinity, -Infinity, -Infinity];
      const grow = (x, y, hw, hh) => { b[0] = Math.min(b[0], x - hw); b[1] = Math.min(b[1], y - hh); b[2] = Math.max(b[2], x + hw); b[3] = Math.max(b[3], y + hh); };
      grow(cx, cy, rx * 1.3, ry * 1.35);                                     // own opening + rim lines
      if(!prev) grow(CX, CY, ...screenHalf(sc, z));                        // front sheet: whole screen
      else {
        const k = prev.sc / sc, dz = prev.z - z;                             // seen through the previous opening
        // Neighbouring sheets swing together under tilt; only their depth gap shifts them relative to each other
        // (parallax ~0.66*dz + tilt ~0.28*dz, in this sheet's own px).
        const mg = 1.25 * dz / S;
        grow(CX + (prev.cx - CX) * k, CY + (prev.cy - CY) * k, prev.rx * k + mg, prev.ry * 1.04 * k + mg);
        const czFront = this.NEARZ0 - prev.z;                                // camera offset where the sheet in front starts to fade
        if(czFront <= camMax) grow(CX, CY, ...screenHalf(1300 / (1300 - (z + czFront)), z));
      }
      prev = { z, sc, cx, cy, rx, ry };
      const [x0, y0, x1, y1] = b.map(Math.round);
      const svg = document.createElementNS(NS, 'svg');
      svg.setAttribute('viewBox', x0 + ' ' + y0 + ' ' + (x1 - x0) + ' ' + (y1 - y0));
      svg.setAttribute('preserveAspectRatio', 'none');                     // exact: the box has the same proportions
      svg.style.cssText = 'position:absolute;overflow:hidden;left:' + (ox + x0 * S).toFixed(1) + 'px;top:' + (oy + y0 * S).toFixed(1) + 'px;width:' + ((x1 - x0) * S).toFixed(1) + 'px;height:' + ((y1 - y0) * S).toFixed(1) + 'px';
      const rock = document.createElementNS(NS, 'path');
      rock.setAttribute('d', 'M' + x0 + ',' + y0 + 'H' + x1 + 'V' + y1 + 'H' + x0 + 'Z' + hole);
      rock.setAttribute('fill-rule', 'evenodd');
      rock.style.fill = fill;
      svg.appendChild(rock);
      // Lit rim plus two contour lines (they cost nothing per frame: each sheet is rasterized once). On portrait
      // screens the rim is brighter, since less of each wall is on screen.
      [[1, portrait ? 1.8 : 1.4, portrait ? 1.5 : 1], [1.07, 0.8, 0.38], [1.15, 0.8, 0.2]].forEach(([s2, sw, o]) => {
        const c = document.createElementNS(NS, 'path');
        c.setAttribute('d', s2 === 1 ? hole : ring(s2));
        c.setAttribute('fill', 'none');
        c.setAttribute('stroke-width', String(sw));
        c.setAttribute('vector-effect', 'non-scaling-stroke');
        c.style.stroke = edge;
        c.style.opacity = String(eo * o);
        svg.appendChild(c);
      });
      L.appendChild(svg);
    }

    // ---- The far end. The space behind all the rock is painted the same colour as the deepest
    //      rock (root background), so the tunnel fades into haze instead of a dark 'end'.
    //      (Previously a plane 7x the screen size at z=-2500: too big a GPU texture -> flicker.) ----
    if(this.root) this.root.style.background = 'rgb(' + FAR.join(',') + ')';
    const deep = this.layer(host, -2300);
    const g = document.createElement('div');
    g.style.cssText = 'position:absolute;left:50%;top:47%;width:max(48vw,76.8vh);height:max(32vw,51.2vh);transform:translate(-50%,-50%);border-radius:50%;background:radial-gradient(closest-side, rgba(226,188,124,.35), rgba(226,188,124,0))';
    deep.appendChild(g);

    // ---- Dust and embers through the whole tunnel ----
    const cols = ['var(--accent)', '#f1e6cf', '#e2bc7c', '#f3c98b', 'var(--accent)'];
    const ez = lite ? [-1150, -380, 160] : [-1700, -1150, -720, -380, -100, 160];
    ez.forEach((z, li) => {
      const t = 1 - li / (ez.length - 1);
      const wrapL = this.layer(host, z);
      const wrap = document.createElement('div');
      wrap.style.cssText = 'position:absolute;inset:0;opacity:' + (1 - t*0.6).toFixed(2);
      wrapL.appendChild(wrap);
      // 16 embers per layer, animated as 4 groups of 4 scattered dots. Every running animation costs main-thread
      // time on every frame (even compositor ones, because the scene's rAF loop produces a frame each tick), so
      // 24 animations instead of 96. Dots in a group are far apart on screen, so the shared timing doesn't show.
      // (The original CSS keyframes also read var(--dx), which kept them entirely off the compositor.)
      for(let gi = 0; gi < (lite ? 2 : 4); gi++){
        const grp = document.createElement('div');
        grp.style.cssText = 'position:absolute;inset:0;opacity:0';
        wrap.appendChild(grp);
        for(let k = 0; k < 4; k++){
          const d = document.createElement('div');
          const size = ((1.4 + rnd()*2) * (0.8 + (1 - t)*0.8)).toFixed(1);
          const col = cols[Math.floor(rnd()*cols.length)];
          d.style.cssText = 'position:absolute;left:'+(12+rnd()*76).toFixed(2)+'%;top:'+(12+rnd()*80).toFixed(2)+'%;width:'+size+'px;height:'+size+'px;border-radius:50%;background:'+col+';box-shadow:0 0 '+(size*3)+'px '+col;
          grp.appendChild(d);
        }
        const dx = Math.round((rnd()*2-1)*46), dur = (9+rnd()*12)*1000, delay = -rnd()*21000;
        this._anims.push(grp.animate([
          { transform: 'translate(0px,0px)', opacity: 0 },
          { opacity: 0.95, offset: 0.12 },
          { opacity: 0.55, offset: 0.7 },
          { transform: 'translate(' + dx + 'px,-170px)', opacity: 0 }
        ], { duration: dur, delay, iterations: Infinity, easing: 'linear' }));
      }
    });

  }

  isLite(){
    const q = new URLSearchParams(location.search).get('lite');
    if(q !== null) return q !== '0';
    const v = this.props && this.props.lite;
    if(v === true || v === false) return v;
    const mq = (m) => !!(window.matchMedia && window.matchMedia(m).matches);
    return mq('(max-width: 900px)') || (mq('(pointer: coarse)') && !mq('(any-pointer: fine)'));
  }

  // ---- Page links: every page has its own address (#work, #cube-conquest, ...), and Back/Forward work ----
  sceneFromHash(){
    const h = decodeURIComponent(location.hash.replace(/^#\/?/, ''));
    return (this.PAGES || []).includes(h) ? h : 'home';
  }
  navigate(scene){
    if(scene === this.state.scene) this.setMenu(false);
    if(!this.PAGES || !this.PAGES.includes(scene) || scene === this.state.scene) return;
    history.pushState(null, '', scene === 'home' ? location.pathname + location.search : '#' + scene);
    this.setState({ scene });
  }
  // Any page with a NAVGROUP parent (today: the games, under The Work) gets a smaller stop in the nav, listed under
  // its parent and shown while you're on one of that parent's sub-pages. Built from PAGES / NAVGROUP / TITLES.
  buildSubNav(){
    const rail = this.root && this.root.querySelector('.cv-rail');
    if(!rail || !this.NAVGROUP) return;
    rail.querySelectorAll('[data-sub]').forEach(el => el.remove());
    const groups = {};
    this.PAGES.forEach(p => { const g = this.NAVGROUP[p]; if(g) (groups[g] || (groups[g] = [])).push(p); });
    Object.entries(groups).forEach(([g, pages]) => {
      const parent = rail.querySelector('[data-nav="' + g + '"]');
      if(!parent) return;
      const box = document.createElement('div');
      box.className = 'cv-sub';
      box.dataset.sub = g;
      pages.forEach(p => {
        const b = document.createElement('button');
        b.className = 'cv-stop cv-stop--sub';
        b.dataset.nav = p;
        b.innerHTML = '<span class="lbl"><span class="nm"></span></span><span class="mk" aria-hidden="true"></span>';
        b.querySelector('.nm').textContent = (this.TITLES && this.TITLES[p]) || p;
        b.addEventListener('click', () => this.navigate(p));
        box.appendChild(b);
      });
      parent.after(box);
    });
  }

  // Phones: tilting the phone moves the lamp and the parallax, like aiming a flashlight. The first reading is the
  // centre (people hold phones at all angles) and the centre slowly follows how the phone is held. iPhones only
  // send motion data after a tap and a permission prompt, so we ask on the first tap. Needs HTTPS (or localhost).
  // Without a sensor, permission or with reduced motion, the lamp follows the finger and drifts when idle, as before.
  setupTilt(){
    const p = this.props || {};
    if(p.tiltLamp === false || p.reduceMotion || !('DeviceOrientationEvent' in window)) return;
    if(!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches)) return;
    this.onTilt = (e) => {
      if(e.beta == null || e.gamma == null) return;
      const ang = (screen.orientation && screen.orientation.angle) || window.orientation || 0;
      let x = e.gamma, y = e.beta;                                         // portrait: left/right, front/back
      if(ang === 90) { x = e.beta; y = -e.gamma; }
      else if(ang === -90 || ang === 270) { x = -e.beta; y = e.gamma; }
      if(!this.tilt0){
        this.tilt0 = { x, y }; this.tiltOn = true;
        const h = this.root && this.root.querySelector('[data-tilt-hint]');
        if(h) h.hidden = false;
      }
      const t0 = this.tilt0;
      t0.x += (x - t0.x) * 0.003; t0.y += (y - t0.y) * 0.003;              // re-centre over ~5s
      const R = 18, cl = (v) => Math.max(-1, Math.min(1, v / R));         // ±18° covers the screen
      this.ptr.x = window.innerWidth * (0.5 + 0.46 * cl(x - t0.x));
      this.ptr.y = window.innerHeight * (0.42 + 0.4 * cl(y - t0.y));
      this.lastMove = performance.now();
    };
    // Listen straight away (Android sends data without asking); where the browser has a permission step (iPhone),
    // also ask on the first tap. Adding the same listener twice is harmless.
    const start = () => window.addEventListener('deviceorientation', this.onTilt, { passive: true });
    start();
    if(typeof DeviceOrientationEvent.requestPermission === 'function'){
      const ask = () => {
        window.removeEventListener('touchend', ask); window.removeEventListener('click', ask);
        DeviceOrientationEvent.requestPermission().then(r => { if(r === 'granted') start(); }).catch(() => {});
      };
      window.addEventListener('touchend', ask); window.addEventListener('click', ask);
    }
  }

  // Phones: the nav is a full-screen menu (CSS), opened by the header button and closed by choosing a page or Esc.
  setMenu(open){
    const r = this.root, b = r && r.querySelector('.cv-menubtn');
    if(!b) return;
    r.classList.toggle('menu-open', open);
    b.setAttribute('aria-expanded', String(open));
    b.querySelector('.cv-menubtn__txt').textContent = open ? 'Close' : 'Menu';
  }

  setTitle(){
    const t = this.TITLES && this.TITLES[this.state.scene];
    document.title = t ? t + ' — Wilderist Entertainment' : 'Wilderist Entertainment';
  }

  applyVars(){
    const p = this.props || {}, r = this.root;
    if(!r) return;
    const rm = !!p.reduceMotion;
    const TOD = { morning:'#9aab6b', midday:'#f1e6cf', evening:'#e2bc7c', night:'#8ba6c0' };
    const ACC = { morning:'#9aab6b', midday:'#e2bc7c', evening:'#e2bc7c', night:'#8ba6c0' };
    const tk = (p.timeOfDay && p.timeOfDay !== 'Auto') ? String(p.timeOfDay).toLowerCase() : this.autoTod();
    const glow = TOD[tk] || '#f1e6cf';
    r.style.setProperty('--glow', glow);
    r.style.setProperty('--glowcore', this.rgba(glow, 0.5));
    r.style.setProperty('--accent', ACC[tk] || '#e2bc7c');
    this.T = { tilt: rm ? 0 : this.num(p.tilt, 32), plx: rm ? 0 : this.num(p.parallax, 1.5), ds: this.num(p.dioramaScale, 1.15) };
    this.glowRGB = [1,3,5].map(i => parseInt(glow.slice(i, i+2), 16)).join(',');
    r.style.setProperty('--dscale', String(this.T.ds));
    r.classList.toggle('wv-still', rm);
    (this._anims || []).forEach(a => rm ? a.pause() : a.play());
    this._dirty = true;
    if(this.applyExtra) this.applyExtra(p, r);
  }

  applyScene(){
    const s = this.state.scene, r = this.root;
    if(!r || !this.panels) return;
    if(this._last && this._last !== s){ this._from = this._last; this._camStart = this.cam; }   // for the crossfade
    (this.PAGES || ['home']).forEach(n => {
      const el = this.panels[n];
      if(!el) return;
      const on = (n === s);
      if(!this.PAGEZ){
        el.style.opacity = on ? '1' : '0';
        el.style.transform = on ? 'none' : 'translateY(var(--enter,18px))';
      }
      el.style.pointerEvents = on ? 'auto' : 'none';
      el.style.zIndex = on ? '6' : '5';
      el.setAttribute('aria-hidden', on ? 'false' : 'true');
      if(on && this._last !== s) el.scrollTop = 0;
    });
    this._last = s;
    this.setTitle();
    const scrim = r.querySelector('[data-scrim]');
    const dim = (this.SCRIM === undefined) ? 0.72 : this.SCRIM;
    if(scrim) scrim.style.opacity = (s === 'home') ? '0' : String(dim);
    // Lamp size follows the screen (a 540px lamp filled a whole phone screen); a little dimmer on phones.
    const lk = Math.max(0.55, Math.min(1, Math.min(window.innerWidth, window.innerHeight) / 800)), lite = this.isLite();
    this.lampGoal = { lr: (s === 'home' ? 540 : 460) * lk, li: ((s === 'home' || !dim) ? 0.26 : 0.1) * (lite ? 0.75 : 1) };
    const grp = this.NAVGROUP && this.NAVGROUP[s];
    r.querySelectorAll('[data-nav]').forEach(a => {
      const n = a.getAttribute('data-nav'), on = n === s || n === grp;
      a.classList.toggle('is-on', on);
      if(n === s) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    // Sub-pages: their stops open up under the parent in the nav while you're on one of them.
    r.querySelectorAll('[data-sub]').forEach(el => el.classList.toggle('is-open', el.dataset.sub === grp));
    r.classList.toggle('in-sub', !!grp);
    this.setMenu(false);
  }

  // Everything that changes per frame. Values go straight onto the ~20 elements that move, and only
  // when they changed: per-frame CSS variables on the root used to re-style the whole page every frame
  // (~0.5s of style work per second of animation on a 180Hz screen).
  render(){
    const r = this.root;
    if(!r) return;
    const W = window.innerWidth, H = window.innerHeight;
    const cx = this.cur.x, cy = this.cur.y, cam = this.cam || 0, L = this.lamp;
    const last = this._rs || (this._rs = {});
    const moved = this._dirty || Math.abs(cx - last.x) > 0.02 || Math.abs(cy - last.y) > 0.02 || Math.abs(L.lr - last.lr) > 0.05 || Math.abs(L.li - last.li) > 0.0005;
    const camMoved = this._dirty || cam !== last.cam;
    if(!moved && !camMoved) return;
    this._dirty = false;
    last.x = cx; last.y = cy; last.lr = L.lr; last.li = L.li; last.cam = cam;

    const T = this.T || { tilt: 32, plx: 1.5, ds: 1.15 };
    const rx = cx / W - 0.5, ry = cy / H - 0.5, plx = T.plx;
    const cz = cam * (this.CAVEK || 0.4);
    const f = (v) => v.toFixed(2);

    const artT = 'translateZ(' + f(cz) + 'px) rotateY(' + f(rx * T.tilt) + 'deg) rotateX(' + f(-ry * T.tilt * 0.62) + 'deg) scale(' + T.ds + ')';
    (this.artEls || []).forEach(a => { a.style.transform = artT; });
    if(!this.glows) this.glows = Array.from(r.querySelectorAll('[data-glow]'));
    this.glows.forEach((g, i) => {
      g.style.transform = i === 0
        ? 'translate(-50%,-50%) translateZ(' + f(-160 - cz) + 'px)'
        : 'translate(-50%,-50%) translateZ(' + f(-150 - cz) + 'px) translate(' + f(rx * -16 * plx) + 'px,' + f(ry * -10 * plx) + 'px)';
    });
    if(!this.logoEl) this.logoEl = r.querySelector('.wv-logo');
    if(this.logoEl) this.logoEl.style.transform = 'translate(-50%,-50%) translateZ(74px) translate(' + f(rx * 62 * plx) + 'px,' + f(ry * 40 * plx) + 'px)';
    (this._layers || []).forEach(o => {
      o.el.style.transform = 'translateZ(' + o.z + 'px) translate(' + f(rx * o.px * plx) + 'px,' + f(ry * o.py * plx) + 'px)';
    });

    const travelling = this.camV !== 0 && this.camV !== undefined && this.props.travelHint !== false;
    if(travelling !== this._travelling){ this._travelling = travelling; r.classList.toggle('is-travel', travelling); }
    if(camMoved && this.PAGEZ){
      // Logo fades out over the first ~150px of camera travel: gone well before The Work (it used to linger at ~7%).
      const la = Math.max(0, Math.min(1, 1 - (74 + cz - 150) / 150));
      if(this.logoEl){ this.logoEl.style.opacity = String(la); this.logoEl.style.visibility = la <= 0 ? 'hidden' : 'visible'; }
      (this._layers || []).forEach(o => {
        const ze = o.z + cz;
        const op = ze > this.NEARZ0 ? Math.max(0, 1 - (ze - this.NEARZ0) / (this.NEARZ1 - this.NEARZ0)) : 1;
        if(op !== o.op){ o.op = op; o.el.style.opacity = String(op); o.el.style.visibility = op <= 0 ? 'hidden' : 'visible'; }
      });
      // Only the current page and the one being left are drawn. Pages sit closer together than the fade
      // distances, so the page being left also fades out over the first half of the trip.
      const scene = this.state.scene, goalCam = -(this.PAGEZ[scene] || 0);
      const trip = Math.abs(goalCam - (this._camStart === undefined ? goalCam : this._camStart));
      const leaving = trip < 1 ? 0 : Math.max(0, Math.min(1, 2 * Math.abs(goalCam - cam) / trip - 1));
      this.PAGES.forEach(n => {
        const el = this.panels && this.panels[n];
        if(!el) return;
        const z = (this.PAGEZ[n] || 0) + cam;
        let op = z <= 0 ? Math.pow(Math.max(0, 1 + z / 520), 2) : Math.max(0, 1 - z / 280);
        if(n !== scene) op = (n === this._from) ? op * leaving : 0;
        el.style.transform = Math.abs(z) < 0.5 ? 'none' : 'translateZ(' + z.toFixed(1) + 'px)';
        el.style.opacity = op.toFixed(3);
        el.style.visibility = op < 0.01 ? 'hidden' : 'visible';
      });
      if(!this.depthEl) this.depthEl = r.querySelector('[data-depth]');
      if(this.depthEl){ const m = Math.round(cam * 0.12); if(m !== this._m){ this._m = m; this.depthEl.textContent = '−' + String(m).padStart(3, '0') + ' m'; } }
    }
    if(moved) this.drawLamp(cx, cy, L.lr, L.li);
  }

  // The lamp: a dark veil with a soft hole at the cursor, plus a warm glow. Drawn into a half-resolution
  // canvas (it's all soft gradients, so the upscale is invisible). Replaces a full-screen CSS mask whose
  // position changed every frame.
  sizeLamp(){
    const c = this.lampEl;
    if(!c) return;
    this.LAMPRES = this.isLite() ? 0.35 : 0.5;
    c.width = Math.max(1, Math.ceil(window.innerWidth * this.LAMPRES));
    c.height = Math.max(1, Math.ceil(window.innerHeight * this.LAMPRES));
    this._dirty = true;
  }
  drawLamp(x, y, lr, li){
    const ctx = this.lampCtx;
    if(!ctx) return;
    const W = window.innerWidth, H = window.innerHeight, s = this.LAMPRES, BG = '10,14,21', VEIL = 0.96;
    ctx.setTransform(s, 0, 0, s, 0, 0);
    ctx.clearRect(0, 0, W, H);
    const g = ctx.createRadialGradient(x, y, 0, x, y, lr);
    g.addColorStop(0, 'rgba(' + BG + ',0)');
    g.addColorStop(0.28, 'rgba(' + BG + ',0)');
    g.addColorStop(0.70, 'rgba(' + BG + ',' + VEIL + ')');
    g.addColorStop(1, 'rgba(' + BG + ',' + VEIL + ')');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
    const gr = lr * 1.008, rgb = this.glowRGB || '226,188,124';
    const g2 = ctx.createRadialGradient(x, y, 0, x, y, gr);
    g2.addColorStop(0, 'rgba(' + rgb + ',' + li + ')');
    g2.addColorStop(1, 'rgba(' + rgb + ',0)');
    ctx.fillStyle = g2;
    ctx.fillRect(x - gr, y - gr, gr * 2, gr * 2);
  }

  // Fine grain for the stone slabs, generated once. (Was an SVG feTurbulence filter: slow to rasterize the
  // first time a page came into view, which showed up as a hitch mid-travel.)
  makeNoise(){
    const N = 200, c = document.createElement('canvas');
    c.width = c.height = N;
    const x = c.getContext('2d'), img = x.createImageData(N, N), d = img.data;
    for(let i = 0; i < d.length; i += 4){ d[i] = d[i+1] = d[i+2] = 255; d[i+3] = Math.round(255 * 0.05 * (0.15 + 0.7 * Math.random())); }
    x.putImageData(img, 0, 0);
    document.documentElement.style.setProperty('--noise', 'url(' + c.toDataURL('image/png') + ')');
  }

  componentDidMount(){
    this.panels = this.panels || {};
    this.ptr = { x: window.innerWidth/2, y: window.innerHeight*0.42 };
    this.cur = { x: this.ptr.x, y: this.ptr.y };
    this.lastMove = 0;
    this.onMove = (e) => {
      if(e.touches && this.tiltOn) return;                 // phone tilt steers the lamp; fingers just scroll
      const t = (e.touches && e.touches[0]) ? e.touches[0] : e;
      this.ptr.x = t.clientX; this.ptr.y = t.clientY;
      this.lastMove = performance.now();
    };
    window.addEventListener('mousemove', this.onMove, { passive:true });
    window.addEventListener('touchmove', this.onMove, { passive:true });
    this.setupTilt();
    this.makeNoise();
    this.lampEl = this.root && this.root.querySelector('[data-lamp]');
    this.lampCtx = this.lampEl && this.lampEl.getContext('2d');
    this.sizeLamp();
    this.onResize = () => {
      this.sizeLamp();
      clearTimeout(this._rz);
      this._rz = setTimeout(() => { this.buildFx(); this.applyVars(); }, 200);   // sheet sizes depend on the window
    };
    window.addEventListener('resize', this.onResize);
    const loop = (now) => {
      // Time-based (frame-rate independent) easing: the old per-frame factors ran 3x faster on a 180Hz
      // monitor than on 60Hz. dt is capped so a stalled tab doesn't make anything jump.
      const dt = Math.min(0.05, Math.max(0, (now - (this._t || now)) / 1000));
      this._t = now;
      const p = this.props || {};
      const rm = !!p.reduceMotion;
      const driftOn = (p.idleDrift !== false) && !rm;
      const idle = (now - this.lastMove) > 1700;
      let tx = this.ptr.x, ty = this.ptr.y;
      if(idle && driftOn){
        const t = now * 0.001 * this.num(p.driftSpeed, 1);
        tx = window.innerWidth  * (0.5 + 0.28 * Math.sin(t * 0.5));
        ty = window.innerHeight * (0.42 + 0.22 * Math.sin(t * 0.78 + 1.2));
      } else if(idle){ tx = this.cur.x; ty = this.cur.y; }
      const kc = 1 - Math.exp(-dt * 7);                     // lamp follows the cursor (~0.3s)
      this.cur.x += (tx - this.cur.x) * kc;
      this.cur.y += (ty - this.cur.y) * kc;
      const lg = this.lampGoal || { lr: 540, li: 0.26 };
      if(!this.lamp) this.lamp = { lr: lg.lr, li: lg.li };
      const kl = 1 - Math.exp(-dt * 5);
      this.lamp.lr += (lg.lr - this.lamp.lr) * kl; this.lamp.li += (lg.li - this.lamp.li) * kl;
      if(this.PAGEZ){
        const goal = -(this.PAGEZ[this.state.scene] || 0) + (this.pull || 0);
        if(this.pull && now - (this.lastWheel || 0) > 120){ this.pull *= Math.exp(-dt * 12); if(Math.abs(this.pull) < 0.5) this.pull = 0; }
        if(this.cam === undefined){ this.cam = goal; this.camV = 0; }
        if(rm){ this.cam = goal; this.camV = 0; }
        else {
          // Critically damped spring toward the page: no overshoot, ~0.55s to arrive (was ~2.5s).
          const w = 8.5, acc = w * w * (goal - this.cam) - 2 * w * this.camV;
          this.camV += acc * dt; this.cam += this.camV * dt;
          if(Math.abs(goal - this.cam) < 0.3 && Math.abs(this.camV) < 2){ this.cam = goal; this.camV = 0; }
        }
      }
      this.render();
      this.raf = requestAnimationFrame(loop);
    };
    this.raf = requestAnimationFrame(loop);
    this.buildFx();
    this.buildSubNav();
    const mb = this.root && this.root.querySelector('.cv-menubtn');
    if(mb) mb.addEventListener('click', () => this.setMenu(!this.root.classList.contains('menu-open')));
    this.onKey = (e) => { if(e.key === 'Escape') this.setMenu(false); };
    window.addEventListener('keydown', this.onKey);
    this.state.scene = this.sceneFromHash();                 // open the page the link points to (camera starts there)
    this.onPop = () => this.setState({ scene: this.sceneFromHash() });
    window.addEventListener('popstate', this.onPop);
    if(this.PAGEZ){
      // Scrolling moves between pages on the same level: the main pages, or the sub-pages of one parent (the games).
      // It never crosses between levels: you click into the games, and leave them with "All games" or the nav.
      const orderFor = (s) => { const g = this.NAVGROUP[s]; return this.PAGES.filter(p => (this.NAVGROUP[p] || null) === (g || null)); };
      const edge = (dir) => {
        const el = this.panels && this.panels[this.state.scene];
        if(!el) return true;
        if(dir > 0) return el.scrollTop + el.clientHeight >= el.scrollHeight - 2;
        return el.scrollTop <= 1;
      };
      const push = (dy) => {
        if(this.props.scrollDescend === false || this.root.classList.contains('menu-open')) return;
        const now = performance.now();
        const order = orderFor(this.state.scene), idx = order.indexOf(this.state.scene);
        const dir = dy > 0 ? 1 : -1;
        const nextIdx = idx + dir;
        if(nextIdx < 0 || nextIdx >= order.length) return;
        if(!edge(dir)) { this.pull = 0; this.lockUntil = Math.max(this.lockUntil || 0, now + 250); return; }   // scrolling the page's own content: pause at the edge before pulling on
        // While the camera travels, and until the wheel/trackpad goes quiet for 250ms afterwards,
        // input is swallowed so one long flick (or trackpad momentum) moves exactly one page.
        const travelling = Math.abs((this.cam || 0) + (this.PAGEZ[this.state.scene] || 0)) > 170;   // the pull nudge alone stays under 150
        if(travelling || now < (this.lockUntil || 0)){ this.pull = 0; this.lockUntil = Math.max(this.lockUntil || 0, now + 250); return; }
        this.lastWheel = now;
        this.pull = (this.pull || 0) + dy * 0.9;
        if(Math.sign(this.pull) !== dir) this.pull = dy * 0.9;
        if(Math.abs(this.pull) > 150){                       // was 240: about two wheel notches past the edge
          this.pull = 0;
          this.lockUntil = now + 500;                        // was 900ms
          this.navigate(order[nextIdx]);
        }
      };
      this.onWheel = (e) => { push(Math.max(-120, Math.min(120, e.deltaY))); };
      this.onTouchStart = (e) => { this.ty = e.touches[0].clientY; };
      this.onTouchMove = (e) => { const y = e.touches[0].clientY; push((this.ty - y) * 1.6); this.ty = y; };
      window.addEventListener('wheel', this.onWheel, { passive:true });
      window.addEventListener('touchstart', this.onTouchStart, { passive:true });
      window.addEventListener('touchmove', this.onTouchMove, { passive:true });
    }
    this.applyVars();
    this.applyScene();
  }

  componentDidUpdate(){ this.applyVars(); this.applyScene(); }

  componentWillUnmount(){
    cancelAnimationFrame(this.raf);
    window.removeEventListener('mousemove', this.onMove);
    window.removeEventListener('touchmove', this.onMove);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('popstate', this.onPop);
    if(this.onTilt) window.removeEventListener('deviceorientation', this.onTilt);
    if(this.onKey) window.removeEventListener('keydown', this.onKey);
    if(this.onWheel){
      window.removeEventListener('wheel', this.onWheel);
      window.removeEventListener('touchstart', this.onTouchStart);
      window.removeEventListener('touchmove', this.onTouchMove);
    }
  }

  go(scene){ return () => this.navigate(scene); }
  pr(name){ return (el) => { (this.panels || (this.panels = {}))[name] = el; }; }

  renderVals(){
    return {
      rootRef: (el) => { this.root = el; },
      artRef: (el) => { (this.artEls || (this.artEls = [])).push(el); },
      homeRef: this.pr('home'), workRef: this.pr('work'), studioRef: this.pr('studio'), contactRef: this.pr('contact'),
      goHome: this.go('home'), goWork: this.go('work'), goStudio: this.go('studio'), goContact: this.go('contact'),
      itchHome: 'https://wilderistentertainment.itch.io',
      discord: 'https://discord.gg/KzQuPYqVHC',
      instagram: 'https://www.instagram.com/wilderistentertainment/',
      email: 'mailto:contact@wilderist.com',
      descendHint: (this.props && this.props.scrollDescend === false) ? false : true
    };
  }
}
// ==============================================

// ---- Boot: wire refs, click handlers and conditionals, then mount ----
(function boot(){
  const c = new Component();
  c.props = CONFIG;
  const vals = c.renderVals();
  // data-ref="page:<id>" registers a game page; data-on-click="go:<page>" goes to any page (both used by games.js).
  document.querySelectorAll('[data-ref]').forEach(el => {
    const r = el.dataset.ref, f = r.startsWith('page:') ? c.pr(r.slice(5)) : vals[r];
    if(typeof f === 'function') f(el);
  });
  document.querySelectorAll('[data-on-click]').forEach(el => el.addEventListener('click', e => {
    const h = el.dataset.onClick;
    if(h.startsWith('go:')) c.navigate(h.slice(3)); else if(vals[h]) vals[h](e);
  }));
  document.querySelectorAll('[data-href]').forEach(el => { const v = vals[el.dataset.href]; if(typeof v === 'string') el.href = v; });
  document.querySelectorAll('[data-if]').forEach(el => { if(!vals[el.dataset.if]) el.remove(); });
  c.componentDidMount();
  window.__cave = c;   // handy for poking at it from DevTools
})();
