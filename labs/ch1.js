/* Chapter 1 lab: a wedge model for tuning (Figure 3 rocks) and a resolution calculator
   (Figure 4 and Math Box 1.1). Everything is computed in the browser. */
(function () {
  'use strict';
  var L = window.Lab;

  // Rocks: P-wave velocity (m/s) and density (g/cm3). Shale, gas sand and limestone are the
  // values used for Figure 3.
  var SHALE = { v: 2700, d: 2.35 };
  var ROCKS = {
    brine: { name: 'Brine sand', v: 3100, d: 2.25 },
    gas:   { name: 'Gas sand (Figure 3)', v: 2400, d: 2.10 },
    lime:  { name: 'Limestone (Figure 3)', v: 4000, d: 2.55 }
  };
  var SCALE = 0.36;           // amplitude that maps to the ends of the color bar, the same for every rock
  var NX = 181;               // traces across the wedge

  var S = { rock: 'brine', f: 30, hmax: 60, marker: 60, wiggles: true };
  var $ = function (id) { return document.getElementById(id); };

  function Z(r) { return r.v * r.d / 1000; }
  function coeffs() {
    var r = ROCKS[S.rock], z0 = Z(SHALE), z1 = Z(r);
    var r1 = (z1 - z0) / (z1 + z0);
    return { r1: r1, r2: -r1, v: r.v };
  }

  // Trace for a bed of thickness h (m) at time t (s, zero at the top of the bed)
  function trace(c, h, t) {
    var tau = 2 * h / c.v;
    return c.r1 * L.ricker(S.f, t) + c.r2 * L.ricker(S.f, t - tau);
  }
  // Peak absolute amplitude of the composite reflection
  function peakAmp(c, h) {
    var tau = 2 * h / c.v, half = 1.2 / S.f, dt = 0.00005, m = 0;
    for (var t = -half; t <= tau + half; t += dt) { var a = Math.abs(trace(c, h, t)); if (a > m) m = a; }
    return m;
  }
  // Thickness with the brightest composite reflection: the measured tuning thickness
  function tuning(c) {
    var best = 0, hb = 0, n = 400;
    for (var i = 1; i <= n; i++) { var h = S.hmax * i / n, a = peakAmp(c, h); if (a > best) { best = a; hb = h; } }
    // refine
    var lo = Math.max(0, hb - S.hmax / n), hi = hb + S.hmax / n;
    for (var k = 0; k <= 40; k++) { var h2 = lo + (hi - lo) * k / 40, a2 = peakAmp(c, h2); if (a2 > best) { best = a2; hb = h2; } }
    return { h: hb, amp: best };
  }

  // ---------------------------------------------------------------- drawing
  var M = { l: 54, r: 14, t: 12, b: 42 };   // shared margins so the two plots line up
  var cache = {};

  function hAtX(x, w) { var u = (x - M.l) / (w - M.l - M.r); return Math.max(0, Math.min(1, 1 - u)) * S.hmax; }

  function drawSection() {
    var cv = $('section'), g = L.fit(cv, 300), ctx = g.ctx, c = coeffs();
    var tauMax = 2 * S.hmax / c.v * 1000, pad = Math.max(25, 1500 / S.f);
    var t0 = -pad, t1 = tauMax + pad;
    var box = { x: M.l, y: M.t, w: g.w - M.l - M.r, h: g.h - M.t - M.b };
    // image
    var nt = 260, img = document.createElement('canvas'); img.width = NX; img.height = nt;
    var ic = img.getContext('2d'), id = ic.createImageData(NX, nt);
    for (var i = 0; i < NX; i++) {
      var h = S.hmax * (1 - i / (NX - 1));
      for (var j = 0; j < nt; j++) {
        var t = (t0 + (t1 - t0) * j / (nt - 1)) / 1000;
        var col = L.balance(trace(c, h, t) / SCALE), p = (j * NX + i) * 4;
        id.data[p] = col[0]; id.data[p + 1] = col[1]; id.data[p + 2] = col[2]; id.data[p + 3] = 255;
      }
    }
    ic.putImageData(id, 0, 0);
    ctx.imageSmoothingEnabled = true; ctx.drawImage(img, box.x, box.y, box.w, box.h);
    var F = L.frame(ctx, box, [S.hmax, 0], [t0, t1], {
      xticks: L.ticks(0, S.hmax, 7), yticks: L.ticks(0, t1 - t0, 6).map(function (v) { return v + t0; }),
      yfmt: function (v) { return String(Math.round(v - t0)); },
      xlabel: 'Bed thickness (m)  ← thick · thin →', ylabel: 'Two-way time (ms)'
    });
    // wiggles
    if (S.wiggles) {
      ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
      ctx.strokeStyle = 'rgba(22,25,28,0.75)'; ctx.lineWidth = 0.8;
      var step = 12, gain = box.w / (NX - 1) * step * 0.9 / SCALE;
      for (var k = 0; k < NX; k += step) {
        var hh = S.hmax * (1 - k / (NX - 1)), x0 = F.X(hh);
        ctx.beginPath();
        for (var jj = 0; jj <= 200; jj++) {
          var tt = t0 + (t1 - t0) * jj / 200, a = trace(c, hh, tt / 1000);
          var px = x0 + a * gain, py = F.Y(tt);
          if (jj) ctx.lineTo(px, py); else ctx.moveTo(px, py);
        }
        ctx.stroke();
      }
      ctx.restore();
    }
    // top and base of the bed
    ctx.save(); ctx.setLineDash([3, 3]); ctx.strokeStyle = '#16191C'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(F.X(S.hmax), F.Y(0)); ctx.lineTo(F.X(0), F.Y(0)); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(F.X(S.hmax), F.Y(tauMax)); ctx.lineTo(F.X(0), F.Y(0)); ctx.stroke();
    ctx.restore();
    marker(ctx, F, box);
  }

  function drawCurve() {
    var cv = $('curve'), g = L.fit(cv, 190), ctx = g.ctx, c = coeffs(), tun = cache.tun;
    var box = { x: M.l, y: M.t, w: g.w - M.l - M.r, h: g.h - M.t - M.b };
    var ymax = 0.4;
    var F = L.frame(ctx, box, [S.hmax, 0], [ymax, 0], {
      xticks: L.ticks(0, S.hmax, 7), yticks: [0, 0.1, 0.2, 0.3, 0.4], grid: true,
      yfmt: function (v) { return v.toFixed(1); },
      xlabel: 'Bed thickness (m)', ylabel: 'Peak amplitude'
    });
    ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip();
    // thick-bed amplitude
    ctx.setLineDash([4, 4]); ctx.strokeStyle = '#5C6670'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(box.x, F.Y(Math.abs(c.r1))); ctx.lineTo(box.x + box.w, F.Y(Math.abs(c.r1))); ctx.stroke();
    // quarter wavelength
    var q = c.v / S.f / 4;
    if (q <= S.hmax) { ctx.strokeStyle = '#1B5E8C'; ctx.beginPath(); ctx.moveTo(F.X(q), box.y); ctx.lineTo(F.X(q), box.y + box.h); ctx.stroke(); }
    ctx.setLineDash([]);
    // curve
    ctx.strokeStyle = '#16191C'; ctx.lineWidth = 1.8; ctx.beginPath();
    cache.curve.forEach(function (p, i) { var x = F.X(p[0]), y = F.Y(p[1]); if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); });
    ctx.stroke();
    // tuning point
    ctx.fillStyle = '#2E8B62'; ctx.beginPath(); ctx.arc(F.X(tun.h), F.Y(tun.amp), 4.5, 0, 2 * Math.PI); ctx.fill();
    ctx.restore();
    marker(ctx, F, box);
  }

  function marker(ctx, F, box) {
    var x = F.X(S.marker);
    ctx.save(); ctx.strokeStyle = '#2E8B62'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(x, box.y); ctx.lineTo(x, box.y + box.h); ctx.stroke();
    ctx.fillStyle = '#2E8B62'; ctx.beginPath(); ctx.moveTo(x - 6, box.y); ctx.lineTo(x + 6, box.y); ctx.lineTo(x, box.y + 8); ctx.fill();
    ctx.restore();
  }

  function readouts() {
    var c = coeffs(), tun = cache.tun, lam = c.v / S.f, h = S.marker;
    var amp = peakAmp(c, h), thick = Math.abs(c.r1);
    $('rLam').textContent = lam.toFixed(0) + ' m';
    $('rQuarter').textContent = (lam / 4).toFixed(1) + ' m';
    $('rTune').textContent = tun.h.toFixed(1) + ' m';
    $('rTuneMs').textContent = (2 * tun.h / c.v * 1000).toFixed(1) + ' ms';
    $('rTuneFrac').textContent = 'λ / ' + (lam / tun.h).toFixed(1);
    $('rR').textContent = L.fmt(c.r1, 3) + ' / ' + L.fmt(c.r2, 3);
    $('rH').textContent = h.toFixed(1) + ' m · ' + (2 * h / c.v * 1000).toFixed(1) + ' ms';
    $('rAmp').textContent = amp.toFixed(3) + '  (' + (amp / thick).toFixed(2) + '× thick bed)';
    var v;
    if (h >= lam / 4) v = 'Thicker than a quarter wavelength: the top and base show up as separate reflections, and the time between them still measures the bed.';
    else if (Math.abs(h - tun.h) <= 0.06 * lam) v = 'Near tuning: the top and base reflections reinforce each other, so this is about the brightest part of the wedge, even though the bed is thin.';
    else if (h > tun.h) v = 'Between tuning and a quarter wavelength: the two reflections overlap and brighten, and the picked thickness is starting to go wrong.';
    else v = 'Below tuning: one merged event. As the bed keeps thinning the reflection gets dimmer, not thinner, so the bed can still be detected but not resolved.';
    $('rVerdict').textContent = v;
  }

  function recompute() {
    var c = coeffs();
    cache.tun = tuning(c);
    cache.curve = [];
    for (var i = 0; i <= 240; i++) { var h = S.hmax * i / 240; cache.curve.push([h, peakAmp(c, h)]); }
    S.marker = Math.min(S.marker, S.hmax);
  }

  function render(full) {
    if (full) recompute();
    drawSection(); drawCurve(); readouts();
    $('fV').textContent = S.f + ' Hz'; $('hV').textContent = S.hmax + ' m';
    $('mk').max = S.hmax; $('mk').value = S.marker; $('mkV').textContent = S.marker.toFixed(1) + ' m';
  }

  // ---------------------------------------------------------------- controls
  function bind() {
    $('rock').addEventListener('change', function (e) { S.rock = e.target.value; render(true); });
    $('freq').addEventListener('input', function (e) { S.f = +e.target.value; render(true); });
    $('hmax').addEventListener('input', function (e) { S.hmax = +e.target.value; render(true); });
    $('mk').addEventListener('input', function (e) { S.marker = +e.target.value; render(false); });
    $('wig').addEventListener('change', function (e) { S.wiggles = e.target.checked; render(false); });
    ['section', 'curve'].forEach(function (id) {
      var cv = $(id), down = false;
      function set(ev) { var r = cv.getBoundingClientRect(); S.marker = Math.round(hAtX(ev.clientX - r.left, r.width) * 10) / 10; render(false); }
      cv.addEventListener('pointerdown', function (ev) { down = true; cv.setPointerCapture(ev.pointerId); set(ev); });
      cv.addEventListener('pointermove', function (ev) { if (down) set(ev); });
      cv.addEventListener('pointerup', function () { down = false; });
    });
    window.addEventListener('resize', function () { render(false); calc(); });
    ['cf', 'cv', 'ct', 'ca'].forEach(function (id) { $(id).addEventListener('input', calc); });
  }

  // ---------------------------------------------------------------- calculator
  function calc() {
    var f = +$('cf').value, v = +$('cv').value, t = +$('ct').value, va = +$('ca').value;
    var ok = f > 0 && v > 0 && t > 0 && va > 0;
    var lam = v / f, r = 0.5 * va * Math.sqrt(t / f);
    $('oLam').textContent = ok ? lam.toFixed(0) + ' m' : '—';
    $('oQ').textContent = ok ? (lam / 4).toFixed(1) + ' m' : '—';
    $('oR').textContent = ok ? Math.round(r) + ' m' : '—';
    $('oD').textContent = ok ? (2 * r / 1000).toFixed(2) + ' km' : '—';
    var cv = $('map'), g = L.fit(cv, 260), ctx = g.ctx;
    var ext = Math.max(1000, (ok ? r : 500) * 2.6), sc = Math.min(g.w, g.h) / ext, cx = g.w / 2, cy = g.h / 2;
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, g.w, g.h);
    // a 200 m wide channel, to scale
    ctx.save(); ctx.strokeStyle = '#F2B705'; ctx.lineWidth = 200 * sc; ctx.lineCap = 'butt'; ctx.beginPath();
    for (var y = -ext; y <= ext; y += ext / 80) { var x = 0.28 * ext * Math.sin(y / (0.33 * ext)); var px = cx + x * sc, py = cy + y * sc; if (y === -ext) ctx.moveTo(px, py); else ctx.lineTo(px, py); }
    ctx.stroke(); ctx.restore();
    if (ok) {
      ctx.strokeStyle = '#C8102E'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(cx, cy, r * sc, 0, 2 * Math.PI); ctx.stroke();
      ctx.fillStyle = '#C8102E'; ctx.beginPath(); ctx.arc(cx, cy, Math.max(3, 25 * sc), 0, 2 * Math.PI); ctx.fill();
      ctx.font = '600 12px "IBM Plex Sans", system-ui, sans-serif'; ctx.textAlign = 'center'; ctx.fillStyle = '#C8102E';
      ctx.fillText('r = ' + Math.round(r) + ' m', cx, cy - r * sc / 2);
    }
    // scale bar
    var bar = ext > 3000 ? 1000 : 500;
    ctx.fillStyle = '#16191C'; ctx.fillRect(12, g.h - 18, bar * sc, 3);
    ctx.font = L.MONO; ctx.textAlign = 'left'; ctx.fillText(bar + ' m', 12, g.h - 24);
  }

  // ---------------------------------------------------------------- exercise set-ups
  var SETUPS = {
    1: function () { S.rock = 'brine'; S.f = 30; S.hmax = 60; S.marker = 60; },
    2: function () { S.rock = 'gas'; S.f = 30; S.hmax = 60; },
    3: function () { S.rock = 'brine'; S.f = 20; S.hmax = 60; },
    4: function () { $('cf').value = 20; $('cv').value = 3000; $('ct').value = 2.0; $('ca').value = 3000; calc(); $('calc').scrollIntoView({ behavior: 'smooth', block: 'start' }); return true; }
  };
  function setup(n) {
    var onlyCalc = SETUPS[n] && SETUPS[n]();
    if (!onlyCalc) {
      $('rock').value = S.rock; $('freq').value = S.f; $('hmax').value = S.hmax; render(true);
      $('wedge').scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
    document.querySelectorAll('.ex').forEach(function (el) { el.classList.toggle('active', el.id === 'ex' + n); });
  }
  window.ch1Setup = setup;

  document.addEventListener('DOMContentLoaded', function () {
    bind(); render(true); calc();
    document.querySelectorAll('[data-setup]').forEach(function (b) {
      b.addEventListener('click', function () { setup(+b.getAttribute('data-setup')); });
    });
  });
})();
