/* Shared helpers for the chapter labs: wavelets, color, canvases and axes. */
(function (global) {
  'use strict';

  // Zero-phase Ricker wavelet with peak frequency f (Hz), at time t (s).
  function ricker(f, t) {
    var a = Math.PI * f * t; a *= a;
    return (1 - 2 * a) * Math.exp(-a);
  }

  // Balance-style diverging color bar (after cmocean Balance, Thyng et al., 2016):
  // troughs blue, zero near white, peaks red, as in the book.
  var BAL = [
    [0.00, 24, 28, 67], [0.12, 33, 59, 150], [0.28, 46, 112, 190], [0.42, 150, 186, 214],
    [0.50, 241, 237, 236],
    [0.58, 222, 165, 145], [0.72, 198, 85, 64], [0.88, 150, 24, 40], [1.00, 60, 9, 18]
  ];
  function balance(v) {          // v in [-1, 1]
    var x = Math.max(0, Math.min(1, (v + 1) / 2));
    for (var i = 1; i < BAL.length; i++) {
      if (x <= BAL[i][0]) {
        var a = BAL[i - 1], b = BAL[i], u = (x - a[0]) / (b[0] - a[0]);
        return [a[1] + u * (b[1] - a[1]), a[2] + u * (b[2] - a[2]), a[3] + u * (b[3] - a[3])];
      }
    }
    return BAL[BAL.length - 1].slice(1);
  }
  function rgb(c) { return 'rgb(' + Math.round(c[0]) + ',' + Math.round(c[1]) + ',' + Math.round(c[2]) + ')'; }

  // Size a canvas to its CSS width at device resolution; returns a 2D context in CSS pixels.
  function fit(canvas, cssHeight) {
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var w = canvas.clientWidth || canvas.parentNode.clientWidth;
    canvas.style.height = cssHeight + 'px';
    canvas.width = Math.round(w * dpr); canvas.height = Math.round(cssHeight * dpr);
    var ctx = canvas.getContext('2d');
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, cssHeight);
    return { ctx: ctx, w: w, h: cssHeight };
  }

  var FONT = '500 11px "IBM Plex Sans", system-ui, sans-serif';
  var MONO = '400 10.5px "IBM Plex Mono", ui-monospace, monospace';
  var INK = '#2C3239', SLATE = '#5C6670', GRID = 'rgba(22,25,28,0.10)';

  // Simple linear axis frame. box = {x, y, w, h} in CSS px; returns mapping functions.
  function frame(ctx, box, xr, yr, opts) {
    opts = opts || {};
    var X = function (v) { return box.x + (v - xr[0]) / (xr[1] - xr[0]) * box.w; };
    var Y = function (v) { return box.y + (v - yr[0]) / (yr[1] - yr[0]) * box.h; };
    ctx.save();
    ctx.font = MONO; ctx.fillStyle = SLATE; ctx.strokeStyle = GRID; ctx.lineWidth = 1;
    (opts.xticks || []).forEach(function (v) {
      var x = Math.round(X(v)) + 0.5;
      if (opts.grid) { ctx.beginPath(); ctx.moveTo(x, box.y); ctx.lineTo(x, box.y + box.h); ctx.stroke(); }
      ctx.textAlign = 'center'; ctx.textBaseline = 'top';
      ctx.fillText(opts.xfmt ? opts.xfmt(v) : String(v), x, box.y + box.h + 5);
    });
    (opts.yticks || []).forEach(function (v) {
      var y = Math.round(Y(v)) + 0.5;
      if (opts.grid) { ctx.beginPath(); ctx.moveTo(box.x, y); ctx.lineTo(box.x + box.w, y); ctx.stroke(); }
      ctx.textAlign = 'right'; ctx.textBaseline = 'middle';
      ctx.fillText(opts.yfmt ? opts.yfmt(v) : String(v), box.x - 6, y);
    });
    ctx.strokeStyle = 'rgba(22,25,28,0.35)';
    ctx.strokeRect(box.x + 0.5, box.y + 0.5, box.w - 1, box.h - 1);
    ctx.font = FONT; ctx.fillStyle = INK;
    if (opts.xlabel) { ctx.textAlign = 'center'; ctx.textBaseline = 'top'; ctx.fillText(opts.xlabel, box.x + box.w / 2, box.y + box.h + 20); }
    if (opts.ylabel) {
      ctx.save(); ctx.translate(box.x - (opts.ylabelOffset || 38), box.y + box.h / 2); ctx.rotate(-Math.PI / 2);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(opts.ylabel, 0, 0); ctx.restore();
    }
    ctx.restore();
    return { X: X, Y: Y };
  }

  function ticks(lo, hi, n) {
    var span = hi - lo, step = Math.pow(10, Math.floor(Math.log10(span / n)));
    [1, 2, 2.5, 5, 10].some(function (m) { if (span / (step * m) <= n) { step *= m; return true; } return false; });
    var out = [], v = Math.ceil(lo / step) * step;
    for (; v <= hi + 1e-9; v += step) out.push(+v.toFixed(10));
    return out;
  }

  function fmt(v, d) { return (v < 0 ? '−' : '') + Math.abs(v).toFixed(d); }


  // ---------------------------------------------------------------- numerics
  // In-place radix-2 FFT on arrays re, im (length a power of two). inv = true for the inverse.
  function fft(re, im, inv) {
    var n = re.length, i, j, k, m;
    for (i = 1, j = 0; i < n; i++) {
      for (k = n >> 1; j & k; k >>= 1) j ^= k;
      j ^= k;
      if (i < j) { var t = re[i]; re[i] = re[j]; re[j] = t; t = im[i]; im[i] = im[j]; im[j] = t; }
    }
    for (m = 2; m <= n; m <<= 1) {
      var ang = (inv ? 2 : -2) * Math.PI / m, wr = Math.cos(ang), wi = Math.sin(ang);
      for (i = 0; i < n; i += m) {
        var cr = 1, ci = 0;
        for (j = 0; j < m / 2; j++) {
          var a = i + j, b = a + m / 2, xr = re[b] * cr - im[b] * ci, xi = re[b] * ci + im[b] * cr;
          re[b] = re[a] - xr; im[b] = im[a] - xi; re[a] += xr; im[a] += xi;
          var nr = cr * wr - ci * wi; ci = cr * wi + ci * wr; cr = nr;
        }
      }
    }
    if (inv) for (i = 0; i < n; i++) { re[i] /= n; im[i] /= n; }
  }
  function nextPow2(n) { var p = 1; while (p < n) p <<= 1; return p; }
  // Quadrature trace (the Hilbert transform), so that x + i h is the analytic trace.
  function hilbert(x) {
    var n = nextPow2(x.length * 2), re = new Float64Array(n), im = new Float64Array(n), i;
    for (i = 0; i < x.length; i++) re[i] = x[i];
    fft(re, im, false);
    for (i = 1; i < n / 2; i++) { re[i] *= 2; im[i] *= 2; }
    for (i = n / 2 + 1; i < n; i++) { re[i] = 0; im[i] = 0; }
    fft(re, im, true);
    return Array.prototype.slice.call(im, 0, x.length);
  }
  function rng(seed) {                 // small seeded generator, so every reader sees the same noise
    var a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; var t = a; t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  }
  function gauss(r) { var u = 0, v = 0; while (!u) u = r(); v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v); }
  function quantile(arr, q) { var s = Array.prototype.slice.call(arr).sort(function (a, b) { return a - b; }); var i = (s.length - 1) * q, lo = Math.floor(i); return s[lo] + (s[Math.min(lo + 1, s.length - 1)] - s[lo]) * (i - lo); }

  // ---------------------------------------------------------------- color maps
  function stops(list) {
    return function (u) {
      u = Math.max(0, Math.min(1, u));
      for (var i = 1; i < list.length; i++) if (u <= list[i][0]) {
        var a = list[i - 1], b = list[i], w = (u - a[0]) / (b[0] - a[0] || 1);
        return [a[1] + w * (b[1] - a[1]), a[2] + w * (b[2] - a[2]), a[3] + w * (b[3] - a[3])];
      }
      var l = list[list.length - 1]; return [l[1], l[2], l[3]];
    };
  }
  function hex(h) { return [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)]; }
  function hexStops(arr) { return stops(arr.map(function (p) { return [p[0]].concat(hex(p[1])); })); }
  // Close approximations of the named maps, enough to compare color bars side by side.
  var CMAPS = {
    rainbow: { name: 'Rainbow (jet)', kind: 'rainbow', f: hexStops([[0, '#00007F'], [0.125, '#0000FF'], [0.375, '#00FFFF'], [0.625, '#FFFF00'], [0.875, '#FF0000'], [1, '#7F0000']]) },
    gray:    { name: 'Gray', kind: 'sequential', f: hexStops([[0, '#000000'], [1, '#FFFFFF']]) },
    viridis: { name: 'Viridis', kind: 'sequential', f: hexStops([[0, '#440154'], [0.13, '#482878'], [0.25, '#3E4989'], [0.38, '#31688E'], [0.5, '#26828E'], [0.63, '#1F9E89'], [0.75, '#35B779'], [0.88, '#6ECE58'], [1, '#FDE725']]) },
    lajolla: { name: 'Lajolla', kind: 'sequential', f: hexStops([[0, '#1A1A01'], [0.2, '#5C2A1F'], [0.4, '#B8433F'], [0.6, '#E8814A'], [0.8, '#F4C468'], [1, '#FFFFCC']]) },
    oslo:    { name: 'Oslo', kind: 'sequential', f: hexStops([[0, '#010101'], [0.25, '#112A4C'], [0.5, '#2F5D99'], [0.75, '#8BA4CA'], [1, '#FFFFFF']]) },
    balance: { name: 'Balance', kind: 'diverging', f: function (u) { return balance(2 * u - 1); } },
    romaO:   { name: 'RomaO', kind: 'cyclic', f: hexStops([[0, '#733957'], [0.17, '#8B4F2E'], [0.33, '#C49A4A'], [0.5, '#DDE6C3'], [0.67, '#76BFCC'], [0.83, '#3E68A2'], [1, '#733957']]) }
  };

  // Color vision deficiency simulation (Machado et al., 2009), applied in linear RGB.
  var CVD = {
    protan: [[0.152286, 1.052583, -0.204868], [0.114503, 0.786281, 0.099216], [-0.003882, -0.048116, 1.051998]],
    deutan: [[0.367322, 0.860646, -0.227968], [0.280085, 0.672501, 0.047413], [-0.011820, 0.042940, 0.968881]],
    tritan: [[1.255528, -0.076749, -0.178779], [-0.078411, 0.930809, 0.147602], [0.004733, 0.691367, 0.303900]]
  };
  function lin(c) { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function gam(c) { c = Math.max(0, Math.min(1, c)); return 255 * (c <= 0.0031308 ? 12.92 * c : 1.055 * Math.pow(c, 1 / 2.4) - 0.055); }
  function simulate(c, type, sev) {
    if (!type || type === 'none') return c;
    var M = CVD[type], l = [lin(c[0]), lin(c[1]), lin(c[2])], o = [];
    for (var i = 0; i < 3; i++) {
      var v = 0; for (var j = 0; j < 3; j++) v += ((1 - sev) * (i === j ? 1 : 0) + sev * M[i][j]) * l[j];
      o.push(gam(v));
    }
    return o;
  }
  function luminance(c) { return 0.2126 * lin(c[0]) + 0.7152 * lin(c[1]) + 0.0722 * lin(c[2]); }

  // Draw a gridded field (row-major, ny rows by nx columns) into box with a color function.
  function field(ctx, box, data, nx, ny, colorOf, smooth) {
    var img = document.createElement('canvas'); img.width = nx; img.height = ny;
    var ic = img.getContext('2d'), id = ic.createImageData(nx, ny);
    for (var k = 0; k < nx * ny; k++) {
      var c = colorOf(data[k], k), p = k * 4;
      id.data[p] = c[0]; id.data[p + 1] = c[1]; id.data[p + 2] = c[2]; id.data[p + 3] = 255;
    }
    ic.putImageData(id, 0, 0);
    ctx.save(); ctx.imageSmoothingEnabled = smooth !== false; ctx.drawImage(img, box.x, box.y, box.w, box.h); ctx.restore();
  }
  function colorbar(ctx, box, f, lo, hi, label) {
    var n = 64; for (var i = 0; i < n; i++) { ctx.fillStyle = rgb(f(i / (n - 1))); ctx.fillRect(box.x + box.w * i / n, box.y, box.w / n + 1, box.h); }
    ctx.strokeStyle = 'rgba(22,25,28,0.35)'; ctx.strokeRect(box.x + 0.5, box.y + 0.5, box.w - 1, box.h - 1);
    ctx.font = MONO; ctx.fillStyle = SLATE; ctx.textBaseline = 'top';
    ctx.textAlign = 'left'; ctx.fillText(lo, box.x, box.y + box.h + 3);
    ctx.textAlign = 'right'; ctx.fillText(hi, box.x + box.w, box.y + box.h + 3);
    if (label) { ctx.textAlign = 'center'; ctx.fillText(label, box.x + box.w / 2, box.y + box.h + 3); }
  }
  function line(ctx, F, xs, ys, color, width, dash) {
    ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = width || 1.5; if (dash) ctx.setLineDash(dash);
    ctx.beginPath(); var on = false;
    for (var i = 0; i < xs.length; i++) {
      if (!isFinite(ys[i])) { on = false; continue; }
      var x = F.X(xs[i]), y = F.Y(ys[i]); if (on) ctx.lineTo(x, y); else { ctx.moveTo(x, y); on = true; }
    }
    ctx.stroke(); ctx.restore();
  }
  function clip(ctx, box) { ctx.save(); ctx.beginPath(); ctx.rect(box.x, box.y, box.w, box.h); ctx.clip(); }
  function setText(id, t) { var e = document.getElementById(id); if (e) e.textContent = t; }
  function bindInputs(map, onChange) {     // map: {elementId: [stateObj, key, parse]}
    Object.keys(map).forEach(function (id) {
      var el = document.getElementById(id), m = map[id], ev = el.tagName === 'SELECT' || el.type === 'checkbox' ? 'change' : 'input';
      el.addEventListener(ev, function () {
        m[0][m[1]] = el.type === 'checkbox' ? el.checked : (m[2] ? m[2](el.value) : +el.value); onChange(id);
      });
    });
  }
  function syncInputs(map) {
    Object.keys(map).forEach(function (id) { var el = document.getElementById(id), m = map[id]; if (el.type === 'checkbox') el.checked = !!m[0][m[1]]; else el.value = m[0][m[1]]; });
  }
  // Exercise set-up buttons: data-setup="n" calls setups[n](), highlights the exercise and scrolls to target
  function exercises(setups, after) {
    document.querySelectorAll('[data-setup]').forEach(function (b) {
      b.addEventListener('click', function () {
        var n = b.getAttribute('data-setup'), target = setups[n] && setups[n]();
        if (after) after();
        document.querySelectorAll('.ex').forEach(function (el) { el.classList.toggle('active', el.id === 'ex' + n); });
        var t = document.getElementById(target || 'lab1'); if (t) t.scrollIntoView({ behavior: 'smooth', block: 'start' });
      });
    });
  }

  global.Lab = { ricker: ricker, balance: balance, rgb: rgb, fit: fit, frame: frame, ticks: ticks, fmt: fmt,
                 fft: fft, hilbert: hilbert, nextPow2: nextPow2, rng: rng, gauss: gauss, quantile: quantile,
                 CMAPS: CMAPS, simulate: simulate, luminance: luminance, field: field, colorbar: colorbar,
                 line: line, clip: clip, setText: setText, bindInputs: bindInputs, syncInputs: syncInputs, exercises: exercises,
                 FONT: FONT, MONO: MONO, INK: INK, SLATE: SLATE };
})(window);
