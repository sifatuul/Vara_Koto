/* English / Bangla strings and number formatting. */
(function () {
  'use strict';
  var VK = window.VK = window.VK || {};

  var en = {
    'common.close': 'Close', 'common.cancel': 'Cancel', 'common.all': 'All', 'common.none': 'None',
    'common.add': 'Add', 'common.remove': 'Remove', 'common.delete': 'Delete', 'common.duplicate': 'Duplicate',
    'common.copySuffix': ' (copy)',
    'top.lang': 'Language', 'top.theme': 'Switch light or dark theme', 'top.home': 'Back to all splits',

    'home.title': 'What are you splitting?',
    'home.sub': 'Pick a case, add the people, enter the bills. Vara Koto works out who pays whom.',
    'home.recent': 'Recent splits',
    'home.empty': 'Nothing here yet. Pick a case above to start your first split.',
    'home.sample': 'Try a sample',
    'home.backup': 'Back up data',
    'home.restore': 'Restore backup',
    'home.people': '{n} people',
    'home.confirmDelete': 'Delete “{title}”? This cannot be undone.',
    'home.openSplit': 'Open {title}',

    'sc.travel.name': 'Travel fare', 'sc.travel.desc': 'Going, returning, tolls, and who skipped a leg',
    'sc.restaurant.name': 'Restaurant bill', 'sc.restaurant.desc': 'Items, shared dishes, VAT and service charge',
    'sc.tour.name': 'Tour or trip', 'sc.tour.desc': 'Hotel, transport, food and tickets',
    'sc.rent.name': 'Rent and utilities', 'sc.rent.desc': 'Room rent, meter units, gas, wifi',
    'sc.bazar.name': 'Bazar', 'sc.bazar.desc': 'Groceries, with personal items kept apart',
    'sc.party.name': 'Party or event', 'sc.party.desc': 'Venue, food, gifts, shared costs',
    'sc.office.name': 'Office lunch', 'sc.office.desc': 'Everyone pays their own order plus delivery',
    'sc.ride.name': 'Ride share', 'sc.ride.desc': 'CNG, Uber or Pathao split by distance',
    'sc.custom.name': 'Custom', 'sc.custom.desc': 'Start blank and set your own rules',

    'new.title': 'New split', 'new.name': 'Name', 'new.defaultTitle': '{scenario}',
    'new.who': 'Who is in?', 'new.addName': 'Add a name', 'new.start': 'Start split',
    'new.min': 'Pick at least two people.', 'new.removeSaved': 'Remove {name} from saved friends',

    'tab.expenses': 'Expenses', 'tab.people': 'People', 'tab.settle': 'Settle up',
    'stat.total': 'Total', 'stat.avg': 'Average per person', 'stat.expenses': 'Expenses',

    'exp.add': 'Add expense', 'exp.quick': 'Quick add',
    'exp.empty': 'No expenses yet. Add the first bill, or tap a quick add above.',
    'exp.meta': 'Paid by {payer}, shared by {n}', 'exp.metaMulti': 'Paid by {a} people, shared by {n}',
    'exp.attention': 'Needs attention: tap to fix',

    'ppl.title': 'People', 'ppl.rename': 'Name of person', 'ppl.addPh': 'Add a person',
    'ppl.saved': 'Saved friends', 'ppl.min': 'A split needs at least two people.',
    'ppl.cantRemove': '{name} paid for an expense. Change the payer first.',
    'ppl.confirmRemove': 'Remove {name}? They will be taken out of every expense.',
    'ppl.exists': 'Someone with that name is already here.',
    'ppl.hint': 'Someone joined late? Add them, then include them only in the expenses they shared.',
    'set.title': 'Settings', 'set.currency': 'Currency symbol', 'set.rounding': 'Rounding',
    'set.roundUnit': 'Whole taka', 'set.roundExact': 'Exact (0.01)',

    'ed.newTitle': 'New expense', 'ed.editTitle': 'Edit expense', 'ed.title': 'What was it for?',
    'ed.titlePh': 'Dinner, bus fare, electricity', 'ed.category': 'Category', 'ed.amount': 'Amount',
    'ed.amountItems': 'The total comes from the items below.', 'ed.paidBy': 'Paid by',
    'ed.several': 'Several people paid', 'ed.paidOf': 'Paid {paid} of {total}',
    'ed.splitBetween': 'Split between', 'ed.mode': 'How to split', 'ed.untitled': 'Expense',
    'ed.save': 'Save expense', 'ed.confirmDelete': 'Delete this expense?',
    'ed.evenly': 'Split evenly', 'ed.percentSum': 'Total: {sum}%', 'ed.exactLeft': 'Left to assign: {amt}',
    'ed.unitHint': 'shares',

    'mode.equal': 'Equally', 'mode.shares': 'Shares', 'mode.percent': 'Percent', 'mode.exact': 'Exact', 'mode.items': 'By item',
    'mode.equalHint': 'Everyone selected pays the same.',
    'mode.sharesHint': 'Use any numbers: shares, days, km or meter units. 2 pays double 1.',
    'mode.percentHint': 'Percentages should add up to 100.',
    'mode.exactHint': 'Enter what each person owes. It must add up to the amount.',
    'mode.itemsHint': 'Add each item and tap who had it. An item with nobody tapped is shared by everyone.',

    'item.name': 'Item', 'item.price': 'Price', 'item.add': 'Add item', 'item.remove': 'Remove item',
    'item.everyone': 'Shared by everyone', 'item.some': 'Shared by {n}',

    'adj.title': 'Took extra or skipped something?',
    'adj.hint': 'The amount above already includes it. Extra is charged to that person; skipped gives them credit and the others cover it.',
    'adj.add': 'Add adjustment', 'adj.extra': 'Took extra', 'adj.skip': 'Skipped', 'adj.amount': 'Amount',
    'adj.note': 'Note (optional)', 'adj.person': 'Person', 'adj.remove': 'Remove adjustment',

    'ext.title': 'Taxes, tip and fees', 'ext.service': 'Service charge %', 'ext.vat': 'VAT %',
    'ext.discount': 'Discount', 'ext.tip': 'Tip', 'ext.fee': 'Delivery or other fee',
    'ext.shareMode': 'Share tip and fees', 'ext.proportional': 'By what each person had', 'ext.equal': 'Equally',
    'ext.hint': 'Service charge, VAT and discount are always shared by what each person had.',
    'ext.percent': 'Percent',

    'pv.title': 'Preview', 'pv.total': 'Bill total', 'pv.base': 'before extras {amt}',
    'pv.breakdown': 'Items {sub}', 'pv.service': 'service {amt}', 'pv.vat': 'VAT {amt}',
    'pv.discount': 'discount −{amt}', 'pv.tip': 'tip {amt}', 'pv.fee': 'fee {amt}',

    'err.noParticipants': 'Pick at least one person to split between.',
    'err.noAmount': 'Enter an amount greater than zero.',
    'err.noPayer': 'Choose who paid.',
    'err.payersMismatch': 'Payments add up to {paid}, but the bill is {total}.',
    'err.exactMismatch': 'Exact amounts are off by {diff}.',
    'err.percentZero': 'Enter a percentage for at least one person.',
    'err.sharesZero': 'Give at least one person a share above zero.',
    'warn.percentNot100': 'Percentages add up to {sum}%. They were scaled to 100%.',

    'toast.saved': 'Expense saved', 'toast.deleted': 'Expense deleted', 'toast.copied': 'Copied to clipboard',
    'toast.imageSaved': 'Image saved', 'toast.csvSaved': 'CSV saved', 'toast.backupSaved': 'Backup saved',
    'toast.restored': 'Backup restored', 'toast.restoreFail': 'That file is not a Vara Koto backup.',
    'toast.copyFail': 'Could not copy. Select the text and copy it by hand.',
    'toast.sample': 'Sample splits added',

    'tk.total': 'Total', 'tk.paid': 'Paid', 'tk.share': 'Share', 'tk.balance': 'Balance',
    'tk.settled': 'Settled', 'tk.gets': 'gets back', 'tk.owes': 'owes',
    'st.who': 'Who pays whom', 'st.fewest': 'Fewest payments', 'st.hub': 'Everyone via one person',
    'st.collector': 'Collector', 'st.none': 'All square. Nobody owes anything.',
    'st.pays': '{from} pays {to}', 'st.done': '{done} of {all} payments done', 'st.paidBox': 'Mark {from} to {to} as paid',
    'st.noExpenses': 'Add an expense to see who pays whom.',
    'st.invalid': '{n} expense(s) need attention and are left out of the totals.',
    'st.details': 'How each share was calculated', 'st.categories': 'Where the money went',
    'st.share': 'Share this split', 'st.fewestHint': 'Fewest transfers between friends.',
    'st.hubHint': 'Simple to follow: everyone sends to, or receives from, the collector.',

    'dl.base': 'Items or base', 'dl.service': 'Service charge', 'dl.vat': 'VAT', 'dl.discount': 'Discount',
    'dl.tip': 'Tip', 'dl.fee': 'Fee', 'dl.rounding': 'Rounding', 'dl.total': 'Total share',

    'sh.copy': 'Copy text', 'sh.whatsapp': 'WhatsApp', 'sh.image': 'Save image', 'sh.print': 'Print or PDF', 'sh.csv': 'Export CSV',

    'tx.made': 'Made with Vara Koto', 'tx.total': 'Total {amt}, {people} people',
    'tx.each': 'Each person', 'tx.line': '{name}: paid {paid}, share {share}, {state}',
    'tx.gets': 'gets back {amt}', 'tx.owes': 'owes {amt}', 'tx.even': 'settled',
    'tx.pays': '{from} pays {to} {amt}', 'tx.heading': 'Who pays whom',

    'csv.expense': 'Expense', 'csv.category': 'Category', 'csv.total': 'Bill total', 'csv.person': 'Person',
    'csv.owes': 'Share', 'csv.paid': 'Paid', 'csv.balance': 'Balance',

    'cat.transport': 'Transport', 'cat.food': 'Food', 'cat.stay': 'Stay', 'cat.tickets': 'Tickets',
    'cat.shopping': 'Shopping', 'cat.utilities': 'Utilities', 'cat.gift': 'Gift', 'cat.other': 'Other',

    'preset.going': 'Going fare', 'preset.return': 'Return fare', 'preset.toll': 'Toll or parking',
    'preset.local': 'Local rickshaw or CNG', 'preset.snacks': 'Snacks', 'preset.dinner': 'Dinner',
    'preset.lunch': 'Lunch', 'preset.delivery': 'Delivery fee', 'preset.hotel': 'Hotel',
    'preset.transport': 'Transport', 'preset.food': 'Food', 'preset.tickets': 'Tickets',
    'preset.rent': 'Room rent', 'preset.electricity': 'Electricity', 'preset.gas': 'Gas',
    'preset.wifi': 'Wifi', 'preset.maid': 'Maid', 'preset.bazar': 'Bazar', 'preset.personal': 'Personal items',
    'preset.venue': 'Venue', 'preset.decor': 'Decoration', 'preset.gift': 'Gift',
    'preset.order': 'Lunch order', 'preset.fare': 'Fare by distance'
  };

  var bn = {
    'common.close': 'বন্ধ করুন', 'common.cancel': 'বাতিল', 'common.all': 'সবাই', 'common.none': 'কেউ না',
    'common.add': 'যোগ করুন', 'common.remove': 'সরান', 'common.delete': 'মুছুন', 'common.duplicate': 'কপি করুন',
    'common.copySuffix': ' (কপি)',
    'top.lang': 'ভাষা', 'top.theme': 'লাইট বা ডার্ক থিম', 'top.home': 'সব হিসাবে ফিরুন',

    'home.title': 'কী ভাগ করবেন?',
    'home.sub': 'একটি ক্ষেত্র বেছে নিন, মানুষ যোগ করুন, বিল লিখুন। কে কাকে কত দেবে, ভাড়া কত হিসাব করে দেবে।',
    'home.recent': 'সাম্প্রতিক হিসাব',
    'home.empty': 'এখনো কিছু নেই। উপর থেকে একটি ক্ষেত্র বেছে প্রথম হিসাব শুরু করুন।',
    'home.sample': 'নমুনা দেখুন',
    'home.backup': 'ডেটা ব্যাকআপ',
    'home.restore': 'ব্যাকআপ ফিরিয়ে আনুন',
    'home.people': '{n} জন',
    'home.confirmDelete': '“{title}” মুছবেন? এটি আর ফেরানো যাবে না।',
    'home.openSplit': '{title} খুলুন',

    'sc.travel.name': 'ভ্রমণ ভাড়া', 'sc.travel.desc': 'যাওয়া, ফেরা, টোল, আর যে কেউ এক পথে ছিল না',
    'sc.restaurant.name': 'রেস্টুরেন্টের বিল', 'sc.restaurant.desc': 'আইটেম, শেয়ার করা খাবার, ভ্যাট ও সার্ভিস চার্জ',
    'sc.tour.name': 'ট্যুর বা ভ্রমণ', 'sc.tour.desc': 'হোটেল, যাতায়াত, খাবার ও টিকিট',
    'sc.rent.name': 'বাসা ভাড়া ও বিল', 'sc.rent.desc': 'রুম ভাড়া, মিটার ইউনিট, গ্যাস, ওয়াইফাই',
    'sc.bazar.name': 'বাজার', 'sc.bazar.desc': 'বাজার, নিজের জিনিস আলাদা রেখে',
    'sc.party.name': 'পার্টি বা অনুষ্ঠান', 'sc.party.desc': 'ভেন্যু, খাবার, উপহার, যৌথ খরচ',
    'sc.office.name': 'অফিস লাঞ্চ', 'sc.office.desc': 'যার যার অর্ডারের দাম আর ডেলিভারি ভাগ',
    'sc.ride.name': 'রাইড শেয়ার', 'sc.ride.desc': 'সিএনজি, উবার বা পাঠাও দূরত্ব অনুযায়ী',
    'sc.custom.name': 'নিজের মতো', 'sc.custom.desc': 'ফাঁকা থেকে শুরু করে নিজের নিয়মে',

    'new.title': 'নতুন হিসাব', 'new.name': 'নাম', 'new.defaultTitle': '{scenario}',
    'new.who': 'কারা আছে?', 'new.addName': 'নাম যোগ করুন', 'new.start': 'হিসাব শুরু করুন',
    'new.min': 'অন্তত দুজন বেছে নিন।', 'new.removeSaved': 'সেভ করা বন্ধুদের থেকে {name} কে সরান',

    'tab.expenses': 'খরচ', 'tab.people': 'মানুষ', 'tab.settle': 'হিসাব মেটান',
    'stat.total': 'মোট', 'stat.avg': 'জনপ্রতি গড়', 'stat.expenses': 'খরচের সংখ্যা',

    'exp.add': 'খরচ যোগ করুন', 'exp.quick': 'দ্রুত যোগ',
    'exp.empty': 'এখনো কোনো খরচ নেই। প্রথম বিল যোগ করুন, বা উপরের দ্রুত যোগে চাপ দিন।',
    'exp.meta': '{payer} দিয়েছেন, ভাগ {n} জনে', 'exp.metaMulti': '{a} জন দিয়েছেন, ভাগ {n} জনে',
    'exp.attention': 'ঠিক করা দরকার: চাপ দিন',

    'ppl.title': 'মানুষ', 'ppl.rename': 'নাম', 'ppl.addPh': 'একজন যোগ করুন',
    'ppl.saved': 'সেভ করা বন্ধু', 'ppl.min': 'হিসাবে অন্তত দুজন লাগবে।',
    'ppl.cantRemove': '{name} একটি খরচ দিয়েছেন। আগে যে দিয়েছে তা বদলান।',
    'ppl.confirmRemove': '{name} কে সরাবেন? সব খরচ থেকেই বাদ যাবেন।',
    'ppl.exists': 'এই নামে কেউ আগে থেকেই আছে।',
    'ppl.hint': 'কেউ দেরিতে এসেছে? তাকে যোগ করুন, তারপর শুধু যে খরচে সে ছিল সেখানে রাখুন।',
    'set.title': 'সেটিংস', 'set.currency': 'মুদ্রার চিহ্ন', 'set.rounding': 'রাউন্ডিং',
    'set.roundUnit': 'পূর্ণ টাকা', 'set.roundExact': 'সঠিক (০.০১)',

    'ed.newTitle': 'নতুন খরচ', 'ed.editTitle': 'খরচ বদলান', 'ed.title': 'কিসের জন্য?',
    'ed.titlePh': 'ডিনার, বাস ভাড়া, বিদ্যুৎ বিল', 'ed.category': 'ধরন', 'ed.amount': 'পরিমাণ',
    'ed.amountItems': 'মোট নিচের আইটেম থেকে হিসাব হবে।', 'ed.paidBy': 'কে দিয়েছে',
    'ed.several': 'একাধিক জন দিয়েছে', 'ed.paidOf': '{total} এর মধ্যে {paid} দেওয়া হয়েছে',
    'ed.splitBetween': 'কাদের মধ্যে ভাগ', 'ed.mode': 'কীভাবে ভাগ', 'ed.untitled': 'খরচ',
    'ed.save': 'খরচ সেভ করুন', 'ed.confirmDelete': 'এই খরচটি মুছবেন?',
    'ed.evenly': 'সমান ভাগ করুন', 'ed.percentSum': 'মোট: {sum}%', 'ed.exactLeft': 'বাকি আছে: {amt}',
    'ed.unitHint': 'ভাগ',

    'mode.equal': 'সমান', 'mode.shares': 'ভাগ', 'mode.percent': 'শতাংশ', 'mode.exact': 'নির্দিষ্ট', 'mode.items': 'আইটেম ধরে',
    'mode.equalHint': 'যাদের বেছেছেন সবাই সমান দেবে।',
    'mode.sharesHint': 'যেকোনো সংখ্যা দিন: ভাগ, দিন, কিমি বা মিটার ইউনিট। ২ মানে ১ এর দ্বিগুণ।',
    'mode.percentHint': 'শতাংশের যোগফল ১০০ হওয়া উচিত।',
    'mode.exactHint': 'প্রত্যেকের দেয় টাকা লিখুন। যোগফল পরিমাণের সমান হতে হবে।',
    'mode.itemsHint': 'প্রতিটি আইটেম লিখে কে খেয়েছে চাপ দিন। কাউকে না বাছলে সবার মধ্যে ভাগ হবে।',

    'item.name': 'আইটেম', 'item.price': 'দাম', 'item.add': 'আইটেম যোগ', 'item.remove': 'আইটেম সরান',
    'item.everyone': 'সবার মধ্যে ভাগ', 'item.some': '{n} জনের মধ্যে ভাগ',

    'adj.title': 'কেউ বেশি নিয়েছে বা বাদ দিয়েছে?',
    'adj.hint': 'উপরের পরিমাণে এটি ধরা আছে। বেশি নিলে তার ওপর চাপে; বাদ দিলে সে ছাড় পায়, বাকিরা মিটিয়ে দেয়।',
    'adj.add': 'সমন্বয় যোগ করুন', 'adj.extra': 'বেশি নিয়েছে', 'adj.skip': 'বাদ দিয়েছে', 'adj.amount': 'পরিমাণ',
    'adj.note': 'নোট (ঐচ্ছিক)', 'adj.person': 'ব্যক্তি', 'adj.remove': 'সমন্বয় সরান',

    'ext.title': 'ট্যাক্স, টিপ ও ফি', 'ext.service': 'সার্ভিস চার্জ %', 'ext.vat': 'ভ্যাট %',
    'ext.discount': 'ডিসকাউন্ট', 'ext.tip': 'টিপ', 'ext.fee': 'ডেলিভারি বা অন্য ফি',
    'ext.shareMode': 'টিপ ও ফি ভাগ', 'ext.proportional': 'যে যা নিয়েছে সেই অনুপাতে', 'ext.equal': 'সমান',
    'ext.hint': 'সার্ভিস চার্জ, ভ্যাট ও ডিসকাউন্ট সবসময় যে যা নিয়েছে সেই অনুপাতে ভাগ হয়।',
    'ext.percent': 'শতাংশ',

    'pv.title': 'প্রিভিউ', 'pv.total': 'বিলের মোট', 'pv.base': 'অতিরিক্ত ছাড়া {amt}',
    'pv.breakdown': 'আইটেম {sub}', 'pv.service': 'সার্ভিস {amt}', 'pv.vat': 'ভ্যাট {amt}',
    'pv.discount': 'ডিসকাউন্ট −{amt}', 'pv.tip': 'টিপ {amt}', 'pv.fee': 'ফি {amt}',

    'err.noParticipants': 'ভাগ করার জন্য অন্তত একজন বেছে নিন।',
    'err.noAmount': 'শূন্যের বেশি পরিমাণ লিখুন।',
    'err.noPayer': 'কে দিয়েছে বেছে নিন।',
    'err.payersMismatch': 'দেওয়া টাকার যোগফল {paid}, কিন্তু বিল {total}।',
    'err.exactMismatch': 'নির্দিষ্ট অঙ্কের যোগফলে {diff} গরমিল।',
    'err.percentZero': 'অন্তত একজনের শতাংশ লিখুন।',
    'err.sharesZero': 'অন্তত একজনের ভাগ শূন্যের বেশি দিন।',
    'warn.percentNot100': 'শতাংশের যোগফল {sum}%। সেটিকে ১০০% ধরে হিসাব হয়েছে।',

    'toast.saved': 'খরচ সেভ হয়েছে', 'toast.deleted': 'খরচ মুছে গেছে', 'toast.copied': 'কপি হয়েছে',
    'toast.imageSaved': 'ছবি সেভ হয়েছে', 'toast.csvSaved': 'CSV সেভ হয়েছে', 'toast.backupSaved': 'ব্যাকআপ সেভ হয়েছে',
    'toast.restored': 'ব্যাকআপ ফিরে এসেছে', 'toast.restoreFail': 'এটি Vara Koto ব্যাকআপ ফাইল নয়।',
    'toast.copyFail': 'কপি হয়নি। লেখাটি বেছে হাতে কপি করুন।',
    'toast.sample': 'নমুনা হিসাব যোগ হয়েছে',

    'tk.total': 'মোট', 'tk.paid': 'দিয়েছে', 'tk.share': 'ভাগ', 'tk.balance': 'পাওনা/দেনা',
    'tk.settled': 'মিটে গেছে', 'tk.gets': 'পাবে', 'tk.owes': 'দেবে',
    'st.who': 'কে কাকে দেবে', 'st.fewest': 'সবচেয়ে কম লেনদেন', 'st.hub': 'একজনের মাধ্যমে',
    'st.collector': 'যে সংগ্রহ করবে', 'st.none': 'সব মিটে গেছে। কারও কিছু দেওয়ার নেই।',
    'st.pays': '{from} দেবে {to} কে', 'st.done': '{all} টির মধ্যে {done} টি মেটানো হয়েছে', 'st.paidBox': '{from} থেকে {to} কে দেওয়া হয়ে গেছে',
    'st.noExpenses': 'কে কাকে দেবে দেখতে একটি খরচ যোগ করুন।',
    'st.invalid': '{n} টি খরচ ঠিক করা দরকার, তাই মোট থেকে বাদ আছে।',
    'st.details': 'প্রত্যেকের ভাগ কীভাবে হিসাব হলো', 'st.categories': 'টাকা কোথায় গেছে',
    'st.share': 'হিসাব শেয়ার করুন', 'st.fewestHint': 'বন্ধুদের মধ্যে সবচেয়ে কম লেনদেন।',
    'st.hubHint': 'সহজ নিয়ম: সবাই সংগ্রহকারীকে দেবে বা তার কাছ থেকে পাবে।',

    'dl.base': 'আইটেম বা মূল', 'dl.service': 'সার্ভিস চার্জ', 'dl.vat': 'ভ্যাট', 'dl.discount': 'ডিসকাউন্ট',
    'dl.tip': 'টিপ', 'dl.fee': 'ফি', 'dl.rounding': 'রাউন্ডিং', 'dl.total': 'মোট ভাগ',

    'sh.copy': 'লেখা কপি', 'sh.whatsapp': 'হোয়াটসঅ্যাপ', 'sh.image': 'ছবি সেভ', 'sh.print': 'প্রিন্ট বা PDF', 'sh.csv': 'CSV এক্সপোর্ট',

    'tx.made': 'Vara Koto দিয়ে তৈরি', 'tx.total': 'মোট {amt}, {people} জন',
    'tx.each': 'প্রত্যেকের হিসাব', 'tx.line': '{name}: দিয়েছে {paid}, ভাগ {share}, {state}',
    'tx.gets': '{amt} পাবে', 'tx.owes': '{amt} দেবে', 'tx.even': 'মিটে গেছে',
    'tx.pays': '{from} দেবে {to} কে {amt}', 'tx.heading': 'কে কাকে দেবে',

    'csv.expense': 'খরচ', 'csv.category': 'ধরন', 'csv.total': 'বিলের মোট', 'csv.person': 'ব্যক্তি',
    'csv.owes': 'ভাগ', 'csv.paid': 'দিয়েছে', 'csv.balance': 'পাওনা/দেনা',

    'cat.transport': 'যাতায়াত', 'cat.food': 'খাবার', 'cat.stay': 'থাকা', 'cat.tickets': 'টিকিট',
    'cat.shopping': 'কেনাকাটা', 'cat.utilities': 'ইউটিলিটি', 'cat.gift': 'উপহার', 'cat.other': 'অন্যান্য',

    'preset.going': 'যাওয়ার ভাড়া', 'preset.return': 'ফেরার ভাড়া', 'preset.toll': 'টোল বা পার্কিং',
    'preset.local': 'লোকাল রিকশা বা সিএনজি', 'preset.snacks': 'নাস্তা', 'preset.dinner': 'ডিনার',
    'preset.lunch': 'লাঞ্চ', 'preset.delivery': 'ডেলিভারি ফি', 'preset.hotel': 'হোটেল',
    'preset.transport': 'যাতায়াত', 'preset.food': 'খাবার', 'preset.tickets': 'টিকিট',
    'preset.rent': 'রুম ভাড়া', 'preset.electricity': 'বিদ্যুৎ', 'preset.gas': 'গ্যাস',
    'preset.wifi': 'ওয়াইফাই', 'preset.maid': 'কাজের বুয়া', 'preset.bazar': 'বাজার', 'preset.personal': 'নিজের জিনিস',
    'preset.venue': 'ভেন্যু', 'preset.decor': 'সাজসজ্জা', 'preset.gift': 'উপহার',
    'preset.order': 'লাঞ্চ অর্ডার', 'preset.fare': 'দূরত্ব অনুযায়ী ভাড়া'
  };

  var dict = { en: en, bn: bn };
  var lang = 'en';

  function t(key, params) {
    var s = (dict[lang] && dict[lang][key] !== undefined) ? dict[lang][key] : (en[key] !== undefined ? en[key] : key);
    if (params) s = s.replace(/\{(\w+)\}/g, function (m, k) { return params[k] !== undefined ? params[k] : m; });
    return s;
  }
  function setLang(l) { lang = dict[l] ? l : 'en'; document.documentElement.lang = lang === 'bn' ? 'bn' : 'en'; }
  function getLang() { return lang; }

  var nfCache = {};
  function fmtNum(n) {
    n = Number(n) || 0;
    var loc = lang === 'bn' ? 'bn-BD' : 'en-IN';
    try {
      nfCache[loc] = nfCache[loc] || new Intl.NumberFormat(loc, { maximumFractionDigits: 2 });
      return nfCache[loc].format(n);
    } catch (e) { return String(Math.round(n * 100) / 100); }
  }
  function fmtMoney(n, sym) {
    n = Number(n) || 0;
    var s = (sym === undefined || sym === '' ? '৳' : sym) + fmtNum(Math.abs(n));
    return n < -0.004 ? '−' + s : s;
  }
  function fmtDate(ts) {
    try {
      return new Date(ts).toLocaleDateString(lang === 'bn' ? 'bn-BD' : 'en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
    } catch (e) { return new Date(ts).toDateString(); }
  }

  VK.i18n = { t: t, setLang: setLang, getLang: getLang, fmtNum: fmtNum, fmtMoney: fmtMoney, fmtDate: fmtDate, dict: dict };
})();
