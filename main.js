(function () {

/* Pictures and videos open larger through the shared viewer (core/src/build/zoom-script.js). */
(function () {
  document.querySelectorAll('[data-copy-addr]').forEach(function (b) {
    b.addEventListener('click', function () { if (navigator.clipboard) navigator.clipboard.writeText(b.dataset.copyAddr).then(function () { b.textContent = 'Copied'; }); });
  });
})();
(function () {
  'use strict';
  var root = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, NS = 'http://www.w3.org/2000/svg';
  var $ = function (q, e) { return [].slice.call((e || document).querySelectorAll(q)); }, clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  /* Four soles. k: stiffness, c: damping, t: thickness, give: how much of the load the sole takes (the letter takes the rest).
     Lengths are in letter heights and seconds, so every size lands the same way. */
  var M = {
    standard: { k: 620, c: 17, t: 44, give: 0.5 },
    foam: { k: 190, c: 25, t: 104, give: 1 },
    carbon: { k: 2600, c: 26, t: 20, give: 0.2 },
    air: { k: 330, c: 5.2, t: 84, give: 0.8 }
  }, G = 15;
  // One fall, worked out ahead: the height of the letter's foot and the load, 120 steps a second.
  var cache = {};
  function fall(kind, h) {
    var key = kind + h; if (cache[key]) return cache[key];
    var m = M[kind], y = h, v = 0, eq = G / m.k, ys = [], fs = [], dt = 1 / 960, n = 0, calm = 0;
    while (n < 960 * 3.2) {
      var f = y < 0 ? Math.max(0, -m.k * y - m.c * v) : 0; v += (f - G) * dt; y += v * dt;
      if (n % 8 === 0) { ys.push(y + (y < 0 ? eq : eq * Math.max(0, 1 - y / 0.1))); fs.push(Math.max(0, (y < 0 ? -y : 0) - eq)); calm = Math.abs(v) < 0.09 && y < 0.004 ? calm + 1 : 0; if (calm > 10) break; }
      n++;
    }
    for (var i = 1; i <= 14; i++) { ys.push(ys[ys.length - 1] * 0.7); fs.push(fs[fs.length - 1] * 0.7); } ys.push(0); fs.push(0);
    return cache[key] = { y: ys, f: fs, len: ys.length / 120 };
  }
  function at(a, t) { var i = clamp(t * 120, 0, a.length - 1), j = Math.floor(i); return j + 1 >= a.length ? a[a.length - 1] : a[j] + (a[j + 1] - a[j]) * (i - j); }
  // The letter under load: shorter, wider and heavier, on Anybody's own axes
  function pose(b, h, y, f, m, w0, sway) {
    var q = clamp(f * 3.2 * (1.25 - m.give * 0.75), 0, 0.42), dent = f * h * m.give;
    if (y > 0.001 && !q) q = -clamp(y * 0.05, 0, 0.05); // a little taller in the air
    b.style.transform = 'translate(-50%,' + (-Math.max(y, 0) * h + dent).toFixed(2) + 'px) scale(' + (1 + q * 0.32).toFixed(4) + ',' + (1 - q).toFixed(4) + ')';
    if (!sway) b.style.fontVariationSettings = q > 0.005 ? '"wdth" ' + clamp(w0 + q * 60, 50, 150).toFixed(1) + ',"wght" 900' : '';
    return dent;
  }

  /* Soles are drawn, and their top edge follows the feet on it. */
  function sole(svg) {
    var kind = svg.dataset.kind, m = M[kind], w = 0, h = 0, body = document.createElementNS(NS, 'path'), marks = document.createElementNS(NS, 'path'), s = { m: m };
    body.setAttribute('class', 'sb'); marks.setAttribute('class', 'sm'); svg.append(body, marks);
    s.size = function () { w = svg.clientWidth; h = Math.round(m.t * (innerWidth < 800 ? 0.6 : 1)); svg.style.height = h + 'px'; svg.setAttribute('viewBox', '0 0 ' + w + ' ' + h); s.draw([]); };
    s.draw = function (feet) { // feet: [x, half width, dent px]
      var d = function (x) { var o = 0; for (var i = 0; i < feet.length; i++) { var z = Math.max(0, Math.abs(x - feet[i][0]) - feet[i][1] * 0.8) / (kind === 'carbon' ? 160 : 34); o = Math.max(o, feet[i][2] * Math.exp(-z * z)); } return Math.min(o, h * 0.72); };
      var i, x, n = Math.max(24, Math.round(w / 14)), p = '', q = '';
      if (kind === 'air') { // separate cells that squash one by one
        var c = Math.max(4, Math.round(w / 92)), cw = w / c;
        for (i = 0; i < c; i++) { var a = i * cw + 3, e = d(a + cw / 2), T = e, B = h - 10, R = Math.min(26, (B - T) / 2), bulge = Math.min(3, e * 0.12); p += 'M' + (a + R - bulge) + ' ' + T + 'H' + (a + cw - 6 - R + bulge) + 'a' + R + ' ' + R + ' 0 0 1 ' + R + ' ' + R + 'V' + (B - R) + 'a' + R + ' ' + R + ' 0 0 1 ' + -R + ' ' + R + 'H' + (a + R - bulge) + 'a' + R + ' ' + R + ' 0 0 1 ' + -R + ' ' + -R + 'V' + (T + R) + 'a' + R + ' ' + R + ' 0 0 1 ' + R + ' ' + -R + 'z'; if (B - T > 26) q += 'M' + (a + R) + ' ' + (T + 11) + 'h' + (cw - 6 - 2 * R); }
        p += 'M0 ' + (h - 8) + 'H' + w + 'V' + h + 'H0z';
      } else {
        p = 'M0 ' + d(0).toFixed(1); for (i = 1; i <= n; i++) { x = i / n * w; p += 'L' + x.toFixed(1) + ' ' + d(x).toFixed(1); } p += 'V' + h + 'H0z';
        if (kind === 'foam') for (var row = 0; row < 3; row++) for (x = 22 + row % 2 * 17; x < w - 12; x += 34) { var top = d(x), yy = top + (h - top) * (0.24 + row * 0.26), rr = 5 * (h - top) / h; q += 'M' + (x - 5) + ' ' + yy.toFixed(1) + 'a5 ' + rr.toFixed(1) + ' 0 1 0 10 0a5 ' + rr.toFixed(1) + ' 0 1 0 -10 0'; }
        if (kind === 'carbon') for (x = 0; x < w; x += 16) q += 'M' + x + ' ' + (h - 1) + 'L' + (x + 12) + ' ' + (d(x) + 1).toFixed(1);
        if (kind === 'standard') q = 'M0 ' + (h - 11) + 'H' + w;
      }
      body.setAttribute('d', p); marks.setAttribute('d', q);
    };
    s.size(); return s;
  }

  /* Titles: fit each line to the full width with the width axis, then let it fall. */
  var titles = $('.land').map(function (el) { return { el: el, lines: $('.ln', el), sole: sole(el.parentNode.querySelector('.sole')), done: reduce, t0: 0 }; });
  function fit(T) {
    var box = T.el.clientWidth; T.letters = [];
    T.el.classList.remove('set'); $('i', T.el).forEach(function (i) { i.style.width = ''; });
    var most = 0, size = 0; T.lines.forEach(function (l) { l.style.fontSize = '200px'; l.style.setProperty('--wd', 100); most = Math.max(most, l.scrollWidth); });
    size = Math.min(200 * box / most * (innerWidth < 800 ? 1.02 : 1), 330);
    T.lines.forEach(function (l, k) {
      l.style.fontSize = size + 'px'; var a = 50, b = 150, w; for (var n = 0; n < 9; n++) { w = (a + b) / 2; l.style.setProperty('--wd', w.toFixed(2)); if (l.scrollWidth > box) b = w; else a = w; }
      l.style.setProperty('--wd', a.toFixed(2)); var x0 = l.getBoundingClientRect().left, ws = $('i', l).map(function (i) { var r = i.getBoundingClientRect(); return [i, r.width, r.left - x0]; });
      ws.forEach(function (r) { r[0].style.width = r[1].toFixed(2) + 'px'; var g = r[0].firstElementChild; if (g) T.letters.push({ b: g, x: r[2] + r[1] / 2, w: r[1] / 2, low: k === T.lines.length - 1, line: k, wd: a, wait: 0 }); });
    });
    T.h = size * 0.675; T.el.classList.add('set'); T.sole.size();
    var N = T.letters.length; T.letters.forEach(function (o, i) { o.wait = (T.lines.length - 1 - o.line) * 0.34 + (i * 7 % N) / N * 0.3; });
  }
  function run(T, now) {
    var t = (now - T.t0) / 1000, kind = T.el.dataset.sole, feet = [], busy = false;
    T.letters.forEach(function (o) {
      var kd = o.low ? kind : 'carbon', c = fall(kd, 2.1), u = t - o.wait; if (u < c.len) busy = true;
      var y = u < 0 ? c.y[0] : at(c.y, u), f = u < 0 ? 0 : at(c.f, u), e = pose(o.b, T.h, y, f, M[kd], o.wd); if (o.low) feet.push([o.x, o.w, e]);
    });
    T.sole.draw(feet);
    if (!busy) { T.done = true; T.letters.forEach(function (o) { o.b.style.transform = ''; o.b.style.fontVariationSettings = ''; }); T.sole.draw([]); }
  }

  /* The drop test: five drops, driven by the scroll. */
  var drop = document.querySelector('.drop'), cols = $('.col').map(function (c) { return { b: c.querySelector('b'), air: c.querySelector('.air'), kind: c.dataset.kind, sole: sole(c.querySelector('.sole')) }; }), count = document.querySelector('.count b');

  /* Hero */
  var hero = document.querySelector('.hero'), stick = document.querySelector('.stick'), ninh = $('.ninh i'), me = document.querySelector('.me'), gp = document.querySelector('.ground path'), ground = document.querySelector('.ground'), HR = {}, heroT0 = 0, heroDone = reduce;
  var W, H, dropTop, dropLen, dropH, heroLen, raf = 0, lastY = -1, lastN = -1;
  function measure() {
    W = root.clientWidth; H = innerHeight; titles.forEach(fit); cols.forEach(function (c) { c.sole.size(); c.w = c.air.clientWidth; c.h = c.air.clientHeight; c.fs = parseFloat(getComputedStyle(c.b).fontSize) * 0.675; });
    var y = scrollY; titles.forEach(function (T) { T.top = T.el.getBoundingClientRect().top + y; T.bot = T.top + T.el.offsetHeight; });
    dropTop = drop.getBoundingClientRect().top + y; dropLen = drop.offsetHeight - H; heroLen = hero.offsetHeight - H;
    HR.g = parseFloat(getComputedStyle(stick).getPropertyValue('--ground')); HR.L = ninh.map(function (i) { return { b: i.firstElementChild, x: i.getBoundingClientRect().left + i.offsetWidth / 2, w: i.offsetWidth / 2 }; });
    HR.h = parseFloat(getComputedStyle(ninh[0]).fontSize) * 0.675; HR.wd = parseFloat(getComputedStyle(ninh[0]).getPropertyValue('--wd')); HR.foot = me.offsetLeft + me.offsetWidth * 0.17; ground.setAttribute('viewBox', '0 0 ' + W + ' ' + H); lastY = -1;
  }
  function heroGround(top, feet) {
    var p = 'M0 ' + H, n = 72; for (var i = 0; i <= n; i++) { var x = i / n * W, o = 0; feet.forEach(function (f) { var z = Math.max(0, Math.abs(x - f[0]) - f[1] * 0.8) / 46; o = Math.max(o, f[2] * Math.exp(-z * z)); }); p += 'L' + x.toFixed(1) + ' ' + (top + o).toFixed(1); }
    gp.setAttribute('d', p + 'L' + W + ' ' + H + 'z');
  }
  function heroFrame(now, y) {
    var q = reduce ? 0 : clamp(y / heroLen, 0, 1), feet = [], top = H - HR.g, busy = false;
    if (!heroDone && y > H * 0.12) heroT0 = -1e6;
    if (!heroDone) {
      var t = (now - heroT0) / 1000;
      HR.L.forEach(function (o, i) { var c = fall('foam', 1.7), u = t - 0.05 - [0.1, 0.34, 0, 0.22][i]; if (u < c.len) busy = true; feet.push([o.x, o.w, Math.min(HR.g * 0.6, pose(o.b, HR.h, u < 0 ? c.y[0] : at(c.y, u), u < 0 ? 0 : at(c.f, u), M.foam, HR.wd))]); });
      var c2 = fall('air', 1.1), u2 = t - 0.55; if (u2 < c2.len) busy = true; var yy = u2 < 0 ? c2.y[0] : at(c2.y, u2), ff = u2 < 0 ? 0 : at(c2.f, u2), dent = Math.min(HR.g * 0.75, ff * 520);
      me.style.transform = 'translateY(' + (-Math.max(yy, 0) * H * 0.62 + dent) + 'px)'; feet.push([HR.foot, 34, dent]);
      if (!busy) { heroDone = true; me.style.transform = ''; HR.L.forEach(function (o) { o.b.style.transform = ''; o.b.style.fontVariationSettings = ''; }); feet = []; }
    }
    if (heroDone && !reduce) { // the page itself is the load: scrolling presses the name into the ground
      var s = q * q * (3 - 2 * q); top = H - HR.g - (H * 1.02 - HR.g) * Math.pow(clamp((q - 0.42) / 0.58, 0, 1), 1.6);
      HR.L.forEach(function (o) { var k = clamp(q / 0.55, 0, 1); k = k * k * (3 - 2 * k); o.b.style.transform = 'translate(-50%,0) scale(' + (1 + k * 0.12) + ',' + (1 - k * 0.84) + ')'; o.b.style.fontVariationSettings = k ? '"wdth" ' + (HR.wd + k * (150 - HR.wd)).toFixed(1) + ',"wght" 900' : ''; });
      me.style.transform = 'translateY(' + (-s * H * 1.25) + 'px)'; if (q < 0.4) feet.push([HR.foot, 40, HR.g * 0.5 * Math.sin(q / 0.4 * Math.PI)]);
    }
    heroGround(top, feet); return busy;
  }
  function dropFrame(y) {
    var q = reduce ? 1 : clamp((y - dropTop) / dropLen, 0, 1), n = Math.min(4, Math.floor(q * 5)), t = q >= 1 ? 9 : (q * 5 - n) * 2.3;
    if (n !== lastN) { count.textContent = n + 1; lastN = n; }
    cols.forEach(function (c) { var hh = (c.h - c.fs - 26) / c.fs, a = fall(c.kind, Math.max(0.3, +hh.toFixed(2))), tt = Math.max(0, t - 0.12), e = pose(c.b, c.fs, at(a.y, tt), at(a.f, tt), M[c.kind], 104); c.sole.draw([[c.w / 2, c.fs * 0.42, e]]); });
  }
  function frame(now) {
    raf = 0; var y = scrollY, again = false;
    titles.forEach(function (T) { if (T.done) return; if (!T.t0) { if (T.top + (T.bot - T.top) * 0.55 < y + H && T.bot > y) T.t0 = now; else { if (!T.up) { T.up = true; T.letters.forEach(function (o) { pose(o.b, T.h, 2.1, 0, M.carbon, o.wd); }); } return; } } run(T, now); again = again || !T.done; });
    if (y < heroLen + H && (y !== lastY || !heroDone)) { if (!heroT0) heroT0 = now; again = heroFrame(now, y) || again; }
    if (y !== lastY && y > dropTop - H && y < dropTop + dropLen + H) dropFrame(y);
    lastY = y; if (again) kick();
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function start() { measure(); kick(); }
  if (reduce) root.classList.add('still');
  (document.fonts ? document.fonts.load('900 100px Anybody').then(function () { return document.fonts.ready; }) : Promise.resolve()).then(start);
  addEventListener('scroll', kick, { passive: true });
  var t; function later() { clearTimeout(t); t = setTimeout(start, 90); } addEventListener('resize', later); addEventListener('load', later);
})();
/* The 86: two numerals cut from the wall, a photo of the class behind each. Scrolling flies the camera through the 6.
   w, h: outline size; x, y, r: middle and half width of the stroke the camera goes through. */
(function () {
  'use strict';
  var GL = [{"w":576,"h":1502,"x":350,"y":720,"r":117,"d":"M288 1502Q194 1502 130 1463.5Q66 1425 33 1355Q0 1285 0 1192V930Q0 847 28.5 797Q57 747 112 710Q63 675 37.5 630.5Q12 586 12 510V276Q12 186 44 124.5Q76 63 137.5 31.5Q199 0 288 0Q380 0 441 31.5Q502 63 533 124.5Q564 186 564 276V510Q564 586 539 630.5Q514 675 464 710Q520 747 548 797Q576 847 576 930V1192Q576 1286 543 1356Q510 1426 446 1464Q382 1502 288 1502ZM288 1304Q317 1304 334.5 1289Q352 1274 356 1246Q361 1217 363.5 1167Q366 1117 366 1066Q366 1019 363.5 970Q361 921 356 890Q350 858 333.5 842Q317 826 288 826Q260 826 243.5 842Q227 858 222 890Q217 918 214 968.5Q211 1019 211 1067Q211 1116 213.5 1166.5Q216 1217 220 1246Q224 1274 245 1289Q266 1304 288 1304ZM288 614Q309 614 322.5 600.5Q336 587 342 560Q347 534 349.5 492Q352 450 352 392Q352 341 349.5 303Q347 265 342 240Q336 214 322.5 202Q309 190 288 190Q270 190 258 200.5Q246 211 240 234Q233 258 229 307.5Q225 357 225 410Q225 455 228 495.5Q231 536 236 560Q241 587 254 600.5Q267 614 288 614Z"},{"w":564,"h":1502,"x":126,"y":671,"r":127,"d":"M282 1502Q189 1502 126 1461Q63 1420 31.5 1348Q0 1276 0 1184V358Q0 278 15.5 212.5Q31 147 64.5 99.5Q98 52 152 26Q206 0 282 0Q359 0 412.5 24.5Q466 49 499.5 95Q533 141 548.5 205Q564 269 564 348V420H348Q348 349 344 297Q340 245 326 216.5Q312 188 282 188Q252 188 238 212Q224 236 220 275Q216 314 216 358V584Q230 565 260.5 549.5Q291 534 334 534Q387 534 429.5 553Q472 572 502 608.5Q532 645 548 699Q564 753 564 824V1184Q564 1277 532 1348.5Q500 1420 437 1461Q374 1502 282 1502ZM282 1314Q317 1314 332.5 1279.5Q348 1245 348 1208V810Q348 774 333 743Q318 712 283 712Q249 712 232.5 742.5Q216 773 216 812V1208Q216 1245 230.5 1279.5Q245 1314 282 1314Z"}];
  var club = document.querySelector('.club'), cv = club.querySelector('canvas'), im = ['assets/hong-duong-basketball-class-14-1600.webp', 'assets/hong-duong-basketball-class-09-1600.webp'].map(function (s) { var i = new Image(); i.src = s; return i; }), fly = club.querySelector('.fly'), band = club.querySelector('.band'), g = cv.getContext('2d');
  var root = document.documentElement, reduce = matchMedia('(prefers-reduced-motion: reduce)').matches, P = GL.map(function (c) { return new Path2D(c.d); });
  var FOCUS = [[0.5, 0.6], [0.35, 0.62]], W, H, D, wide, top, len, end, raf = 0, last = -1, R;
  var ease = function (t) { return t * t * (3 - 2 * t); }, clamp = function (t) { return Math.max(0, Math.min(1, t)); };
  function measure() {
    W = root.clientWidth; H = cv.clientHeight; D = Math.min(devicePixelRatio || 1, 1.5); wide = W > 900; cv.width = W * D; cv.height = H * D;
    top = club.getBoundingClientRect().top + scrollY; len = fly.offsetHeight * 0.98; end = band.getBoundingClientRect().top + scrollY;
    var a = GL[0], b = GL[1], h = wide ? H * 0.95 : H * 0.72, sx = wide ? 1.24 : 1, gap = W * (wide ? 0.055 : 0.03), y = wide ? (H - h) / 2 : H * 0.14, k = h / a.h, tw = (a.w + b.w) * k * sx + gap;
    if (tw > W * 0.94) { sx *= (W * 0.94 - gap) / (tw - gap); tw = W * 0.94; }
    var x = (W - tw) / 2; R = { k: k, sx: sx, at: [[x, y], [x + a.w * k * sx + gap, y]] }; last = -1;
  }
  function photo(i, z, hold) {
    var m = im[i], f = FOCUS[i]; if (!m.naturalWidth) return;
    var s = Math.max(W / m.naturalWidth, H / m.naturalHeight) * z, w = m.naturalWidth * s, h = m.naturalHeight * s;
    g.drawImage(m, Math.min(0, Math.max(W - w, W * hold - w * f[0])), Math.min(0, Math.max(H - h, H * 0.5 - h * f[1])), w, h);
  }
  function draw(p) {
    var css = getComputedStyle(root), q = clamp(p / 0.86), c = GL[1], z = Math.exp(Math.log(Math.hypot(W, H) / 2 / (c.r * R.k * Math.min(1, R.sx)) * 1.06) * Math.pow(q, 1.35)), pz = 1.03 + 0.08 * ease(p);
    g.setTransform(D, 0, 0, D, 0, 0); if (q >= 1) { photo(1, pz, 0.5); return; }
    var px = R.at[1][0] + c.x * R.k * R.sx, py = R.at[1][1] + c.y * R.k, m = ease(clamp(q * 1.15)), cx = px + (W / 2 - px) * m, cy = py + (H / 2 - py) * m;
    g.fillStyle = css.getPropertyValue('--color-deep').trim(); g.fillRect(0, 0, W, H);
    GL.forEach(function (e, j) {
      var x = cx + (R.at[j][0] - px) * z, y = cy + (R.at[j][1] - py) * z, kx = R.k * R.sx * z, ky = R.k * z; if (x > W || x + e.w * kx < 0) return;
      var hold = wide ? (R.at[j][0] + e.w * R.k * R.sx * 0.5) / W : 0.5;
      g.save(); g.translate(x, y); g.scale(kx, ky); g.clip(P[j]); g.setTransform(D, 0, 0, D, 0, 0); photo(j, pz, hold + (0.5 - hold) * j * m);
      g.translate(x, y); g.scale(kx, ky); var w = new Path2D(); w.rect(-900, -900, 3600, 3600); w.addPath(P[j], new DOMMatrix().translate(-26, 24)); g.fillStyle = css.getPropertyValue('--color-accent').trim(); g.fill(w, 'evenodd'); g.restore();
    });
  }
  function frame() { raf = 0; var y = scrollY; if (y < top - H || y > end || y === last) return; var p = reduce ? 0 : clamp((y - top) / len); if (last < 0 || p !== draw.p) draw(draw.p = p); last = y; }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  function start() { measure(); kick(); }
  start(); addEventListener('scroll', kick, { passive: true }); im.forEach(function (m) { m.addEventListener('load', function () { last = -1; kick(); }); });
  var t; function later() { clearTimeout(t); t = setTimeout(start, 80); } addEventListener('resize', later); addEventListener('load', later);
  if (window.ResizeObserver) new ResizeObserver(later).observe(document.querySelector('main'));
})();

/* Clips play while they are on screen; reduced motion keeps the poster and shows controls. */
(function () {
  var vs = [].slice.call(document.querySelectorAll('main video'));
  if (!vs.length) return;
  if (matchMedia('(prefers-reduced-motion: reduce)').matches) { vs.forEach(function (v) { v.controls = true; }); return; }
  var io = new IntersectionObserver(function (es) {
    es.forEach(function (e) {
      var v = e.target;
      if (e.isIntersecting && !v.dataset.held) { var p = v.play(); if (p) p.catch(function () {}); } else v.pause();
    });
  }, { threshold: 0.25 });
  vs.forEach(function (v) {
    v.muted = true; v.tabIndex = 0; io.observe(v);
    function toggle() { if (v.paused) { delete v.dataset.held; v.play(); } else { v.dataset.held = '1'; v.pause(); } }
    v.addEventListener('click', toggle);
    v.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggle(); } });
  });
})();

