/* Chapter 6 lab: energy ratio, semblance and Sobel similarity on one window (Figure 2), the
   vertical window, and filtering ahead of coherence on a noisy faulted section. */
(function () {
  'use strict';
  var L = window.Lab, $ = function (id) { return document.getElementById(id); };
  var A = { ca: 0, cp: 0, cs: 0, cn: 0 }, Wn = { wf: 30 }, B = { filt: 'none', view: 'coh' };
  var J = 9, H = 20;                                   // traces, half-height in ms (1 ms samples)

  function windowTraces() {
    var r = L.rng(17), tr = [];
    for (var j = 0; j < J; j++) {
      var u = j / (J - 1), amp = 1 - A.ca * u, ph = A.cp * u * Math.PI / 180, sh = j >= (J - 1) / 2 + 0.5 ? A.cs : 0, t = [];
      for (var i = -H; i <= H; i++) {
        var tt = (i - sh) / 1000, w = L.ricker(30, tt);
        // phase rotation of the Ricker wavelet using its analytic pair
        var wq = quad(tt);
        t.push(amp * (Math.cos(ph) * w - Math.sin(ph) * wq) + A.cn * 0.5 * L.gauss(r));
      }
      tr.push(t);
    }
    return tr;
  }
  var QT = null;
  function quad(t) {                                  // Hilbert transform of the 30 Hz Ricker, tabulated once
    if (!QT) { var n = 1024, x = []; for (var i = 0; i < n; i++) x.push(L.ricker(30, (i - n / 2) / 1000)); QT = L.hilbert(x); }
    var k = Math.round(t * 1000) + 512; return k >= 0 && k < 1024 ? QT[k] : 0;
  }
  function measures(tr) {
    var n = tr[0].length, num = 0, den = 0, i, j;
    for (i = 0; i < n; i++) { var s = 0, q = 0; for (j = 0; j < J; j++) { s += tr[j][i]; q += tr[j][i] * tr[j][i]; } num += s * s; den += J * q; }
    var semb = num / den;
    // energy ratio: largest eigenvalue of the trace covariance over its trace
    var C = []; for (j = 0; j < J; j++) { C.push([]); for (var k = 0; k < J; k++) { var c = 0; for (i = 0; i < n; i++) c += tr[j][i] * tr[k][i]; C[j].push(c); } }
    var v = new Array(J).fill(1), lam = 0;
    for (var it = 0; it < 200; it++) { var w = []; for (j = 0; j < J; j++) { var s2 = 0; for (k = 0; k < J; k++) s2 += C[j][k] * v[k]; w.push(s2); } var nn = Math.hypot.apply(null, w); v = w.map(function (x) { return x / nn; }); lam = nn; }
    var trc = 0; for (j = 0; j < J; j++) trc += C[j][j];
    var er = lam / trc;
    // Sobel filter similarity: share of the gradient energy that is vertical
    var gx = 0, gt = 0;
    for (j = 1; j < J - 1; j++) for (i = 1; i < n - 1; i++) {
      var sx = (tr[j + 1][i - 1] + 2 * tr[j + 1][i] + tr[j + 1][i + 1]) - (tr[j - 1][i - 1] + 2 * tr[j - 1][i] + tr[j - 1][i + 1]);
      var st = (tr[j - 1][i + 1] + 2 * tr[j][i + 1] + tr[j + 1][i + 1]) - (tr[j - 1][i - 1] + 2 * tr[j][i - 1] + tr[j + 1][i - 1]);
      gx += sx * sx; gt += st * st;
    }
    var sob = 1 - gx / (gx + gt);
    return { er: er, se: semb, so: sob };
  }
  function drawA() {
    var tr = windowTraces(), m = measures(tr);
    var g = L.fit($('win'), 230), ctx = g.ctx, box = { x: 40, y: 10, w: g.w - 50, h: 190 };
    var F = L.frame(ctx, box, [-0.5, J - 0.5], [-H, H], { xticks: [], yticks: [-20, -10, 0, 10, 20], yfmt: function (v) { return String(v + 20); }, xlabel: 'Nine traces in the window', ylabel: 'Time (ms)', ylabelOffset: 30 });
    for (var j = 0; j < J; j++) {
      var xs = [], ys = []; tr[j].forEach(function (v, i) { xs.push(j + v * 0.45); ys.push(i - H); });
      ctx.save(); L.clip(ctx, box);
      ctx.fillStyle = 'rgba(200,16,46,0.5)'; ctx.beginPath(); ctx.moveTo(F.X(j), F.Y(-H));
      tr[j].forEach(function (v, i) { ctx.lineTo(F.X(j + Math.max(0, v) * 0.45), F.Y(i - H)); }); ctx.lineTo(F.X(j), F.Y(H)); ctx.fill(); ctx.restore(); ctx.restore();
      L.line(ctx, F, xs, ys, '#16191C', 1.2);
    }
    var gb = L.fit($('bars'), 230), bc = gb.ctx, bb = { x: 40, y: 10, w: gb.w - 50, h: 190 };
    var FB = L.frame(bc, bb, [0, 3], [1.05, 0], { xticks: [], yticks: [0, 0.25, 0.5, 0.75, 1], grid: true, yfmt: function (v) { return v.toFixed(2); } });
    [['Energy ratio', m.er, '#1B5E8C'], ['Semblance', m.se, '#2E8B62'], ['Sobel', m.so, '#E8814A']].forEach(function (b, i) {
      bc.fillStyle = b[2]; bc.fillRect(FB.X(i + 0.2), FB.Y(b[1]), FB.X(0.6) - FB.X(0), FB.Y(0) - FB.Y(b[1]));
      bc.fillStyle = L.INK; bc.font = L.FONT; bc.textAlign = 'center'; bc.fillText(b[0], FB.X(i + 0.5), bb.y + bb.h + 14);
      bc.font = L.MONO; bc.fillText(b[1].toFixed(3), FB.X(i + 0.5), FB.Y(b[1]) - 6);
    });
    L.setText('rEr', m.er.toFixed(3)); L.setText('rSe', m.se.toFixed(3)); L.setText('rSo', m.so.toFixed(3));
    L.setText('caV', Math.round(A.ca * 100) + '%'); L.setText('cpV', A.cp + '°'); L.setText('csV', A.cs + ' ms'); L.setText('cnV', Math.round(A.cn * 100) + '%');
    return m;
  }
  function drawW() {
    var per = 1000 / Wn.wf;
    L.setText('rPer', per.toFixed(1) + ' ms'); L.setText('rHw', '±' + (per / 4).toFixed(1) + ' to ±' + (per / 2).toFixed(1) + ' ms');
    L.setText('rWw', (per / 2).toFixed(1) + ' to ' + per.toFixed(1) + ' ms');
  }

  // ---------------------------------------------------------------- filtering ahead of coherence
  var NX = 150, NT = 180, DT = 2, XF = 88, THROW = 7, SEC = null;
  function shift(x) { return 0.16 * x + 6 * Math.sin(x / 40) + (x > XF ? THROW : 0); }
  function dipAt(x) { return 0.16 + 6 / 40 * Math.cos(x / 40); }
  function at(d, x, t) { if (x < 0 || x >= NX) return NaN; var i = Math.floor(t), u = t - i; if (i < 0 || i >= NT - 1) return NaN; return d[i * NX + x] * (1 - u) + d[(i + 1) * NX + x] * u; }
  function makeSection() {
    var r = L.rng(5), spikes = [];
    for (var t = 20; t < NT + 40; t += 3 + Math.floor(r() * 5)) spikes.push([t, (r() - 0.5) * 2 * (r() < 0.25 ? 1 : 0.45)]);
    var clean = new Float64Array(NX * NT), noisy = new Float64Array(NX * NT), raw = new Float64Array(NX * NT), i, x, k;
    for (x = 0; x < NX; x++) { var s0 = shift(x) - 20; for (i = 0; i < NT; i++) { var v = 0; for (k = 0; k < spikes.length; k++) { var dt = (i - (spikes[k][0] + s0)) * DT / 1000; if (Math.abs(dt) < 0.06) v += spikes[k][1] * L.ricker(30, dt); } clean[i * NX + x] = v; } }
    var sd = Math.sqrt(clean.reduce(function (a, v) { return a + v * v; }, 0) / clean.length);
    for (i = 0; i < raw.length; i++) raw[i] = L.gauss(r);
    var wl = []; for (k = -12; k <= 12; k++) wl.push(L.ricker(30, k * DT / 1000));
    for (x = 0; x < NX; x++) for (i = 0; i < NT; i++) { var n = 0; for (k = -12; k <= 12; k++) { var ii = i + k; if (ii >= 0 && ii < NT) n += wl[k + 12] * raw[ii * NX + x]; } noisy[i * NX + x] = n; }
    var nsd = Math.sqrt(noisy.reduce(function (a, v) { return a + v * v; }, 0) / noisy.length);
    for (i = 0; i < noisy.length; i++) noisy[i] = clean[i] + noisy[i] / nsd * 0.5 * sd;
    SEC = { noisy: noisy, sd: sd, out: {} };
  }
  function filterSec(kind) {
    if (SEC.out[kind]) return SEC.out[kind];
    var d = SEC.noisy, out = new Float64Array(NX * NT), R = 3;
    for (var x = 0; x < NX; x++) for (var i = 0; i < NT; i++) {
      if (kind === 'none') { out[i * NX + x] = d[i * NX + x]; continue; }
      var vals = []; for (var k = -R; k <= R; k++) vals.push(at(d, x + k, i + dipAt(x) * k));
      if (kind === 'mean') { var s = 0, n = 0; vals.forEach(function (v) { if (!isNaN(v)) { s += v; n++; } }); out[i * NX + x] = s / n; continue; }
      var best = Infinity, bm = d[i * NX + x];
      for (var st = 0; st <= R; st++) {           // windows of R+1 traces that all contain the center
        var w = vals.slice(st, st + R + 1).filter(function (v) { return !isNaN(v); }); if (w.length < R + 1) continue;
        var m = w.reduce(function (a, v) { return a + v; }, 0) / w.length, va = w.reduce(function (a, v) { return a + (v - m) * (v - m); }, 0);
        if (va < best) { best = va; bm = m; }
      }
      out[i * NX + x] = bm;
    }
    var coh = new Float64Array(NX * NT);
    for (x = 0; x < NX; x++) for (i = 0; i < NT; i++) {
      var num = 0, den = 0;
      for (var wv = -5; wv <= 5; wv++) { var sum = 0, sq = 0, c = 0; for (var j = -1; j <= 1; j++) { var v = at(out, x + j, i + wv + dipAt(x) * j); if (isNaN(v)) continue; sum += v; sq += v * v; c++; } if (c === 3) { num += sum * sum; den += 3 * sq; } }
      coh[i * NX + x] = den > 0 ? num / den : 1;
    }
    SEC.out[kind] = { amp: out, coh: coh }; return SEC.out[kind];
  }
  function drawB() {
    var res = filterSec(B.filt), d = B.view === 'coh' ? res.coh : res.amp;
    var g = L.fit($('fsec'), 270), ctx = g.ctx, box = { x: 46, y: 8, w: g.w - 56, h: 230 };
    L.field(ctx, box, d, NX, NT, B.view === 'coh' ? function (v) { return L.CMAPS.oslo.f((v - 0.3) / 0.7); } : function (v) { return L.balance(v / (2.4 * SEC.sd)); }, true);
    L.frame(ctx, box, [0, NX * 12.5 / 1000], [0, NT * DT], { xticks: L.ticks(0, NX * 12.5 / 1000, 6), yticks: L.ticks(0, NT * DT, 6), xlabel: 'Distance (km)', ylabel: 'Two-way time (ms)' });
    var bg = [], fa = [], widths = [];
    for (var i = 20; i < NT - 20; i++) {
      for (var x = 10; x < NX - 10; x++) if (Math.abs(x - XF) > 8) bg.push(res.coh[i * NX + x]);
      fa.push(Math.min(res.coh[i * NX + XF], res.coh[i * NX + XF + 1]));
    }
    var bgm = L.quantile(bg, 0.5), fam = L.quantile(fa, 0.5), thr = (bgm + fam) / 2;
    for (i = 20; i < NT - 20; i++) { var w = 0; for (x = XF - 8; x <= XF + 8; x++) if (res.coh[i * NX + x] < thr) w++; widths.push(w); }
    L.setText('rBg', bgm.toFixed(2) + ' (median)'); L.setText('rFa', fam.toFixed(2) + ' (median)');
    L.setText('rWd', (L.quantile(widths, 0.5) * 12.5).toFixed(0) + ' m (median)');
    document.querySelectorAll('#filt button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-f') === B.filt ? 'true' : 'false'); });
    document.querySelectorAll('#sv button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-v') === B.view ? 'true' : 'false'); });
    return { bg: bgm, fa: fam, w: L.quantile(widths, 0.5) * 12.5 };
  }

  var MA = { ca: [A, 'ca'], cp: [A, 'cp'], cs: [A, 'cs'], cn: [A, 'cn'] }, MW = { wf: [Wn, 'wf'] };
  document.addEventListener('DOMContentLoaded', function () {
    makeSection();
    L.bindInputs(MA, drawA); L.bindInputs(MW, drawW);
    document.querySelectorAll('#filt button').forEach(function (b) { b.addEventListener('click', function () { B.filt = b.getAttribute('data-f'); drawB(); }); });
    document.querySelectorAll('#sv button').forEach(function (b) { b.addEventListener('click', function () { B.view = b.getAttribute('data-v'); drawB(); }); });
    window.addEventListener('resize', function () { drawA(); drawB(); });
    drawA(); drawW(); drawB();
    L.exercises({
      1: function () { Object.assign(A, { ca: 0.55, cp: 0, cs: 0, cn: 0 }); L.syncInputs(MA); drawA(); return 'lab1'; },
      2: function () { Wn.wf = 30; L.syncInputs(MW); drawW(); return 'lab2'; },
      3: function () { Object.assign(B, { filt: 'none', view: 'coh' }); drawB(); return 'lab3'; }
    });
  });
  window.CH6 = { A: A, B: B, drawA: drawA, drawB: drawB };
})();
