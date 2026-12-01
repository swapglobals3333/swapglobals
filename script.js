/* Swap Globals — small progressive enhancements only. */

document.documentElement.classList.add('js');

(function () {
  'use strict';

  /* ---------- Mobile navigation ---------- */
  var toggle = document.querySelector('.nav-toggle');
  var nav = document.getElementById('primary-nav');

  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      var open = toggle.getAttribute('aria-expanded') === 'true';
      toggle.setAttribute('aria-expanded', String(!open));
      nav.classList.toggle('is-open', !open);
    });

    // Close the menu after tapping a link
    nav.addEventListener('click', function (e) {
      if (e.target.tagName === 'A') {
        toggle.setAttribute('aria-expanded', 'false');
        nav.classList.remove('is-open');
      }
    });

    // Close on Escape
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && nav.classList.contains('is-open')) {
        toggle.setAttribute('aria-expanded', 'false');
        nav.classList.remove('is-open');
        toggle.focus();
      }
    });
  }

  /* ---------- Reveal on scroll ---------- */
  var items = document.querySelectorAll('.reveal');
  if (!items.length) return;

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

  if (reduced || !('IntersectionObserver' in window)) {
    items.forEach(function (el) { el.classList.add('is-visible'); });
    return;
  }

  var observer = new IntersectionObserver(function (entries) {
    entries.forEach(function (entry) {
      if (entry.isIntersecting) {
        entry.target.classList.add('is-visible');
        observer.unobserve(entry.target);
      }
    });
  }, { rootMargin: '0px 0px -12% 0px', threshold: 0.05 });

  items.forEach(function (el) { observer.observe(el); });
})();

/* ==========================================================
   Motion & 3D layer
   ========================================================== */
