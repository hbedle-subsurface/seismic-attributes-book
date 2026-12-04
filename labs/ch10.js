/* Chapter 10 lab: RGB and CMY blending of three attributes (Figure 1) and a k-means
   classification of the same three, with and without scaling. */
(function () {
  'use strict';
  var L = window.Lab, $ = function (id) { return document.getElementById(id); };
  var NX = 170, NY = 120;
  var S = { cr: 'sweet', cg: 'homog', cb: 'disc', mode: 'rgb', gr: 1, gg: 1, gb: 1, k: 4, std: true, cx: -1, cy: -1 };
  var ATT = {}, NAMES = { sweet: 'Sweetness', homog: 'GLCM homogeneity', disc: 'Discontinuity (1 − coherence)', env: 'Envelope', contrast: 'GLCM contrast' };

  function make() {
    var r = L.rng(51), n = NX * NY, sw = new Float64Array(n), ho = new Float64Array(n), di = new Float64Array(n), en = new Float64Array(n), co = new Float64Array(n);
    for (var y = 0; y < NY; y++) for (var x = 0; x < NX; x++) {
      var k = y * NX + x, c = 40 + 18 * Math.sin(x / 22) + 0.15 * x, dc = Math.abs(y - c);
      var inCh = dc < 7, margin = Math.abs(dc - 7) < 1.5;
      var mtd = Math.pow((x - 125) / 32, 2) + Math.pow((y - 88) / 22, 2) < 1;
      var f1 = Math.abs((x - 20) - 0.6 * (y - 0)) < 1.2, f2 = Math.abs((x - 95) + 0.9 * (y - 120)) < 1.2 && y > 30;
      var base = 0.25 + 0.05 * Math.sin(x / 9) * Math.cos(y / 7);
      sw[k] = (inCh ? 2.1 - 0.012 * dc * dc : mtd ? 0.9 : base * 2) + 0.12 * L.gauss(r);          // sweetness, in its own units
      en[k] = sw[k] * (0.8 + 0.05 * Math.sin(x / 15)) + 0.06 * L.gauss(r);                          // envelope, tracks sweetness
      ho[k] = (mtd ? 0.32 : inCh ? 0.62 : 0.82) + 0.05 * L.gauss(r);
      co[k] = 4 * (1 - ho[k]) + 0.2 * L.gauss(r);                                                   // contrast, the mirror of homogeneity
      di[k] = Math.min(1, Math.max(0, (f1 || f2 ? 0.85 : margin ? 0.55 : mtd ? 0.45 : 0.08) + 0.05 * L.gauss(r)));
    }
    ATT = { sweet: sw, homog: ho, disc: di, env: en, contrast: co };
    Object.keys(ATT).forEach(function (a) { var d = ATT[a]; ATT[a + '_q'] = [L.quantile(d, 0.02), L.quantile(d, 0.98)]; });
  }
  function scaled(a, g) { var d = ATT[a], q = ATT[a + '_q'], out = new Float64Array(d.length); for (var i = 0; i < d.length; i++) out[i] = Math.max(0, Math.min(1, (d[i] - q[0]) / (q[1] - q[0]) * g)); return out; }
  function corr(a, b) { var n = a.length, ma = 0, mb = 0, i; for (i = 0; i < n; i++) { ma += a[i]; mb += b[i]; } ma /= n; mb /= n; var s = 0, sa = 0, sb = 0; for (i = 0; i < n; i++) { s += (a[i] - ma) * (b[i] - mb); sa += (a[i] - ma) * (a[i] - ma); sb += (b[i] - mb) * (b[i] - mb); } return s / Math.sqrt(sa * sb); }

  function drawBlend() {
    var ch = [scaled(S.cr, S.gr), scaled(S.cg, S.gg), scaled(S.cb, S.gb)];
    var g = L.fit($('blend'), 300), ctx = g.ctx, w = Math.min(g.w - 12, 296 * NX / NY), box = { x: 6, y: 2, w: w, h: 296 };
    L.field(ctx, box, ch[0], NX, NY, function (_, k) {
      var v = [ch[0][k], ch[1][k], ch[2][k]];
      return S.mode === 'rgb' ? v.map(function (q) { return 255 * q; }) : v.map(function (q) { return 255 * (1 - q); });
    }, false);
    ctx.strokeStyle = 'rgba(22,25,28,0.35)'; ctx.strokeRect(box.x + .5, box.y + .5, box.w - 1, box.h - 1);
    if (S.cx >= 0) {
      var kk = S.cy * NX + S.cx; ctx.strokeStyle = S.mode === 'rgb' ? '#fff' : '#16191C'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(box.x + (S.cx + .5) * box.w / NX, box.y + (S.cy + .5) * box.h / NY, 6, 0, 7); ctx.stroke();
      L.setText('rAt', ch.map(function (c) { return c[kk].toFixed(2); }).join(' · '));
    }
    var n = ch[0].length, sat = ch.map(function (c) { var s = 0; for (var i = 0; i < n; i++) if (c[i] >= 0.999) s++; return (100 * s / n).toFixed(0) + '%'; });
    var sec = 0; for (var i = 0; i < n; i++) { var hi = 0, lo = 0; for (var j = 0; j < 3; j++) { if (ch[j][i] > 0.6) hi++; else if (ch[j][i] < 0.4) lo++; } if (hi === 2 && lo === 1) sec++; }
    L.setText('rSat', sat.join(' · ')); L.setText('rSec', (100 * sec / n).toFixed(0) + '%');
    L.setText('rCor', [[S.cr, S.cg], [S.cr, S.cb], [S.cg, S.cb]].map(function (p) { return L.fmt(corr(ATT[p[0]], ATT[p[1]]), 2); }).join(' · '));
    ['gr', 'gg', 'gb'].forEach(function (id) { L.setText(id + 'V', S[id].toFixed(1)); });
    drawBlend.box = box;
    return { sat: sat, sec: sec / n };
  }

  var CL = ['#1B5E8C', '#E8814A', '#2E8B62', '#C8102E', '#7B3FA0', '#F2B705', '#5C6670', '#76BFCC'];
  function kmeans() {
    var names = [S.cr, S.cg, S.cb], X = names.map(function (a) { return ATT[a]; }), n = X[0].length, k = S.k, r = L.rng(7);
    var mu = X.map(function (d) { var m = 0; for (var i = 0; i < n; i++) m += d[i]; return m / n; });
    var sd = X.map(function (d, j) { var s = 0; for (var i = 0; i < n; i++) s += (d[i] - mu[j]) * (d[i] - mu[j]); return Math.sqrt(s / n); });
    var Z = X.map(function (d, j) { var o = new Float64Array(n); for (var i = 0; i < n; i++) o[i] = S.std ? (d[i] - mu[j]) / sd[j] : d[i]; return o; });
    var cent = [], i, j, c;
    var first = Math.floor(r() * n); cent.push([Z[0][first], Z[1][first], Z[2][first]]);
    while (cent.length < k) {                         // k-means++ seeding
      var dist = new Float64Array(n), tot = 0;
      for (i = 0; i < n; i += 1) { var m = Infinity; cent.forEach(function (cc) { var d = 0; for (var q = 0; q < 3; q++) d += Math.pow(Z[q][i] - cc[q], 2); m = Math.min(m, d); }); dist[i] = m; tot += m; }
      var t = r() * tot; for (i = 0; i < n; i++) { t -= dist[i]; if (t <= 0) break; } i = Math.min(i, n - 1); cent.push([Z[0][i], Z[1][i], Z[2][i]]);
    }
    var lab = new Int32Array(n);
    for (var it = 0; it < 30; it++) {
      for (i = 0; i < n; i++) { var best = 0, bd = Infinity; for (c = 0; c < k; c++) { var d2 = 0; for (j = 0; j < 3; j++) d2 += Math.pow(Z[j][i] - cent[c][j], 2); if (d2 < bd) { bd = d2; best = c; } } lab[i] = best; }
      var sum = cent.map(function () { return [0, 0, 0, 0]; });
      for (i = 0; i < n; i++) { for (j = 0; j < 3; j++) sum[lab[i]][j] += Z[j][i]; sum[lab[i]][3]++; }
      cent = sum.map(function (s, q) { return s[3] ? [s[0] / s[3], s[1] / s[3], s[2] / s[3]] : cent[q]; });
    }
    var means = cent.map(function () { return [0, 0, 0, 0]; });
    for (i = 0; i < n; i++) { for (j = 0; j < 3; j++) means[lab[i]][j] += X[j][i]; means[lab[i]][3]++; }
    var g = L.fit($('cls'), 300), ctx = g.ctx, w = Math.min(g.w - 12, 296 * NX / NY), box = { x: 6, y: 2, w: w, h: 296 };
    L.field(ctx, box, lab, NX, NY, function (v) { var h = CL[v]; return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }, false);
    var html = '<table style="border-collapse:collapse;width:100%"><tr><th style="text-align:left;padding:4px 6px">Class</th><th style="text-align:right;padding:4px 6px">Share</th>' +
      names.map(function (a) { return '<th style="text-align:right;padding:4px 6px">' + NAMES[a] + '</th>'; }).join('') + '</tr>';
    means.forEach(function (m, q) {
      if (!m[3]) return;
      html += '<tr style="border-top:1px solid rgba(22,25,28,.12)"><td style="padding:4px 6px"><span style="display:inline-block;width:12px;height:12px;border-radius:3px;background:' + CL[q] + ';vertical-align:middle;margin-right:6px"></span>' + (q + 1) + '</td>' +
        '<td style="text-align:right;padding:4px 6px;font-family:var(--mono)">' + (100 * m[3] / n).toFixed(0) + '%</td>' +
        [0, 1, 2].map(function (j2) { return '<td style="text-align:right;padding:4px 6px;font-family:var(--mono)">' + (m[j2] / m[3]).toFixed(2) + '</td>'; }).join('') + '</tr>';
    });
    $('ctab').innerHTML = html + '</table>';
    L.setText('kV', S.k);
    return { lab: lab, means: means };
  }

  var MAP = { cr: [S, 'cr', String], cg: [S, 'cg', String], cb: [S, 'cb', String], mode: [S, 'mode', String], gr: [S, 'gr'], gg: [S, 'gg'], gb: [S, 'gb'], k: [S, 'k'], std: [S, 'std'] };
  document.addEventListener('DOMContentLoaded', function () {
    make();
    ['cr', 'cg', 'cb'].forEach(function (id) { $(id).innerHTML = Object.keys(NAMES).map(function (a) { return '<option value="' + a + '">' + NAMES[a] + '</option>'; }).join(''); });
    L.syncInputs(MAP);
    L.bindInputs(MAP, function (id) { if (id !== 'k' && id !== 'std') drawBlend(); if (['cr', 'cg', 'cb', 'k', 'std'].indexOf(id) >= 0) kmeans(); });
    $('blend').addEventListener('pointerdown', function (ev) {
      var rr = $('blend').getBoundingClientRect(), b = drawBlend.box, x = ev.clientX - rr.left - b.x, y = ev.clientY - rr.top - b.y;
      if (x < 0 || y < 0 || x > b.w || y > b.h) return; S.cx = Math.min(NX - 1, Math.floor(x / b.w * NX)); S.cy = Math.min(NY - 1, Math.floor(y / b.h * NY)); drawBlend();
    });
    window.addEventListener('resize', function () { drawBlend(); kmeans(); });
    drawBlend(); kmeans();
    var reset = function (o) { Object.assign(S, { cr: 'sweet', cg: 'homog', cb: 'disc', mode: 'rgb', gr: 1, gg: 1, gb: 1, k: 4, std: true }, o); L.syncInputs(MAP); drawBlend(); kmeans(); };
    L.exercises({
      1: function () { reset({}); return 'lab1'; },
      2: function () { reset({}); return 'lab1'; },
      4: function () { reset({}); return 'lab1'; }
    });
  });
  window.CH10 = { S: S, drawBlend: drawBlend, kmeans: kmeans, ATT: function () { return ATT; } };
})();
