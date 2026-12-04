/* Chapter 3 lab: instantaneous attributes on a synthetic line with a sand wedge, the rotating
   arrow (Figures 1 and 2), sweetness (Figure 8) and the amplitude volume transform. */
(function () {
  'use strict';
  var L = window.Lab, $ = function (id) { return document.getElementById(id); };
  var NX = 120, NT = 320, DT = 0.001, TOP = 160, TMAX = 60;      // ms; the wedge thins from 60 ms to 0
  var S = { att: 'amp', f: 25, mk: 60, tc: 160, win: 10, step: 2 };
  var R = {};

  function thick(x) { return TMAX * (1 - x / (NX - 1)); }
  function build() {
    var r = L.rng(3), refl = [];
    for (var t = 24; t < NT - 10; t += 16 + Math.floor(r() * 22)) if (t < 112 || t > 250) refl.push([t, (r() < 0.5 ? -1 : 1) * (0.06 + 0.1 * r())]);
    var amp = [], env = [], ph = [], fr = [], cos = [], sweet = [], avt = [], rms = [];
    var hw = 11, rw = S.win;
    for (var x = 0; x < NX; x++) {
      var tr = new Array(NT).fill(0), th = thick(x);
      for (var i = 0; i < NT; i++) {
        var tt = i, v = 0;
        refl.forEach(function (p) { v += p[1] * L.ricker(S.f, (tt - p[0]) * DT); });
        v += -0.12 * L.ricker(S.f, (tt - TOP) * DT) + 0.12 * L.ricker(S.f, (tt - TOP - th) * DT);
        tr[i] = v;
      }
      var h = L.hilbert(tr), e = [], p = [], f = [];
      for (i = 0; i < NT; i++) { e.push(Math.hypot(tr[i], h[i])); p.push(Math.atan2(h[i], tr[i])); }
      for (i = 0; i < NT; i++) {
        var i0 = Math.max(0, i - 1), i1 = Math.min(NT - 1, i + 1);
        var dx = (tr[i1] - tr[i0]) / ((i1 - i0) * DT), dh = (h[i1] - h[i0]) / ((i1 - i0) * DT);
        f.push((tr[i] * dh - h[i] * dx) / (2 * Math.PI * (tr[i] * tr[i] + h[i] * h[i] + 1e-12)));
      }
      var sw = [];
      for (i = 0; i < NT; i++) {           // envelope-weighted average frequency over 22 ms, then sweetness
        var a = 0, b = 0; for (var k = -hw; k <= hw; k++) { var j = i + k; if (j < 0 || j >= NT) continue; a += e[j] * f[j]; b += e[j]; }
        var favg = Math.max(1, a / (b || 1)); sw.push(e[i] / Math.sqrt(favg));
      }
      var rm = [];
      for (i = 0; i < NT; i++) { var s2 = 0, n = 0; for (k = -rw; k <= rw; k++) { j = i + k; if (j < 0 || j >= NT) continue; s2 += tr[j] * tr[j]; n++; } rm.push(Math.sqrt(s2 / n)); }
      var av = L.hilbert(rm);
      amp.push(tr); env.push(e); ph.push(p); fr.push(f); cos.push(p.map(Math.cos)); sweet.push(sw); rms.push(rm); avt.push(av.map(function (v) { return -v; }));
    }
    R = { amp: amp, env: env, phase: ph, freq: fr, cos: cos, sweet: sweet, rms: rms, avt: avt, h: amp.map(function (t) { return L.hilbert(t); }) };
    // peak envelope of the wedge reflection along the line
    R.tune = []; for (x = 0; x < NX; x++) { var m = 0; for (i = TOP - 30; i < TOP + thick(x) + 30; i++) m = Math.max(m, R.env[x][i]); R.tune.push(m); }
  }

  var M = { l: 54, r: 14, t: 10, b: 40 };
  function xAt(px, w) { return Math.round(Math.max(0, Math.min(1, (px - M.l) / (w - M.l - M.r))) * (NX - 1)); }

  function drawSection() {
    var g = L.fit($('sect'), 300), ctx = g.ctx, box = { x: M.l, y: M.t, w: g.w - M.l - M.r, h: g.h - M.t - M.b };
    var data = R[S.att], flat = new Float64Array(NX * NT), col;
    for (var x = 0; x < NX; x++) for (var i = 0; i < NT; i++) flat[i * NX + x] = data[x][i];
    var sc = { amp: 0.25, env: 0.3, sweet: 0.3 / Math.sqrt(S.f), avt: 0.12 }[S.att];
    if (S.att === 'amp' || S.att === 'avt') col = function (v) { return L.balance(v / sc); };
    else if (S.att === 'env' || S.att === 'sweet') col = function (v) { return L.CMAPS.lajolla.f(v / sc); };
    else if (S.att === 'phase') col = function (v) { return L.CMAPS.romaO.f((v + Math.PI) / (2 * Math.PI)); };
    else if (S.att === 'cos') col = function (v) { return L.CMAPS.gray.f((v + 1) / 2); };
    else col = function (v) { return L.CMAPS.viridis.f(v / 60); };
    L.field(ctx, box, flat, NX, NT, col, true);
    var F = L.frame(ctx, box, [0, NX - 1], [0, NT], { xticks: [], yticks: L.ticks(0, NT, 7), xlabel: 'Trace  ← thick wedge · thin wedge →', ylabel: 'Two-way time (ms)' });
    var x0 = F.X(S.mk); ctx.strokeStyle = '#2E8B62'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x0, box.y); ctx.lineTo(x0, box.y + box.h); ctx.stroke();
    var keys = { amp: 'Balance, peaks red', env: 'Lajolla, high values light', phase: 'RomaO, −180° to +180°', cos: 'gray, −1 to +1', freq: 'Viridis, 0 to 60 Hz; values outside saturate', sweet: 'Lajolla, high values light', avt: 'Balance' };
    L.setText('secKey', 'Color bar: ' + keys[S.att]);
  }
  function drawTune() {
    var g = L.fit($('tune'), 160), ctx = g.ctx, box = { x: M.l, y: M.t, w: g.w - M.l - M.r, h: g.h - M.t - M.b };
    var ymax = Math.max.apply(null, R.tune) * 1.15;
    var F = L.frame(ctx, box, [TMAX, 0], [ymax, 0], { xticks: L.ticks(0, TMAX, 6), yticks: L.ticks(0, ymax, 4), grid: true, yfmt: function (v) { return v.toFixed(2); }, xlabel: 'Wedge thickness, two-way time (ms)', ylabel: 'Peak envelope' });
    L.line(ctx, F, R.tune.map(function (_, x) { return thick(x); }), R.tune, '#16191C', 1.8);
    var per = 1000 / S.f; if (per <= TMAX) L.line(ctx, F, [per, per], [0, ymax], '#1B5E8C', 1, [4, 4]);
    var best = 0; R.tune.forEach(function (v, x) { if (v > R.tune[best]) best = x; });
    ctx.fillStyle = '#2E8B62'; ctx.beginPath(); ctx.arc(F.X(thick(best)), F.Y(R.tune[best]), 4.5, 0, 7); ctx.fill();
    var xm = F.X(thick(S.mk)); ctx.strokeStyle = '#2E8B62'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(xm, box.y); ctx.lineTo(xm, box.y + box.h); ctx.stroke();
    ctx.font = L.FONT; ctx.fillStyle = '#1B5E8C'; ctx.textAlign = 'left'; if (per <= TMAX) ctx.fillText('one period', F.X(per) + 4, box.y + 12);
    L.setText('rTh', thick(S.mk).toFixed(1) + ' ms'); L.setText('rEnv', R.tune[S.mk].toFixed(3));
    L.setText('rTune', thick(best).toFixed(1) + ' ms (' + (thick(best) / per).toFixed(2) + ' of a period)');
    L.setText('rPer', per.toFixed(0) + ' ms'); L.setText('mkV', 'wedge ' + thick(S.mk).toFixed(0) + ' ms');
  }
  function drawTrace() {
    var g = L.fit($('trc'), 300), ctx = g.ctx, box = { x: 46, y: 10, w: g.w - 56, h: 190 };
    var tr = R.amp[S.mk], h = R.h[S.mk], e = R.env[S.mk], f = R.freq[S.mk];
    var t0 = 30, t1 = 300, ts = []; for (var i = t0; i <= t1; i++) ts.push(i);
    var ym = 0.3;
    var F = L.frame(ctx, box, [t0, t1], [ym, -ym], {});
    L.line(ctx, F, ts, ts.map(function (i) { return e[i]; }), '#E8814A', 1.4); L.line(ctx, F, ts, ts.map(function (i) { return -e[i]; }), '#E8814A', 1.4);
    L.line(ctx, F, ts, ts.map(function (i) { return h[i]; }), '#5C6670', 1.2, [3, 3]);
    L.line(ctx, F, ts, ts.map(function (i) { return tr[i]; }), '#16191C', 1.8);
    // instantaneous frequency on its own scale, drawn underneath
    var fb = { x: box.x, y: box.y + box.h + 8, w: box.w, h: 46 };
    var Ff = L.frame(ctx, fb, [t0, t1], [150, -50], { xticks: L.ticks(t0, t1, 6), yticks: [0, 100], xlabel: 'Two-way time (ms)' });
    L.clip(ctx, fb); L.line(ctx, Ff, [t0, t1], [0, 0], 'rgba(22,25,28,0.25)', 1);
    L.line(ctx, Ff, ts, ts.map(function (i) { return f[i]; }), '#1B5E8C', 1.4); ctx.restore();
    ctx.font = L.MONO; ctx.fillStyle = '#1B5E8C'; ctx.textAlign = 'left'; ctx.fillText('inst. frequency (Hz), clipped at −50 and 150', fb.x + 4, fb.y + 10);
    var xc = F.X(S.tc); ctx.strokeStyle = '#2E8B62'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(xc, box.y); ctx.lineTo(xc, fb.y + fb.h); ctx.stroke();
    ctx.font = L.FONT; ctx.textAlign = 'left';
    [['trace', '#16191C'], ['Hilbert transform', '#5C6670'], ['± envelope', '#E8814A']].forEach(function (k, j) { ctx.fillStyle = k[1]; ctx.fillText(k[0], box.x + 8 + j * 120, box.y + 14); });
    // the arrow
    var ga = L.fit($('arrow'), 260), ac = ga.ctx, cx = ga.w / 2, cy = 120, rad = Math.min(ga.w / 2 - 20, 105), sc = rad / ym;
    ac.strokeStyle = 'rgba(22,25,28,0.25)'; ac.beginPath(); ac.moveTo(cx - rad, cy); ac.lineTo(cx + rad, cy); ac.moveTo(cx, cy - rad); ac.lineTo(cx, cy + rad); ac.stroke();
    ac.strokeStyle = 'rgba(232,129,74,0.5)'; ac.beginPath();
    for (i = S.tc - 20; i <= S.tc; i++) { var px = cx + tr[i] * sc, py = cy - h[i] * sc; if (i === S.tc - 20) ac.moveTo(px, py); else ac.lineTo(px, py); } ac.stroke();
    var X = cx + tr[S.tc] * sc, Y = cy - h[S.tc] * sc;
    ac.strokeStyle = '#2E8B62'; ac.lineWidth = 2.5; ac.beginPath(); ac.moveTo(cx, cy); ac.lineTo(X, Y); ac.stroke();
    ac.fillStyle = '#2E8B62'; ac.beginPath(); ac.arc(X, Y, 4, 0, 7); ac.fill();
    ac.font = L.MONO; ac.fillStyle = L.SLATE; ac.textAlign = 'center'; ac.fillText('trace →', cx + rad - 20, cy + 14); ac.fillText('↑ Hilbert', cx + 30, cy - rad + 10);
    ac.fillText('last 20 ms shown as a trail', cx, ga.h - 8);
    L.setText('rT', S.tc + ' ms'); L.setText('rA', e[S.tc].toFixed(3));
    L.setText('rP', L.fmt(R.phase[S.mk][S.tc] * 180 / Math.PI, 0) + '°'); L.setText('rF', L.fmt(f[S.tc], 1) + ' Hz');
  }

  // sweetness pair
  function drawSweet() {
    var n = 400, tr = new Array(n).fill(0), fA = 15, fB = 48;
    for (var i = 0; i < n; i++) { tr[i] = L.ricker(fA, (i - 120) * DT) + L.ricker(fB, (i - 280) * DT); }
    var h = L.hilbert(tr), e = tr.map(function (v, i) { return Math.hypot(v, h[i]); });
    // scale B so the two envelopes peak at the same value
    var eA = Math.max.apply(null, e.slice(60, 200)), eB = Math.max.apply(null, e.slice(220, 340));
    for (i = 0; i < n; i++) tr[i] = L.ricker(fA, (i - 120) * DT) / eA + L.ricker(fB, (i - 280) * DT) / eB;
    h = L.hilbert(tr); e = tr.map(function (v, i) { return Math.hypot(v, h[i]); });
    var f = []; for (i = 0; i < n; i++) { var i0 = Math.max(0, i - 1), i1 = Math.min(n - 1, i + 1); var dx = (tr[i1] - tr[i0]) / ((i1 - i0) * DT), dh = (h[i1] - h[i0]) / ((i1 - i0) * DT); f.push((tr[i] * dh - h[i] * dx) / (2 * Math.PI * (tr[i] * tr[i] + h[i] * h[i] + 1e-12))); }
    var fav = [], sw = [];
    for (i = 0; i < n; i++) { var a = 0, b = 0; for (var k = -11; k <= 11; k++) { var j = i + k; if (j < 0 || j >= n) continue; a += e[j] * f[j]; b += e[j]; } fav.push(a / b); sw.push(e[i] / Math.sqrt(Math.max(1, a / b))); }
    var peak = function (arr, a0, a1) { var m = 0, im = a0; for (var q = a0; q < a1; q++) if (arr[q] > m) { m = arr[q]; im = q; } return [m, im]; };
    var sA = peak(sw, 60, 200), sB = peak(sw, 220, 340);
    var g = L.fit($('sw'), 220), ctx = g.ctx, box = { x: 46, y: 10, w: g.w - 56, h: 170 };
    var ts = []; for (i = 40; i < 360; i++) ts.push(i);
    var F = L.frame(ctx, box, [40, 360], [1.2, -1.2], { xticks: L.ticks(40, 360, 8), xlabel: 'Time (ms)' });
    L.line(ctx, F, ts, ts.map(function (i) { return tr[i]; }), '#16191C', 1.4);
    L.line(ctx, F, ts, ts.map(function (i) { return e[i]; }), '#E8814A', 1.6);
    var swScale = 1 / sA[0];
    L.line(ctx, F, ts, ts.map(function (i) { return sw[i] * swScale; }), '#2E8B62', 2);
    ctx.font = L.FONT; ctx.textAlign = 'left';
    [['trace', '#16191C'], ['envelope', '#E8814A'], ['sweetness, scaled to A', '#2E8B62']].forEach(function (kk, j) { ctx.fillStyle = kk[1]; ctx.fillText(kk[0], box.x + 8 + j * 90, box.y + box.h - 8); });
    ctx.fillStyle = '#16191C'; ctx.font = '600 12px "IBM Plex Sans", sans-serif'; ctx.fillText('A, 15 Hz', F.X(108), box.y + 14); ctx.fillText('B, 48 Hz', F.X(268), box.y + 14);
    L.setText('rFab', fav[sA[1]].toFixed(1) + ' and ' + fav[sB[1]].toFixed(1) + ' Hz');
    L.setText('rSab', sA[0].toFixed(3) + ' and ' + sB[0].toFixed(3));
    L.setText('rRatio', (sA[0] / sB[0]).toFixed(2) + ' (√(48/15) = 1.79)');
  }

  function drawAvt() {
    var g = L.fit($('avt'), 200), ctx = g.ctx, box = { x: 46, y: 10, w: g.w - 56, h: 150 };
    var rm = R.rms[S.mk], av = R.avt[S.mk], tr = R.amp[S.mk], ts = []; for (var i = 0; i < NT; i++) ts.push(i);
    var ym = 0.28;
    var F = L.frame(ctx, box, [0, NT], [ym, -ym], { xticks: L.ticks(0, NT, 8), xlabel: 'Two-way time (ms)' });
    L.line(ctx, F, [0, NT], [0, 0], 'rgba(22,25,28,0.3)', 1);
    L.line(ctx, F, ts, tr, 'rgba(22,25,28,0.35)', 1);
    L.line(ctx, F, ts, rm, S.step === 1 ? '#E8814A' : 'rgba(232,129,74,0.45)', 2);
    if (S.step === 2) L.line(ctx, F, ts, av, '#1B5E8C', 2);
    ctx.font = L.FONT; ctx.textAlign = 'left';
    [['trace', 'rgba(22,25,28,0.6)'], ['running RMS', '#E8814A'], ['AVT', '#1B5E8C']].forEach(function (kk, j) { if (j === 2 && S.step !== 2) return; ctx.fillStyle = kk[1]; ctx.fillText(kk[0], box.x + 8 + j * 100, box.y + 14); });
    var below = function (arr2) { var c = 0, n = 0; arr2.forEach(function (t) { t.forEach(function (v) { if (v < 0) c++; n++; }); }); return c / n; };
    var mean = 0, n = 0; R.avt.forEach(function (t) { t.forEach(function (v) { mean += v; n++; }); });
    L.setText('rRms0', (100 * below(R.rms)).toFixed(0) + '% of the line');
    L.setText('rAvt0', (100 * below(R.avt)).toFixed(0) + '% of the line');
    L.setText('rAvtM', (mean / n).toFixed(4));
    L.setText('winV', '±' + S.win + ' ms');
    document.querySelectorAll('#step button').forEach(function (b) { b.setAttribute('aria-pressed', +b.getAttribute('data-s') === S.step ? 'true' : 'false'); });
  }


  // ---- relative acoustic impedance (Figure 11), built on the Seismic Inversion module code ----
  var RS = { src: 'model', f: 30, lo: 6 };
  var RN = 300, RDT = 0.001;
  // model: background rising from 6000 to 7500, a thin hard bed and a thick soft bed
  var THIN = [70, 76], THICK = [140, 220];
  function modelZ() {
    var z = new Float64Array(RN);
    for (var i = 0; i < RN; i++) {
      var v = 6000 + 1500 * i / (RN - 1);
      if (i >= THIN[0] && i < THIN[1]) v += 1500;
      if (i >= THICK[0] && i < THICK[1]) v -= 1000;
      z[i] = v;
    }
    return z;
  }
  // zero-phase band-pass in the frequency domain, as in the inversion modules
  function bandpass(x, dt, f1, f2, f3, f4) {
    var n = x.length, re = new Float64Array(n), im = new Float64Array(n), out = new Float64Array(n), k, i, a;
    for (k = 0; k <= n / 2; k++) {
      var sr = 0, si = 0;
      for (i = 0; i < n; i++) { a = -2 * Math.PI * k * i / n; sr += x[i] * Math.cos(a); si += x[i] * Math.sin(a); }
      var f = k / (n * dt), g;
      if (f <= f1 || f >= f4) g = 0; else if (f < f2) g = 0.5 - 0.5 * Math.cos(Math.PI * (f - f1) / (f2 - f1));
      else if (f <= f3) g = 1; else g = 0.5 + 0.5 * Math.cos(Math.PI * (f - f3) / (f4 - f3));
      re[k] = sr * g; im[k] = si * g; if (k > 0 && k < n - k) { re[n - k] = sr * g; im[n - k] = -si * g; }
    }
    for (i = 0; i < n; i++) { var s = 0; for (k = 0; k < n; k++) { a = 2 * Math.PI * k * i / n; s += re[k] * Math.cos(a) - im[k] * Math.sin(a); } out[i] = s / n; }
    return out;
  }
  function mean(x, a, b) { var s = 0; a = a || 0; b = b || x.length; for (var i = a; i < b; i++) s += x[i]; return s / (b - a); }
  function rms(x) { var s = 0; for (var i = 0; i < x.length; i++) s += x[i] * x[i]; return Math.sqrt(s / x.length); }
  function corr(a, b, k0) { var n = a.length, k1 = n - k0, ma = mean(a, k0, k1), mb = mean(b, k0, k1), sa = 0, sb = 0, sab = 0;
    for (var i = k0; i < k1; i++) { var da = a[i] - ma, db = b[i] - mb; sa += da * da; sb += db * db; sab += da * db; } return sab / Math.sqrt(sa * sb); }
  function raiCompute() {
    var z = RS.src === 'model' ? modelZ() : Float64Array.from(window.MAUI4.ai);
    var n = z.length, r = new Float64Array(n), i;
    for (i = 1; i < n; i++) r[i] = (z[i] - z[i - 1]) / (z[i] + z[i - 1]);
    // pad with mirrored ends so convolution and the transform don't wrap the top onto the base
    var P = 80, w = [], hw = Math.round(1.5 / RS.f / RDT);
    for (i = -hw; i <= hw; i++) w.push(L.ricker(RS.f, i * RDT));
    var tr = new Float64Array(n);
    for (i = 0; i < n; i++) { var s = 0; for (var k = -hw; k <= hw; k++) { var j = i - k; if (j >= 0 && j < n) s += r[j] * w[k + hw]; } tr[i] = s; }
    var ext = new Float64Array(n + 2 * P), acc = 0;
    var sum = new Float64Array(n); for (i = 0; i < n; i++) { acc += tr[i]; sum[i] = acc; }
    for (i = 0; i < n + 2 * P; i++) { var q = i - P; q = q < 0 ? -q : (q >= n ? 2 * n - 2 - q : q); ext[i] = sum[q]; }
    var f1 = RS.lo / 2, f2 = RS.lo, f3 = 2 * RS.f, f4 = 2.67 * RS.f;
    var rai = bandpass(ext, RDT, f1, f2, f3, f4).slice(P, P + n);
    var zext = new Float64Array(n + 2 * P); for (i = 0; i < n + 2 * P; i++) { q = i - P; q = q < 0 ? -q : (q >= n ? 2 * n - 2 - q : q); zext[i] = z[q]; }
    var zband = bandpass(zext, RDT, f1, f2, f3, f4).slice(P, P + n);
    // scale the relative impedance onto the true profile's band, as a well tie would
    var sc = 0, ss = 0; for (i = 0; i < n; i++) { sc += rai[i] * zband[i]; ss += rai[i] * rai[i]; } sc /= ss;
    rai = rai.map(function (v) { return v * sc; });
    var O = { z: z, r: r, tr: tr, rai: rai, zband: zband, n: n };
    if (RS.src === 'model') {
      var bg = function (t) { return 6000 + 1500 * t / (RN - 1); };
      // level of the relative curve: zero is the mean, so compare against a local reference outside each bed
      var thin = mean(rai, THIN[0], THIN[1]) - 0.5 * (mean(rai, THIN[0] - 24, THIN[0] - 12) + mean(rai, THIN[1] + 12, THIN[1] + 24));
      var mid = mean(rai, 170, 190), edge = mean(rai, THICK[0] + 4, THICK[0] + 14);
      var outside = 0.5 * (mean(rai, THICK[0] - 24, THICK[0] - 10) + mean(rai, THICK[1] + 10, THICK[1] + 24));
      O.thin = thin; O.thickMid = (outside - mid) / 1000; O.thickEdge = (outside - edge) / 1000;
      // trend: slope of a straight line through the relative curve, against the true 1500 over the profile
      var tm = (RN - 1) / 2, num = 0, den = 0, rm = mean(rai);
      for (i = 0; i < RN; i++) { num += (i - tm) * (rai[i] - rm); den += (i - tm) * (i - tm); }
      O.trend = num / den * (RN - 1) / 1500;
      O.zDisp = z.map(function (v) { return v - mean(z); });
    } else {
      // split the log at the lowest frequency kept: a running average leaves the slow part
      var half = Math.max(1, Math.round(1 / (2 * RS.lo * RDT))), slow = new Float64Array(n);
      for (i = 0; i < n; i++) { var s2 = 0, c = 0; for (k = Math.max(0, i - half); k <= Math.min(n - 1, i + half); k++) { s2 += z[k]; c++; } slow[i] = s2 / c; }
      var fast = z.map(function (v, i2) { return v - slow[i2]; });
      var ma = 0; for (i = 0; i < n; i++) ma += Math.abs(slow[i]); ma /= n;
      O.share = ma / (ma + rms(fast)); O.slow = slow; O.mean = mean(z); O.match = corr(rai, zband, 30);
      O.zDisp = z.map(function (v) { return v - O.mean; });
    }
    return O;
  }
  function drawRai() {
    var O = raiCompute(), n = O.n, g = L.fit($('rai'), 440), ctx = g.ctx;
    var top = 26, bot = 44, h = g.h - top - bot, gap = 14, left = 54, W = g.w - left - 10;
    var widths = [1, 0.7, 0.7, 1.3], tot = widths.reduce(function (a, b) { return a + b; }), x = left;
    var ts = []; for (var i = 0; i < n; i++) ts.push(i);
    var t0 = RS.src === 'model' ? 0 : window.MAUI4.t0, labels = ['(a) Impedance', '(b) Reflectivity', '(c) Trace, ' + RS.f + ' Hz', '(d) Relative impedance'];
    var zmin = Math.min.apply(null, O.z), zmax = Math.max.apply(null, O.z), pad = 0.05 * (zmax - zmin);
    var rm = Math.max.apply(null, O.r.map(Math.abs)) * 1.1, tm = Math.max.apply(null, O.tr.map(Math.abs)) * 1.1;
    var dm = Math.max(Math.max.apply(null, O.zDisp.map(Math.abs)), Math.max.apply(null, O.rai.map(Math.abs))) * 1.05;
    var ranges = [RS.src === 'model' ? [zmin - pad, zmax + pad] : [0, zmax + pad], [-rm, rm], [-tm, tm], [-dm, dm]];
    widths.forEach(function (wd, k) {
      var bw = (W - gap * 3) * wd / tot, box = { x: x, y: top, w: bw, h: h };
      var yt = k === 0 ? L.ticks(t0, t0 + n, 6).filter(function (v) { return v >= t0 && v <= t0 + n; }).map(function (v) { return v - t0; }) : [];
      var F = L.frame(ctx, box, ranges[k], [0, n], { yticks: yt, yfmt: function (v) { return String(Math.round(v + t0)); }, ylabel: k === 0 ? 'Two-way time (ms)' : '', xticks: [] });
      L.clip(ctx, box);
      if (k > 0) L.line(ctx, F, [0, 0], [0, n], 'rgba(22,25,28,0.25)', 1);
      if (k === 0) { L.line(ctx, F, Array.from(O.z), ts, '#16191C', RS.src === 'model' ? 1.4 : 1); if (O.slow) L.line(ctx, F, Array.from(O.slow), ts, '#2E8B62', 2.2); }
      if (k === 1) { ctx.strokeStyle = '#1B5E8C'; ctx.lineWidth = 1.2; ctx.beginPath(); for (i = 0; i < n; i++) if (O.r[i]) { ctx.moveTo(F.X(0), F.Y(i)); ctx.lineTo(F.X(O.r[i]), F.Y(i)); } ctx.stroke(); }
      if (k === 2) L.line(ctx, F, Array.from(O.tr), ts, '#16191C', 1.2);
      if (k === 3) { L.line(ctx, F, Array.from(O.zDisp), ts, 'rgba(92,102,112,0.6)', 1.4); L.line(ctx, F, Array.from(O.rai), ts, '#C0392B', 1.8); }
      ctx.restore();
      ctx.font = L.FONT; ctx.fillStyle = '#16191C'; ctx.textAlign = 'left'; ctx.fillText(g.w < 600 ? labels[k].slice(0, 3) : labels[k], box.x, top - 9);
      x += bw + gap;
    });
    ctx.font = L.MONO; ctx.fillStyle = L.SLATE; ctx.textAlign = 'center';
    ctx.fillText('higher impedance →', left + (W - gap * 3) / tot / 2, top + h + 16);
    var narrow = g.w < 600 ? '(a) impedance, (b) reflectivity, (c) trace, (d) relative impedance. ' : '';
    L.setText('raiKey', narrow + (RS.src === 'model' ? 'Gray in (d): the true profile with its mean removed. Red: relative impedance, scaled onto the true profile in the recorded band.' : 'Maui-4, ' + window.MAUI4.d0 + ' to ' + window.MAUI4.d1 + ' m. Green in (a): the part of the log below the lowest frequency kept, which no survey records. Gray in (d): the log with its mean removed. Red: relative impedance, scaled onto the log in the recorded band.'));
    $('raiModelOut').hidden = RS.src !== 'model'; $('raiWellOut').hidden = RS.src === 'model';
    if (RS.src === 'model') {
      L.setText('rThin', O.thin > 0 ? 'higher impedance' : 'lower impedance');
      L.setText('rThick', Math.round(100 * O.thickMid) + '% (' + Math.round(100 * O.thickEdge) + '% near its top)');
      L.setText('rTrend', Math.round(100 * O.trend) + '% of the true rise');
    } else {
      L.setText('rMean', Math.round(O.mean) + ' (m/s)(g/cc)');
      L.setText('rMatch', O.match.toFixed(2));
      L.setText('rShare', Math.round(100 * O.share) + '%');
    }
    L.setText('raiFV', RS.f + ' Hz'); L.setText('raiLoV', RS.lo + ' Hz');
    document.querySelectorAll('#raiSrc button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-s') === RS.src ? 'true' : 'false'); });
    window.CH3RAI = O;
  }

  function all(rebuild) { if (rebuild) build(); drawSection(); drawTune(); drawTrace(); drawSweet(); drawAvt(); drawRai(); L.setText('fV', S.f + ' Hz'); }
  var MAP = { att: [S, 'att', String], f: [S, 'f'], mk: [S, 'mk'], win: [S, 'win'], raiF: [RS, 'f'], raiLo: [RS, 'lo'] };
  document.addEventListener('DOMContentLoaded', function () {
    L.bindInputs(MAP, function (id) { if (id === 'raiF' || id === 'raiLo') { drawRai(); return; } all(id === 'f' || id === 'win'); });
    document.querySelectorAll('#raiSrc button').forEach(function (b) { b.addEventListener('click', function () { RS.src = b.getAttribute('data-s'); drawRai(); }); });
    ['sect', 'tune'].forEach(function (id) {
      var cv = $(id), down = false;
      function set(ev) { var r = cv.getBoundingClientRect(), u = xAt(ev.clientX - r.left, r.width); S.mk = id === 'tune' ? NX - 1 - u : u; S.mk = Math.max(0, Math.min(NX - 1, S.mk)); $('mk').value = S.mk; drawSection(); drawTune(); drawTrace(); drawAvt(); }
      cv.addEventListener('pointerdown', function (ev) { down = true; cv.setPointerCapture(ev.pointerId); set(ev); });
      cv.addEventListener('pointermove', function (ev) { if (down) set(ev); }); cv.addEventListener('pointerup', function () { down = false; });
    });
    $('trc').addEventListener('pointerdown', function (ev) { var r = $('trc').getBoundingClientRect(), u = (ev.clientX - r.left - 46) / (r.width - 56); S.tc = Math.round(30 + Math.max(0, Math.min(1, u)) * 270); drawTrace(); });
    document.querySelectorAll('#step button').forEach(function (b) { b.addEventListener('click', function () { S.step = +b.getAttribute('data-s'); drawAvt(); }); });
    window.addEventListener('resize', function () { all(false); });
    all(true);
    L.exercises({
      1: function () { Object.assign(S, { att: 'env', f: 25, mk: 60 }); L.syncInputs(MAP); all(true); return 'lab1'; },
      2: function () { Object.assign(S, { att: 'freq', f: 25, mk: 30 }); L.syncInputs(MAP); all(true);
        // put the time cursor on the biggest frequency spike, where the envelope is close to zero
        var f = R.freq[S.mk], best = 40; for (var i = 40; i < 300; i++) if (Math.abs(f[i] - S.f) > Math.abs(f[best] - S.f)) best = i; S.tc = best; drawTrace(); return 'lab2'; },
      3: function () { return 'lab3'; },
      4: function () { Object.assign(S, { win: 10, step: 2 }); L.syncInputs(MAP); all(true); return 'lab4'; },
      5: function () { Object.assign(RS, { src: 'model', f: 30, lo: 6 }); L.syncInputs(MAP); drawRai(); return 'lab5'; }
    });
  });
  window.CH3 = { RS: RS, drawRai: function () { drawRai(); }, S: S, all: all, R: function () { return R; } };
})();
