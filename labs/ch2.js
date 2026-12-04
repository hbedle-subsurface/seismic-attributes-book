/* Chapter 2 lab: color and display (Figure 1 and the color bar types), and edge-preserving
   structure-oriented filtering with similarity thresholds (Figures 8 and 9). */
(function () {
  'use strict';
  var L = window.Lab, $ = function (id) { return document.getElementById(id); };

  // =================================================================== display
  var NX = 200, NY = 150;
  var D = { attr: 'env', cmap: 'rainbow', range: 'full', clip: 2, cvd: 'none', sev: 1 };
  var ATTR = {};

  function makeMaps() {
    var r = L.rng(7), n = NX * NY;
    // smooth random texture
    function texture(seed, scale) {
      var rr = L.rng(seed), waves = [];
      for (var i = 0; i < 14; i++) waves.push([rr() * 2 * Math.PI, (0.3 + rr()) / scale, rr() * 2 * Math.PI, 0.5 + rr()]);
      var out = new Float64Array(n);
      for (var y = 0; y < NY; y++) for (var x = 0; x < NX; x++) {
        var v = 0; waves.forEach(function (w) { v += w[3] * Math.sin(w[1] * (x * Math.cos(w[0]) + y * Math.sin(w[0])) + w[2]); });
        out[y * NX + x] = v / 6;
      }
      return out;
    }
    var tex = texture(11, 9), tex2 = texture(23, 22);
    // channel: centerline x = cx(y); faults: two lines
    function cx(y) { return 70 + 30 * Math.sin(y / 23) + 0.25 * y; }
    function fault1(x, y) { return (x - 30) * 0.55 - (y - 0) - 0; }        // line y = 0.55 (x - 30)
    function fault2(x, y) { return (x - 120) * -1.8 - (y - 10); }
    var env = new Float64Array(n), coh = new Float64Array(n), kmean = new Float64Array(n), kpos = new Float64Array(n), ph = new Float64Array(n);
    var z = new Float64Array(n);
    for (var y = 0; y < NY; y++) for (var x = 0; x < NX; x++) {
      var k = y * NX + x, dc = Math.abs(x - cx(y)), inCh = dc < 9;
      var d1 = Math.abs(fault1(x, y)) / Math.sqrt(1 + 0.3), d2 = Math.abs(fault2(x, y)) / Math.sqrt(1 + 3.2);
      // envelope: skewed background, a bright channel fill, and a gentle trend
      env[k] = Math.exp(0.55 * tex[k] + 0.25 * tex2[k]) * 0.32 + (inCh ? 0.55 * Math.exp(-Math.pow(dc / 7, 2)) + 0.25 : 0) + 0.04 * (x / NX);
      // coherence: high everywhere, low at the faults and the channel margins
      var c = 0.96 - 0.04 * Math.abs(tex2[k]);
      c -= 0.55 * Math.exp(-d1 * d1 / 2) + 0.5 * Math.exp(-d2 * d2 / 2) + 0.38 * Math.exp(-Math.pow(dc - 9, 2) / 3);
      coh[k] = Math.max(0.05, Math.min(1, c + 0.03 * L.gauss(r)));
      // structure for curvature: folds plus the channel sag and fault offsets
      z[k] = 14 * Math.sin(x / 26) * Math.cos(y / 31) + 6 * tex2[k] - (inCh ? 3 * Math.exp(-Math.pow(dc / 6, 2)) : 0) + (fault1(x, y) > 0 ? 2 : 0) + (fault2(x, y) > 0 ? -2 : 0);
      // instantaneous phase: bands that wrap round
      var p = 2 * Math.PI * (y * 0.045 + 0.35 * Math.sin(x / 30) + 0.4 * tex[k]) + (inCh ? 1.6 : 0);
      ph[k] = ((p + Math.PI) % (2 * Math.PI) + 2 * Math.PI) % (2 * Math.PI) - Math.PI;
    }
    // forty bad samples, the kind that set the scale on their own
    for (var i = 0; i < 40; i++) env[Math.floor(r() * n)] = 3.5 + 2.5 * r();
    // curvature from the Hessian of z (per km at a nominal 25 m bin; z in m)
    for (y = 1; y < NY - 1; y++) for (x = 1; x < NX - 1; x++) {
      k = y * NX + x;
      var zxx = (z[k + 1] - 2 * z[k] + z[k - 1]) / 625, zyy = (z[k + NX] - 2 * z[k] + z[k - NX]) / 625,
          zxy = (z[k + NX + 1] - z[k + NX - 1] - z[k - NX + 1] + z[k - NX - 1]) / 2500;
      var m = (zxx + zyy) / 2, g = Math.sqrt(Math.pow((zxx - zyy) / 2, 2) + zxy * zxy);
      kmean[k] = -m * 1000; kpos[k] = (-m + g) * 1000;     // per km, positive for anticlines
    }
    ATTR = {
      env:   { d: env, unit: '', fmt: 2, name: 'Envelope' },
      coh:   { d: coh, unit: '', fmt: 2, name: 'Coherence' },
      kmean: { d: kmean, unit: ' /km', fmt: 2, name: 'Mean curvature' },
      kpos:  { d: kpos, unit: ' /km', fmt: 2, name: 'Most-positive curvature' },
      phase: { d: ph.map(function (v) { return v * 180 / Math.PI; }), unit: '°', fmt: 0, name: 'Instantaneous phase' }
    };
    Object.keys(ATTR).forEach(function (a) {
      var A = ATTR[a], s = Array.prototype.slice.call(A.d).sort(function (p, q) { return p - q; });
      A.sorted = s; A.min = s[0]; A.max = s[s.length - 1];
      A.q = function (q) { return s[Math.max(0, Math.min(s.length - 1, Math.round(q * (s.length - 1))))]; };
    });
  }

  function limits() {
    var A = ATTR[D.attr];
    if (D.attr === 'phase' && D.range === 'full') return [-180, 180];
    if (D.range === 'full') return [A.min, A.max];
    if (D.range === 'clip') return [A.q(D.clip / 100), A.q(1 - D.clip / 100)];
    var m = Math.max(Math.abs(A.q(D.clip / 100)), Math.abs(A.q(1 - D.clip / 100)));
    return [-m, m];
  }
  function seen(u) { return L.simulate(L.CMAPS[D.cmap].f(u), D.cvd, D.sev); }

  function drawDisplay() {
    var A = ATTR[D.attr], lim = limits(), lo = lim[0], hi = lim[1], span = hi - lo || 1;
    // map
    var g = L.fit($('map'), 300), ctx = g.ctx, wmap = Math.min(g.w - 90, 300 * NX / NY);
    var box = { x: 6, y: 6, w: wmap, h: 288 };
    L.field(ctx, box, A.d, NX, NY, function (v) { return seen((v - lo) / span); }, false);
    ctx.strokeStyle = 'rgba(22,25,28,0.35)'; ctx.strokeRect(box.x + .5, box.y + .5, box.w - 1, box.h - 1);
    // vertical color bar
    var cb = { x: box.x + box.w + 22, y: box.y + 10, w: 16, h: box.h - 20 };
    for (var i = 0; i < 100; i++) { ctx.fillStyle = L.rgb(seen(1 - i / 99)); ctx.fillRect(cb.x, cb.y + cb.h * i / 100, cb.w, cb.h / 100 + 1); }
    ctx.strokeRect(cb.x + .5, cb.y + .5, cb.w - 1, cb.h - 1);
    ctx.font = L.MONO; ctx.fillStyle = L.SLATE; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    ctx.fillText(L.fmt(hi, A.fmt) + A.unit, cb.x + cb.w + 5, cb.y + 4); ctx.fillText(L.fmt(lo, A.fmt) + A.unit, cb.x + cb.w + 5, cb.y + cb.h - 4);
    // histogram with limits
    var hg = L.fit($('hist'), 150), hc = hg.ctx, hb = { x: 46, y: 10, w: hg.w - 60, h: 100 };
    var nb = 120, counts = new Array(nb).fill(0), x0 = A.min, x1 = A.max;
    A.d.forEach(function (v) { counts[Math.min(nb - 1, Math.floor((v - x0) / (x1 - x0) * nb))]++; });
    var cmax = Math.max.apply(null, counts);
    var F = L.frame(hc, hb, [x0, x1], [Math.sqrt(cmax), 0], { xticks: L.ticks(x0, x1, 6), xfmt: function (v) { return L.fmt(v, Math.abs(x1 - x0) > 20 ? 0 : 1); },
      xlabel: A.name + (A.unit ? ' (' + A.unit.trim() + ')' : '') + '; bar heights on a square-root scale' });
    for (i = 0; i < nb; i++) {
      var v0 = x0 + (x1 - x0) * i / nb, c = seen((v0 + (x1 - x0) / nb / 2 - lo) / span);
      hc.fillStyle = L.rgb(c); var hh = Math.sqrt(counts[i]);
      hc.fillRect(F.X(v0), F.Y(hh), hb.w / nb + 0.5, F.Y(0) - F.Y(hh));
    }
    [lo, hi].forEach(function (v) { if (v >= x0 && v <= x1) { hc.strokeStyle = '#16191C'; hc.setLineDash([4, 3]); hc.beginPath(); hc.moveTo(F.X(v), hb.y); hc.lineTo(F.X(v), hb.y + hb.h); hc.stroke(); hc.setLineDash([]); } });
    // lightness along the bar, as seen
    var lg = L.fit($('light'), 110), lc = lg.ctx, lb = { x: 46, y: 8, w: lg.w - 60, h: 60 };
    var Fl = L.frame(lc, lb, [0, 1], [1, 0], { yticks: [0, 0.5, 1], grid: true, xticks: [], ylabel: 'Lightness', ylabelOffset: 34 });
    var xs = [], ys = [];
    for (i = 0; i <= 100; i++) { xs.push(i / 100); ys.push(Math.pow(L.luminance(seen(i / 100)), 1 / 2.2)); }
    L.colorbar(lc, { x: lb.x, y: lb.y + lb.h + 6, w: lb.w, h: 10 }, seen, 'low end', 'high end');
    L.line(lc, Fl, xs, ys, '#16191C', 1.8);
    // readouts
    var q1 = A.q(0.25), q3 = A.q(0.75), used = Math.max(1, Math.round(256 * Math.min(1, Math.max(0, (Math.min(q3, hi) - Math.max(q1, lo)) / span))));
    if (D.attr === 'phase') used = Math.round(256 * (q3 - q1) / 360);
    var sat = 0; A.d.forEach(function (v) { if (v < lo || v > hi) sat++; });
    var mono = true, dir = Math.sign(ys[100] - ys[0]);
    for (i = 1; i <= 100; i++) if ((ys[i] - ys[i - 1]) * dir < -0.004) { mono = false; break; }
    L.setText('rMid', used + ' of 256');
    L.setText('rSat', (100 * sat / A.d.length).toFixed(1) + '%');
    L.setText('rLim', L.fmt(lo, A.fmt) + ' to ' + L.fmt(hi, A.fmt) + A.unit);
    L.setText('rLight', mono ? 'rises steadily' : 'goes up and down');
    L.setText('clipV', D.clip + '%'); L.setText('sevV', Math.round(D.sev * 100) + '%');
  }

  // =================================================================== conditioning
  var NXs = 150, NT = 180, DT = 2, XF = 88, THROW = 7;     // samples; throw 7 samples = 14 ms
  var C = { slo: 0.6, shi: 0.8, rad: 3, view: 'out' };
  var SEC = {};
  function shift(x) { return 0.16 * x + 6 * Math.sin(x / 40) + (x > XF ? THROW : 0); }
  function dipAt(x) { return 0.16 + 6 / 40 * Math.cos(x / 40); }    // samples per trace, away from the fault
  function makeSection() {
    var r = L.rng(5), spikes = [];
    for (var t = 20; t < NT + 40; t += 3 + Math.floor(r() * 5)) spikes.push([t, (r() - 0.5) * 2 * (r() < 0.25 ? 1 : 0.45)]);
    var f = 30, clean = new Float64Array(NXs * NT), noisy = new Float64Array(NXs * NT);
    for (var x = 0; x < NXs; x++) {
      var s0 = shift(x) - 20;
      for (var i = 0; i < NT; i++) {
        var v = 0;
        for (var k = 0; k < spikes.length; k++) { var dt = (i - (spikes[k][0] + s0)) * DT / 1000; if (Math.abs(dt) < 0.06) v += spikes[k][1] * L.ricker(f, dt); }
        clean[i * NXs + x] = v;
      }
    }
    var sd = Math.sqrt(clean.reduce(function (a, v) { return a + v * v; }, 0) / clean.length);
    // band-limited noise
    var raw = new Float64Array(NXs * NT); for (i = 0; i < raw.length; i++) raw[i] = L.gauss(r);
    var wl = []; for (k = -12; k <= 12; k++) wl.push(L.ricker(f, k * DT / 1000));
    for (x = 0; x < NXs; x++) for (i = 0; i < NT; i++) {
      var n = 0; for (k = -12; k <= 12; k++) { var ii = i + k; if (ii >= 0 && ii < NT) n += wl[k + 12] * raw[ii * NXs + x]; }
      noisy[i * NXs + x] = n;
    }
    var nsd = Math.sqrt(noisy.reduce(function (a, v) { return a + v * v; }, 0) / noisy.length);
    for (i = 0; i < noisy.length; i++) noisy[i] = clean[i] + noisy[i] / nsd * 0.3 * sd;
    SEC = { clean: clean, noisy: noisy, sd: sd, noiseSd: 0.3 * sd };
    SEC.sim = similarity(noisy);
  }
  function at(d, x, t) {           // linear interpolation in time
    if (x < 0 || x >= NXs) return NaN;
    var i = Math.floor(t), u = t - i; if (i < 0 || i >= NT - 1) return NaN;
    return d[i * NXs + x] * (1 - u) + d[(i + 1) * NXs + x] * u;
  }
  function similarity(d) {       // semblance of three traces along dip, +-4 samples
    var s = new Float64Array(NXs * NT);
    for (var x = 0; x < NXs; x++) for (var i = 0; i < NT; i++) {
      var num = 0, den = 0, n = 0;
      for (var w = -4; w <= 4; w++) {
        var sum = 0, sq = 0, cnt = 0;
        for (var j = -1; j <= 1; j++) { var v = at(d, x + j, i + w + dipAt(x) * j); if (isNaN(v)) continue; sum += v; sq += v * v; cnt++; }
        if (cnt === 3) { num += sum * sum; den += 3 * sq; n++; }
      }
      s[i * NXs + x] = den > 0 ? num / den : 1;
    }
    return s;
  }
  function filtered() {
    var d = SEC.noisy, out = new Float64Array(NXs * NT), counts = [0, 0, 0];
    for (var x = 0; x < NXs; x++) for (var i = 0; i < NT; i++) {
      var sum = 0, n = 0;
      for (var k = -C.rad; k <= C.rad; k++) { var v = at(d, x + k, i + dipAt(x) * k); if (!isNaN(v)) { sum += v; n++; } }
      var sm = sum / n, s = SEC.sim[i * NXs + x], w;
      if (C.shi <= C.slo) w = s >= C.shi ? 1 : 0; else w = Math.max(0, Math.min(1, (s - C.slo) / (C.shi - C.slo)));
      counts[w === 0 ? 0 : w === 1 ? 2 : 1]++;
      out[i * NXs + x] = w * sm + (1 - w) * d[i * NXs + x];
    }
    return { d: out, counts: counts };
  }
  function stepKept(d) {           // how much of the true across-fault change survives: regression of the
    var a = 0, b = 0;              // output's trace-to-trace change at the fault onto the clean model's
    for (var i = 20; i < NT - 20; i++) {
      var t2 = i + dipAt(XF);
      var dc = at(SEC.clean, XF + 1, t2) - at(SEC.clean, XF, i), dd = at(d, XF + 1, t2) - at(d, XF, i);
      a += dd * dc; b += dc * dc;
    }
    return a / b;
  }
  function noiseLeft(d) {
    var e = 0, n = 0;
    for (var x = 10; x < NXs - 10; x++) { if (Math.abs(x - XF) < 10) continue; for (var i = 20; i < NT - 20; i++) { var v = d[i * NXs + x] - SEC.clean[i * NXs + x]; e += v * v; n++; } }
    return Math.sqrt(e / n) / SEC.noiseSd;
  }
  function drawCond() {
    var f = filtered(), show = C.view === 'in' ? SEC.noisy : C.view === 'sim' ? SEC.sim : f.d;
    var g = L.fit($('sect'), 280), ctx = g.ctx, box = { x: 46, y: 8, w: g.w - 56, h: 240 };
    var col = C.view === 'sim' ? function (v) { return L.CMAPS.oslo.f(v); } : function (v) { return L.balance(v / (2.4 * SEC.sd)); };
    L.field(ctx, box, show, NXs, NT, col, true);
    L.frame(ctx, box, [0, NXs * 12.5 / 1000], [0, NT * DT], { xticks: L.ticks(0, NXs * 12.5 / 1000, 6), yticks: L.ticks(0, NT * DT, 6), xlabel: 'Distance (km)', ylabel: 'Two-way time (ms)' });
    // histogram of similarity
    var hg = L.fit($('shist'), 140), hc = hg.ctx, hb = { x: 46, y: 10, w: hg.w - 56, h: 92 };
    var nb = 100, counts = new Array(nb).fill(0); SEC.sim.forEach(function (v) { counts[Math.min(nb - 1, Math.floor(v * nb))]++; });
    var cm = Math.sqrt(Math.max.apply(null, counts));
    var F = L.frame(hc, hb, [0, 1], [cm, 0], { xticks: [0, 0.2, 0.4, 0.6, 0.8, 1], xfmt: function (v) { return v.toFixed(1); }, xlabel: 'Similarity (bar heights on a square-root scale)' });
    hc.fillStyle = '#8BA4CA'; for (var i = 0; i < nb; i++) { var h = Math.sqrt(counts[i]); hc.fillRect(F.X(i / nb), F.Y(h), hb.w / nb, F.Y(0) - F.Y(h)); }
    [[C.slo, '#C8102E', 's low'], [C.shi, '#2E8B62', 's high']].forEach(function (p) {
      hc.strokeStyle = p[1]; hc.lineWidth = 2; hc.beginPath(); hc.moveTo(F.X(p[0]), hb.y); hc.lineTo(F.X(p[0]), hb.y + hb.h); hc.stroke();
      hc.fillStyle = p[1]; hc.font = L.FONT; hc.textAlign = p[0] > 0.85 ? 'right' : 'left'; hc.fillText(p[2], F.X(p[0]) + (p[0] > 0.85 ? -4 : 4), hb.y + 12);
    });
    var tot = NXs * NT;
    L.setText('rAlone', (100 * f.counts[0] / tot).toFixed(0) + '%'); L.setText('rBlend', (100 * f.counts[1] / tot).toFixed(0) + '%'); L.setText('rFull', (100 * f.counts[2] / tot).toFixed(0) + '%');
    L.setText('rStep', (100 * stepKept(f.d)).toFixed(0) + '% of the true step');
    L.setText('rNoise', (100 * noiseLeft(f.d)).toFixed(0) + '% of the input noise');
    L.setText('sloV', C.slo.toFixed(2)); L.setText('shiV', C.shi.toFixed(2)); L.setText('radV', C.rad + (C.rad > 1 ? ' traces' : ' trace'));
    document.querySelectorAll('#view button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-v') === C.view ? 'true' : 'false'); });
  }

  // =================================================================== wiring
  var DMAP = { attr: [D, 'attr', String], cmap: [D, 'cmap', String], range: [D, 'range', String], clip: [D, 'clip'], cvd: [D, 'cvd', String], sev: [D, 'sev'] };
  var CMAP_ = { slo: [C, 'slo'], shi: [C, 'shi'], rad: [C, 'rad'] };
  document.addEventListener('DOMContentLoaded', function () {
    makeMaps(); makeSection();
    L.bindInputs(DMAP, drawDisplay); L.bindInputs(CMAP_, drawCond);
    document.querySelectorAll('#view button').forEach(function (b) { b.addEventListener('click', function () { C.view = b.getAttribute('data-v'); drawCond(); }); });
    window.addEventListener('resize', function () { drawDisplay(); drawCond(); });
    drawDisplay(); drawCond();
    L.exercises({
      1: function () { Object.assign(D, { attr: 'coh', cmap: 'gray', range: 'full', clip: 2, cvd: 'none', sev: 1 }); L.syncInputs(DMAP); drawDisplay(); return 'lab1'; },
      2: function () { Object.assign(D, { attr: 'env', cmap: 'rainbow', range: 'clip', clip: 2, cvd: 'deutan', sev: 1 }); L.syncInputs(DMAP); drawDisplay(); return 'lab1'; },
      3: function () { Object.assign(D, { attr: 'env', cmap: 'lajolla', range: 'full', clip: 2, cvd: 'none', sev: 1 }); L.syncInputs(DMAP); drawDisplay(); return 'lab1'; },
      4: function () { Object.assign(C, { slo: 0.6, shi: 0.8, rad: 3, view: 'out' }); L.syncInputs(CMAP_); drawCond(); return 'lab2'; }
    });
  });
  window.CH2 = { D: D, C: C, drawDisplay: drawDisplay, drawCond: drawCond, ATTR: function () { return ATTR; }, SEC: function () { return SEC; } };
})();
