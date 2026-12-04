/* Chapter 8 lab: building a gray level co-occurrence matrix (Figure 1) on a synthetic section,
   and the redundancy among texture attributes (Figure 5). */
(function () {
  'use strict';
  var L = window.Lab, $ = function (id) { return document.getElementById(id); };
  var NX = 150, NT = 100;
  var S = { ws: 6, gl: 5, dirs: { E: true, N: false, NE: false, NW: false }, px: 20, py: 40 };
  var SEC = null;

  function makeSection() {
    var r = L.rng(37), refl = [], i, x, k;
    for (i = 0; i < 400; i++) refl.push((r() - 0.5) * (r() < 0.3 ? 1 : 0.35));
    var raw = new Float64Array(NX * NT), wl = []; for (k = -10; k <= 10; k++) wl.push(L.ricker(30, k * 0.002));
    var chaos = new Float64Array(NX * 400); for (i = 0; i < chaos.length; i++) chaos[i] = (r() - 0.5) * (r() < 0.3 ? 1 : 0.35);
    for (x = 0; x < NX; x++) for (i = 0; i < NT; i++) {
      var v = 0;
      for (k = -10; k <= 10; k++) {
        var tt = i + k, ref;
        if (x < 50) ref = refl[100 + tt];                                   // flat and continuous
        else if (x < 100) ref = refl[Math.round(100 + tt + 0.9 * (x - 50))];  // a steep flank, about 0.9 samples per trace
        else ref = 0.5 * chaos[x * 400 + 100 + tt] + 0.5 * chaos[Math.min(NX - 1, x + 1) * 400 + 100 + tt];   // chaotic
        v += wl[k + 10] * ref;
      }
      raw[i * NX + x] = v;
    }
    SEC = raw;
  }
  // quantize a window (rms-scaled) to gl levels; returns an array of rows
  function windowLevels(px, py, n, gl) {
    var vals = [], rows = [];
    for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) { var xx = Math.min(NX - 1, px + x), yy = Math.min(NT - 1, py + y); vals.push(SEC[yy * NX + xx]); }
    var rms = Math.sqrt(vals.reduce(function (a, v) { return a + v * v; }, 0) / vals.length) || 1, c = 2;
    for (y = 0; y < n; y++) { var row = []; for (x = 0; x < n; x++) { var u = (vals[y * n + x] / rms + c) / (2 * c); row.push(Math.max(0, Math.min(gl - 1, Math.floor(u * gl)))); } rows.push(row); }
    return rows;
  }
  var OFF = { E: [1, 0], N: [0, -1], NE: [1, -1], NW: [-1, -1] };
  function glcm(rows, gl, dirs) {
    var n = rows.length, M = [], pairs = 0, i, j;
    for (i = 0; i < gl; i++) M.push(new Float64Array(gl));
    Object.keys(OFF).forEach(function (d) {
      if (!dirs[d]) return; var o = OFF[d];
      for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
        var x2 = x + o[0], y2 = y + o[1]; if (x2 < 0 || y2 < 0 || x2 >= n || y2 >= n) continue;
        var a = rows[y][x], b = rows[y2][x2]; M[a][b]++; M[b][a]++; pairs++;
      }
    });
    var tot = 2 * pairs, occ = 0, at = { contrast: 0, dissimilarity: 0, homogeneity: 0, energy: 0, entropy: 0, mean: 0, variance: 0 };
    for (i = 0; i < gl; i++) for (j = 0; j < gl; j++) {
      if (M[i][j]) occ++; var p = tot ? M[i][j] / tot : 0;
      at.contrast += (i - j) * (i - j) * p; at.dissimilarity += Math.abs(i - j) * p; at.homogeneity += p / (1 + (i - j) * (i - j));
      at.energy += p * p; if (p > 0) at.entropy -= p * Math.log(p); at.mean += i * p;
    }
    for (i = 0; i < gl; i++) for (j = 0; j < gl; j++) { var q = tot ? M[i][j] / tot : 0; at.variance += (i - at.mean) * (i - at.mean) * q; }
    return { M: M, pairs: pairs, tot: tot, occ: occ, at: at };
  }

  function draw() {
    var g = L.fit($('sec'), 260), ctx = g.ctx, box = { x: 46, y: 8, w: g.w - 56, h: 220 };
    var sd = Math.sqrt(SEC.reduce(function (a, v) { return a + v * v; }, 0) / SEC.length);
    L.field(ctx, box, SEC, NX, NT, function (v) { return L.balance(v / (2.5 * sd)); }, true);
    L.frame(ctx, box, [0, NX], [0, NT * 2], { xticks: [], yticks: L.ticks(0, NT * 2, 5), xlabel: 'flat and continuous · steep flank · chaotic', ylabel: 'Two-way time (ms)' });
    var sx = box.w / NX, sy = box.h / NT;
    ctx.strokeStyle = '#16191C'; ctx.lineWidth = 2; ctx.strokeRect(box.x + S.px * sx, box.y + S.py * sy, S.ws * sx, S.ws * sy);
    var rows = windowLevels(S.px, S.py, S.ws, S.gl), res = glcm(rows, S.gl, S.dirs);
    // gray-level grid
    var gg = L.fit($('grid'), 240), gc = gg.ctx, cell = Math.min((gg.w - 20) / S.ws, 196 / S.ws), ox = (gg.w - cell * S.ws) / 2;
    rows.forEach(function (row, y) { row.forEach(function (v, x) {
      var c = L.CMAPS.gray.f(S.gl > 1 ? v / (S.gl - 1) : 0.5); gc.fillStyle = L.rgb(c); gc.fillRect(ox + x * cell, 8 + y * cell, cell, cell);
      if (cell > 16) { gc.fillStyle = v / (S.gl - 1) > 0.5 ? '#16191C' : '#fff'; gc.font = L.MONO; gc.textAlign = 'center'; gc.textBaseline = 'middle'; gc.fillText(v, ox + (x + .5) * cell, 8 + (y + .5) * cell); }
    }); });
    gc.font = L.FONT; gc.fillStyle = L.SLATE; gc.textAlign = 'center'; gc.textBaseline = 'alphabetic'; gc.fillText('gray levels in the window', gg.w / 2, 8 + S.ws * cell + 18);
    // matrix
    var mg = L.fit($('mat'), 240), mc = mg.ctx, mcell = Math.min((mg.w - 40) / S.gl, 196 / S.gl), mox = (mg.w - mcell * S.gl) / 2 + 10;
    var mmax = 0; res.M.forEach(function (r) { r.forEach(function (v) { mmax = Math.max(mmax, v); }); });
    for (var i = 0; i < S.gl; i++) for (var j = 0; j < S.gl; j++) {
      var v = res.M[i][j]; mc.fillStyle = v ? L.rgb(L.CMAPS.lajolla.f(0.15 + 0.85 * v / mmax)) : '#F3F5F7'; mc.fillRect(mox + j * mcell, 8 + i * mcell, mcell - (mcell > 6 ? 1 : 0), mcell - (mcell > 6 ? 1 : 0));
      if (mcell > 18 && v) { mc.fillStyle = v / mmax > 0.5 ? '#16191C' : '#fff'; mc.font = L.MONO; mc.textAlign = 'center'; mc.textBaseline = 'middle'; mc.fillText(v, mox + (j + .5) * mcell, 8 + (i + .5) * mcell); }
    }
    mc.font = L.FONT; mc.fillStyle = L.SLATE; mc.textAlign = 'center'; mc.textBaseline = 'alphabetic'; mc.fillText('co-occurrence counts, row i and column j', mg.w / 2, 8 + S.gl * mcell + 18);
    L.setText('rPairs', res.pairs); L.setText('rTot', res.tot);
    L.setText('rOcc', res.occ + ' of ' + S.gl * S.gl + ' (' + (100 * res.occ / (S.gl * S.gl)).toFixed(0) + '%)');
    L.setText('rC', res.at.contrast.toFixed(2) + ' · ' + res.at.dissimilarity.toFixed(2)); L.setText('rH', res.at.homogeneity.toFixed(3));
    L.setText('rE', res.at.energy.toFixed(3) + ' · ' + res.at.entropy.toFixed(2));
    L.setText('wsV', S.ws + ' × ' + S.ws); L.setText('glV', S.gl);
    document.querySelectorAll('#dirs button').forEach(function (b) { b.setAttribute('aria-pressed', S.dirs[b.getAttribute('data-d')] ? 'true' : 'false'); });
    draw.box = box; return res;
  }

  function drawCorr() {
    var names = ['contrast', 'dissimilarity', 'homogeneity', 'energy', 'entropy', 'mean', 'variance'], series = names.map(function () { return []; });
    var all = { E: true, N: true, NE: true, NW: true };
    for (var y = 0; y < NT - 7; y += 3) for (var x = 0; x < NX - 7; x += 3) {
      var a = glcm(windowLevels(x, y, 7, 8), 8, all).at; names.forEach(function (n, i) { series[i].push(a[n]); });
    }
    var corr = names.map(function (_, i) { return names.map(function (_, j) {
      var A = series[i], B = series[j], n = A.length, ma = A.reduce(function (s, v) { return s + v; }, 0) / n, mb = B.reduce(function (s, v) { return s + v; }, 0) / n, sab = 0, saa = 0, sbb = 0;
      for (var k = 0; k < n; k++) { sab += (A[k] - ma) * (B[k] - mb); saa += (A[k] - ma) * (A[k] - ma); sbb += (B[k] - mb) * (B[k] - mb); }
      return sab / Math.sqrt(saa * sbb);
    }); });
    var g = L.fit($('corr'), 380), ctx = g.ctx, lab = 96, cell = Math.min((g.w - lab - 10) / 7, 40), ox = lab, oy = 6;
    corr.forEach(function (row, i) { row.forEach(function (v, j) {
      ctx.fillStyle = L.rgb(L.balance(v)); ctx.fillRect(ox + j * cell, oy + i * cell, cell - 1, cell - 1);
      ctx.fillStyle = Math.abs(v) > 0.6 ? '#fff' : '#16191C'; ctx.font = L.MONO; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(v.toFixed(2), ox + (j + .5) * cell, oy + (i + .5) * cell);
    }); });
    ctx.font = L.FONT; ctx.fillStyle = L.INK; ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
    names.forEach(function (n, i) { ctx.fillText(n, ox - 6, oy + (i + .5) * cell); });
    ctx.save(); ctx.textAlign = 'left';
    names.forEach(function (n, j) { ctx.save(); ctx.translate(ox + (j + .5) * cell, oy + 7 * cell + 6); ctx.rotate(Math.PI / 4); ctx.fillText(n, 0, 0); ctx.restore(); });
    ctx.restore();
    return { names: names, corr: corr };
  }

  var MAP = { ws: [S, 'ws'], gl: [S, 'gl'] };
  document.addEventListener('DOMContentLoaded', function () {
    makeSection();
    L.bindInputs(MAP, draw);
    document.querySelectorAll('#dirs button').forEach(function (b) { b.addEventListener('click', function () {
      var d = b.getAttribute('data-d'); S.dirs[d] = !S.dirs[d]; if (!Object.keys(S.dirs).some(function (k) { return S.dirs[k]; })) S.dirs[d] = true; draw(); }); });
    $('sec').addEventListener('pointerdown', function (ev) {
      var r = $('sec').getBoundingClientRect(), b = draw.box, x = (ev.clientX - r.left - b.x) / b.w * NX, y = (ev.clientY - r.top - b.y) / b.h * NT;
      if (x < 0 || y < 0 || x > NX || y > NT) return; S.px = Math.max(0, Math.min(NX - S.ws, Math.round(x - S.ws / 2))); S.py = Math.max(0, Math.min(NT - S.ws, Math.round(y - S.ws / 2))); draw();
    });
    window.addEventListener('resize', function () { draw(); drawCorr(); });
    draw(); drawCorr();
    L.exercises({
      1: function () { Object.assign(S, { ws: 6, gl: 5, px: 20, py: 40 }); S.dirs = { E: true, N: false, NE: false, NW: false }; L.syncInputs(MAP); draw(); return 'lab1'; },
      2: function () { Object.assign(S, { ws: 5, gl: 49, px: 20, py: 40 }); S.dirs = { E: true, N: true, NE: true, NW: true }; L.syncInputs(MAP); draw(); return 'lab1'; },
      3: function () { Object.assign(S, { ws: 7, gl: 8, px: 72, py: 40 }); S.dirs = { E: false, N: true, NE: false, NW: false }; L.syncInputs(MAP); draw(); return 'lab1'; },
      4: function () { return 'lab2'; }
    });
  });
  window.CH8 = { S: S, draw: draw, drawCorr: drawCorr, glcm: glcm, windowLevels: windowLevels };
})();
