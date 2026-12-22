/* Baraem Ezik (KIDS2) - the colouring pages: six line drawings of objects, drawn as vector shapes for this section
   (no picture file, no being, no face). Each shape is one region a tap can fill; the order is the painting order.
   viewBox 0 0 300 300. A shape: [tag, { attributes }]. No Arabic literal in this file. */
(function () {
  'use strict';
  var B = window.BRM;
  function star(cx, cy, r) { var p = [], i, a, rr; for (i = 0; i < 10; i++) { a = Math.PI / 5 * i - Math.PI / 2; rr = i % 2 ? r * 0.46 : r; p.push((cx + rr * Math.cos(a)).toFixed(1) + ',' + (cy + rr * Math.sin(a)).toFixed(1)); } return ['polygon', { points: p.join(' ') }]; }
  function cloud(x, y, s) { return ['path', { d: 'M' + x + ' ' + y + 'a' + 13 * s + ' ' + 13 * s + ' 0 0 1 ' + 12 * s + ' ' + -20 * s + 'a' + 17 * s + ' ' + 17 * s + ' 0 0 1 ' + 32 * s + ' ' + -6 * s + 'a' + 13 * s + ' ' + 13 * s + ' 0 0 1 ' + 22 * s + ' ' + 10 * s + 'a' + 9 * s + ' ' + 9 * s + ' 0 0 1 ' + -2 * s + ' ' + 16 * s + 'z' }]; }
  B.COLOR_PAGES = {
    // a small mosque: one dome, one minaret, an arched door
    mosque: [
      ['rect', { x: 0, y: 0, width: 300, height: 300 }],
      ['circle', { cx: 52, cy: 52, r: 24 }],
      cloud(104, 62, 1),
      ['path', { d: 'M0 236 Q150 214 300 236 V300 H0z' }],
      ['rect', { x: 52, y: 150, width: 150, height: 92, rx: 4 }],
      ['path', { d: 'M72 150 C72 96 182 96 182 150z' }],
      ['path', { d: 'M129 80 a15.6 15.6 0 1 0 12 25.6 a12.4 12.4 0 1 1 -12 -25.6z' }],
      ['path', { d: 'M108 242 V200 a19 19 0 0 1 38 0 V242z' }],
      ['path', { d: 'M66 206 V184 a10 10 0 0 1 20 0 V206z' }],
      ['path', { d: 'M168 206 V184 a10 10 0 0 1 20 0 V206z' }],
      ['rect', { x: 222, y: 96, width: 34, height: 146, rx: 3 }],
      ['rect', { x: 214, y: 122, width: 50, height: 18, rx: 6 }],
      ['path', { d: 'M220 96 L239 52 L258 96z' }],
      ['path', { d: 'M230 190 V172 a9 9 0 0 1 18 0 V190z' }]
    ],
    // a hanging lantern
    lantern: [
      ['rect', { x: 0, y: 0, width: 300, height: 300 }],
      star(52, 60, 17), star(250, 96, 13), star(238, 226, 15), star(58, 214, 12),
      ['path', { d: 'M150 14 a12 12 0 1 0 0.1 0z M150 21 a5 5 0 1 1 -0.1 0z', 'fill-rule': 'evenodd' }],
      ['path', { d: 'M114 78 C114 46 186 46 186 78z' }],
      ['rect', { x: 102, y: 78, width: 96, height: 16, rx: 6 }],
      ['path', { d: 'M108 94 H140 V204 H108 L98 149z' }],
      ['rect', { x: 140, y: 94, width: 20, height: 110 }],
      ['path', { d: 'M160 94 H192 L202 149 L192 204 H160z' }],
      ['path', { d: 'M150 122 C166 142 160 164 150 168 C140 164 134 142 150 122z' }],
      ['rect', { x: 102, y: 204, width: 96, height: 16, rx: 6 }],
      ['path', { d: 'M116 220 H184 L170 250 H130z' }],
      ['path', { d: 'M150 250 l9 22 h-18z' }]
    ],
    // a date palm on a dune
    palm: [
      ['rect', { x: 0, y: 0, width: 300, height: 300 }],
      ['circle', { cx: 258, cy: 190, r: 22 }],
      ['path', { d: 'M0 250 Q80 214 170 240 T300 232 V300 H0z' }],
      ['path', { d: 'M0 272 Q110 248 300 270 V300 H0z' }],
      ['path', { d: 'M134 250 L141 206 H169 L176 250z' }],
      ['path', { d: 'M141 206 L145 166 H165 L169 206z' }],
      ['path', { d: 'M145 166 L148 128 H162 L165 166z' }],
      ['path', { d: 'M155 130 C124 84 62 90 30 146 C70 122 116 124 155 130z' }],
      ['path', { d: 'M155 130 C186 84 248 90 280 146 C240 122 194 124 155 130z' }],
      ['path', { d: 'M155 130 C150 74 112 40 62 44 C92 66 122 98 155 130z' }],
      ['path', { d: 'M155 130 C160 74 198 40 248 44 C218 66 188 98 155 130z' }],
      ['path', { d: 'M155 130 C136 92 140 46 160 18 C178 52 176 96 155 130z' }],
      ['ellipse', { cx: 124, cy: 150, rx: 13, ry: 17 }],
      ['ellipse', { cx: 186, cy: 150, rx: 13, ry: 17 }]
    ],
    // a sailing ship
    ship: [
      ['rect', { x: 0, y: 0, width: 300, height: 300 }],
      ['circle', { cx: 54, cy: 52, r: 24 }],
      cloud(208, 104, 0.9),
      ['path', { d: 'M0 214 q25 -14 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 V300 H0z' }],
      ['path', { d: 'M0 256 q25 -12 50 0 t50 0 t50 0 t50 0 t50 0 t50 0 V300 H0z' }],
      ['path', { d: 'M52 184 H248 L222 232 H82z' }],
      ['circle', { cx: 102, cy: 207, r: 11 }],
      ['circle', { cx: 150, cy: 207, r: 11 }],
      ['circle', { cx: 198, cy: 207, r: 11 }],
      ['rect', { x: 143, y: 56, width: 14, height: 128, rx: 4 }],
      ['path', { d: 'M158 66 L226 168 H158z' }],
      ['path', { d: 'M142 84 L84 168 H142z' }],
      ['path', { d: 'M154 40 L186 50 L154 60z' }]
    ],
    // the crescent and the stars
    crescent: [
      ['rect', { x: 0, y: 0, width: 300, height: 300 }],
      ['path', { d: 'M178 54 a78 78 0 1 0 60 128 a62 62 0 1 1 -60 -128z' }],
      star(226, 96, 22), star(246, 40, 12), star(60, 52, 15), star(40, 132, 11), star(262, 164, 13), star(96, 98, 9),
      cloud(24, 226, 1.05), cloud(186, 244, 0.95),
      ['path', { d: 'M0 262 Q150 236 300 262 V300 H0z' }]
    ],
    // a house and its garden
    house: [
      ['rect', { x: 0, y: 0, width: 300, height: 300 }],
      ['circle', { cx: 252, cy: 48, r: 24 }],
      cloud(40, 66, 1),
      ['path', { d: 'M0 226 Q150 206 300 226 V300 H0z' }],
      ['path', { d: 'M130 300 C130 268 142 250 150 240 H186 C182 256 186 274 196 300z' }],
      ['rect', { x: 88, y: 132, width: 130, height: 108, rx: 4 }],
      ['path', { d: 'M74 136 L153 70 L232 136z' }],
      ['path', { d: 'M150 240 V196 a18 18 0 0 1 36 0 V240z' }],
      ['rect', { x: 102, y: 152, width: 32, height: 32, rx: 5 }],
      ['rect', { x: 102, y: 196, width: 32, height: 26, rx: 5 }],
      ['circle', { cx: 153, cy: 108, r: 11 }],
      ['rect', { x: 40, y: 190, width: 12, height: 46, rx: 4 }],
      ['path', { d: 'M46 126 C76 126 86 160 70 180 C80 198 58 206 46 198 C34 206 12 198 22 180 C6 160 16 126 46 126z' }],
      ['path', { d: 'M238 246 a17 17 0 0 1 34 0 a14 14 0 0 1 20 14 H222 a14 14 0 0 1 16 -14z' }],
      ['circle', { cx: 256, cy: 222, r: 7 }], ['circle', { cx: 100, cy: 262, r: 7 }], ['circle', { cx: 232, cy: 284, r: 7 }]
    ]
  };
  B.COLOR_ORDER = ['mosque', 'lantern', 'palm', 'ship', 'crescent', 'house'];
})();
