/* Baraem Ezik (KIDS2) - the garden: every achievement planted one tree and added stars; the trees stand on the painted
   hills, the first ones far, the new ones near. A tree can be tapped to see what earned it. Counts use the content
   file's plural forms. Everything is this child's, on this device. No Arabic literal in this file. */
(function () {
  'use strict';
  var B = window.BRM, h = B.h, t = B.t, icon = B.icon;
  B.screens.garden = function () {
    var P = B.P(), trees = P.trees || [], land = h('div', { class: 'gd-land say-before' }), rows = h('div', { class: 'gd-rows' });
    var head = h('div', { class: 'gd-head' },
      h('span', { class: 'label gd-count' }, icon('tree'), h('span', { text: B.plural('tree', trees.length) })),
      h('span', { class: 'label honey gd-stars' }, icon('star'), h('span', { text: B.plural('star', P.stars) })));
    var el = h('section', null, h('div', { class: 'plate', style: 'background-image:' + B.url('garden-bg') }), B.bar(t('garden.title')), head, land);
    el.setAttribute('data-trees', String(trees.length)); el.setAttribute('data-stars', String(P.stars));
    function show(tr, i) {
      var a = B.ach(tr.k); B.sfx.leaves();
      B.sheet({ name: 'tree', art: B.img('tree-' + (1 + i % 6)), title: B.fill(t('garden.tree'), { what: tr.l }),
        body: h('div', { class: 'reward' }, h('p', { class: 'stars-line' }, icon('star'), h('span', { text: B.plural('star', a ? a.stars : 0) }))),
        actions: [{ label: t('common.close'), cls: 'quiet', act: 'sheet-ok' }] });
    }
    if (!trees.length) land.appendChild(h('div', { class: 'panel orn gd-empty' }, B.img('sapling', 'gd-sap'), h('p', { class: 'read', text: t('garden.empty') })));
    else {
      trees.forEach(function (tr, i) {
        rows.appendChild(h('button', { class: 'gd-tree', type: 'button', 'data-kind': tr.k, 'data-i': String(i), 'aria-label': B.fill(t('garden.tree'), { what: tr.l }), onclick: function () { show(tr, i); } }, B.img('tree-' + (1 + i % 6))));
      });
      land.appendChild(rows);
    }
    return { el: el, enter: function () { B.firstLine('sec.garden', 'sec.garden'); land.scrollTop = land.scrollHeight; } };
  };
})();
