/* Chapter 9 lab: from a rock to intercept and gradient (Figures 2 and 3, Math Box 9.1), several
   rocks matching one amplitude, and the effect of noise on intercept and gradient. */
(function () {
  'use strict';
  var L = window.Lab, $ = function (id) { return document.getElementById(id); };
  var S = { phi: 0.30, fl: 'gas', sh: 1, svp: 2400, tg: -0.12, nz: 0.005, gn: 0.01 };
  var MIN = { K: 36.6, G: 45, rho: 2.65 }, PHIC = 0.40;
  var FL = { brine: { K: 2.8, rho: 1.09 }, gas: { K: 0.06, rho: 0.25 }, oil: { K: 1.0, rho: 0.80 } };
  var MEAN_S2 = 0.5 - Math.sin(Math.PI / 3) / (4 * Math.PI / 6);     // average of sin^2 from 0 to 30 degrees

  function shale(vp) { return { vp: vp, vs: (vp - 1360) / 1.16, rho: 0.31 * Math.pow(vp, 0.25) }; }
  function sand(phi, fluid, sh) {
    var fr = Math.pow(Math.max(0.02, 1 - phi / PHIC), 1.6), kd = MIN.K * fr, gd = MIN.G * fr;    // modified critical-porosity frame
    var f = fluid === 'brine' ? FL.brine : FL[fluid], sw = fluid === 'brine' ? 1 : 1 - sh;
    var kf = 1 / (sw / FL.brine.K + (1 - sw) / f.K), rf = sw * FL.brine.rho + (1 - sw) * f.rho;      // Wood's mix
    var ks = kd + Math.pow(1 - kd / MIN.K, 2) / (phi / kf + (1 - phi) / MIN.K - kd / (MIN.K * MIN.K));    // Gassmann
    var rho = (1 - phi) * MIN.rho + phi * rf;
    return { vp: Math.sqrt((ks + 4 / 3 * gd) * 1e9 / (rho * 1000)), vs: Math.sqrt(gd * 1e9 / (rho * 1000)), rho: rho };
  }
  function shuey(top, bot) {
    var vp = (top.vp + bot.vp) / 2, vs = (top.vs + bot.vs) / 2, rho = (top.rho + bot.rho) / 2;
    var dvp = bot.vp - top.vp, dvs = bot.vs - top.vs, dr = bot.rho - top.rho;
    return { A: 0.5 * (dvp / vp + dr / rho), B: 0.5 * dvp / vp - 2 * Math.pow(vs / vp, 2) * (dr / rho + 2 * dvs / vs) };
  }
  function avoClass(ab) { if (ab.A > 0.02) return 'Class 1'; if (ab.A >= -0.02) return 'Class 2'; return ab.B < 0 ? 'Class 3' : 'Class 4'; }
  function current() { return shuey(shale(S.svp), sand(S.phi, S.sh > 0 ? S.fl : 'brine', S.sh)); }

  function drawRock() {
    var sh = shale(S.svp), sd = sand(S.phi, S.sh > 0 ? S.fl : 'brine', S.sh), ab = shuey(sh, sd);
    var g = L.fit($('xp'), 260), ctx = g.ctx, box = { x: 50, y: 10, w: g.w - 60, h: 210 };
    var F = L.frame(ctx, box, [-0.3, 0.3], [0.3, -0.9], { xticks: [-0.3, -0.15, 0, 0.15, 0.3], yticks: [-0.8, -0.6, -0.4, -0.2, 0, 0.2], grid: true, xfmt: function (v) { return L.fmt(v, 2); }, yfmt: function (v) { return L.fmt(v, 1); }, xlabel: 'Intercept A', ylabel: 'Gradient B' });
    L.clip(ctx, box);
    L.line(ctx, F, [0, 0], [0.3, -0.9], 'rgba(22,25,28,0.4)', 1); L.line(ctx, F, [-0.3, 0.3], [0, 0], 'rgba(22,25,28,0.4)', 1);
    var wx = [], wy = []; for (var p = 0.05; p <= 0.381; p += 0.01) { var w = shuey(sh, sand(p, 'brine', 0)); wx.push(w.A); wy.push(w.B); }
    L.line(ctx, F, wx, wy, '#5C6670', 1.4, [5, 4]);
    var tx = [], ty = []; for (var s = 0; s <= 1.0001; s += 0.01) { var t = shuey(sh, sand(S.phi, S.fl, s)); tx.push(t.A); ty.push(t.B); }
    L.line(ctx, F, tx, ty, S.fl === 'gas' ? '#C8102E' : '#2E8B62', 1.8);
    ctx.fillStyle = '#16191C'; ctx.beginPath(); ctx.arc(F.X(ab.A), F.Y(ab.B), 5, 0, 7); ctx.fill();
    ctx.restore();
    ctx.font = L.FONT; ctx.textAlign = 'left'; ctx.fillStyle = '#5C6670'; ctx.fillText('brine sands, all porosities', box.x + 6, box.y + 14);
    ctx.fillStyle = S.fl === 'gas' ? '#C8102E' : '#2E8B62'; ctx.fillText(S.fl + ' saturation 0 to 100%', box.x + 6, box.y + 28);
    // R(theta)
    var g2 = L.fit($('rc'), 260), c2 = g2.ctx, b2 = { x: 50, y: 10, w: g2.w - 60, h: 210 }, th = [], rr = [];
    for (var a = 0; a <= 40; a += 0.5) { th.push(a); rr.push(ab.A + ab.B * Math.pow(Math.sin(a * Math.PI / 180), 2)); }
    var lo = Math.min(-0.05, Math.min.apply(null, rr) - 0.03), hi = Math.max(0.05, Math.max.apply(null, rr) + 0.03);
    var F2 = L.frame(c2, b2, [0, 40], [hi, lo], { xticks: [0, 10, 20, 30, 40], yticks: L.ticks(lo, hi, 5), grid: true, yfmt: function (v) { return L.fmt(v, 2); }, xlabel: 'Incidence angle (°)', ylabel: 'Reflection coefficient' });
    L.line(c2, F2, [0, 40], [0, 0], 'rgba(22,25,28,0.4)', 1); L.line(c2, F2, th, rr, '#16191C', 2);
    var a1 = shuey(sh, sand(S.phi, S.fl, 1)), a10 = shuey(sh, sand(S.phi, S.fl, 0.1)), a0 = shuey(sh, sand(S.phi, 'brine', 0));
    var dAll = Math.hypot(a1.A - a0.A, a1.B - a0.B), d10 = Math.hypot(a10.A - a0.A, a10.B - a0.B);
    L.setText('rRock', Math.round(sd.vp) + ' · ' + Math.round(sd.vs) + ' m/s · ' + sd.rho.toFixed(2) + ' g/cm³');
    L.setText('rAB', L.fmt(ab.A, 3) + ', ' + L.fmt(ab.B, 3)); L.setText('rCl', avoClass(ab));
    L.setText('rMv', (100 * d10 / dAll).toFixed(0) + '% of the way from brine to 100% ' + S.fl);
    L.setText('phiV', Math.round(S.phi * 100) + '%'); L.setText('shV', Math.round(S.sh * 100) + '%'); L.setText('svpV', S.svp + ' m/s');
    drawNoise();
    return { ab: ab, frac: d10 / dAll };
  }

  // ---------------------------------------------------------------- inversion by enumeration
  var MODELS = null, SEEN = {}, PICK = L.rng(99);
  function enumerate() {
    MODELS = [];
    for (var p = 0.05; p <= 0.381; p += 0.01) for (var v = 2000; v <= 3400; v += 50) {
      var sh = shale(v);
      [['brine', 0]].concat([0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0].map(function (s) { return ['gas', s]; }), [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1.0].map(function (s) { return ['oil', s]; }))
        .forEach(function (f) { var ab = shuey(sh, sand(p, f[0], f[1])); MODELS.push({ phi: p, vp: v, fl: f[0], s: f[1], stack: ab.A + ab.B * MEAN_S2 }); });
    }
  }
  function matches() { return MODELS.filter(function (m) { return Math.abs(m.stack - S.tg) <= S.nz; }); }
  function drawMatch(pickOne) {
    var m = matches(), c = { gas: 0, oil: 0, brine: 0 }; m.forEach(function (x) { c[x.fl]++; });
    L.setText('rMt', m.length.toLocaleString('en-US') + ' of ' + MODELS.length.toLocaleString('en-US'));
    L.setText('rMg', c.gas.toLocaleString('en-US')); L.setText('rMo', c.oil.toLocaleString('en-US')); L.setText('rMb', c.brine.toLocaleString('en-US'));
    if (pickOne && m.length) {
      var x = m[Math.floor(PICK() * m.length)]; SEEN[x.fl] = true;
      var nm = x.fl === 'brine' ? 'brine sand, no hydrocarbon' : x.fl + ' sand at ' + Math.round(x.s * 100) + '% ' + x.fl;
      L.setText('rOne', nm + ', ' + Math.round(x.phi * 100) + '% porosity, under a ' + x.vp + ' m/s shale; stacked amplitude ' + L.fmt(x.stack, 3));
    }
    L.setText('rSeen', ['gas', 'oil', 'brine'].map(function (k) { return (SEEN[k] ? '✓ ' : '– ') + (k === 'brine' ? 'no hydrocarbon' : k); }).join('   '));
    L.setText('tgV', L.fmt(S.tg, 3));
    return { n: m.length, c: c };
  }

  // ---------------------------------------------------------------- noise
  function drawNoise() {
    var ab = current(), angles = []; for (var a = 0; a <= 30; a += 2) angles.push(a);
    var s2 = angles.map(function (x) { return Math.pow(Math.sin(x * Math.PI / 180), 2); }), r = L.rng(123), fits = [], first = null;
    var n = s2.length, mx = s2.reduce(function (p, v) { return p + v; }, 0) / n, sxx = s2.reduce(function (p, v) { return p + (v - mx) * (v - mx); }, 0);
    for (var k = 0; k < 200; k++) {
      var y = s2.map(function (v) { return ab.A + ab.B * v + S.gn * L.gauss(r); }), my = y.reduce(function (p, v) { return p + v; }, 0) / n;
      var sxy = 0; for (var i = 0; i < n; i++) sxy += (s2[i] - mx) * (y[i] - my);
      var B = sxy / sxx, A = my - B * mx; fits.push([A, B]); if (!first) first = y;
    }
    var g = L.fit($('fit'), 240), ctx = g.ctx, box = { x: 50, y: 10, w: g.w - 60, h: 190 };
    var lo = Math.min.apply(null, first.concat([ab.A, ab.A + ab.B * 0.25])) - 0.03, hi = Math.max.apply(null, first.concat([ab.A, ab.A + ab.B * 0.25])) + 0.03;
    var F = L.frame(ctx, box, [0, 0.26], [hi, lo], { xticks: [0, 0.05, 0.1, 0.15, 0.2, 0.25], xfmt: function (v) { return v.toFixed(2); }, yticks: L.ticks(lo, hi, 4), grid: true, yfmt: function (v) { return L.fmt(v, 2); }, xlabel: 'sin²θ (0° to 30°)', ylabel: 'Amplitude' });
    L.line(ctx, F, [0, 0.25], [fits[0][0], fits[0][0] + fits[0][1] * 0.25], '#1B5E8C', 2);
    L.line(ctx, F, [0, 0.25], [ab.A, ab.A + ab.B * 0.25], '#5C6670', 1, [5, 4]);
    ctx.fillStyle = '#16191C'; s2.forEach(function (v, i) { ctx.beginPath(); ctx.arc(F.X(v), F.Y(first[i]), 3, 0, 7); ctx.fill(); });
    var g2 = L.fit($('cloud'), 240), c2 = g2.ctx, b2 = { x: 50, y: 10, w: g2.w - 60, h: 190 };
    var F2 = L.frame(c2, b2, [ab.A - 0.15, ab.A + 0.15], [ab.B + 0.3, ab.B - 0.3], { xticks: L.ticks(ab.A - 0.15, ab.A + 0.15, 4), yticks: L.ticks(ab.B - 0.3, ab.B + 0.3, 5), grid: true, xfmt: function (v) { return L.fmt(v, 2); }, yfmt: function (v) { return L.fmt(v, 2); }, xlabel: 'Intercept A', ylabel: 'Gradient B' });
    c2.fillStyle = 'rgba(27,94,140,0.35)'; fits.forEach(function (f) { c2.beginPath(); c2.arc(F2.X(f[0]), F2.Y(f[1]), 2.5, 0, 7); c2.fill(); });
    c2.fillStyle = '#C8102E'; c2.beginPath(); c2.arc(F2.X(ab.A), F2.Y(ab.B), 4.5, 0, 7); c2.fill();
    var sd = function (j, t) { return Math.sqrt(fits.reduce(function (p, f) { return p + Math.pow(f[j] - t, 2); }, 0) / fits.length); };
    L.setText('rTr', L.fmt(ab.A, 3) + ', ' + L.fmt(ab.B, 3)); L.setText('rSa', '±' + sd(0, ab.A).toFixed(3)); L.setText('rSb', '±' + sd(1, ab.B).toFixed(3));
    return { sa: sd(0, ab.A), sb: sd(1, ab.B) };
  }

  var MR = { phi: [S, 'phi'], fl: [S, 'fl', String], sh: [S, 'sh'], svp: [S, 'svp'] }, MM = { tg: [S, 'tg'], nz: [S, 'nz'] }, MN = { gn: [S, 'gn'] };
  document.addEventListener('DOMContentLoaded', function () {
    enumerate();
    L.bindInputs(MR, drawRock); L.bindInputs(MM, function () { SEEN = {}; drawMatch(false); }); L.bindInputs(MN, drawNoise);
    $('another').addEventListener('click', function () { drawMatch(true); });
    window.addEventListener('resize', function () { drawRock(); });
    drawRock(); drawMatch(false);
    L.exercises({
      1: function () { Object.assign(S, { phi: 0.30, fl: 'gas', sh: 1, svp: 2400 }); L.syncInputs(MR); drawRock(); return 'lab1'; },
      2: function () { Object.assign(S, { tg: -0.12, nz: 0.005 }); SEEN = {}; L.syncInputs(MM); drawMatch(false); return 'lab2'; },
      4: function () { Object.assign(S, { phi: 0.30, fl: 'gas', sh: 1, svp: 2400, gn: 0.01 }); L.syncInputs(MR); L.syncInputs(MN); drawRock(); return 'lab3'; }
    });
  });
  window.CH9 = { S: S, drawRock: drawRock, drawMatch: drawMatch, drawNoise: drawNoise, sand: sand, shale: shale, shuey: shuey };
})();
