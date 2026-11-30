/*
 * Scenario templates. A scenario only sets sensible defaults (split mode, VAT, quick-add presets);
 * every expense can still use any split mode.
 */
(function () {
  'use strict';
  var VK = window.VK = window.VK || {};

  var categories = [
    { id: 'transport', icon: '🚌' }, { id: 'food', icon: '🍽️' }, { id: 'stay', icon: '🛏️' },
    { id: 'tickets', icon: '🎟️' }, { id: 'shopping', icon: '🛍️' }, { id: 'utilities', icon: '💡' },
    { id: 'gift', icon: '🎁' }, { id: 'other', icon: '🧾' }
  ];

  var list = [
    {
      id: 'travel', icon: '🚌', mode: 'equal', cat: 'transport',
      presets: [
        { k: 'going', cat: 'transport' }, { k: 'return', cat: 'transport' }, { k: 'toll', cat: 'transport' },
        { k: 'local', cat: 'transport' }, { k: 'snacks', cat: 'food' }
      ]
    },
    {
      id: 'restaurant', icon: '🍽️', mode: 'items', cat: 'food', extras: { servicePct: '10', vatPct: '15' },
      presets: [
        { k: 'dinner', cat: 'food' }, { k: 'lunch', cat: 'food' }, { k: 'snacks', cat: 'food' },
        { k: 'delivery', cat: 'food', mode: 'equal', extras: { servicePct: '', vatPct: '' } }
      ]
    },
    {
      id: 'tour', icon: '🏝️', mode: 'equal', cat: 'other',
      presets: [
        { k: 'hotel', cat: 'stay' }, { k: 'transport', cat: 'transport' }, { k: 'food', cat: 'food' },
        { k: 'tickets', cat: 'tickets' }
      ]
    },
    {
      id: 'rent', icon: '🏠', mode: 'shares', cat: 'utilities',
      presets: [
        { k: 'rent', cat: 'stay' }, { k: 'electricity', cat: 'utilities' }, { k: 'gas', cat: 'utilities' },
        { k: 'wifi', cat: 'utilities' }, { k: 'maid', cat: 'utilities' }
      ]
    },
    {
      id: 'bazar', icon: '🛒', mode: 'items', cat: 'food', extras: {},
      presets: [{ k: 'bazar', cat: 'food' }, { k: 'personal', cat: 'shopping' }]
    },
    {
      id: 'party', icon: '🎉', mode: 'equal', cat: 'other',
      presets: [
        { k: 'venue', cat: 'other' }, { k: 'food', cat: 'food' }, { k: 'decor', cat: 'shopping' }, { k: 'gift', cat: 'gift' }
      ]
    },
    {
      id: 'office', icon: '🍱', mode: 'items', cat: 'food', extras: { shareMode: 'equal' },
      presets: [{ k: 'order', cat: 'food' }, { k: 'delivery', cat: 'food', mode: 'equal' }]
    },
    {
      id: 'ride', icon: '🛺', mode: 'shares', cat: 'transport',
      presets: [{ k: 'fare', cat: 'transport' }, { k: 'toll', cat: 'transport', mode: 'equal' }]
    },
    { id: 'custom', icon: '⚙️', mode: 'equal', cat: 'other', presets: [] }
  ];

  function get(id) {
    return list.filter(function (s) { return s.id === id; })[0] || list[list.length - 1];
  }
  function catIcon(id) {
    var c = categories.filter(function (x) { return x.id === id; })[0];
    return c ? c.icon : '🧾';
  }

  VK.scenarios = { list: list, get: get, categories: categories, catIcon: catIcon };
})();