(function () {
  'use strict';

  var reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var finePointer = window.matchMedia('(hover: hover) and (pointer: fine)').matches;

  /* ---------- Stagger index for revealed grids ---------- */
  document.querySelectorAll('.reveal').forEach(function (group) {
    Array.prototype.forEach.call(group.children, function (child, i) {
      child.style.setProperty('--i', i);
    });
  });

  /* ---------- Split hero headline into 3D-flipping words ---------- */
  if (!reduced) {
    document.querySelectorAll('.hero .display').forEach(function (h) {
      var words = h.textContent.trim().split(/\s+/);
      h.setAttribute('aria-label', h.textContent.trim());
      h.textContent = '';
      words.forEach(function (w, i) {
        var s = document.createElement('span');
        s.className = 'word';
        s.setAttribute('aria-hidden', 'true');
        s.style.setProperty('--i', i);
        s.textContent = w;
        h.appendChild(s);
        if (i < words.length - 1) h.appendChild(document.createTextNode(' '));
      });
      h.classList.add('is-split');
    });
  }

  /* ---------- Scroll progress bar ---------- */
  var bar = document.querySelector('.scroll-progress');
  if (bar) {
    var ticking = false;
    var update = function () {
      var max = document.documentElement.scrollHeight - window.innerHeight;
      bar.style.setProperty('--progress', max > 0 ? (window.scrollY / max).toFixed(4) : 0);
      ticking = false;
    };
    window.addEventListener('scroll', function () {
      if (!ticking) { ticking = true; requestAnimationFrame(update); }
    }, { passive: true });
    update();
  }

  /* ---------- 3D tilt cards (mouse only) ---------- */
  if (finePointer && !reduced) {
    document.querySelectorAll('[data-tilt]').forEach(function (card) {
      var max = card.classList.contains('package') ? 8 : 12;
      card.addEventListener('pointermove', function (e) {
        var r = card.getBoundingClientRect();
        var x = (e.clientX - r.left) / r.width;
        var y = (e.clientY - r.top) / r.height;
        card.classList.add('is-tilting');
        card.style.setProperty('--ry', ((x - 0.5) * max).toFixed(2) + 'deg');
        card.style.setProperty('--rx', ((0.5 - y) * max).toFixed(2) + 'deg');
        card.style.setProperty('--mx', (x * 100).toFixed(1) + '%');
        card.style.setProperty('--my', (y * 100).toFixed(1) + '%');
      });
      card.addEventListener('pointerleave', function () {
        card.classList.remove('is-tilting');
        card.style.setProperty('--rx', '0deg');
        card.style.setProperty('--ry', '0deg');
      });
    });

    /* Magnetic buttons */
    document.querySelectorAll('.hero .btn, .band .btn').forEach(function (btn) {
      btn.addEventListener('pointermove', function (e) {
        var r = btn.getBoundingClientRect();
        var dx = e.clientX - (r.left + r.width / 2);
        var dy = e.clientY - (r.top + r.height / 2);
        btn.style.transform = 'translate(' + dx * 0.2 + 'px,' + dy * 0.3 + 'px)';
      });
      btn.addEventListener('pointerleave', function () { btn.style.transform = ''; });
    });
  }

  /* ---------- Rotating 3D point globe (canvas, no libraries) ---------- */
  var canvas = document.querySelector('.hero-globe');
  if (!canvas || !canvas.getContext) return;
  var ctx = canvas.getContext('2d');
  var dpr = Math.min(window.devicePixelRatio || 1, 2);
  var size = 0;

  var N = window.innerWidth < 640 ? 520 : 900;
  var pts = [];
  var golden = Math.PI * (3 - Math.sqrt(5));
  for (var i = 0; i < N; i++) {
    var y = 1 - (i / (N - 1)) * 2;
    var rad = Math.sqrt(1 - y * y);
    var th = golden * i;
    pts.push([Math.cos(th) * rad, y, Math.sin(th) * rad]);
  }

  // A few orbiting satellites on tilted rings
  var rings = [
    { tilt: 0.45, speed: 0.6, r: 1.32, color: '139,123,255' },
    { tilt: -0.9, speed: -0.45, r: 1.48, color: '34,211,238' },
    { tilt: 1.3, speed: 0.35, r: 1.18, color: '62,226,157' }
  ];

  function resize() {
    var rect = canvas.getBoundingClientRect();
    size = Math.max(rect.width, 1);
    canvas.width = size * dpr;
    canvas.height = size * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }
  resize();
  window.addEventListener('resize', resize);

  var rotY = 0, rotX = -0.35, targetX = -0.35, targetY = 0;
  if (finePointer) {
    window.addEventListener('pointermove', function (e) {
      targetX = -0.35 + (e.clientY / window.innerHeight - 0.5) * 0.5;
      targetY = (e.clientX / window.innerWidth - 0.5) * 0.8;
    }, { passive: true });
  }

  var visible = true, running = false;
  if ('IntersectionObserver' in window) {
    new IntersectionObserver(function (en) {
      visible = en[0].isIntersecting;
      if (visible && !reduced && !running) { running = true; last = 0; requestAnimationFrame(frame); }
    }).observe(canvas);
  }

  var last = 0, offset = 0;
  function frame(t) {
    if (!visible) { running = false; return; }
    var dt = last ? Math.min((t - last) / 1000, 0.05) : 0;
    last = t;
    offset += dt * 0.18;
    rotY = offset + targetY;
    rotX += (targetX - rotX) * 0.05;
    draw(t / 1000);
    if (!reduced) requestAnimationFrame(frame);
  }

  function draw(time) {
    var c = size / 2, R = size * 0.34, f = size * 1.4;
    ctx.clearRect(0, 0, size, size);

    // Core glow
    var g = ctx.createRadialGradient(c, c, R * 0.1, c, c, R * 1.5);
    g.addColorStop(0, 'rgba(62,226,157,0.22)');
    g.addColorStop(0.6, 'rgba(34,211,238,0.06)');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);

    var cy = Math.cos(rotY), sy = Math.sin(rotY);
    var cx = Math.cos(rotX), sx = Math.sin(rotX);

    for (var i = 0; i < pts.length; i++) {
      var p = pts[i];
      var x = p[0] * cy - p[2] * sy;
      var z = p[0] * sy + p[2] * cy;
      var y = p[1] * cx - z * sx;
      z = p[1] * sx + z * cx;
      var s = f / (f + z * R);
      var px = c + x * R * s, py = c + y * R * s;
      var depth = (1 - z) / 2; // 1 = front
      var a = 0.12 + depth * 0.85;
      ctx.fillStyle = 'rgba(' + Math.round(62 + (1 - depth) * 77) + ',' + Math.round(226 - (1 - depth) * 103) + ',' + Math.round(157 + (1 - depth) * 98) + ',' + a.toFixed(3) + ')';
      var d = (0.6 + depth * 1.4) * s;
      ctx.fillRect(px - d / 2, py - d / 2, d, d);
    }

    // Orbit rings + satellites
    rings.forEach(function (ring, k) {
      var ct = Math.cos(ring.tilt), st = Math.sin(ring.tilt);
      ctx.beginPath();
      for (var j = 0; j <= 96; j++) {
        var ang = (j / 96) * Math.PI * 2;
        var ox = Math.cos(ang) * ring.r, oy = 0, oz = Math.sin(ang) * ring.r;
        var ty = oy * ct - oz * st, tz = oy * st + oz * ct;
        var rx = ox * cy - tz * sy, rz = ox * sy + tz * cy;
        var ry = ty * cx - rz * sx; rz = ty * sx + rz * cx;
        var ss = f / (f + rz * R);
        var X = c + rx * R * ss, Y = c + ry * R * ss;
        if (j === 0) ctx.moveTo(X, Y); else ctx.lineTo(X, Y);
      }
      ctx.strokeStyle = 'rgba(' + ring.color + ',0.18)';
      ctx.lineWidth = 1;
      ctx.stroke();

      var a2 = time * ring.speed + k * 2;
      var sx0 = Math.cos(a2) * ring.r, sz0 = Math.sin(a2) * ring.r;
      var sty = -sz0 * st, stz = sz0 * ct;
      var srx = sx0 * cy - stz * sy, srz = sx0 * sy + stz * cy;
      var sry = sty * cx - srz * sx; srz = sty * sx + srz * cx;
      var s2 = f / (f + srz * R);
      var SX = c + srx * R * s2, SY = c + sry * R * s2;
      var glow = ctx.createRadialGradient(SX, SY, 0, SX, SY, 14 * s2);
      glow.addColorStop(0, 'rgba(' + ring.color + ',0.95)');
      glow.addColorStop(1, 'rgba(' + ring.color + ',0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(SX, SY, 14 * s2, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  if (reduced) draw(0); else if (!running) { running = true; requestAnimationFrame(frame); }
})();
