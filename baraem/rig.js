/* Baraem Ezik (KIDS1) - the prayer figure: one vector rig, drawn for this section.
   A faceless child in a thobe and a cap, seen from the side, facing the qibla on the screen's right.
   Every pose is a set of joint values; the figure goes from one pose to the next by moving its joints (the legs by
   reach from hip to foot, so the feet stay on the ground while it moves). Nothing here is a picture file.
   Details each pose must hold:
     ruku     - the back level, the head in line with it, the legs straight, the hands on the knees
     qiyam    - the right hand over the left on the chest, the head bowed a little toward the place of sujud
     sujud    - seven parts on the ground: the forehead with the nose, both palms, both knees, and the tips of both feet
                (each foot stands on its toes: the toes bent on the mat, the heel up); the forearms lifted, only the palms down
     julus    - sitting on the left foot, the right foot upright on its bent toes, the hands on the thighs
     tashahhud- the same sitting, the right forefinger raised
     taslim   - the same sitting, the head turned to the right (toward the viewer), then to the left (away) */
(function () {
  'use strict';
  var B = window.BRM, NS = 'http://www.w3.org/2000/svg';
  var L = { thigh: 82, shin: 80, torso: 86, neck: 100, upper: 60, fore: 54, head: 34, r: 32 };
  var COL = { thobe: '#FDFBF4', thobeShade: '#E9E2D0', thobeFar: '#D9D0BA', skin: '#E9B98C', skinFar: '#D8A578', hair: '#3A2A22', cap: '#FFFFFF', capLine: '#DDD6C4', mat: '#2D9CA8', matEdge: '#F6C445', matDeep: '#1F7480' };

  //  angles: 0 = down, 90 = toward the qibla, 180 = up, -90 = backward (the rig is drawn facing left and mirrored)
  var STAND = { c: -8, H: [0, -172], A: [0, -10], ft: 90, tb: 0, A2: [3, -10], ft2: 90, tb2: 0, t: 180, hd: 180, turn: 0, fing: 0,
    u: 3, f: 6, hn: 6, su: 1, sf: 1, u2: -3, f2: 2, hn2: 2, su2: 1, sf2: 1, sh: [-6, 50] };
  function pose(over) { var o = {}, k; for (k in STAND) o[k] = STAND[k]; for (k in over) o[k] = over[k]; return o; }
  var SIT = { c: -58, H: [-16.9, -50], A: [-14, -30], ft: 15, tb: 75, A2: [-12.5, -22], ft2: -86, t: 178, hd: 180, u: -5.9, f: 63.4, hn: 76, u2: -3, f2: 60, hn2: 74, sh: [-56, 80] };
  function sit(over) { var o = pose(SIT), k; for (k in over) o[k] = over[k]; return o; }
  var POSES = {
    stand: pose({}),
    takbir: pose({ u: 62, su: 0.82, f: 178, hn: 180, u2: 56, su2: 0.82, f2: 174, hn2: 178 }),
    qiyam: pose({ hd: 169, u: -6, f: 130, hn: 150, sf: 0.63, u2: -4, f2: 124, hn2: 140, sf2: 0.55 }),
    ruku: pose({ c: -50, H: [17, -171], t: 90, hd: 92, u: -43.8, f: -43.8, hn: -25, u2: -42, f2: -42, hn2: -25, sh: [-36, 88] }),
    itidal: pose({}),
    sujud: pose({ c: -118, H: [-85.4, -101.6], A: [-14, -30], ft: 15, tb: 75, A2: [-10, -30], ft2: 15, tb2: 75, t: 45.4, hd: 96,
      u: -92.7, su: 0.5, f: 48, sf: 1, hn: 90, u2: -94, su2: 0.44, f2: 50, sf2: 0.98, hn2: 90, sh: [-118, 122] }),
    julus: sit({}),
    tashahhud: sit({ fing: 1 }),
    'taslim-right': sit({ turn: 1 }),
    'taslim-left': sit({ turn: -1 })
  };
  POSES.taslim = POSES['taslim-right'];

  function el(tag, attrs, parent) { var e = document.createElementNS(NS, tag), k; for (k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; }
  function capsule(w0, w1, len) { return 'M' + (-w0) + ' 0A' + w0 + ' ' + w0 + ' 0 0 1 ' + w0 + ' 0L' + w1 + ' ' + len + 'A' + w1 + ' ' + w1 + ' 0 0 1 ' + (-w1) + ' ' + len + 'Z'; }
  function dir(deg) { var r = deg * Math.PI / 180; return [-Math.sin(r), Math.cos(r)]; }
  function ang(dx, dy) { return Math.atan2(-dx, dy) * 180 / Math.PI; }
  function lerp(a, b, k) { return a + (b - a) * k; }
  function mix(a, b, k) { var o = {}, key; for (key in a) { var x = a[key], y = b[key]; o[key] = Array.isArray(x) ? [lerp(x[0], y[0], k), lerp(x[1], y[1], k)] : lerp(x, y, k); } return o; }
  function ease(k) { return k < 0.5 ? 4 * k * k * k : 1 - Math.pow(-2 * k + 2, 3) / 2; }

  B.Rig = function (svg, opt) {
    opt = opt || {};
    this.svg = svg; this.cx = opt.cx || 200; this.gy = opt.gy || 330; this.cur = pose({}); this.name = 'stand'; this.raf = 0;
    svg.setAttribute('viewBox', '0 0 400 ' + (opt.h || 360)); svg.setAttribute('preserveAspectRatio', 'xMidYMax meet');
    var defs = el('defs', {}, svg), id = 'brm' + Math.round(Math.random() * 1e6);
    var cp = el('clipPath', { id: id + 'h' }, defs); el('circle', { cx: 0, cy: L.head, r: L.r }, cp);
    var gr = el('linearGradient', { id: id + 'g', x1: 0, y1: 0, x2: 1, y2: 0 }, defs); el('stop', { offset: 0, 'stop-color': COL.thobeShade }, gr); el('stop', { offset: 0.55, 'stop-color': COL.thobe }, gr); el('stop', { offset: 1, 'stop-color': '#FFFFFF' }, gr);
    var gT = 'url(#' + id + 'g)';
    var f = el('filter', { id: id + 's', x: '-30%', y: '-30%', width: '160%', height: '160%' }, defs);
    el('feDropShadow', { dx: 0, dy: 1.6, stdDeviation: 1.3, 'flood-color': '#3C3228', 'flood-opacity': 0.3 }, f);
    var root = this.root = el('g', {}, svg), sh = 'url(#' + id + 's)';
    this.shadow = el('ellipse', { cy: 2, ry: 7, fill: '#2A2850', opacity: 0.16 }, root);
    // the prayer mat, seen from the side
    var mat = el('g', {}, root);
    el('rect', { x: -238, y: -3, width: 290, height: 11, rx: 5.5, fill: COL.matDeep }, mat);
    el('rect', { x: -238, y: -4, width: 290, height: 8, rx: 4, fill: COL.mat }, mat);
    el('rect', { x: -226, y: -2.2, width: 266, height: 1.8, rx: 0.9, fill: COL.matEdge, opacity: 0.95 }, mat);
    var P = this.parts = {};
    function part(name, d, fill, extra) { var g = el('g', { filter: sh }, root); if (d) el('path', { d: d, fill: fill }, g); P[name] = g; if (extra) extra(g); return g; }
    // a foot is a sole (heel to the ball) and its toes, which bend at the ball: flat when standing, bent on the mat with
    // the heel up in sujud and for the upright foot of the sitting
    var soleD = 'M-7 -7Q-8 -10 0 -10L5 -10Q10 -10 10 -5L10 22Q10 29 3 29Q-4.5 29 -5 22Z', toeD = 'M-6.5 -3Q-6.5 -7 0 -7Q7 -7 7 -3L7 9Q7 16 1 16Q-5 16 -5.5 9Z';
    function foot(name, fill) { part(name, soleD, fill, function (g) { var t = el('g', {}, g); el('path', { d: toeD, fill: fill }, t); P[name + 'Toes'] = t; }); }
    function hand(g, fill, withFinger) {
      el('ellipse', { cx: 0, cy: 10, rx: 8, ry: 11.5, fill: fill }, g);
      el('circle', { cx: -6.5, cy: 7, r: 4, fill: fill }, g);
    }
    part('fUpper', capsule(11.5, 10.5, L.upper), COL.thobeFar); part('fFore', capsule(10.5, 9, L.fore), COL.thobeFar); part('fHand', null, null, function (g) { hand(g, COL.skinFar); });
    part('fShin', capsule(21, 17, L.shin), COL.thobeFar); foot('fFoot', COL.skinFar); part('fThigh', capsule(23, 21, L.thigh), COL.thobeFar);
    part('torso', 'M-26 -14Q-27 -22 0 -22Q27 -22 26 -14L27 80Q27 101 0 101Q-27 101 -27 80Z', gT);
    part('head', null, null, function (g) {
      el('rect', { x: -8, y: -6, width: 16, height: 20, rx: 7, fill: COL.skinFar }, g);
      el('circle', { cx: 0, cy: L.head, r: L.r, fill: COL.skin }, g);
      var hc = el('g', { 'clip-path': 'url(#' + id + 'h)' }, g);
      P.hair = el('circle', { cx: -36, cy: 46, r: 36, fill: COL.hair }, hc);
      P.ear = el('ellipse', { cx: -2, cy: 29, rx: 5, ry: 7.2, fill: COL.skinFar }, g);
      el('path', { d: 'M-27 50Q-28 73 0 73Q28 73 27 50Z', fill: COL.cap }, g);
      el('path', { d: 'M-26.5 52L26.5 52', stroke: COL.capLine, 'stroke-width': 1.8, fill: 'none' }, g);
    });
    part('nShin', capsule(21, 17, L.shin), gT); foot('nFoot', COL.skin); part('nThigh', capsule(23, 21, L.thigh), gT);
    part('nUpper', capsule(11.5, 10.5, L.upper), COL.thobe); part('nFore', capsule(10.5, 9, L.fore), COL.thobe);
    part('nHand', null, null, function (g) { hand(g, COL.skin); });
    P.finger = el('path', { d: capsule(3.3, 2.9, 21), fill: COL.skin }, el('g', { filter: sh }, root)); P.fingerG = P.finger.parentNode;
    this.draw(this.cur);
  };
  function tf(g, x, y, deg, sy) { g.setAttribute('transform', 'translate(' + x.toFixed(2) + ' ' + y.toFixed(2) + ') rotate(' + deg.toFixed(2) + ')' + (sy != null && sy !== 1 ? ' scale(1 ' + sy.toFixed(3) + ')' : '')); }
  function knee(H, A) {
    var dx = A[0] - H[0], dy = A[1] - H[1], d = Math.sqrt(dx * dx + dy * dy), max = L.thigh + L.shin - 0.3;
    if (d > max) { dx *= max / d; dy *= max / d; d = max; }
    if (d < 4) d = 4;
    var a = Math.acos(Math.max(-1, Math.min(1, (L.thigh * L.thigh + d * d - L.shin * L.shin) / (2 * L.thigh * d)))), phi = Math.atan2(dy, dx);
    var k1 = [H[0] + L.thigh * Math.cos(phi + a), H[1] + L.thigh * Math.sin(phi + a)], k2 = [H[0] + L.thigh * Math.cos(phi - a), H[1] + L.thigh * Math.sin(phi - a)];
    return k1[0] < k2[0] ? k1 : k2;   // the knee bends toward the qibla
  }
  B.Rig.prototype.draw = function (p) {
    var P = this.parts, H = p.H;
    this.root.setAttribute('transform', 'translate(' + (this.cx + p.c).toFixed(2) + ' ' + this.gy + ') scale(-1 1)');
    this.shadow.setAttribute('cx', p.sh[0].toFixed(1)); this.shadow.setAttribute('rx', p.sh[1].toFixed(1));
    function leg(A, ft, tb, th, sn, foot, toes) {
      var K = knee(H, A);
      tf(th, H[0], H[1], ang(K[0] - H[0], K[1] - H[1])); tf(sn, K[0], K[1], ang(A[0] - K[0], A[1] - K[1])); tf(foot, A[0], A[1], ft); tf(toes, 2.5, 22.5, tb);
    }
    leg(p.A2, p.ft2, p.tb2, P.fThigh, P.fShin, P.fFoot, P.fFootToes); leg(p.A, p.ft, p.tb, P.nThigh, P.nShin, P.nFoot, P.nFootToes);
    var td = dir(p.t), S = [H[0] + L.torso * td[0], H[1] + L.torso * td[1]], N = [H[0] + L.neck * td[0], H[1] + L.neck * td[1]];
    tf(P.torso, H[0], H[1], p.t); tf(P.head, N[0], N[1], p.hd);
    var tr = p.turn;
    P.hair.setAttribute('cx', (-36 + (tr > 0 ? -22 * tr : 31 * -tr)).toFixed(2)); P.hair.setAttribute('cy', (46 + (tr > 0 ? 5 * tr : -5 * -tr)).toFixed(2));
    P.ear.setAttribute('cx', (-2 + (tr > 0 ? -18 * tr : 17 * -tr)).toFixed(2)); P.ear.setAttribute('opacity', (tr > 0 ? 1 - tr * 0.85 : 1 + tr).toFixed(2));   // turned away, the back of the head is plain: no mark that could read as an eye
    function arm(u, f, hn, su, sf, up, fo, ha, back) {
      var s = [S[0] + (back ? 2 : 0), S[1]], du = dir(u), E = [s[0] + L.upper * su * du[0], s[1] + L.upper * su * du[1]], df = dir(f), W = [E[0] + L.fore * sf * df[0], E[1] + L.fore * sf * df[1]];
      tf(up, s[0], s[1], u, su); tf(fo, E[0], E[1], f, sf); tf(ha, W[0], W[1], hn); return W;
    }
    arm(p.u2, p.f2, p.hn2, p.su2, p.sf2, P.fUpper, P.fFore, P.fHand, true);
    var W = arm(p.u, p.f, p.hn, p.su, p.sf, P.nUpper, P.nFore, P.nHand, false);
    var hd = dir(p.hn), base = [W[0] + 13 * hd[0], W[1] + 13 * hd[1]];
    tf(P.fingerG, base[0], base[1], lerp(p.hn, 118, p.fing), Math.max(0.001, p.fing)); P.fingerG.setAttribute('opacity', p.fing > 0.04 ? 1 : 0);
  };
  B.Rig.prototype.set = function (name) { cancelAnimationFrame(this.raf); this.name = name; this.cur = pose(POSES[name] || POSES.stand); this.draw(this.cur); };
  B.Rig.prototype.to = function (name, ms, done) {
    var self = this, from = this.cur, target = pose(POSES[name] || POSES.stand), t0 = performance.now();
    cancelAnimationFrame(this.raf); this.name = name;
    if (ms == null) ms = 1300;
    function step(now) {
      var k = Math.min(1, (now - t0) / ms); self.cur = mix(from, target, ease(k)); self.draw(self.cur);
      if (k < 1) self.raf = requestAnimationFrame(step); else { self.cur = target; if (done) done(); }
    }
    this.raf = requestAnimationFrame(step);
  };
  B.Rig.POSES = POSES;
})();
