/* Chapter 7 lab: curvature and aberrancy on a profile (Figures 1, 2 and 11), shape index and
   curvedness (Figure 5), and structural against amplitude curvature (Figure 8). */
(function () {
  'use strict';
  var L = window.Lab, $ = function (id) { return document.getElementById(id); };
  var P = { mode: 'anti', rd: 0 }, Q = { mod: false, sn: 0.002, cx: -1, cy: -1 }, V3 = { v: 'ks' };

  // ---------------------------------------------------------------- profile
  function profile() {
    var xs = [], h = [], dx = 5;                                       // m
    for (var x = -4000; x <= 4000; x += dx) {
      xs.push(x);
      if (P.mode === 'anti') h.push(204 * Math.exp(-x * x / (2 * 500 * 500)) + x * Math.tan(P.rd * Math.PI / 180));
      else h.push(120 * Math.exp(-Math.pow(x + 1600, 2) / (2 * 650 * 650)) + 1.25 * Math.tanh((x - 2000) / 60));
    }
    var n = xs.length, d1 = [], d2 = [], d3 = [], k1 = [], kp = [], i;
    for (i = 0; i < n; i++) { var a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1); d1.push((h[b] - h[a]) / ((b - a) * dx)); }
    for (i = 0; i < n; i++) { a = Math.max(0, i - 1); b = Math.min(n - 1, i + 1); d2.push((d1[b] - d1[a]) / ((b - a) * dx)); }
    for (i = 0; i < n; i++) { a = Math.max(0, i - 1); b = Math.min(n - 1, i + 1); d3.push((d2[b] - d2[a]) / ((b - a) * dx)); }
    for (i = 0; i < n; i++) { kp.push(-d2[i] * 1000); k1.push(-d2[i] / Math.pow(1 + d1[i] * d1[i], 1.5) * 1000); }
    return { xs: xs, h: h, dip: d1.map(function (v) { return Math.atan(v) * 180 / Math.PI; }), k1: k1, kp: kp, ab: d3.map(function (v) { return -v * 1e6; }) };
  }
  function drawProfile() {
    var p = profile(), g = L.fit($('prof'), 470), ctx = g.ctx, x0 = 56, w = g.w - 68, xk = p.xs.map(function (v) { return v / 1000; });
    var strips = [
      ['Structure (m)', [p.h], ['#16191C']],
      ['Dip (°)', [P.mode === 'anti' ? p.dip.map(function (v) { return v - P.rd; }) : p.dip], ['#16191C']],
      ['Curvature (/km)', P.mode === 'anti' ? [p.k1, p.kp] : [p.kp], P.mode === 'anti' ? ['#1B5E8C', '#E8814A'] : ['#1B5E8C']],
      ['Aberrancy (/km²)', [p.ab], ['#2E8B62']]
    ];
    var y = 8, sh = 86;
    strips.forEach(function (s, k) {
      var all = [].concat.apply([], s[1]), lo = Math.min.apply(null, all), hi = Math.max.apply(null, all), pad = (hi - lo) * 0.12 || 1;
      var box = { x: x0, y: y, w: w, h: sh };
      var F = L.frame(ctx, box, [-4, 4], [hi + pad, lo - pad], { xticks: k === 3 ? L.ticks(-4, 4, 8) : [], yticks: L.ticks(lo - pad, hi + pad, 3), grid: true,
        yfmt: function (v) { return Math.abs(v) >= 100 ? v.toFixed(0) : Math.abs(v) >= 1 ? v.toFixed(1) : v.toFixed(2); }, xlabel: k === 3 ? 'Distance (km)' : '', ylabel: s[0], ylabelOffset: 46 });
      s[1].forEach(function (arr, j) { L.line(ctx, F, xk, arr, s[2][j], 1.8); });
      if (k === 1 && P.mode === 'anti' && P.rd) { ctx.font = L.MONO; ctx.fillStyle = L.SLATE; ctx.textAlign = 'right'; ctx.fillText('regional dip removed', box.x + box.w - 6, box.y + 12); }
      if (k === 2 && P.mode === 'anti') { ctx.font = L.FONT; ctx.textAlign = 'right'; ctx.fillStyle = '#1B5E8C'; ctx.fillText('k₁', box.x + box.w - 40, box.y + 14); ctx.fillStyle = '#E8814A'; ctx.fillText('k pos', box.x + box.w - 6, box.y + 14); }
      y += sh + (k === 3 ? 0 : 22);
    });
    var c = p.xs.indexOf(0);
    if (P.mode === 'anti') {
      L.setText('rK1', p.k1[c].toFixed(3) + ' /km'); L.setText('rKp', p.kp[c].toFixed(3) + ' /km'); L.setText('rKr', (p.kp[c] / p.k1[c]).toFixed(2) + ' (1/cos³ of the dip = ' + (1 / Math.pow(Math.cos(P.rd * Math.PI / 180), 3)).toFixed(2) + ')');
    } else {
      var seg = function (arr, lo, hi) { var m = 0; p.xs.forEach(function (x, i) { if (x >= lo && x <= hi) m = Math.max(m, Math.abs(arr[i])); }); return m; };
      L.setText('rFd', seg(p.dip, -4000, 0).toFixed(1) + '° and ' + seg(p.dip, 1000, 4000).toFixed(1) + '°');
      L.setText('rFc', seg(p.kp, -4000, 0).toFixed(2) + ' and ' + seg(p.kp, 1000, 4000).toFixed(2) + ' /km');
      var fa = seg(p.ab, -4000, 0), fl = seg(p.ab, 1000, 4000);
      L.setText('rFa', fa.toFixed(2) + ' and ' + fl.toFixed(1) + ' /km² (' + (fl / fa).toFixed(0) + '×)');
    }
    $('roAnti').hidden = P.mode !== 'anti'; $('roFlex').hidden = P.mode === 'anti'; $('rd').disabled = P.mode !== 'anti';
    L.setText('rdV', P.rd + '°');
    return p;
  }

  // ---------------------------------------------------------------- surfaces and curvature
  var NX = 180, NY = 120, DX = 25;
  function smooth(a, nx, ny, r) {
    var out = new Float64Array(a.length);
    for (var y = 0; y < ny; y++) for (var x = 0; x < nx; x++) { var s = 0, n = 0; for (var j = -r; j <= r; j++) for (var i = -r; i <= r; i++) { var xx = x + i, yy = y + j; if (xx < 0 || yy < 0 || xx >= nx || yy >= ny) continue; s += a[yy * nx + xx]; n++; } out[y * nx + x] = s / n; }
    return out;
  }
  function principal(h, nx, ny) {                   // k1 >= k2, per km, positive for anticlines (h is elevation in m)
    var k1 = new Float64Array(nx * ny), k2 = new Float64Array(nx * ny);
    for (var y = 1; y < ny - 1; y++) for (var x = 1; x < nx - 1; x++) {
      var k = y * nx + x;
      var hxx = (h[k + 1] - 2 * h[k] + h[k - 1]) / (DX * DX), hyy = (h[k + nx] - 2 * h[k] + h[k - nx]) / (DX * DX),
          hxy = (h[k + nx + 1] - h[k + nx - 1] - h[k - nx + 1] + h[k - nx - 1]) / (4 * DX * DX);
      var a = -hxx, b = -hyy, c = -hxy, m = (a + b) / 2, d = Math.sqrt(Math.pow((a - b) / 2, 2) + c * c);
      k1[k] = (m + d) * 1000; k2[k] = (m - d) * 1000;
    }
    return { k1: k1, k2: k2 };
  }
  var SH = null;
  function makeShapes() {
    var h = new Float64Array(NX * NY), r = L.rng(29), noise = new Float64Array(NX * NY);
    var cells = [['dome', 1], ['ridge', 1], ['saddle', 1], ['bowl', -1], ['valley', -1], ['plane', 1]];
    for (var y = 0; y < NY; y++) for (var x = 0; x < NX; x++) {
      var ci = Math.floor(x / 60) + 3 * Math.floor(y / 60), cx = (x % 60) - 30, cy = (y % 60) - 30, kind = cells[ci][0], s2 = 2 * 11 * 11, v;
      var g = Math.exp(-(cx * cx + cy * cy) / s2);
      if (kind === 'dome') v = 60 * g; else if (kind === 'bowl') v = -60 * g;
      else if (kind === 'ridge') v = 60 * Math.exp(-cx * cx / s2) * Math.exp(-cy * cy / (2 * 40 * 40));
      else if (kind === 'valley') v = -60 * Math.exp(-cx * cx / s2) * Math.exp(-cy * cy / (2 * 40 * 40));
      else if (kind === 'saddle') v = 0.05 * (cx * cx - cy * cy) * g * 2;
      else v = 2.4 * g;
      h[y * NX + x] = v; noise[y * NX + x] = L.gauss(r);
    }
    SH = { h: h, noise: smooth(smooth(noise, NX, NY, 2), NX, NY, 2) };
  }
  function drawShape() {
    var nsd = Math.sqrt(SH.noise.reduce(function (a, v) { return a + v * v; }, 0) / SH.noise.length);
    var h = SH.h.map(function (v, k) { return v + Q.sn * 60 * SH.noise[k] / nsd; });
    var k = principal(smooth(h, NX, NY, 1), NX, NY), si = new Float64Array(NX * NY), cv = new Float64Array(NX * NY);
    for (var i = 0; i < si.length; i++) { var a = k.k1[i], b = k.k2[i]; si[i] = (2 / Math.PI) * Math.atan2(a + b, a - b); cv[i] = Math.sqrt((a * a + b * b) / 2); }
    var cdome = cv[30 * NX + 30];
    var siCol = function (s) { var u = (s + 1) / 2; return [[62, 104, 162], [118, 191, 204], [242, 230, 160], [232, 129, 74], [184, 67, 63]].reduce(function (acc, c, j, arr) { var t = u * 4 - j; return t >= -1 && t <= 1 ? acc.map(function (v, q) { return v + (1 - Math.abs(t)) * c[q]; }) : acc; }, [0, 0, 0]); };
    var g = L.fit($('shape'), 310), ctx = g.ctx, w = Math.min(g.w - 12, 300 * NX / NY), box = { x: 6, y: 4, w: w, h: 300 };
    L.field(ctx, box, si, NX, NY, function (s, kk) {
      var c = siCol(s); if (!Q.mod) return c;
      var m = Math.min(1, cv[kk] / (0.5 * cdome)); return c.map(function (v) { return 238 + (v - 238) * m; });
    }, true);
    ctx.strokeStyle = 'rgba(22,25,28,0.5)'; ctx.lineWidth = 1;
    for (var j = 1; j < 3; j++) { ctx.beginPath(); ctx.moveTo(box.x + box.w * j / 3, box.y); ctx.lineTo(box.x + box.w * j / 3, box.y + box.h); ctx.stroke(); }
    ctx.beginPath(); ctx.moveTo(box.x, box.y + box.h / 2); ctx.lineTo(box.x + box.w, box.y + box.h / 2); ctx.stroke();
    ctx.font = '600 12px "IBM Plex Sans", sans-serif'; ctx.fillStyle = '#16191C'; ctx.textAlign = 'left';
    ['dome', 'ridge', 'saddle', 'bowl', 'valley', 'nearly planar'].forEach(function (nm, q) { ctx.fillText(nm, box.x + box.w * (q % 3) / 3 + 6, box.y + box.h * Math.floor(q / 3) / 2 + 16); });
    if (Q.cx >= 0) {
      var kk = Q.cy * NX + Q.cx; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(box.x + (Q.cx + .5) * box.w / NX, box.y + (Q.cy + .5) * box.h / NY, 6, 0, 7); ctx.stroke();
      L.setText('rSi', L.fmt(si[kk], 2)); L.setText('rCv', cv[kk].toFixed(3)); L.setText('rCr', (100 * cv[kk] / cdome).toFixed(0) + '%');
    }
    L.setText('snV', (Q.sn * 100).toFixed(1) + '%');
    drawShape.box = box;
    return { si: si, cv: cv, cdome: cdome };
  }

  var AM = null;
  function makeAmp() {
    var h = new Float64Array(NX * NY), a = new Float64Array(NX * NY), r = L.rng(41), th = 40 * Math.PI / 180;
    for (var y = 0; y < NY; y++) for (var x = 0; x < NX; x++) {
      var k = y * NX + x, X = (x - NX / 2) * DX, Y = (NY / 2 - y) * DX;
      h[k] = 40 * Math.exp(-X * X / (2 * 600 * 600));
      var d = X * Math.cos(th) - Y * Math.sin(th);       // distance from a line at 40 degrees from north
      a[k] = 1 - 0.45 * Math.exp(-d * d / (2 * 80 * 80)) + 0.02 * L.gauss(r);
    }
    var as = smooth(a, NX, NY, 1), ks = principal(h, NX, NY), ka = principal(as.map(function (v) { return v * 100; }), NX, NY);
    AM = { h: h, a: a, ks: ks.k1, ka: ka.k2 };
    // readouts on the lineament, well away from the fold axis
    var on = [], bg = [], sOn = [];
    for (y = 5; y < NY - 5; y++) for (x = 5; x < NX - 5; x++) {
      k = y * NX + x; X = (x - NX / 2) * DX; Y = (NY / 2 - y) * DX; d = X * Math.cos(th) - Y * Math.sin(th);
      if (Math.abs(X) < 700) continue;
      if (Math.abs(d) < 20) { on.push(ka.k2[k]); sOn.push(ks.k1[k]); } else if (Math.abs(d) > 400) bg.push(Math.abs(ka.k2[k]));
    }
    AM.r = { s: L.quantile(sOn.map(Math.abs), 0.5), a: L.quantile(on.map(Math.abs), 0.5), bg: L.quantile(bg, 0.5) };
  }
  function drawAmp() {
    var g = L.fit($('amc'), 310), ctx = g.ctx, w = Math.min(g.w - 12, 300 * NX / NY), box = { x: 6, y: 4, w: w, h: 300 }, d, col;
    if (V3.v === 'z') { d = AM.h; col = function (v) { return L.CMAPS.viridis.f(v / 40); }; }
    else if (V3.v === 'a') { d = AM.a; col = function (v) { return L.CMAPS.gray.f((v - 0.45) / 0.65); }; }
    else if (V3.v === 'ks') { d = AM.ks; var m = Math.max.apply(null, AM.ks); col = function (v) { return L.balance(v / m); }; }
    else { d = AM.ka; var m2 = Math.max.apply(null, AM.ka.map(Math.abs)); col = function (v) { return L.balance(v / m2); }; }
    L.field(ctx, box, d, NX, NY, col, true);
    ctx.strokeStyle = 'rgba(22,25,28,0.35)'; ctx.strokeRect(box.x + .5, box.y + .5, box.w - 1, box.h - 1);
    ctx.font = L.MONO; ctx.fillStyle = '#fff'; ctx.textAlign = 'left'; ctx.fillText('N ↑', box.x + 8, box.y + 16);
    L.setText('rS1', AM.r.s.toFixed(3) + ' /km');
    L.setText('rA1', (AM.r.a / AM.r.bg).toFixed(0) + ' times the background');
    document.querySelectorAll('#v3 button').forEach(function (b) { b.setAttribute('aria-pressed', b.getAttribute('data-v') === V3.v ? 'true' : 'false'); });
  }

  var MP = { mode: [P, 'mode', String], rd: [P, 'rd'] }, MQ = { mod: [Q, 'mod'], sn: [Q, 'sn'] };
  document.addEventListener('DOMContentLoaded', function () {
    makeShapes(); makeAmp();
    L.bindInputs(MP, drawProfile); L.bindInputs(MQ, drawShape);
    $('shape').addEventListener('pointerdown', function (ev) {
      var r = $('shape').getBoundingClientRect(), b = drawShape.box, x = ev.clientX - r.left - b.x, y = ev.clientY - r.top - b.y;
      if (x < 0 || y < 0 || x > b.w || y > b.h) return; Q.cx = Math.min(NX - 1, Math.floor(x / b.w * NX)); Q.cy = Math.min(NY - 1, Math.floor(y / b.h * NY)); drawShape();
    });
    document.querySelectorAll('#v3 button').forEach(function (b) { b.addEventListener('click', function () { V3.v = b.getAttribute('data-v'); drawAmp(); }); });
    window.addEventListener('resize', function () { drawProfile(); drawShape(); drawAmp(); });
    drawProfile(); drawShape(); drawAmp();
    L.exercises({
      1: function () { Object.assign(P, { mode: 'anti', rd: 25 }); L.syncInputs(MP); drawProfile(); return 'lab1'; },
      2: function () { Object.assign(Q, { mod: false, sn: 0.002, cx: 150, cy: 90 }); L.syncInputs(MQ); drawShape(); return 'lab2'; },
      3: function () { V3.v = 'ka'; drawAmp(); return 'lab3'; },
      4: function () { Object.assign(P, { mode: 'flex', rd: 0 }); L.syncInputs(MP); drawProfile(); return 'lab1'; }
    });
  });
  window.CH7 = { P: P, Q: Q, drawProfile: drawProfile, drawShape: drawShape, AM: function () { return AM; } };
})();