/* The scoreboard: lights flicker on, digits drop in, the camera moves closer while he stays put. */
(function () {
  var ac = document.querySelector('.acad'); if (!ac || matchMedia('(prefers-reduced-motion: reduce)').matches || !('IntersectionObserver' in window)) return;
  var nums = [].slice.call(ac.querySelectorAll('.num')), man = ac.querySelector('.him img'), yrs = ac.querySelector('.yrs'), raf = 0;
  nums.forEach(function (n) {
    var b = n.querySelector('b'), s = b.textContent; b.textContent = '';
    s.split('').forEach(function (ch, i) { var e = document.createElement('i'); e.textContent = ch; e.style.setProperty('--i', i); b.append(e); });
    b.setAttribute('role', 'text'); b.setAttribute('aria-label', s); n.classList.add('wait');
  });
  ac.classList.add('dark');
  var on = new IntersectionObserver(function (l) { l.forEach(function (x) { if (!x.isIntersecting) return; on.unobserve(x.target); if (x.target === ac) { ac.classList.remove('dark'); ac.classList.add('on'); } else { x.target.classList.remove('wait'); x.target.classList.add('go'); } }); }, { rootMargin: '0px 0px -12% 0px' });
  nums.concat(ac).forEach(function (e) { on.observe(e); });
  function frame() {
    raf = 0; var r = ac.getBoundingClientRect(), H = innerHeight; if (r.bottom < 0 || r.top > H) return;
    var p = Math.max(0, Math.min(1, -r.top / Math.max(1, r.height - H))); man.style.setProperty('--z', (1 + p * 0.2).toFixed(4));
    ac.classList.toggle('year', yrs.getBoundingClientRect().top < H * 0.62);
  }
  function kick() { if (!raf) raf = requestAnimationFrame(frame); }
  addEventListener('scroll', kick, { passive: true }); addEventListener('resize', kick); kick();
})();
/* Watch my presentation: the YouTube player opens over the page and is made only when asked for.
   Put the video's 11-character YouTube id in data-yt and the button shows itself. */
(function () {
  document.querySelectorAll('[data-yt]').forEach(function (btn) {
    var id = btn.dataset.yt; if (!/^[\w-]{11}$/.test(id)) return; btn.hidden = false;
    btn.addEventListener('click', function () {
      var d = document.createElement('dialog'), x = document.createElement('button'), f = document.createElement('iframe');
      d.className = 'player'; d.setAttribute('aria-label', 'My presentation'); x.type = 'button'; x.textContent = 'Close';
      f.title = 'My presentation on YouTube'; f.allow = 'autoplay; fullscreen; encrypted-media; picture-in-picture'; f.allowFullscreen = true; f.referrerPolicy = 'strict-origin-when-cross-origin';
      f.src = 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0'; d.append(x, f); document.body.append(d);
      d.addEventListener('click', function (e) { if (e.target === d || e.target === x) d.close(); }); d.addEventListener('close', function () { d.remove(); btn.focus(); }); d.showModal();
    });
  });
})();


})();
