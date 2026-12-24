/* Baraem Ezik (KIDS2) - the prayer figures: one skeleton, two skins, drawn in vector so a posture is exact on every phone.
   A calm young person seen from the right side, facing the qibla (the right of the stage). No face is drawn: the head
   is one plain shape of skin paper, with no eye, no mouth, no nose, no brow.
   The boy wears a thobe and a cap. The girl wears a long loose skirt and a long head cover with sleeves that falls as
   one cape from the crown to the hips: no waist, no line of a leg or of the chest in any pose. Both share every joint
   angle of every pose.
   Rendering follows STYLE.md 2: every piece is a cut of matte paper with the plates' fine grain, lit from the top right
   (a lighter rim toward the light, a soft shade away from it), a short shadow under each layer, and the figure stands
   on a contact shadow. */
(function () {
  'use strict';
  var B = window.BRM, NS = 'http://www.w3.org/2000/svg', D2R = Math.PI / 180;
  function S(tag, at) { var e = document.createElementNS(NS, tag), k; if (at) for (k in at) if (at[k] != null) e.setAttribute(k, at[k]); for (var i = 2; i < arguments.length; i++) if (arguments[i]) e.appendChild(arguments[i]); return e; }
  // a direction: 0 = up, 90 = forward (the figure faces +x), 180 = down, 270 = backward; y grows downward on the screen
  function dir(a) { return [Math.sin(a * D2R), -Math.cos(a * D2R)]; }
  function add(p, d, len) { return [p[0] + d[0] * len, p[1] + d[1] * len]; }
  function ang(a, b) { return Math.atan2(b[0] - a[0], -(b[1] - a[1])) / D2R; }   // the direction from a to b, in the units of dir()
  function f1(n) { return (Math.round(n * 100) / 100).toString(); }
  function lerp2(a, b, t) { return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]; }

  // lengths, in hundredths of the standing height (a young person: the head is a little more than a sixth of the height)
  var L = { shin: 23.5, thigh: 23, torso: 26, neck: 2.6, head: 8.4, sh: 2.2, ua: 16, fa: 14.5, hand: 7.6 };
  var STAND = 4 + L.shin + L.thigh + L.torso + L.neck + 2 * L.head;   // the top of the head when standing

  // Poses. a: the ankle [x, height above the ground]; angles of shin (ankle to knee), thigh (knee to hip), torso (hip to
  // neck), head (neck to the head's centre); thS: the thigh's seen length (1 = side on); foot and toes: the foot's turn
  // from flat and the toes' bend back; arm: either { ua, fa } angles or { to: [x, height] from a named joint };
  // armS: the arm's seen length (an arm that points at the viewer or across the body looks shorter); hand: its
  // direction; hs: its shape; far: the far arm is seen too (fhs: the far hand's shape, fo: how far its wrist lies from the near one [x, down], and the share of that at the elbow); yaw: -1 the head turned away (to its left), 0 in profile, +1 toward the viewer (its right).
  var POSES = {
    stand:  { a: [0, 4], foot: 0, toes: 0, shin: 0, thigh: 0, thS: 1, torso: 0, head: 0, arm: { ua: 176, fa: 172 }, armS: 1, hand: 176, hs: 'rest', yaw: 0 },
    takbir: { a: [0, 4], foot: 0, toes: 0, shin: 0, thigh: 0, thS: 1, torso: 0, head: 0, arm: { ua: 136, fa: 4 }, armS: 0.9, hand: 2, hs: 'open', yaw: 0, far: 1 },
    qiyam:  { a: [0, 4], foot: 0, toes: 0, shin: 0, thigh: 0, thS: 1, torso: 0, head: 5, arm: { ua: 184, fa: 62 }, armS: 0.62, hand: 28, hs: 'flat', yaw: 0 },
    ruku:   { a: [0, 4], foot: 0, toes: 0, shin: -3, thigh: -4, thS: 1, torso: 90, head: 92, arm: { to: [2.4, -0.5], at: 'knee', bend: 1 }, armS: 1, hand: 192, hs: 'grip', yaw: 0 },
    kneel:  { a: [0, 6.2], foot: 52, toes: -52, shin: 97, thigh: -10, thS: 1, torso: 30, head: 28, arm: { ua: 126, fa: 118 }, armS: 0.9, hand: 120, hs: 'flat', yaw: 0 },
    sujud:  { a: [0, 6.2], foot: 52, toes: -52, shin: 97, thigh: -10, thS: 1, torso: 111, head: 138, arm: { to: [-6.5, 1.3], at: 'headground', bend: -1 }, armS: 0.6, hand: 92, hs: 'flat', yaw: 0 },
    julus:  { a: [0, 6.2], foot: 50, toes: -50, shin: 97, thigh: -64, thS: 0.86, torso: 2, head: 2, arm: { to: [-8.6, 6.6], at: 'knee', bend: -1 }, armS: 0.9, hand: 100, hs: 'point', far: 1, fhs: 'flat', fo: [7.6, 0.9, 0.25], yaw: 0, seat: 1 },
    sit:    { a: [0, 6.2], foot: 50, toes: -50, shin: 97, thigh: -64, thS: 0.86, torso: 2, head: 2, arm: { to: [-8.6, 6.6], at: 'knee', bend: -1 }, armS: 0.9, hand: 100, hs: 'flat', yaw: 0, seat: 1 },
    tashahhud: { a: [0, 6.2], foot: 50, toes: -50, shin: 97, thigh: -64, thS: 0.86, torso: 2, head: 2, arm: { to: [-8.6, 6.6], at: 'knee', bend: -1 }, armS: 0.9, hand: 100, hs: 'point', yaw: 0, seat: 1 },
    'taslim-right': { a: [0, 6.2], foot: 50, toes: -50, shin: 97, thigh: -64, thS: 0.86, torso: 2, head: 2, arm: { to: [-8.6, 6.6], at: 'knee', bend: -1 }, armS: 0.9, hand: 100, hs: 'flat', yaw: 1, seat: 1 },
    'taslim-left': { a: [0, 6.2], foot: 50, toes: -50, shin: 97, thigh: -64, thS: 0.86, torso: 2, head: 2, arm: { to: [-8.6, 6.6], at: 'knee', bend: -1 }, armS: 0.9, hand: 100, hs: 'flat', yaw: -1, seat: 1 }
  };
  // between two poses the body goes through these (a person kneels before the forehead goes down, and on the way up)
  var VIA = { 'stand>sujud': ['kneel'], 'sujud>stand': ['kneel'], 'stand>julus': ['kneel'], 'stand>tashahhud': ['kneel'], 'julus>stand': ['kneel'], 'tashahhud>stand': ['kneel'], 'stand>sit': ['kneel'], 'sit>stand': ['kneel'],
    'takbir>sujud': ['kneel'], 'qiyam>sujud': ['kneel'], 'itidal>sujud': ['kneel'], 'ruku>sujud': ['stand', 'kneel'], 'sujud>ruku': ['kneel', 'stand'], 'sujud>takbir': ['kneel'], 'sujud>qiyam': ['kneel'] };
  POSES.itidal = POSES.stand;

  // the joints of a pose (ground at y = 0, up is negative y), with the arm resolved to two angles
  function solve(P) {
    var J = {}, s = P.armS == null ? 1 : P.armS;
    J.ankle = [P.a[0], -P.a[1]];
    J.knee = add(J.ankle, dir(P.shin), L.shin);
    J.hip = add(J.knee, dir(P.thigh), L.thigh * (P.thS == null ? 1 : P.thS));
    J.neck = add(J.hip, dir(P.torso), L.torso);
    J.sho = add(J.neck, dir(P.torso), -L.sh);
    J.head = add(J.neck, dir(P.head), L.neck + L.head);
    var ua = P.arm.ua, fa = P.arm.fa;
    if (P.arm.to) {   // the wrist is asked to be at a place: the elbow is found, once, and kept as two angles
      var base = P.arm.at === 'knee' ? J.knee : P.arm.at === 'headground' ? [J.head[0], 0] : J.sho, T = [base[0] + P.arm.to[0], base[1] - P.arm.to[1]];
      var a = L.ua * s, b = L.fa * s, dx = T[0] - J.sho[0], dy = T[1] - J.sho[1], d = Math.max(Math.abs(a - b) + 0.2, Math.min(a + b - 0.05, Math.sqrt(dx * dx + dy * dy)));
      var th = Math.atan2(dy, dx), A = Math.acos(Math.max(-1, Math.min(1, (a * a + d * d - b * b) / (2 * a * d)))), ea = th + (P.arm.bend || 1) * A;
      var E = [J.sho[0] + Math.cos(ea) * a, J.sho[1] + Math.sin(ea) * a]; ua = ang(J.sho, E); fa = ang(E, T);
    }
    return { ax: P.a[0], ay: P.a[1], foot: P.foot, toes: P.toes, shin: P.shin, thigh: P.thigh, thS: P.thS == null ? 1 : P.thS, torso: P.torso, head: P.head, ua: ua, fa: fa, armS: s, hand: P.hand, yaw: P.yaw || 0, hs: P.hs, fhs: P.fhs || P.hs, fox: P.fo ? P.fo[0] : 3.4, foy: P.fo ? P.fo[1] : -0.5, foe: P.fo ? P.fo[2] : 1, far: P.far ? 1 : 0, seat: P.seat ? 1 : 0 };
  }
  var NUM = ['ax', 'ay', 'foot', 'toes', 'shin', 'thigh', 'thS', 'torso', 'head', 'ua', 'fa', 'armS', 'hand', 'yaw', 'far', 'seat', 'fox', 'foy', 'foe'];
  function near(a, b) { while (b - a > 180) b -= 360; while (b - a < -180) b += 360; return b; }   // the short way round
  function mix(A, Bp, t) {
    var o = {}; NUM.forEach(function (k) { var x = A[k], y = Bp[k]; if (k === 'ua' || k === 'fa' || k === 'hand') y = near(x, y); o[k] = x + (y - x) * t; });
    o.hs = t < 0.5 ? A.hs : Bp.hs; o.fhs = t < 0.5 ? A.fhs : Bp.fhs; return o;
  }
  function joints(V) {
    var J = {};
    J.ankle = [V.ax, -V.ay]; J.knee = add(J.ankle, dir(V.shin), L.shin); J.hip = add(J.knee, dir(V.thigh), L.thigh * V.thS);
    J.neck = add(J.hip, dir(V.torso), L.torso); J.sho = add(J.neck, dir(V.torso), -L.sh); J.mid = add(J.hip, dir(V.torso), L.torso * 0.5); J.head = add(J.neck, dir(V.head), L.neck + L.head);
    J.elbow = add(J.sho, dir(V.ua), L.ua * V.armS); J.wrist = add(J.elbow, dir(V.fa), L.fa * V.armS); J.tip = add(J.wrist, dir(V.hand), L.hand);
    return J;
  }

  // the outline of round papers laid over each other: the convex hull of circles [x, y, r]
  function hull(cs) {
    var pts = [], i, k, n = 20;
    cs.forEach(function (c) { for (k = 0; k < n; k++) { var a = k / n * Math.PI * 2; pts.push([c[0] + Math.cos(a) * c[2], c[1] + Math.sin(a) * c[2]]); } });
    pts.sort(function (p, q) { return p[0] - q[0] || p[1] - q[1]; });
    function cross(o, a, b) { return (a[0] - o[0]) * (b[1] - o[1]) - (a[1] - o[1]) * (b[0] - o[0]); }
    var lo = [], up = [];
    for (i = 0; i < pts.length; i++) { while (lo.length >= 2 && cross(lo[lo.length - 2], lo[lo.length - 1], pts[i]) <= 0) lo.pop(); lo.push(pts[i]); }
    for (i = pts.length - 1; i >= 0; i--) { while (up.length >= 2 && cross(up[up.length - 2], up[up.length - 1], pts[i]) <= 0) up.pop(); up.push(pts[i]); }
    var h = lo.slice(0, -1).concat(up.slice(0, -1));
    return 'M' + h.map(function (p) { return f1(p[0]) + ' ' + f1(p[1]); }).join('L') + 'Z';
  }
  function c3(p, r) { return [p[0], p[1], r]; }
  // a soft fold: a thin tapered shape from a to b, bowed by k, w wide at its middle
  function fold(a, b, k, w) {
    var mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], len = Math.sqrt(dx * dx + dy * dy) || 1, nx = -dy / len, ny = dx / len;
    var c1 = [mx + nx * k, my + ny * k], c2 = [mx + nx * (k + w), my + ny * (k + w)];
    return 'M' + f1(a[0]) + ' ' + f1(a[1]) + 'Q' + f1(c1[0]) + ' ' + f1(c1[1]) + ' ' + f1(b[0]) + ' ' + f1(b[1]) + 'Q' + f1(c2[0]) + ' ' + f1(c2[1]) + ' ' + f1(a[0]) + ' ' + f1(a[1]) + 'Z';
  }
  function seg(a, b) { return 'M' + f1(a[0]) + ' ' + f1(a[1]) + 'L' + f1(b[0]) + ' ' + f1(b[1]); }
  function rot(deg, at) { return 'translate(' + f1(at[0]) + ' ' + f1(at[1]) + ') rotate(' + f1(deg) + ')'; }

  var SKINS = {
    boy: { cloth: '#F8F3E7', fold: '#CFC6B2', trim: '#E4DAC4', skin: '#DDA57B', skinShade: '#C48B62', hair: '#3B2A22', cap: '#FFFDF7', capBand: '#DDD3BD' },
    girl: { cloth: '#E58C9B', fold: '#BF6379', trim: '#F7E3D2', cape: '#F6EBDA', capeFold: '#D5C3A7', skin: '#DDA57B', skinShade: '#C48B62' }
  };

  var seq = 0;
  // B.Rig(svg, { skin: 'boy' | 'girl', x: the ankle's x in the svg's units, gy: the ground's y, h: the standing height in the svg's units })
  B.Rig = function (svg, o) {
    var id = 'brmrig' + (++seq), k = (o.h || 100) / STAND, girl = o.skin === 'girl', C = SKINS[girl ? 'girl' : 'boy'];
    var defs = S('defs');
    // one paper for every piece: a fine grain, a shade away from the light, a rim of light toward it, a short shadow below
    (function () {
      var f = S('filter', { id: id + 'p', x: '-30%', y: '-30%', width: '160%', height: '160%', 'color-interpolation-filters': 'sRGB' });
      f.appendChild(S('feTurbulence', { type: 'fractalNoise', baseFrequency: '2.6', numOctaves: '2', seed: '11', result: 'n' }));
      f.appendChild(S('feColorMatrix', { in: 'n', type: 'matrix', values: '0 0 0 0 .32  0 0 0 0 .25  0 0 0 0 .18  0 0 0 .2 -.05', result: 'g0' }));
      f.appendChild(S('feComposite', { in: 'g0', in2: 'SourceAlpha', operator: 'in', result: 'grain' }));
      f.appendChild(S('feGaussianBlur', { in: 'SourceAlpha', stdDeviation: '1.1', result: 'b' }));
      f.appendChild(S('feOffset', { in: 'b', dx: '1.5', dy: '-1.5', result: 'bo' }));
      f.appendChild(S('feComposite', { in: 'SourceAlpha', in2: 'bo', operator: 'out', result: 'sh0' }));
      f.appendChild(S('feColorMatrix', { in: 'sh0', type: 'matrix', values: '0 0 0 0 .3  0 0 0 0 .2  0 0 0 0 .22  0 0 0 .26 0', result: 'shade' }));
      f.appendChild(S('feOffset', { in: 'b', dx: '-1.1', dy: '1.1', result: 'bo2' }));
      f.appendChild(S('feComposite', { in: 'SourceAlpha', in2: 'bo2', operator: 'out', result: 'hi0' }));
      f.appendChild(S('feColorMatrix', { in: 'hi0', type: 'matrix', values: '0 0 0 0 1  0 0 0 0 1  0 0 0 0 .95  0 0 0 .42 0', result: 'rim' }));
      f.appendChild(S('feGaussianBlur', { in: 'SourceAlpha', stdDeviation: '0.9', result: 'db' }));
      f.appendChild(S('feOffset', { in: 'db', dx: '-0.9', dy: '1.1', result: 'dbo' }));
      f.appendChild(S('feColorMatrix', { in: 'dbo', type: 'matrix', values: '0 0 0 0 .2  0 0 0 0 .15  0 0 0 0 .25  0 0 0 .36 0', result: 'drop' }));
      var m = S('feMerge'); ['drop', 'SourceGraphic', 'shade', 'rim', 'grain'].forEach(function (n) { m.appendChild(S('feMergeNode', { in: n })); }); f.appendChild(m);
      defs.appendChild(f);
    })();
    var soft = S('filter', { id: id + 's', x: '-40%', y: '-300%', width: '180%', height: '700%' }); soft.appendChild(S('feGaussianBlur', { stdDeviation: '1.6 0.7' })); defs.appendChild(soft);
    var clipH = S('clipPath', { id: id + 'h' }); clipH.appendChild(S('circle', { cx: 0, cy: 0, r: L.head })); defs.appendChild(clipH);
    var clipG = S('clipPath', { id: id + 'g' }); clipG.appendChild(S('rect', { x: -300, y: -300, width: 600, height: 300.7 })); defs.appendChild(clipG);   // nothing goes into the ground
    svg.appendChild(defs);
    var root = S('g', { 'data-rig': o.skin || 'boy' }); svg.appendChild(root);
    var P = 'url(#' + id + 'p)', GC = 'url(#' + id + 'g)';
    function layer(clip) { var e = S('g', { filter: P, 'clip-path': clip ? GC : null }); root.appendChild(e); return e; }
    function path(parent, fill, extra) { var e = S('path', { fill: fill }); if (extra) for (var x in extra) e.setAttribute(x, extra[x]); parent.appendChild(e); return e; }
    // layers, back to front
    var shadow = S('g', { filter: 'url(#' + id + 's)' }); root.appendChild(shadow);
    var shEls = [0, 1, 2, 3, 4, 5].map(function () { var e = S('ellipse', { fill: 'rgba(70,50,30,.3)' }); shadow.appendChild(e); return e; });
    var farG = layer(false), farSleeve = path(farG, girl ? C.capeFold : C.fold), farHand = S('g'); farG.appendChild(farHand);
    var footG = layer(true), farFoot = S('g'), nearFoot = S('g'); footG.appendChild(farFoot); footG.appendChild(nearFoot);
    var bodyG = layer(true), pLow = path(bodyG, C.cloth), pUp = path(bodyG, C.cloth), pTor = path(bodyG, C.cloth),
      pF1 = path(bodyG, C.fold, { opacity: '.5' }), pF2 = path(bodyG, C.fold, { opacity: '.4' }), pF3 = path(bodyG, C.fold, { opacity: '.36' }),
      pHem = path(bodyG, 'none', { stroke: C.trim, 'stroke-width': girl ? '1.5' : '1', 'stroke-linecap': 'round' });
    var neckG = layer(false), neckP = path(neckG, C.skin);
    var hd = S('g', { filter: P }); root.appendChild(hd);
    var capeG = girl ? layer(true) : null, pCape = girl ? path(capeG, C.cape) : null, pCF = girl ? path(capeG, C.capeFold, { opacity: '.5' }) : null, pCF2 = girl ? path(capeG, C.capeFold, { opacity: '.4' }) : null,
      pCHem = girl ? path(capeG, 'none', { stroke: C.capeFold, 'stroke-width': '.7', 'stroke-linecap': 'round', opacity: '.7' }) : null;
    var faceG = girl ? S('g', { filter: P }) : null; if (faceG) root.appendChild(faceG);
    var armG = layer(false), pUA = path(armG, girl ? C.cape : C.cloth), pFA = path(armG, girl ? C.cape : C.cloth), pEF = path(armG, girl ? C.capeFold : C.fold, { opacity: '.42' }),
      pCuff = path(armG, 'none', { stroke: girl ? C.capeFold : C.trim, 'stroke-width': '1', 'stroke-linecap': 'round' });
    var handG = layer(false), hand = S('g'); handG.appendChild(hand);

    // a hand, drawn pointing down its own y axis from the wrist; shapes: rest, open, flat, grip, point
    function drawHand(host, shape, col, shade) {
      host.textContent = '';
      function finger(x, y, w, len, a) { host.appendChild(S('rect', { x: f1(x - w / 2), y: f1(y), width: f1(w), height: f1(len), rx: f1(w / 2), fill: col, transform: 'rotate(' + a + ' ' + f1(x) + ' ' + f1(y) + ')' })); }
      function crease(x, y, len, a) { host.appendChild(S('path', { d: 'M' + f1(x) + ' ' + f1(y) + 'v' + f1(len), stroke: shade, 'stroke-width': '.3', 'stroke-linecap': 'round', opacity: '.8', transform: 'rotate(' + a + ' ' + f1(x) + ' ' + f1(y) + ')' })); }
      var i;
      if (shape === 'point') {
        host.appendChild(S('rect', { x: -2.3, y: 0, width: 4.6, height: 4.5, rx: 2.1, fill: col }));           // the palm, the other fingers closed
        finger(1.1, 3, 1.35, 4.9, -22);                                                                // the forefinger, raised
        for (i = 0; i < 3; i++) host.appendChild(S('circle', { cx: f1(-1.5 + i * 1.05), cy: 4.3, r: 0.75, fill: col }));
        crease(-0.95, 3.7, 0.9, 0); crease(0.1, 3.7, 0.9, 0);
        finger(-1.9, 1.3, 1.3, 2.5, 34);
        return;
      }
      host.appendChild(S('rect', { x: -2.35, y: 0, width: 4.7, height: 4.6, rx: 2, fill: col }));
      var spread = shape === 'open' ? 6.5 : shape === 'rest' ? 2.5 : 1.2, len = shape === 'grip' ? 2.9 : 3.5, lens = [len - 0.7, len, len + 0.2, len - 0.3];
      for (i = 0; i < 4; i++) finger(-1.62 + i * 1.08, 3.6, 1.1, lens[i], (i - 1.5) * -spread);
      finger(shape === 'open' ? -2.3 : -2.05, 1.3, 1.25, 2.8, shape === 'open' ? 44 : 24);                  // the thumb
      for (i = 0; i < 3; i++) crease(-1.08 + i * 1.08, 4.4, len - 1.3, (i - 1) * -spread);
    }
    // a bare foot, drawn flat and pointing forward from the ankle at its origin; the toes turn at the ball
    function drawFoot(host, col, shade) {
      host.textContent = '';
      host.appendChild(S('path', { d: 'M-2.4 -1.8C-3.8 0 -3.9 3.2 -2.5 3.75L6.9 3.75C8.1 3.7 8.1 1.5 6.9 1L2.7 -1.9Z', fill: col }));
      var t = S('g'); t.appendChild(S('path', { d: 'M-0.4 -1.3C1.7 -1.5 3.6 -0.8 3.7 0.6C3.7 1.4 3.1 1.4 2.3 1.4L-0.4 1.4Z', fill: col }));
      if (shade) t.appendChild(S('path', { d: 'M1.35 -0.8v1.9M2.5 -0.4v1.6', stroke: shade, 'stroke-width': '.28', 'stroke-linecap': 'round' }));   // a sock has no toes to draw
      host.appendChild(t); host._toes = t;
    }
    // the girl's feet are covered in every pose: plain socks of her garment's colour (and where she stands, the garment reaches the ground)
    if (girl) { drawFoot(nearFoot, C.cloth, null); drawFoot(farFoot, C.fold, null); } else { drawFoot(nearFoot, C.skin, C.skinShade); drawFoot(farFoot, C.skinShade, C.skinShade); }
    var curHs = null, curFarHs = null;
    // the head, in its own frame (origin at its centre, up along the neck)
    var hFace, hEar, hEar2;
    if (!girl) {
      hd.appendChild(S('circle', { cx: 0, cy: 0, r: L.head, fill: C.hair }));
      var cg = S('g', { 'clip-path': 'url(#' + id + 'h)' }); hFace = S('ellipse', { cy: 1.2, ry: 8.6, fill: C.skin }); cg.appendChild(hFace); hd.appendChild(cg);
      hEar = S('ellipse', { cy: 1.4, rx: 1.35, ry: 1.9, fill: C.skinShade }); hEar2 = S('ellipse', { cy: 1.4, rx: 1.35, ry: 1.9, fill: C.skinShade }); hd.appendChild(hEar); hd.appendChild(hEar2);
      hd.appendChild(S('path', { d: 'M-8.55 -2.6C-9 -12.2 9 -12.2 8.55 -2.6Q0 -5 -8.55 -2.6Z', fill: C.cap }));                    // the cap
      hd.appendChild(S('path', { d: 'M-8.55 -2.6Q0 -5 8.55 -2.6L8.5 -4.1Q0 -6.5 -8.5 -4.1Z', fill: C.capBand }));
    } else {
      var fgc = S('g', { 'clip-path': 'url(#' + id + 'h)' }); hFace = S('ellipse', { cy: 0.9, ry: 6.6, fill: C.skin }); fgc.appendChild(hFace); faceG.appendChild(fgc);
    }

    var cur = solve(POSES.stand), name = 'stand', raf = null;
    function draw(V) {
      var J = joints(V), i, nT = dir(V.torso + 90), nS = dir(V.shin + 90);
      root.setAttribute('transform', 'translate(' + f1(o.x || 0) + ' ' + f1(o.gy || 0) + ') scale(' + f1(k) + ')');
      // feet: the near (right) one at the ankle; the far (left) one a little ahead of it, or lying flat under the body in a sitting
      nearFoot.setAttribute('transform', 'translate(' + f1(J.ankle[0]) + ' ' + f1(J.ankle[1]) + ') rotate(' + f1(V.foot) + ')'); nearFoot._toes.setAttribute('transform', 'translate(6.9 2.35) rotate(' + f1(V.toes) + ')');
      var se = Math.max(0, Math.min(1, V.seat));
      farFoot.setAttribute('transform', 'translate(' + f1(J.ankle[0] + 2.4 - 3.4 * se) + ' ' + f1(J.ankle[1] - 0.3 + se * (-J.ankle[1] - 2.3)) + ') rotate(' + f1(V.foot + se * (176 - V.foot)) + ')');
      farFoot._toes.setAttribute('transform', 'translate(6.9 2.35) rotate(' + f1(V.toes * (1 - se)) + ')');
      // the garment: three cuts of one paper, the lowest with a straight hem
      var lv = Math.max(0, Math.min(1, Math.abs(nS[0]) * 1.6 - 0.6));   // 1 where the shin stands upright, 0 where it lies on the ground
      var hemC = lerp2(J.knee, J.ankle, girl ? 0.95 + lv * (0.05 + Math.max(0, -J.ankle[1] - 1.6) / L.shin) : 0.9), hw = girl ? 12 + 1.6 * lv : 8.4, hemA = add(hemC, nS, hw), hemB = add(hemC, nS, -hw), rK = girl ? 8.8 : 6.7, rH = girl ? 8.7 : 7.1;
      pLow.setAttribute('d', hull([c3(J.knee, rK), c3(hemA, 1.3), c3(hemB, 1.3)]));
      pUp.setAttribute('d', hull([c3(J.hip, rH), c3(J.knee, rK)]));
      if (!girl) pTor.setAttribute('d', hull([c3(add(J.sho, nT, 0.2), 5.8), c3(add(lerp2(J.sho, J.mid, 0.6), nT, 0.9), 6.4), c3(J.mid, 6.6), c3(J.hip, rH)]));
      else pTor.setAttribute('d', hull([c3(J.mid, 8), c3(J.hip, rH)]));
      var inset = dir(V.shin + 180);
      pHem.setAttribute('d', seg(add(add(hemC, nS, hw - 1.2), inset, -1.9), add(add(hemC, nS, -(hw - 1.2)), inset, -1.9)));
      pHem.setAttribute('opacity', f1(Math.max(0, Math.min(1, Math.abs(nS[0]) * 1.6 - 0.6))));   // the hem's trim shows where the hem hangs level; folded under a sitting it is out of sight
      pF1.setAttribute('d', fold(add(J.hip, nT, 2.6), add(hemC, nS, hw * 0.45), 1.6, 1.5));
      pF2.setAttribute('d', fold(lerp2(J.hip, J.knee, 0.45), add(hemC, nS, -hw * 0.5), -1.4, -1.3));
      pF3.setAttribute('d', girl ? '' : fold(add(lerp2(J.sho, J.mid, 0.5), nT, -2.2), add(J.hip, nT, -3), -0.8, -1));
      // the neck and the head
      neckP.setAttribute('d', girl ? '' : hull([c3(J.neck, 2.9), c3(lerp2(J.neck, J.head, 0.42), 2.8)]));
      var ht = 'translate(' + f1(J.head[0]) + ' ' + f1(J.head[1]) + ') rotate(' + f1(V.head) + ')', y = V.yaw, ay = Math.abs(y);
      if (!girl) {
        hd.setAttribute('transform', ht);
        hFace.setAttribute('cx', f1(3.4 * (1 - ay))); hFace.setAttribute('rx', f1(y < 0 ? 7.2 * (1 + y) : 7.2 + 0.6 * y));
        hEar.setAttribute('cx', f1(-1.9 - 5.9 * ay)); hEar.setAttribute('opacity', f1(y < 0 ? 1 + y * 0.25 : 1)); hEar2.setAttribute('cx', '7.8'); hEar2.setAttribute('opacity', f1(Math.max(0, y)));
      } else {
        // the head cover: one cape from the crown over the shoulders and the upper arms down to the hips
        var capeC = lerp2(J.mid, J.hip, 0.72), cw = 7.4, cA = add(capeC, nT, cw), cB = add(capeC, nT, -cw);
        pCape.setAttribute('d', hull([c3(J.head, 9.7), c3(add(J.neck, nT, -0.6), 8.4), c3(cA, 3.6), c3(cB, 3.6)]));
        pCF.setAttribute('d', fold(add(J.neck, nT, 4.4), add(capeC, nT, cw * 0.55), 1.5, 1.5));
        pCF2.setAttribute('d', fold(add(J.sho, nT, -4.6), add(capeC, nT, -cw * 0.6), -1, -1.2));
        var cin = dir(V.torso);
        pCHem.setAttribute('d', seg(add(add(capeC, nT, cw + 0.6), cin, -1.2), add(add(capeC, nT, -(cw + 0.6)), cin, -1.2)));
        faceG.setAttribute('transform', ht);
        hFace.setAttribute('cx', f1(4 * (1 - ay))); hFace.setAttribute('rx', f1(y < 0 ? 5 * (1 + y) : 5 + 0.7 * y));
      }
      // the near arm: sleeve, cuff, hand
      var rU = girl ? 4.3 : 4.1, rE = girl ? 4 : 3.7, rW = girl ? 3.6 : 3.3, cuffAt = lerp2(J.elbow, J.wrist, 0.84), cd = dir(V.fa + 90);
      pUA.setAttribute('d', hull([c3(J.sho, rU), c3(J.elbow, rE)]));
      pFA.setAttribute('d', hull([c3(J.elbow, rE), c3(add(cuffAt, cd, rW - 0.9), 0.9), c3(add(cuffAt, cd, -(rW - 0.9)), 0.9)]));
      var cuffIn = lerp2(J.elbow, J.wrist, 0.75);
      pCuff.setAttribute('d', seg(add(cuffIn, cd, rW - 0.6), add(cuffIn, cd, -(rW - 0.6))));
      pEF.setAttribute('d', fold(lerp2(J.sho, J.elbow, 0.55), lerp2(J.elbow, J.wrist, 0.45), 1.2, 0.9));
      if (V.hs !== curHs) { drawHand(hand, V.hs, C.skin, C.skinShade); curHs = V.hs; }
      hand.setAttribute('transform', rot(V.hand - 180, lerp2(J.elbow, J.wrist, 0.9)));
      // the far arm shows where both hands are raised, and in the sitting between the two prostrations, where the far (left)
      // hand lies flat on its thigh while the near (right) hand points with the forefinger
      farG.setAttribute('opacity', f1(V.far));
      if (V.far > 0.02) {
        var off = [V.fox, V.foy - (girl ? 1.7 * V.seat : 0)], fs = [J.sho[0] + 1.2, J.sho[1]], fe = [J.elbow[0] + off[0] * V.foe, J.elbow[1] + off[1] * V.foe], fw = [J.wrist[0] + off[0], J.wrist[1] + off[1]];
        farSleeve.setAttribute('d', hull([c3(fs, rU), c3(fe, rE)]) + hull([c3(fe, rE), c3(lerp2(fe, fw, 0.84), rW)]));
        if (curFarHs !== V.fhs) { drawHand(farHand, V.fhs, C.skinShade, C.skinShade); curFarHs = V.fhs; }
        farHand.setAttribute('transform', rot(V.hand - 180, lerp2(fe, fw, 0.9)));
      }
      // the contact shadow: one soft pool under the figure, and a darker touch under each thing that rests on the ground
      var con = [[J.ankle[0] + 2.5, 6.5]];
      if (-J.knee[1] < 9) con.push([J.knee[0], 6]);
      if (-J.wrist[1] < 5) con.push([J.tip[0] - 3, 5]);
      if (-J.head[1] < 11) con.push([J.head[0], 6.5]);
      if (-J.hip[1] < 18) con.push([J.hip[0], 8]);
      var xs = con.map(function (c) { return c[0]; }), x0 = Math.min.apply(null, xs) - (girl ? 4 : 2), x1 = Math.max.apply(null, xs) + (girl ? 4 : 2);
      shEls[0].setAttribute('cx', f1((x0 + x1) / 2 - 2.5)); shEls[0].setAttribute('cy', '1.1'); shEls[0].setAttribute('rx', f1((x1 - x0) / 2 + 12)); shEls[0].setAttribute('ry', '3.2'); shEls[0].setAttribute('fill', 'rgba(70,50,30,.22)');
      for (i = 1; i < shEls.length; i++) { var c = con[i - 1]; if (c) { shEls[i].setAttribute('cx', f1(c[0] - 1)); shEls[i].setAttribute('cy', '0.8'); shEls[i].setAttribute('rx', f1(c[1])); shEls[i].setAttribute('ry', '1.5'); shEls[i].setAttribute('opacity', '1'); } else shEls[i].setAttribute('opacity', '0'); }
      root.setAttribute('data-pose', name);
    }
    function stop() { if (raf) { cancelAnimationFrame(raf); raf = null; } }
    function ease(t) { return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2; }
    var api = {
      pose: function () { return name; },
      moving: function () { return !!raf; },
      set: function (n) { stop(); if (!POSES[n]) n = 'stand'; name = n; cur = solve(POSES[n]); draw(cur); return api; },
      // move into a pose from the pose it is in, through the body's own way there; done() when it stands still
      to: function (n, ms, done) {
        stop(); if (!POSES[n]) n = 'stand';
        if (n === name || !ms || B.reduced()) { api.set(n); if (done) done(); return api; }
        var via = (VIA[name + '>' + n] || []).map(function (x) { return solve(POSES[x]); }), keys = [cur].concat(via, [solve(POSES[n])]), segs = keys.length - 1, t0 = performance.now(), total = ms * (1 + 0.45 * via.length);
        name = n;
        (function step(now) {
          var t = Math.min(1, Math.max(0, (now - t0) / total)), u = ease(t) * segs, si = Math.min(segs - 1, Math.floor(u));
          cur = mix(keys[si], keys[si + 1], u - si); draw(cur);
          if (t < 1) raf = requestAnimationFrame(step); else { raf = null; cur = keys[segs]; draw(cur); if (done) done(); }
        })(t0);
        return api;
      },
      // what the checks read: the joints of the pose now, in the rig's own units (ground at 0, heights positive)
      joints: function () { var J = joints(cur), out = {}; Object.keys(J).forEach(function (q) { out[q] = [Math.round(J[q][0] * 10) / 10, Math.round(-J[q][1] * 10) / 10]; }); out.top = Math.round((-J.head[1] + L.head) * 10) / 10; out.stand = STAND; return out; },
      box: function () { try { return root.getBBox(); } catch (e) { return null; } },
      stop: stop
    };
    api.set(o.pose || 'stand');
    return api;
  };
  B.Rig.POSES = Object.keys(POSES);
  B.Rig.STAND = STAND;
})();
