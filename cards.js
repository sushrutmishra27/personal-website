/* ============================================================
   Dot-matrix scenes: isometric card art, flat mini scenes, and
   the ink terrain in the home hero. Pure canvas, continuous
   motion, no dependencies. Any .scene[data-scene] gets a loop.
   ============================================================ */
(function () {
  var REDUCE = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  var GREEN = [53, 224, 138];

  // ordered 4x4 Bayer matrix -> halftone density
  var BAYER = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  function bayer(i, j) { return (BAYER[((i & 3) << 2) + (j & 3)] + 0.5) / 16; }

  // isometric projection. o = {cx, cy, u}
  function iso(o, x, y, z) {
    return [o.cx + (x - y) * o.u, o.cy + (x + y) * o.u * 0.5 - z * o.u];
  }

  function grey(v) { return 'rgba(' + v + ',' + (v + 5) + ',' + (v + 9) + ',1)'; }
  function greenA(a) { return 'rgba(' + GREEN[0] + ',' + GREEN[1] + ',' + GREEN[2] + ',' + a + ')'; }

  /* Draw one dithered isometric box.
     origin grid (ox,oy), footprint w x d, height h.
     cfg: {step, dot, scanZ (for green sweep), greenAll, light} */
  function ditherBox(ctx, o, ox, oy, w, d, h, t, cfg) {
    cfg = cfg || {};
    var step = cfg.step || 0.34, dot = cfg.dot || 1.7;
    var scanZ = cfg.scanZ == null ? -999 : cfg.scanZ;
    var band = cfg.band || 0.7;
    var i, j, a, b, p, bright, tw, near, g, v;

    function pt(x, y, z, base, ia, ib, faceV) {
      tw = 0.86 + 0.14 * Math.sin(t * 0.0026 + ia * 1.9 + ib * 2.7 + (cfg.ph || 0));
      bright = base * tw;
      if (bright < bayer(ia, ib)) return;
      p = iso(o, x, y, z);
      near = Math.abs(z - scanZ);
      if (cfg.greenAll || near < band) {
        g = cfg.greenAll ? 0.85 : (1 - near / band);
        ctx.fillStyle = greenA(0.45 + 0.55 * g);
      } else {
        ctx.fillStyle = grey(faceV);
      }
      ctx.fillRect(p[0] - dot / 2, p[1] - dot / 2, dot, dot);
    }

    // right face (x = ox+w) - darkest
    for (a = 0; a <= d + 1e-6; a += step) for (b = 0; b <= h + 1e-6; b += step) {
      i = Math.round(a / step); j = Math.round(b / step);
      pt(ox + w, oy + a, b, 0.52, i, j, 148);
    }
    // left face (y = oy+d) - mid
    for (a = 0; a <= w + 1e-6; a += step) for (b = 0; b <= h + 1e-6; b += step) {
      i = Math.round(a / step); j = Math.round(b / step);
      pt(ox + a, oy + d, b, 0.74, i, j, 198);
    }
    // top face (z = h) - brightest
    for (a = 0; a <= w + 1e-6; a += step) for (b = 0; b <= d + 1e-6; b += step) {
      i = Math.round(a / step); j = Math.round(b / step);
      pt(ox + a, oy + a * 0 + b, h, 1.0, i, j, 238);
    }
  }

  /* A flat dithered "ground node" (diamond pad) at grid (ox,oy), radius r. */
  function ditherPad(ctx, o, ox, oy, r, t, active, ph) {
    var step = 0.34, dot = 1.6, a, b, i, j, p, d2, base, tw;
    for (a = -r; a <= r + 1e-6; a += step) for (b = -r; b <= r + 1e-6; b += step) {
      d2 = Math.abs(a) + Math.abs(b);
      if (d2 > r) continue;
      i = Math.round(a / step); j = Math.round(b / step);
      tw = 0.78 + 0.22 * Math.sin(t * 0.003 + i * 2.1 + j * 1.7 + (ph || 0));
      base = (1 - d2 / r * 0.5) * tw;
      if (base < bayer(i, j)) continue;
      p = iso(o, ox + a, oy + b, 0);
      if (active && d2 < r * 0.5) ctx.fillStyle = greenA(0.55 + 0.45 * Math.sin(t * 0.004 + ph));
      else ctx.fillStyle = grey(150 + Math.round(70 * (1 - d2 / r)));
      ctx.fillRect(p[0] - dot / 2, p[1] - dot / 2, dot, dot);
    }
  }

  /* connector line in screen space with a traveling green pulse */
  function wire(ctx, p0, p1, t, phase, speed) {
    ctx.strokeStyle = greenA(0.22); ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.moveTo(p0[0], p0[1]); ctx.lineTo(p1[0], p1[1]); ctx.stroke();
    var k = (((t * (speed || 0.0006)) + phase) % 1 + 1) % 1;
    var px = p0[0] + (p1[0] - p0[0]) * k, py = p0[1] + (p1[1] - p0[1]) * k;
    var r = 7, grd = ctx.createRadialGradient(px, py, 0, px, py, r);
    grd.addColorStop(0, greenA(0.95)); grd.addColorStop(1, greenA(0));
    ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(px, py, r, 0, 6.2832); ctx.fill();
  }

  // number label above a tower, with a dashed connector line down to its top
  function towerLabel(ctx, cx, topY, numY, num, sub, green) {
    var col = green ? greenA(0.95) : 'rgba(216,222,229,0.95)';
    ctx.strokeStyle = green ? greenA(0.55) : 'rgba(176,184,192,0.4)';
    ctx.lineWidth = 1.2; ctx.setLineDash([2, 3]);
    ctx.beginPath(); ctx.moveTo(cx, numY + 20); ctx.lineTo(cx, topY - 3); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = col; ctx.beginPath(); ctx.arc(cx, topY - 3, 2.4, 0, 6.2832); ctx.fill();
    ctx.textAlign = 'center';
    ctx.font = '700 16px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = col; ctx.fillText(num, cx, numY);
    ctx.font = '600 9px "JetBrains Mono", ui-monospace, monospace';
    ctx.fillStyle = 'rgba(150,160,170,0.92)'; ctx.fillText(sub, cx, numY + 13);
  }

  /* ---------------- SCENES ---------------- */
  var scenes = {};

  // Bito: two dithered towers, base agent vs AI Architect (taller, green scan),
  // each capped with its real SWE-Bench Pro score and a connector line.
  scenes.bito = function (ctx, t, W, H) {
    var u = H / 16, hA = 3.5, hB = 5.0;
    var oA = { cx: W * 0.34, cy: H * 0.87 + Math.sin(t * 0.0016) * 2.0, u: u };
    ditherBox(ctx, oA, 0, 0, 2.3, 2.3, hA, t, { ph: 0 });
    var oB = { cx: W * 0.66, cy: H * 0.87 + Math.sin(t * 0.0016 + 1.1) * 2.0, u: u };
    var scanZ = (((t * 0.00020) % 1) + 1) % 1 * (hB + 1.4);
    ditherBox(ctx, oB, 0, 0, 2.3, 2.3, hB, t, { ph: 1.3, scanZ: scanZ, band: 0.9 });
    var tight = W < 250;                                 // small thumbnails get shorter captions
    towerLabel(ctx, oA.cx, iso(oA, 1.15, 1.15, hA)[1], H * 0.19, '51.9%', tight ? 'base' : 'base agent', false);
    towerLabel(ctx, oB.cx, iso(oB, 1.15, 1.15, hB)[1], H * 0.19, '70.1%', tight ? '+ Architect' : '+ AI Architect', true);
  };

  // Devable: central query node -> 4 channel pads, pulsing wires
  scenes.devable = function (ctx, t, W, H) {
    var u = H / 15;
    var cen = { cx: W * 0.5, cy: H * 0.40 + Math.sin(t * 0.0018) * 2, u: u };
    var pads = [
      { x: W * 0.16, ph: 0.0 }, { x: W * 0.385, ph: 0.25 },
      { x: W * 0.615, ph: 0.5 }, { x: W * 0.84, ph: 0.75 }
    ];
    var cp = iso(cen, 0.7, 0.7, 1.3);
    pads.forEach(function (pd, idx) {
      var o = { cx: pd.x, cy: H * 0.66 + Math.sin(t * 0.0022 + idx) * 1.6, u: u };
      wire(ctx, cp, iso(o, 0, 0, 0.2), t, pd.ph, 0.0007);
    });
    // center node (small box)
    ditherBox(ctx, cen, 0, 0, 1.4, 1.4, 1.3, t, { step: 0.32, dot: 1.6, greenAll: false, ph: 2 });
    pads.forEach(function (pd, idx) {
      var o = { cx: pd.x, cy: H * 0.66 + Math.sin(t * 0.0022 + idx) * 1.6, u: u };
      var active = (Math.floor(t * 0.0007) % 4) === idx;
      ditherPad(ctx, o, 0, 0, 2.5, t, active, idx);
    });
  };

  // Building in public: rising skyline of dithered towers + climbing green signal
  scenes.impressions = function (ctx, t, W, H) {
    var u = H / 17, n = 6;
    var base = H * 0.86, tops = [];
    var heights = [1.4, 2.1, 2.0, 3.0, 4.1, 5.4];
    for (var k = 0; k < n; k++) {
      var o = { cx: W * (0.20 + k * 0.12), cy: base + Math.sin(t * 0.0015 + k * 0.6) * 1.8, u: u };
      var h = heights[k] * (0.96 + 0.04 * Math.sin(t * 0.002 + k));
      var isLast = k === n - 1;
      ditherBox(ctx, o, 0, 0, 1.2, 1.2, h, t, { step: 0.34, dot: 1.6, greenAll: isLast, ph: k });
      tops.push(iso(o, 0.6, 0.6, h));
    }
    // climbing green line across tops with a running pulse
    ctx.strokeStyle = greenA(0.5); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(tops[0][0], tops[0][1]);
    for (var m = 1; m < tops.length; m++) ctx.lineTo(tops[m][0], tops[m][1]);
    ctx.stroke();
    var seg = (t * 0.0009) % (tops.length - 1), si = Math.floor(seg), f = seg - si;
    var pa = tops[si], pb = tops[si + 1] || tops[si];
    var px = pa[0] + (pb[0] - pa[0]) * f, py = pa[1] + (pb[1] - pa[1]) * f;
    var grd = ctx.createRadialGradient(px, py, 0, px, py, 8);
    grd.addColorStop(0, greenA(1)); grd.addColorStop(1, greenA(0));
    ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(px, py, 8, 0, 6.2832); ctx.fill();
  };

  // Virtu3D: a dithered product monolith with a green scan, orbiting spark
  scenes.virtu = function (ctx, t, W, H) {
    var u = H / 13;
    var o = { cx: W * 0.5, cy: H * 0.85 + Math.sin(t * 0.0016) * 2.6, u: u };
    var h = 4.6, scanZ = (((t * 0.00022) % 1) + 1) % 1 * (h + 1.3);
    ditherBox(ctx, o, 0, 0, 2.9, 2.9, h, t, { scanZ: scanZ, band: 0.85 });
    // orbiting spark around the top
    var ang = t * 0.0014, top = iso(o, 1.3, 1.3, h);
    var sx = top[0] + Math.cos(ang) * u * 2.4, sy = top[1] + Math.sin(ang) * u * 1.2 - u * 0.6;
    var grd = ctx.createRadialGradient(sx, sy, 0, sx, sy, 6);
    grd.addColorStop(0, greenA(0.95)); grd.addColorStop(1, greenA(0));
    ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(sx, sy, 6, 0, 6.2832); ctx.fill();
  };

  // Chirag: ascending dithered towers, last ones green (follower growth loop)
  scenes.chirag = function (ctx, t, W, H) {
    var u = H / 17, n = 6, base = H * 0.86;
    var grow = 0.5 + 0.5 * Math.sin(t * 0.0009 - 1.2); // 0..1 loop
    for (var k = 0; k < n; k++) {
      var o = { cx: W * (0.18 + k * 0.125), cy: base + Math.sin(t * 0.0016 + k * 0.5) * 1.4, u: u };
      var target = 1.1 + k * 0.85;
      var h = target * (0.7 + 0.3 * Math.min(1, grow * (n) - k)); // builds left->right
      if (h < 0.5) h = 0.5;
      var gr = k >= n - 2;
      ditherBox(ctx, o, 0, 0, 1.15, 1.15, h, t, { step: 0.34, dot: 1.6, greenAll: gr, ph: k });
    }
  };

  // Jake: ascending dithered staircase with a green pulse climbing it
  scenes.jake = function (ctx, t, W, H) {
    var u = H / 16, n = 5, base = H * 0.84;
    var tops = [];
    for (var k = 0; k < n; k++) {
      var o = { cx: W * (0.24 + k * 0.13), cy: base + Math.sin(t * 0.0015 + k * 0.7) * 1.3, u: u };
      var h = 0.9 + k * 1.05;
      var lit = (Math.floor(t * 0.0016) % n) === k;
      ditherBox(ctx, o, 0, 0, 1.15, 1.15, h, t, { step: 0.34, dot: 1.6, greenAll: lit, ph: k });
      tops.push(iso(o, 0.58, 0.58, h));
    }
    // arrow signal rising along the steps
    var seg = (t * 0.0011) % (n - 1), si = Math.floor(seg), f = seg - si;
    var pa = tops[si], pb = tops[si + 1] || tops[si];
    var px = pa[0] + (pb[0] - pa[0]) * f, py = pa[1] + (pb[1] - pa[1]) * f;
    var grd = ctx.createRadialGradient(px, py, 0, px, py, 9);
    grd.addColorStop(0, greenA(1)); grd.addColorStop(1, greenA(0));
    ctx.fillStyle = grd; ctx.beginPath(); ctx.arc(px, py, 9, 0, 6.2832); ctx.fill();
  };

  // Hutte: monthly organic traffic as towers, 1.2K at the start to 19K at the end
  scenes.hutte = function (ctx, t, W, H) {
    var u = H / 17, n = 8, base = H * 0.86, first, last;
    for (var k = 0; k < n; k++) {
      var o = { cx: W * (0.15 + k * 0.1), cy: base + Math.sin(t * 0.0015 + k * 0.6) * 1.5, u: u };
      var h = 0.5 * Math.pow(10.5, k / (n - 1)) * (0.97 + 0.03 * Math.sin(t * 0.002 + k));
      ditherBox(ctx, o, 0, 0, 1.0, 1.0, h, t, { step: 0.34, dot: 1.6, greenAll: k === n - 1, ph: k });
      if (k === 0) first = [o.cx, iso(o, 0.5, 0.5, h)[1]];
      if (k === n - 1) last = [o.cx, iso(o, 0.5, 0.5, h)[1]];
    }
    towerLabel(ctx, first[0], first[1], H * 0.56, '1.2K', 'visits/mo', false);
    towerLabel(ctx, last[0], last[1], H * 0.2, '19K', 'visits/mo', true);
  };

  // The viral tweet: one post in the middle, ripples going out, 27 outlets lighting up as each ripple reaches them
  scenes['m-viral'] = function (ctx, t, W, H) {
    var cx = W * 0.5, cy = H * 0.52, i, r, ks = [];
    for (r = 0; r < 3; r++) {
      var k = (t * 0.00032 + r / 3) % 1; ks.push(k);
      ctx.strokeStyle = greenA(0.4 * (1 - k)); ctx.lineWidth = 1.4;
      ctx.beginPath(); ctx.ellipse(cx, cy, Math.max(1, k * W * 0.5), Math.max(1, k * H * 0.48), 0, 0, 6.2832); ctx.stroke();
    }
    for (i = 0; i < 27; i++) {
      var ring = i < 10 ? 0 : 1, cnt = ring ? 17 : 10, idx = ring ? i - 10 : i;
      var a = idx / cnt * 6.2832 + ring * 0.2 + t * 0.00005 * (ring ? -1 : 1);
      var x = cx + Math.cos(a) * W * (ring ? 0.42 : 0.27), y = cy + Math.sin(a) * H * (ring ? 0.38 : 0.25);
      var dist = ring ? 0.82 : 0.54, glow = 0;
      for (r = 0; r < 3; r++) glow = Math.max(glow, 1 - Math.abs(ks[r] - dist - 0.06) / 0.12);
      ctx.fillStyle = glow > 0 ? greenA(0.35 + 0.65 * glow) : 'rgba(160,168,176,.5)';
      rr(ctx, x - 6, y - 4, 12, 8, 2.5); ctx.fill();
    }
    ctx.fillStyle = 'rgba(236,240,244,.96)'; rr(ctx, cx - 36, cy - 19, 72, 38, 8); ctx.fill();
    ctx.fillStyle = 'rgba(7,10,13,.9)'; ctx.beginPath(); ctx.arc(cx - 23, cy - 6, 5.5, 0, 6.2832); ctx.fill();
    rr(ctx, cx - 12, cy - 10, 36, 4.5, 2); ctx.fill();
    ctx.fillStyle = 'rgba(7,10,13,.45)'; rr(ctx, cx - 28, cy + 3, 54, 4, 2); ctx.fill(); rr(ctx, cx - 28, cy + 10, 34, 4, 2); ctx.fill();
  };

  // AI search ranking: five brands in a list, the green one climbs from fifth to third and holds there
  scenes['m-rank'] = function (ctx, t, W, H) {
    var n = 5, rh = H * 0.115, gap = H * 0.045, top = (H - (n * rh + (n - 1) * gap)) / 2, x0 = W * 0.2, bw = W * 0.62;
    var cyc = (t * 0.00014) % 1, pos = 4 - 2 * sstep(0.1, 0.55, cyc);
    function row(slot, green) {
      var y = top + slot * (rh + gap), w = bw * (0.98 - 0.13 * slot);
      ctx.fillStyle = green ? greenA(0.92) : 'rgba(150,160,170,.24)';
      rr(ctx, x0, y, w, rh, rh / 2); ctx.fill();
      if (green) { ctx.fillStyle = 'rgba(7,10,13,.85)'; ctx.beginPath(); ctx.arc(x0 + rh / 2, y + rh / 2, rh * 0.22, 0, 6.2832); ctx.fill(); }
    }
    ctx.font = '600 ' + Math.max(8, Math.round(rh * 0.52)) + 'px "JetBrains Mono", ui-monospace, monospace';
    ctx.textBaseline = 'middle'; ctx.textAlign = 'right';
    for (var s = 0; s < n; s++) {
      ctx.fillStyle = (s === 2 && pos < 2.1) ? '#43e58f' : 'rgba(150,160,170,.6)';
      ctx.fillText('#' + (s + 1), x0 - 9, top + s * (rh + gap) + rh / 2 + 0.5);
    }
    for (var g = 0; g < 4; g++) row(g + Math.min(1, Math.max(0, g - pos + 1)), false);
    row(pos, true);
    ctx.textAlign = 'left'; ctx.textBaseline = 'alphabetic';
  };

  /* ---------- playful mini-scenes for Writing cards (flat, lively) ---------- */
  function rr(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
    ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
    ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // "Thou shalt not ship slop": a quality gate; good blocks pass green, slop is rejected
  scenes['w-slop'] = function (ctx, t, W, H) {
    var gateX = W * 0.58, midY = H * 0.5, n = 6, span = W * 1.05;
    ctx.strokeStyle = greenA(0.45); ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(gateX, H * 0.22); ctx.lineTo(gateX, H * 0.78); ctx.stroke();
    for (var i = 0; i < n; i++) {
      var x = (((t * 0.05) + (i * span / n)) % span) - 12;
      var slop = (i % 3 === 1), past = x > gateX, s = 9, y = midY + Math.sin(t * 0.003 + i * 1.3) * 5;
      if (slop && past) { ctx.globalAlpha = Math.max(0, 1 - (x - gateX) / (W * 0.33)); ctx.fillStyle = 'rgba(150,160,170,.7)'; y += (x - gateX) * 0.4; }
      else { ctx.globalAlpha = 1; ctx.fillStyle = past ? greenA(0.9) : 'rgba(170,178,186,.6)'; }
      rr(ctx, x - s / 2, y - s / 2, s, s, 2.5); ctx.fill();
      if (past && !slop) { ctx.strokeStyle = greenA(0.95); ctx.lineWidth = 1.4; ctx.beginPath(); ctx.moveTo(x - 2.4, y); ctx.lineTo(x - 0.4, y + 2.2); ctx.lineTo(x + 2.6, y - 2.4); ctx.stroke(); }
      ctx.globalAlpha = 1;
    }
  };

  // "Grew organic traffic from 1,200/mo": climbing sparkline with a running pulse
  scenes['w-traffic'] = function (ctx, t, W, H) {
    var n = 7, baseY = H * 0.8, topY = H * 0.2, pts = [];
    for (var i = 0; i <= n; i++) { var pr = i / n; pts.push([W * (0.08 + pr * 0.84), baseY - (baseY - topY) * pr * pr + Math.sin(t * 0.002 + i) * 3]); }
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (var m = 1; m <= n; m++) ctx.lineTo(pts[m][0], pts[m][1]);
    ctx.lineTo(pts[n][0], baseY); ctx.lineTo(pts[0][0], baseY); ctx.closePath();
    ctx.fillStyle = greenA(0.1); ctx.fill();
    ctx.strokeStyle = greenA(0.8); ctx.lineWidth = 2; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
    for (m = 1; m <= n; m++) ctx.lineTo(pts[m][0], pts[m][1]); ctx.stroke();
    var seg = (t * 0.001) % n, si = Math.floor(seg), f = seg - si, pa = pts[si], pb = pts[si + 1] || pts[si];
    var px = pa[0] + (pb[0] - pa[0]) * f, py = pa[1] + (pb[1] - pa[1]) * f;
    var g = ctx.createRadialGradient(px, py, 0, px, py, 7); g.addColorStop(0, greenA(1)); g.addColorStop(1, greenA(0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, 7, 0, 6.2832); ctx.fill();
  };

  // "SWE-Bench Pro report": two mini bars, the AI Architect one taller and green
  scenes['w-bench'] = function (ctx, t, W, H) {
    var baseY = H * 0.82, bw = W * 0.15;
    [{ x: W * 0.32, h: H * 0.34, g: false }, { x: W * 0.64, h: H * 0.58, g: true }].forEach(function (b, i) {
      var h = b.h * (0.62 + 0.38 * Math.abs(Math.sin(t * 0.0015 + i)));
      ctx.fillStyle = b.g ? greenA(0.85) : 'rgba(150,160,170,.55)';
      rr(ctx, b.x - bw / 2, baseY - h, bw, h, 3); ctx.fill();
    });
    ctx.strokeStyle = 'rgba(120,130,140,.4)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(W * 0.14, baseY); ctx.lineTo(W * 0.86, baseY); ctx.stroke();
  };

  // "Vibe coding has a QA problem": a bug in the stream gets caught (green ring)
  scenes['w-qa'] = function (ctx, t, W, H) {
    var n = 8, midY = H * 0.5, span = W * 1.05;
    for (var i = 0; i < n; i++) {
      var x = (((t * 0.05) + (i * span / n)) % span) - 10, bug = (i % 4 === 2), y = midY + Math.sin(t * 0.003 + i) * 6;
      ctx.fillStyle = bug ? 'rgba(232,112,112,.9)' : 'rgba(160,168,176,.55)';
      ctx.beginPath(); ctx.arc(x, y, 4, 0, 6.2832); ctx.fill();
      if (bug) { var ring = 5 + 2 * Math.abs(Math.sin(t * 0.004 + i)); ctx.strokeStyle = greenA(0.9); ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(x, y, ring, 0, 6.2832); ctx.stroke(); }
    }
  };

  // "Salesforce Flow guide": a small node flow with a pulse traveling through
  scenes['w-flow'] = function (ctx, t, W, H) {
    var nodes = [[W * 0.16, H * 0.5], [W * 0.42, H * 0.28], [W * 0.42, H * 0.72], [W * 0.68, H * 0.5], [W * 0.88, H * 0.5]];
    var edges = [[0, 1], [0, 2], [1, 3], [2, 3], [3, 4]];
    edges.forEach(function (e, i) { wire(ctx, nodes[e[0]], nodes[e[1]], t, i * 0.2, 0.0009); });
    nodes.forEach(function (nd, i) {
      ctx.fillStyle = (Math.floor(t * 0.001) % nodes.length) === i ? greenA(0.95) : 'rgba(170,178,186,.72)';
      ctx.beginPath(); ctx.arc(nd[0], nd[1], 5, 0, 6.2832); ctx.fill();
    });
  };

  // "Jest testing guide": a test checklist ticking green, row by row, on a loop
  scenes['w-test'] = function (ctx, t, W, H) {
    var rows = 3, x0 = W * 0.2, y0 = H * 0.3, gap = H * 0.22, lineW = W * 0.48;
    for (var i = 0; i < rows; i++) {
      var y = y0 + i * gap, lit = ((t * 0.0012) % (rows + 1)) > i + 0.5;
      ctx.strokeStyle = lit ? greenA(0.9) : 'rgba(140,150,160,.5)'; ctx.lineWidth = 1.6;
      rr(ctx, x0 - 11, y - 6, 12, 12, 3); ctx.stroke();
      if (lit) { ctx.strokeStyle = greenA(0.95); ctx.beginPath(); ctx.moveTo(x0 - 9, y); ctx.lineTo(x0 - 6, y + 3); ctx.lineTo(x0 - 1, y - 3); ctx.stroke(); }
      ctx.fillStyle = lit ? greenA(0.3) : 'rgba(120,130,140,.3)';
      rr(ctx, x0 + 9, y - 3, lineW * (0.6 + 0.4 * ((i + 1) / rows)), 6, 3); ctx.fill();
    }
  };

  /* ---------- project thumbnails (flat, same language as the writing scenes) ---------- */

  // VCMedia Labs: an agency hub with 15 client nodes in orbit, each one lighting up in turn
  scenes['m-agency'] = function (ctx, t, W, H) {
    var cx = W * 0.5, cy = H * 0.52, n = 15, rx = W * 0.34, ry = H * 0.32;
    var lit = Math.floor(t * 0.0022) % n, rot = t * 0.00012;
    for (var i = 0; i < n; i++) {
      var a = rot + i / n * 6.2832, x = cx + Math.cos(a) * rx, y = cy + Math.sin(a) * ry;
      var on = i === lit;
      ctx.strokeStyle = on ? greenA(0.55) : 'rgba(150,160,170,.13)'; ctx.lineWidth = 1;
      ctx.beginPath(); ctx.moveTo(cx, cy); ctx.lineTo(x, y); ctx.stroke();
      ctx.fillStyle = on ? greenA(0.95) : 'rgba(170,178,186,.62)';
      ctx.beginPath(); ctx.arc(x, y, on ? 4.6 : 3.2, 0, 6.2832); ctx.fill();
      if (on) {
        var k = (t * 0.0022) % 1, px = cx + (x - cx) * k, py = cy + (y - cy) * k;
        var g = ctx.createRadialGradient(px, py, 0, px, py, 7); g.addColorStop(0, greenA(1)); g.addColorStop(1, greenA(0));
        ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, 7, 0, 6.2832); ctx.fill();
      }
    }
    ctx.fillStyle = 'rgba(232,238,244,.92)'; rr(ctx, cx - 9, cy - 9, 18, 18, 5); ctx.fill();
    ctx.fillStyle = 'rgba(7,10,13,.9)'; rr(ctx, cx - 4, cy - 4, 8, 8, 2); ctx.fill();
  };

  // DevBytes: a feed of short news cards scrolling up, the fresh one tagged green
  scenes['m-news'] = function (ctx, t, W, H) {
    var cw = W * 0.56, ch = H * 0.2, gap = H * 0.07, x = (W - cw) / 2, pitch = ch + gap;
    var off = (t * 0.018) % pitch, widths = [0.82, 0.6, 0.74, 0.5, 0.68];
    for (var i = -1; i < 5; i++) {
      var y = H * 0.1 + i * pitch - off + pitch;
      var idx = (((i + Math.floor(t * 0.018 / pitch)) % 5) + 5) % 5;
      var edge = Math.min(1, Math.max(0, Math.min(y + ch, H - y) / (H * 0.3)));
      ctx.globalAlpha = edge;
      ctx.strokeStyle = 'rgba(150,160,170,.3)'; ctx.lineWidth = 1; ctx.fillStyle = 'rgba(20,26,32,.9)';
      rr(ctx, x, y, cw, ch, 6); ctx.fill(); ctx.stroke();
      ctx.fillStyle = idx === 0 ? greenA(0.9) : 'rgba(150,160,170,.55)';
      rr(ctx, x + 10, y + ch * 0.24, 22, 5, 2.5); ctx.fill();
      ctx.fillStyle = 'rgba(190,198,206,.5)';
      rr(ctx, x + 10, y + ch * 0.58, (cw - 20) * widths[idx], 5, 2.5); ctx.fill();
      ctx.globalAlpha = 1;
    }
  };

  // GitHub side projects: a contribution grid with a green sweep moving across it
  scenes['m-code'] = function (ctx, t, W, H) {
    var rows = 6, cell = Math.min(H * 0.105, W / 26), gap = cell * 0.34, cols = Math.floor((W * 0.84) / (cell + gap));
    var x0 = (W - cols * (cell + gap) + gap) / 2, y0 = (H - rows * (cell + gap) + gap) / 2;
    var sweep = ((t * 0.0045) % (cols + 8)) - 4;
    for (var c = 0; c < cols; c++) for (var r = 0; r < rows; r++) {
      var n = Math.sin(c * 12.9898 + r * 78.233) * 43758.5453; n = n - Math.floor(n);
      var lvl = n > 0.78 ? 0.85 : n > 0.55 ? 0.5 : n > 0.3 ? 0.22 : 0;
      var d = Math.abs(c - sweep), boost = d < 3 ? (1 - d / 3) : 0;
      var a = Math.min(1, lvl + boost * 0.7);
      ctx.fillStyle = a > 0.04 ? greenA(0.12 + a * 0.85) : 'rgba(150,160,170,.12)';
      rr(ctx, x0 + c * (cell + gap), y0 + r * (cell + gap), cell, cell, cell * 0.24); ctx.fill();
    }
  };

  // About band: code on the left turns into a growth chart on the right
  scenes.devmark = function (ctx, t, W, H) {
    var lx = W * 0.07, lw = W * 0.24, y0 = H * 0.3, gap = H * 0.105, lh = Math.max(4, H * 0.028);
    var widths = [0.5, 0.86, 0.7, 0.42, 0.78, 0.58], indent = [0, 1, 1, 2, 1, 0];
    var typed = (t * 0.0011) % (widths.length + 2.2), i, w;
    for (i = 0; i < widths.length; i++) {
      var k = Math.min(1, Math.max(0, typed - i)), ix = lx + indent[i] * W * 0.022;
      if (k <= 0) continue;
      w = lw * widths[i] * k;
      ctx.fillStyle = i === 1 || i === 4 ? greenA(0.6) : 'rgba(160,168,176,.5)';
      rr(ctx, ix, y0 + i * gap, Math.max(3, w), lh, lh / 2); ctx.fill();
      if (k < 1 && Math.sin(t * 0.012) > 0) { ctx.fillStyle = 'rgba(236,240,244,.9)'; ctx.fillRect(ix + w + 3, y0 + i * gap - 2, 2, lh + 4); }
    }
    [0.38, 0.5, 0.62].forEach(function (yy, n) { wire(ctx, [W * 0.385, H * yy], [W * 0.6, H * 0.5], t, n * 0.33, 0.0005); });
    var bx = W * 0.64, bw = W * 0.032, bg = W * 0.05, baseY = H * 0.8, hs = [0.14, 0.2, 0.19, 0.3, 0.41, 0.52], tops = [];
    for (i = 0; i < hs.length; i++) {
      var h = H * hs[i] * (0.8 + 0.2 * Math.sin(t * 0.0016 + i * 0.9));
      ctx.fillStyle = i >= hs.length - 2 ? greenA(0.85) : 'rgba(150,160,170,.5)';
      rr(ctx, bx + i * bg, baseY - h, bw, h, 3); ctx.fill();
      tops.push([bx + i * bg + bw / 2, baseY - h - H * 0.07]);
    }
    ctx.strokeStyle = greenA(0.7); ctx.lineWidth = 1.8; ctx.lineJoin = 'round';
    ctx.beginPath(); ctx.moveTo(tops[0][0], tops[0][1]);
    for (i = 1; i < tops.length; i++) ctx.lineTo(tops[i][0], tops[i][1]);
    ctx.stroke();
    var seg = (t * 0.001) % (tops.length - 1), si = Math.floor(seg), f = seg - si, pa = tops[si], pb = tops[si + 1] || tops[si];
    var px = pa[0] + (pb[0] - pa[0]) * f, py = pa[1] + (pb[1] - pa[1]) * f;
    var g = ctx.createRadialGradient(px, py, 0, px, py, 8); g.addColorStop(0, greenA(1)); g.addColorStop(1, greenA(0));
    ctx.fillStyle = g; ctx.beginPath(); ctx.arc(px, py, 8, 0, 6.2832); ctx.fill();
    ctx.strokeStyle = 'rgba(120,130,140,.35)'; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(bx - W * 0.012, baseY); ctx.lineTo(bx + hs.length * bg, baseY); ctx.stroke();
  };

  /* ---------- HOME HERO: halftone bar charts and one growth curve ----------
     Five layers of bar charts slide past a fixed dot lattice at different speeds,
     each bar breathing up and down. Over them runs the growth curve with the four
     stops content actually makes: ship it, rank it, get cited, book pipeline. */
  function hash2(i, j) { var n = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return n - Math.floor(n); }
  function vnoise(x, y) {
    var xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    var u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    var a = hash2(xi, yi), b = hash2(xi + 1, yi), c = hash2(xi, yi + 1), d = hash2(xi + 1, yi + 1);
    return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v;
  }
  function sstep(a, b, x) { x = Math.min(1, Math.max(0, (x - a) / (b - a))); return x * x * (3 - 2 * x); }
  function ridge1(i, u) {
    var a = 1 - Math.abs(2 * vnoise(u, i * 3.1 + 0.5) - 1);
    var b = 1 - Math.abs(2 * vnoise(u * 2.3, i * 5.7 + 9.5) - 1);
    return Math.pow(a * 0.7 + b * 0.3, 1.2);
  }

  var HN = 5, BAR = { tone: 1, edge: 0, gap: 0 };
  function barCrest(i, x, t, W, H) {
    var k = i / (HN - 1), bw = 24 + 10 * i, f = 0.0019 * (1 + 0.35 * i);
    var shift = t * (0.0035 + 0.004 * i) + i * 517, xb = x + shift;
    var bi = Math.floor(xb / bw), within = xb - bi * bw;
    var base = H * (0.58 + 0.105 * i), amp = H * (0.46 - 0.05 * i);
    BAR.tone = 0.5 + 0.5 * hash2(bi, i * 7 + 1);
    BAR.edge = within > bw - 6 ? 1 : 0;                  // the bar's shaded side
    BAR.gap = within < 5 ? 1 : 0;                        // the slot between bars
    if (BAR.gap) return base;
    var p = ((bi + 0.5) * bw - shift) / W, g = 0.82 - 0.36 * k;
    var env = (1 - g) + g * sstep(-0.05, 0.9, p);        // taller to the right: growth
    var breathe = 0.84 + 0.16 * Math.sin(t * 0.0012 + bi * 1.7 + i * 2.1);
    return base - H * 0.025 - amp * env * ridge1(i, (bi + 0.5) * bw * f + i * 37.7) * breathe;
  }
  function growthY(p, t, H) { return H * (0.93 - 0.6 * Math.pow(p, 2.1)) + Math.sin(p * 9 + t * 0.0006) * H * 0.01; }

  var STOPS = [[0.1, 'ship the content', 'ship'], [0.36, 'rank on Google', 'rank'], [0.61, 'get cited by AI', 'get cited'], [0.85, 'book the pipeline', 'pipeline']];

  scenes.hero = function (ctx, t, W, H) {
    var g = W > 1000 ? 5 : 4, dot = W > 1000 ? 1.75 : 1.5, big = g * 0.76;
    var cols = Math.ceil(W / g) + 1, rows = Math.ceil(H / g) + 1;
    var cy = new Float32Array(HN), tn = new Float32Array(HN), ed = new Uint8Array(HN), gp = new Uint8Array(HN);
    var fade = H * 0.085, c, r, i, x, y, d, dens, R;

    ctx.fillStyle = 'rgba(17,18,20,.9)';
    ctx.beginPath();
    for (c = 0; c < cols; c++) {
      x = c * g;
      var top = 1e9;
      for (i = 0; i < HN; i++) {
        cy[i] = barCrest(i, x, t, W, H); tn[i] = BAR.tone; ed[i] = BAR.edge; gp[i] = BAR.gap;
        if (cy[i] < top) top = cy[i];
      }
      for (r = Math.max(0, Math.floor(top / g)); r < rows; r++) {
        y = r * g + g * 0.5;
        for (i = HN - 1; i >= 0; i--) if (y >= cy[i]) break;
        if (i < 0) continue;
        d = y - cy[i];
        var tone = 0.14 + 0.86 * Math.pow(i / (HN - 1), 1.2);
        dens = tone * (0.2 + 0.8 * Math.exp(-d / fade)) * (0.5 + 0.62 * tn[i]);
        if (ed[i]) dens *= 1.55;
        if (gp[i]) dens *= 0.45;
        else if (d < g) dens = Math.max(dens, 0.36 + 0.6 * tone);                        // a firm top edge
        if (dens < 0.42) {
          if (dens / 0.42 < bayer(c, r)) continue;
          ctx.rect(x - dot / 2, y - dot / 2, dot, dot);
        } else {
          R = (dot + (big - dot) * Math.min(1, (dens - 0.42) / 0.5)) / 2;
          ctx.moveTo(x + R, y); ctx.arc(x, y, R, 0, 6.2832);
        }
      }
    }
    ctx.fill();

    // the growth curve: a paper halo first so it stays readable over the dots
    var n = 90, k, px, py;
    function trace() { ctx.beginPath(); for (k = 0; k <= n; k++) { px = k / n * W; py = growthY(k / n, t, H); if (k) ctx.lineTo(px, py); else ctx.moveTo(px, py); } }
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    trace(); ctx.strokeStyle = 'rgba(243,242,238,.92)'; ctx.lineWidth = 8; ctx.stroke();
    trace(); ctx.strokeStyle = '#0b8f63'; ctx.lineWidth = 2.6; ctx.stroke();

    var pos = (t * 0.00007) % 1, small = W < 700;
    ctx.font = '600 ' + (small ? 10 : 11.5) + 'px "JetBrains Mono", ui-monospace, monospace';
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left';
    STOPS.forEach(function (st, idx) {
      var sx = st[0] * W, sy = growthY(st[0], t, H), on = pos >= st[0] - 0.01 && pos < st[0] + 0.17;
      var label = '0' + (idx + 1) + '  ' + (small ? st[2] : st[1]);
      var tw = ctx.measureText(label).width, pw = tw + 22, ph = small ? 22 : 26;
      var bx = Math.min(W - pw - 8, Math.max(8, sx - pw / 2)), by = sy - ph - 16;
      ctx.strokeStyle = on ? '#0b8f63' : 'rgba(17,18,20,.5)'; ctx.lineWidth = 1.2; ctx.setLineDash([2, 3]);
      ctx.beginPath(); ctx.moveTo(sx, by + ph); ctx.lineTo(sx, sy - 6); ctx.stroke(); ctx.setLineDash([]);
      ctx.fillStyle = on ? '#111214' : 'rgba(251,250,248,.97)';
      rr(ctx, bx, by, pw, ph, 8); ctx.fill();
      ctx.strokeStyle = on ? '#111214' : 'rgba(17,18,20,.28)'; ctx.lineWidth = 1; ctx.stroke();
      ctx.fillStyle = on ? '#43e58f' : '#111214'; ctx.fillText(label, bx + 11, by + ph / 2 + 0.5);
      ctx.fillStyle = '#f3f2ee'; ctx.beginPath(); ctx.arc(sx, sy, 5.5, 0, 6.2832); ctx.fill();
      ctx.strokeStyle = '#0b8f63'; ctx.lineWidth = 2.2; ctx.stroke();
      if (on) { ctx.fillStyle = '#0b8f63'; ctx.beginPath(); ctx.arc(sx, sy, 2.4, 0, 6.2832); ctx.fill(); }
    });

    px = pos * W; py = growthY(pos, t, H);
    var gl = ctx.createRadialGradient(px, py, 0, px, py, 15);
    gl.addColorStop(0, 'rgba(18,190,128,.8)'); gl.addColorStop(1, 'rgba(18,190,128,0)');
    ctx.fillStyle = gl; ctx.beginPath(); ctx.arc(px, py, 15, 0, 6.2832); ctx.fill();
    ctx.fillStyle = '#0b8f63'; ctx.beginPath(); ctx.arc(px, py, 4.2, 0, 6.2832); ctx.fill();
    ctx.textBaseline = 'alphabetic';
  };
  scenes.hero.fps = 30;

  /* ---------------- RUNTIME ---------------- */
  function setup(el) {
    var name = el.getAttribute('data-scene');
    var scene = scenes[name];
    if (!scene) return;
    var canvas = el.querySelector('canvas');
    var ctx = canvas.getContext('2d');
    var W = 0, H = 0, dpr = Math.min(window.devicePixelRatio || 1, 2);
    var active = false, raf = 0;

    function resize() {
      var r = el.getBoundingClientRect();
      W = Math.max(1, r.width); H = Math.max(1, r.height);
      canvas.width = W * dpr; canvas.height = H * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    var last = -1e9, gapMs = scene.fps ? 1000 / scene.fps - 2 : 0;
    function frame(ts) {
      if (ts - last >= gapMs) { last = ts; ctx.clearRect(0, 0, W, H); scene(ctx, ts, W, H); }
      if (active) raf = requestAnimationFrame(frame);
    }
    function start() { if (!active) { active = true; raf = requestAnimationFrame(frame); } }
    function stop() { active = false; cancelAnimationFrame(raf); }

    resize();
    window.addEventListener('resize', function () { resize(); last = -1e9; if (!active) frame(performance.now()); });

    if (REDUCE) { frame(1600); return; } // single representative static frame

    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { e.isIntersecting ? start() : stop(); });
    }, { threshold: 0.05 });
    io.observe(el);
  }

  function init() {
    document.querySelectorAll('.scene[data-scene]').forEach(setup);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();
