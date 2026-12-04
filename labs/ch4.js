/* Chapter 4 lab: the spectrum of a thin bed (Figure 1, Math Box 4.1), spectral components,
   balancing and RGB blending on a modeled channel (Figures 3, 5 and 8), and the shadow test
   for attenuation (Figure 11). */
(function () {
  'use strict';
  var L = window.Lab, $ = function (id) { return document.getElementById(id); };
  var S = { T: 16.7, f0: 30, fr: 20, fg: 30, fb: 40, show: 'blend', bal: false, Q: 15, tg: 80, cx: -1, cy: -1 };
  function W(f, f0) { var u = f * f / (f0 * f0); return u * Math.exp(1 - u); }      // Ricker amplitude spectrum, peak 1
  function Rb(f, T) { return 2 * 0.1 * Math.abs(Math.sin(Math.PI * f * T)); }        // r = 0.1, T in s

  // ------------------------------------------------------------ thin-bed spectrum
  function drawSpec() {
    var T = S.T / 1000, g = L.fit($('spec'), 230), ctx = g.ctx, box = { x: 50, y: 10, w: g.w - 62, h: 180 };
    var fs = [], rb = [], w = [], rec = [];
    for (var f = 0; f <= 150; f += 0.5) { fs.push(f); rb.push(Rb(f, T) / 0.2); w.push(W(f, S.f0)); rec.push(W(f, S.f0) * Rb(f, T) / 0.2); }
    var F = L.frame(ctx, box, [0, 150], [1.05, 0], { xticks: L.ticks(0, 150, 10), yticks: [0, 0.5, 1], grid: true, yfmt: function (v) { return v.toFixed(1); }, xlabel: 'Frequency (Hz)', ylabel: 'Relative amplitude' });
    L.clip(ctx, box);
    for (var k = 1; k / T <= 150; k++) L.line(ctx, F, [k / T, k / T], [0, 1.05], 'rgba(200,16,46,0.35)', 1, [2, 3]);
    L.line(ctx, F, fs, rb, '#5C6670', 1.4, [5, 4]); L.line(ctx, F, fs, w, '#E8814A', 1.6); L.line(ctx, F, fs, rec, '#16191C', 2.2);
    ctx.restore();
    var pk = 0; rec.forEach(function (v, i) { if (v > rec[pk]) pk = i; });
    L.setText('rN', (1 / T).toFixed(0) + ' Hz'); L.setText('rP', (1 / (2 * T)).toFixed(0) + ' Hz'); L.setText('rPr', fs[pk].toFixed(1) + ' Hz');
    L.setText('rH', (3000 * T / 2).toFixed(1) + ' m'); L.setText('TV', S.T.toFixed(1) + ' ms'); L.setText('f0V', S.f0 + ' Hz');
  }

  // ------------------------------------------------------------ channel map
  var NX = 220, NY = 140, TH = null;
  function makeChannel() {
    TH = new Float64Array(NX * NY);
    for (var y = 0; y < NY; y++) for (var x = 0; x < NX; x++) {
      var c = NY / 2 + 28 * Math.sin(x / 34) + 6 * Math.sin(x / 11), d = Math.abs(y - c), h = 0, wch = 13;
      if (d < wch) h = 37.5 * (1 - Math.pow(d / wch, 2)) * (0.6 + 0.4 * Math.min(1, x / 120));   // thins downstream to the left
      else if (d < wch + 6) h = 10;                                                               // levees
      var sx = x - 170, sy = y - (c + 32);                                                        // a thin splay on one bank
      if (sx * sx / 900 + sy * sy / 220 < 1 && d >= wch + 6) h = Math.max(h, 6 * (1 - (sx * sx / 900 + sy * sy / 220)) + 2);
      TH[y * NX + x] = h;
    }
  }
  function comp(f) {
    var out = new Float64Array(NX * NY), s = 0, n = 0;
    for (var k = 0; k < out.length; k++) { var h = TH[k]; out[k] = h > 0 ? W(f, 30) * Rb(f, 2 * h / 3000) : 0; if (h > 0) { s += out[k]; n++; } }
    return { d: out, avg: s / n };
  }
  function drawMap() {
    var c = [comp(S.fr), comp(S.fg), comp(S.fb)];
    var vals = c.map(function (ci) { return S.bal ? ci.d.map(function (v) { return v / ci.avg; }) : ci.d; });
    var g = L.fit($('map'), 300), ctx = g.ctx, w = Math.min(g.w - 12, 296 * NX / NY), box = { x: 6, y: 2, w: w, h: 296 };
    var color, key;
    if (S.show === 'blend') {
      var mx = vals.map(function (v) { return Math.max.apply(null, v) || 1; });
      color = function (_, k) { return [255 * vals[0][k] / mx[0], 255 * vals[1][k] / mx[1], 255 * vals[2][k] / mx[2]]; };
      key = 'Red ' + S.fr + ' Hz, green ' + S.fg + ' Hz, blue ' + S.fb + ' Hz, each scaled to its own maximum.';
    } else if (S.show === 'thick') {
      color = function (_, k) { return TH[k] > 0 ? L.CMAPS.viridis.f(TH[k] / 40) : [20, 20, 20]; };
      key = 'Thickness from 0 (dark) to 40 m (yellow); black is shale with no sand.';
    } else {
      var i = { r: 0, g: 1, b: 2 }[S.show], fq = [S.fr, S.fg, S.fb][i];
      var common = S.bal ? Math.max.apply(null, vals.map(function (v) { return Math.max.apply(null, v); })) : Math.max.apply(null, [8, 10, 15, 20, 25, 30, 40, 50, 60, 70, 80].map(function (f) { return Math.max.apply(null, comp(f).d); }));
      color = function (_, k) { return L.CMAPS.lajolla.f(vals[i][k] / common); };
      key = fq + ' Hz component, on one scale shared by every frequency' + (S.bal ? ' after balancing.' : ', so dim components look dim.');
    }
    L.field(ctx, box, TH, NX, NY, color, false);
    ctx.strokeStyle = 'rgba(22,25,28,0.35)'; ctx.strokeRect(box.x + .5, box.y + .5, box.w - 1, box.h - 1);
    if (S.cx >= 0) { var px = box.x + (S.cx + 0.5) * box.w / NX, py = box.y + (S.cy + 0.5) * box.h / NY; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(px, py, 6, 0, 7); ctx.stroke(); }
    L.setText('mapKey', key);
    L.setText('rAvg', c.map(function (ci, j) { return [S.fr, S.fg, S.fb][j] + ' Hz ' + (ci.avg / c[1].avg).toFixed(2); }).join(' · ') + ' (30 Hz = 1)');
    if (S.cx >= 0) {
      var kk = S.cy * NX + S.cx, mx2 = vals.map(function (v) { return Math.max.apply(null, v) || 1; });
      L.setText('rTh', TH[kk] > 0 ? TH[kk].toFixed(1) + ' m (' + (2 * TH[kk] / 3).toFixed(1) + ' ms)' : 'no sand');
      L.setText('rRGB', vals.map(function (v, j) { return (v[kk] / mx2[j]).toFixed(2); }).join(', '));
    }
    ['fr', 'fg', 'fb'].forEach(function (id) { L.setText(id + 'V', S[id] + ' Hz'); });
    map.box = box;
  }
  var map = {};

  // ------------------------------------------------------------ shadow test
  function drawShadow() {
    var g = L.fit($('shad'), 220), ctx = g.ctx, box = { x: 50, y: 10, w: g.w - 62, h: 170 };
    var fs = [], beside = [], under = [], tq = S.tg / 1000;
    for (var f = 0; f <= 90; f += 0.25) { fs.push(f); beside.push(W(f, 30)); under.push(W(f, 30) * Math.exp(-Math.PI * f * tq / S.Q)); }
    var F = L.frame(ctx, box, [0, 90], [1.05, 0], { xticks: L.ticks(0, 90, 9), yticks: [0, 0.5, 1], grid: true, yfmt: function (v) { return v.toFixed(1); }, xlabel: 'Frequency (Hz)', ylabel: 'Amplitude' });
    L.line(ctx, F, fs, beside, '#5C6670', 1.6, [5, 4]);
    L.line(ctx, F, fs, beside, '#1B5E8C', 1.2, [1, 5]); L.line(ctx, F, fs, beside.map(function (v) { return v * 0.995; }), '#2E8B62', 1.2, [1, 7]);
    L.line(ctx, F, fs, under, '#C8102E', 2.2);
    var pk = function (a) { var m = 0; a.forEach(function (v, i) { if (v > a[m]) m = i; }); return fs[m]; };
    var pb = pk(beside), pc = pk(under);
    L.setText('rPb', pb.toFixed(1) + ' Hz'); L.setText('rPab', pb.toFixed(1) + ' Hz, unchanged');
    L.setText('rPc', pc.toFixed(1) + ' Hz (' + L.fmt(pc - pb, 1) + ' Hz)');
    var r12 = Math.exp(-Math.PI * 12 * tq / S.Q), r45 = Math.exp(-Math.PI * 45 * tq / S.Q);
    L.setText('rLf', (100 * r12).toFixed(0) + '% and ' + (100 * r45).toFixed(0) + '%');
    L.setText('QV', S.Q); L.setText('tgV', S.tg + ' ms');
  }

  var MAP = { T: [S, 'T'], f0: [S, 'f0'], fr: [S, 'fr'], fg: [S, 'fg'], fb: [S, 'fb'], show: [S, 'show', String], bal: [S, 'bal'], Q: [S, 'Q'], tg: [S, 'tg'] };
  function all() { drawSpec(); drawMap(); drawShadow(); }
  document.addEventListener('DOMContentLoaded', function () {
    makeChannel();
    L.bindInputs(MAP, function (id) { if (id === 'T' || id === 'f0') drawSpec(); else if (id === 'Q' || id === 'tg') drawShadow(); else drawMap(); });
    $('map').addEventListener('pointerdown', function (ev) {
      var r = $('map').getBoundingClientRect(), b = map.box, x = ev.clientX - r.left - b.x, y = ev.clientY - r.top - b.y;
      if (x < 0 || y < 0 || x > b.w || y > b.h) return;
      S.cx = Math.min(NX - 1, Math.floor(x / b.w * NX)); S.cy = Math.min(NY - 1, Math.floor(y / b.h * NY)); drawMap();
    });
    window.addEventListener('resize', all);
    all();
    L.exercises({
      1: function () { Object.assign(S, { T: 16.7, f0: 30 }); L.syncInputs(MAP); drawSpec(); return 'lab1'; },
      2: function () { Object.assign(S, { fr: 20, fg: 30, fb: 60, show: 'b', bal: false }); L.syncInputs(MAP); drawMap(); return 'lab2'; },
      3: function () { Object.assign(S, { fr: 40, fg: 50, fb: 60, show: 'blend', bal: true }); L.syncInputs(MAP); drawMap(); return 'lab2'; },
      4: function () { Object.assign(S, { Q: 15, tg: 80 }); L.syncInputs(MAP); drawShadow(); return 'lab3'; }
    });
  });
  window.CH4 = { S: S, all: all, comp: function (f) { return comp(f); }, TH: function () { return TH; } };
})();
