/* Chapter 5 lab: apparent and true dip (Figure 2), dip steering (Figure 1), and dip from
   amplitude and phase gradients (Figure 3). */
(function () {
  'use strict';
  var L = window.Lab, $ = function (id) { return document.getElementById(id); };
  var D = { bin: 25, vel: 3000, pi: 7.75, pc: 5.5 };
  var T = { sf: 30, sj: 5, sh: 10, sn: 0 };
  var G = { gd: 10, gn: 0.02 };
  var deg = function (r) { return r * 180 / Math.PI; };

  function drawDip() {
    var p = D.pi / 1000 * D.vel / 2 / D.bin, q = D.pc / 1000 * D.vel / 2 / D.bin;
    var ai = deg(Math.atan(p)), ac = deg(Math.atan(q)), td = deg(Math.atan(Math.hypot(p, q))), az = deg(Math.atan2(q, p));
    L.setText('rI', p.toFixed(3) + ' · ' + ai.toFixed(1) + '°'); L.setText('rC', q.toFixed(3) + ' · ' + ac.toFixed(1) + '°');
    L.setText('rD', td.toFixed(1) + '° (slope ' + Math.hypot(p, q).toFixed(3) + ')'); L.setText('rAz', az.toFixed(1) + '°');
    L.setText('rSum', (ai + ac).toFixed(1) + '°, which is not the true dip of ' + td.toFixed(1) + '°');
    var g = L.fit($('vec'), 250), ctx = g.ctx, ox = 34, oy = g.h - 34, s = Math.min(g.w - 70, g.h - 70) / Math.max(0.2, Math.max(p, q, Math.hypot(p, q)) * 1.05);
    ctx.font = L.FONT; ctx.lineWidth = 2;
    function arrow(x1, y1, col, lab, dx, dy) {
      ctx.strokeStyle = col; ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(ox, oy); ctx.lineTo(x1, y1); ctx.stroke();
      var a = Math.atan2(y1 - oy, x1 - ox); ctx.beginPath(); ctx.moveTo(x1, y1); ctx.lineTo(x1 - 9 * Math.cos(a - 0.4), y1 - 9 * Math.sin(a - 0.4)); ctx.lineTo(x1 - 9 * Math.cos(a + 0.4), y1 - 9 * Math.sin(a + 0.4)); ctx.fill();
      ctx.fillText(lab, x1 + dx, y1 + dy);
    }
    var xi = ox + p * s, yc = oy - q * s;
    ctx.setLineDash([3, 3]); ctx.strokeStyle = '#5C6670'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(xi, oy); ctx.lineTo(xi, yc); ctx.lineTo(ox, yc); ctx.stroke(); ctx.setLineDash([]); ctx.lineWidth = 2;
    ctx.textAlign = 'left';
    arrow(xi, oy, '#1B5E8C', 'inline slope p', -40, 18); arrow(ox, yc, '#E8814A', 'crossline slope q', 6, -6); arrow(xi, yc, '#2E8B62', 'true dip direction', 6, -6);
    ctx.strokeStyle = '#2E8B62'; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(ox, oy, 26, -Math.atan2(q, p), 0); ctx.stroke();
    ctx.fillStyle = '#2E8B62'; ctx.fillText(az.toFixed(0) + '°', ox + 30, oy - 6);
    ctx.fillStyle = L.SLATE; ctx.font = L.MONO; ctx.fillText('plan view', 8, 14);
  }

  // semblance of a dipping Ricker event over J traces, flat or steered window
  function semblance(dipDeg, steered, seed) {
    var dt = 1000 * 2 * 25 * Math.tan(dipDeg * Math.PI / 180) / 3000, J = T.sj, h = T.sh, r = L.rng(seed || 1), num = 0, den = 0;
    for (var t = -h; t <= h; t++) {
      var sum = 0, sq = 0;
      for (var j = 0; j < J; j++) {
        var off = (j - (J - 1) / 2) * dt, v = L.ricker(T.sf, ((steered ? t + off : t) - off) / 1000) + T.sn * L.gauss(r);
        sum += v; sq += v * v;
      }
      num += sum * sum; den += J * sq;
    }
    return num / den;
  }
  function drawSteer() {
    var g = L.fit($('steer'), 220), ctx = g.ctx, box = { x: 50, y: 10, w: g.w - 62, h: 170 }, ds = [], fl = [], st = [];
    for (var d = 0; d <= 15.001; d += 0.1) { ds.push(d); fl.push(semblance(d, false, 7)); st.push(semblance(d, true, 7)); }
    var F = L.frame(ctx, box, [0, 15], [1.02, 0], { xticks: L.ticks(0, 15, 8), yticks: [0, 0.2, 0.4, 0.6, 0.8, 1], grid: true, yfmt: function (v) { return v.toFixed(1); }, xlabel: 'Reflector dip (degrees)', ylabel: 'Semblance' });
    L.line(ctx, F, [0, 15], [0.8, 0.8], '#5C6670', 1, [5, 4]); L.line(ctx, F, ds, fl, '#C8102E', 2); L.line(ctx, F, ds, st, '#2E8B62', 2);
    var cross = null; for (var i = 1; i < ds.length; i++) if (fl[i] < 0.8 && fl[i - 1] >= 0.8) { cross = ds[i - 1] + (ds[i] - ds[i - 1]) * (fl[i - 1] - 0.8) / (fl[i - 1] - fl[i]); break; }
    L.setText('r08', cross === null ? 'not within 15°' : cross.toFixed(1) + '° (' + (2000 * 25 * Math.tan(cross * Math.PI / 180) / 3000).toFixed(2) + ' ms per trace)');
    L.setText('rSt', st[st.length - 1].toFixed(2));
    L.setText('sfV', T.sf + ' Hz'); L.setText('sjV', T.sj); L.setText('shV', '±' + T.sh + ' ms'); L.setText('snV', Math.round(T.sn * 100) + '%');
  }

  function drawGrad() {
    var NX = 21, NT = 200, dx = 25, V = 3000, p = 2 * Math.tan(G.gd * Math.PI / 180) / V * 1000;   // ms per m
    var r = L.rng(11), u = [], z = [];
    for (var x = 0; x < NX; x++) {
      var tr = []; for (var t = 0; t < NT; t++) tr.push(L.ricker(30, (t - 100 - p * (x - 10) * dx) / 1000) + G.gn * L.gauss(r));
      u.push(tr); z.push(L.hilbert(tr));
    }
    var c = 10, ts = [], ea = [], ep = [], env = [];
    for (var t2 = 2; t2 < NT - 2; t2++) {
      var ux = (u[c + 1][t2] - u[c - 1][t2]) / (2 * dx), ut = (u[c][t2 + 1] - u[c][t2 - 1]) / 2;       // per m, per ms
      var pa = -ux / ut;
      // phase gradients from the analytic trace
      var a1 = [u[c + 1][t2], z[c + 1][t2]], a0 = [u[c - 1][t2], z[c - 1][t2]], b1 = [u[c][t2 + 1], z[c][t2 + 1]], b0 = [u[c][t2 - 1], z[c][t2 - 1]];
      var px = Math.atan2(a1[1] * a0[0] - a1[0] * a0[1], a1[0] * a0[0] + a1[1] * a0[1]) / (2 * dx), pt = Math.atan2(b1[1] * b0[0] - b1[0] * b0[1], b1[0] * b0[0] + b1[1] * b0[1]) / 2;
      var pp = -px / pt;
      ts.push(t2); ea.push(deg(Math.atan(pa * V / 2000))); ep.push(deg(Math.atan(pp * V / 2000))); env.push(Math.hypot(u[c][t2], z[c][t2]));
    }
    var g = L.fit($('grad'), 240), ctx = g.ctx, box = { x: 50, y: 10, w: g.w - 62, h: 190 }, t0 = 60, t1 = 140;
    var F = L.frame(ctx, box, [t0, t1], [45, -45], { xticks: L.ticks(t0, t1, 8), yticks: [-40, -20, 0, 20, 40], grid: true, xlabel: 'Two-way time on the center trace (ms)', ylabel: 'Estimated dip (°)' });
    L.clip(ctx, box);
    L.line(ctx, F, ts, ts.map(function (t) { return u[c][t] * 30; }), 'rgba(22,25,28,0.55)', 1.2);
    L.line(ctx, F, [t0, t1], [G.gd, G.gd], '#5C6670', 1.2, [5, 4]);
    var em = Math.max.apply(null, env), on = function (i) { return env[i] > 0.3 * em; };
    L.line(ctx, F, ts, ea.map(function (v, i) { return on(i) ? Math.max(-60, Math.min(60, v)) : NaN; }), '#C8102E', 1.6);
    L.line(ctx, F, ts, ep.map(function (v, i) { return on(i) ? v : NaN; }), '#2E8B62', 2);
    ctx.restore();
    var emax = Math.max.apply(null, env), sel = []; env.forEach(function (e, i) { if (e > 0.3 * emax) sel.push(i); });
    var qa = sel.map(function (i) { return ea[i]; }), qp = sel.map(function (i) { return ep[i]; });
    L.setText('rGa', L.quantile(qa, 0.1).toFixed(1) + '° to ' + L.quantile(qa, 0.9).toFixed(1) + '°');
    L.setText('rGp', L.quantile(qp, 0.1).toFixed(1) + '° to ' + L.quantile(qp, 0.9).toFixed(1) + '°');
    L.setText('gdV', G.gd + '°'); L.setText('gnV', Math.round(G.gn * 100) + '%');
  }

  var MD = { bin: [D, 'bin'], vel: [D, 'vel'], pi: [D, 'pi'], pc: [D, 'pc'] }, MT = { sf: [T, 'sf'], sj: [T, 'sj'], sh: [T, 'sh'], sn: [T, 'sn'] }, MG = { gd: [G, 'gd'], gn: [G, 'gn'] };
  document.addEventListener('DOMContentLoaded', function () {
    L.bindInputs(MD, drawDip); L.bindInputs(MT, drawSteer); L.bindInputs(MG, drawGrad);
    window.addEventListener('resize', function () { drawDip(); drawSteer(); drawGrad(); });
    drawDip(); drawSteer(); drawGrad();
    L.exercises({
      1: function () { Object.assign(D, { bin: 25, vel: 3000, pi: 7.75, pc: 5.5 }); L.syncInputs(MD); drawDip(); return 'lab1'; },
      2: function () { Object.assign(T, { sf: 30, sj: 5, sh: 10, sn: 0 }); L.syncInputs(MT); drawSteer(); return 'lab2'; },
      3: function () { Object.assign(G, { gd: 10, gn: 0.02 }); L.syncInputs(MG); drawGrad(); return 'lab3'; }
    });
  });
  window.CH5 = { D: D, T: T, G: G, drawDip: drawDip, drawSteer: drawSteer, drawGrad: drawGrad };
})();
