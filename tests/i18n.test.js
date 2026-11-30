/* Checks that every t('key') used in the code exists in both languages. Run: node tests/i18n.test.js */
'use strict';
const fs = require('fs'), path = require('path');
global.window = {}; global.document = { documentElement: {} };
require('../js/i18n.js');
const { en, bn } = (() => { const d = window.VK.i18n.dict; return d; })();
const used = new Set();
['app', 'editor', 'export', 'ui', 'store', 'scenarios'].forEach((f) => {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', f + '.js'), 'utf8');
  for (const m of src.matchAll(/\bt\('([a-z]+\.[A-Za-z0-9]+)'/g)) used.add(m[1]);
});
const scen = ['travel', 'restaurant', 'tour', 'rent', 'bazar', 'party', 'office', 'ride', 'custom'];
scen.forEach((s) => { used.add('sc.' + s + '.name'); used.add('sc.' + s + '.desc'); });
['transport', 'food', 'stay', 'tickets', 'shopping', 'utilities', 'gift', 'other'].forEach((c) => used.add('cat.' + c));
['equal', 'shares', 'percent', 'exact', 'items'].forEach((m) => { used.add('mode.' + m); used.add('mode.' + m + 'Hint'); });
['noParticipants', 'noAmount', 'noPayer', 'payersMismatch', 'exactMismatch', 'percentZero', 'sharesZero'].forEach((e) => used.add('err.' + e));
used.add('warn.percentNot100'); ['going','return','toll','local','snacks','dinner','lunch','delivery','hotel','transport','food','tickets','rent','electricity','gas','wifi','maid','bazar','personal','venue','decor','gift','order','fare'].forEach((p) => used.add('preset.' + p));
let bad = 0;
used.forEach((k) => { ['en', 'bn'].forEach((l) => { if (window.VK.i18n.dict[l][k] === undefined) { console.log('missing', l, k); bad++; } }); });
Object.keys(window.VK.i18n.dict.en).forEach((k) => { if (window.VK.i18n.dict.bn[k] === undefined) { console.log('bn lacks', k); bad++; } });
console.log(used.size + ' keys checked, ' + bad + ' problems');
process.exitCode = bad ? 1 : 0;
