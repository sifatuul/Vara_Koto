(function (root) {
  'use strict';

  const VK = (root.VaraKoto = root.VaraKoto || {});

  const AVATAR_COLORS = [
    '#5b7cfa', '#8b5cf6', '#ec4899', '#f59e0b',
    '#10b981', '#06b6d4', '#ef4444', '#6366f1',
    '#14b8a6', '#f97316', '#84cc16', '#3b82f6'
  ];

  const SCENARIOS = [
    {
      id: 'travel',
      icon: '🚌',
      name: 'Travel / Trip Fare',
      nameBn: 'যাতায়াত / ভাড়া',
      desc: 'Going & returning legs, toll, per-leg participation & half-fare',
      descBn: 'যাওয়া-আসার ভাড়া, টোল, কে কোন ধাপে ছিল',
      defaultSplitMode: 'equal',
      defaultCategory: 'transport',
      accent: '#5b7cfa',
      showAttendanceGrid: true
    },
    {
      id: 'restaurant',
      icon: '🍽️',
      name: 'Restaurant / Food Bill',
      nameBn: 'রেস্টুরেন্ট / খাবার বিল',
      desc: 'Item-wise & shared dishes, VAT, service charge, discount & tip',
      descBn: 'আইটেম অনুযায়ী ভাগ, ভ্যাট, সার্ভিস চার্জ ও ডিসকাউন্ট',
      defaultSplitMode: 'items',
      defaultCategory: 'food',
      accent: '#f59e0b',
      showRestaurantGrid: true
    },
    {
      id: 'tour',
      icon: '🏝️',
      name: 'Tour / Multi-day Trip',
      nameBn: 'ট্যুর / বহুমুখী ভ্রমণ',
      desc: 'Hotel, transport, food, tickets, attendance & group pool',
      descBn: 'হোটেল, গাড়ি, খাবার, টিকিট ও গ্রুপ ফান্ড',
      defaultSplitMode: 'equal',
      defaultCategory: 'hotel',
      accent: '#06b6d4',
      showAttendanceGrid: true,
      showPoolDeposits: true
    },
    {
      id: 'rent',
      icon: '🏠',
      name: 'Rent & Utilities (Mess / Flat)',
      nameBn: 'বাসা ভাড়া ও মেস হিসাব',
      desc: 'Room share, electricity meter units, fixed bills & meal-rate',
      descBn: 'রুম ভাড়া, মিটার ইউনিট, ওয়াইফাই ও মেস মিল রেট',
      defaultSplitMode: 'consumption',
      defaultCategory: 'rent',
      accent: '#10b981'
    },
    {
      id: 'bazar',
      icon: '🛒',
      name: 'Bazar / Grocery',
      nameBn: 'বাজার / গ্রোসারি',
      desc: 'Per-item or consumption split, exclude personal items',
      descBn: 'আইটেম অনুযায়ী বাজার খরচ, ব্যক্তিগত আইটেম বাদ',
      defaultSplitMode: 'items',
      defaultCategory: 'bazar',
      accent: '#84cc16',
      showRestaurantGrid: true
    },
    {
      id: 'party',
      icon: '🎉',
      name: 'Party / Event / Picnic',
      nameBn: 'পার্টি / পিকনিক / ইভেন্ট',
      desc: 'Shared pool contributions, plus-ones & surplus refund',
      descBn: 'চাঁদা ও মূল খরচের সমন্বয়, অতিথি ও ফেরত হিসাব',
      defaultSplitMode: 'shares',
      defaultCategory: 'general',
      accent: '#ec4899',
      showPoolDeposits: true
    },
    {
      id: 'lunch',
      icon: '🍱',
      name: 'Office Lunch / Team Order',
      nameBn: 'অফিস লাঞ্চ / টিম অর্ডার',
      desc: 'Individual orders + split delivery fee & promo discount',
      descBn: 'নিজের অর্ডার + ডেলিভারি চার্জ ও প্রোমো ডিসকাউন্ট',
      defaultSplitMode: 'items',
      defaultCategory: 'food',
      accent: '#f97316',
      showRestaurantGrid: true
    },
    {
      id: 'ride',
      icon: '🛺',
      name: 'Ride Share (CNG / Uber)',
      nameBn: 'রাইড শেয়ার (সিএনজি / উবার)',
      desc: 'Distance / drop-off segment-based fare split',
      descBn: 'দূরত্ব ও ড্রপ-অফ অনুযায়ী ন্যায্য ভাড়া ভাগ',
      defaultSplitMode: 'distance',
      defaultCategory: 'transport',
      accent: '#14b8a6'
    },
    {
      id: 'gift',
      icon: '🎁',
      name: 'Gift / Group Fund',
      nameBn: 'উপহার / গ্রুপ ফান্ড',
      desc: 'Target gift budget, percentage or equal contribution',
      descBn: 'গ্রুপ গিফট বা ফান্ডের টাকা ভাগ',
      defaultSplitMode: 'percent',
      defaultCategory: 'gift',
      accent: '#8b5cf6'
    },
    {
      id: 'loan',
      icon: '🤝',
      name: 'Loan / Udhar Tracker',
      nameBn: 'ধার / বাকি হিসাব',
      desc: 'Person-to-person ledger & partial repayments',
      descBn: 'বন্ধুদের মধ্যে ধার-দেনা ও আংশিক পরিশোধ',
      defaultSplitMode: 'exact',
      defaultCategory: 'loan',
      accent: '#ef4444'
    },
    {
      id: 'custom',
      icon: '⚙️',
      name: 'Custom Case',
      nameBn: 'কাস্টম হিসাব',
      desc: 'Build your own split rules with full engine controls',
      descBn: 'নিজের মতো করে যেকোনো হিসাব তৈরি করুন',
      defaultSplitMode: 'equal',
      defaultCategory: 'general',
      accent: '#6366f1'
    }
  ];

  function getScenario(id) {
    return SCENARIOS.find((s) => s.id === id) || SCENARIOS[SCENARIOS.length - 1];
  }

  function makePerson(name, idx, opts) {
    const o = opts || {};
    return {
      id: VK.sanitize.generateId('p'),
      name: name,
      color: o.color || AVATAR_COLORS[idx % AVATAR_COLORS.length],
      weight: o.weight !== undefined ? o.weight : 1,
      walletProvider: o.walletProvider || '',
      walletNumber: o.walletNumber || '',
      deposit: o.deposit || 0
    };
  }

  function createSessionFromScenario(scenarioId, options) {
    const opts = options || {};
    const sc = getScenario(scenarioId);
    const today = VK.sanitize.todayISO();

    const defaultNames = opts.peopleNames && opts.peopleNames.length > 0
      ? opts.peopleNames
      : (scenarioId === 'travel'
          ? ['Sifat', 'Kawsar', 'Jonaid', 'Rakib', 'Abir']
          : ['Sifat', 'Kawsar', 'Rakib', 'Abir']);

    const people = opts.people
      ? VK.sanitize.deepClone(opts.people)
      : defaultNames.map((n, i) => makePerson(n, i));

    const allIds = people.map((p) => p.id);
    const firstId = allIds[0] || '';
    const expenses = [];

    if (scenarioId === 'travel') {
      expenses.push({
        id: VK.sanitize.generateId('e'),
        title: 'Going (Bus / Transport)',
        category: 'transport',
        amount: 0,
        payers: firstId ? [{ personId: firstId, amount: 0, autoFull: true }] : [],
        participants: allIds.slice(),
        splitMode: 'equal',
        weights: {},
        percents: {},
        exact: {},
        units: {},
        days: {},
        distances: {},
        adjustments: [],
        extras: { servicePct: 0, vatPct: 0, vatOnService: true, discountType: 'flat', discount: 0, tip: 0, tipMode: 'proportional', deliveryFee: 0, deliveryMode: 'equal' },
        items: []
      });
      expenses.push({
        id: VK.sanitize.generateId('e'),
        title: 'Returning',
        category: 'transport',
        amount: 0,
        payers: allIds[1] ? [{ personId: allIds[1], amount: 0, autoFull: true }] : (firstId ? [{ personId: firstId, amount: 0, autoFull: true }] : []),
        participants: allIds.slice(),
        splitMode: 'equal',
        weights: {},
        percents: {},
        exact: {},
        units: {},
        days: {},
        distances: {},
        adjustments: [],
        extras: { servicePct: 0, vatPct: 0, vatOnService: true, discountType: 'flat', discount: 0, tip: 0, tipMode: 'proportional', deliveryFee: 0, deliveryMode: 'equal' },
        items: []
      });
    } else if (scenarioId === 'restaurant' || scenarioId === 'lunch' || scenarioId === 'bazar') {
      expenses.push({
        id: VK.sanitize.generateId('e'),
        title: scenarioId === 'bazar' ? 'Bazar List' : (scenarioId === 'lunch' ? 'Team Lunch Order' : 'Main Food Bill'),
        category: sc.defaultCategory,
        amount: 0,
        payers: firstId ? [{ personId: firstId, amount: 0, autoFull: true }] : [],
        participants: allIds.slice(),
        splitMode: 'items',
        weights: {},
        percents: {},
        exact: {},
        units: {},
        days: {},
        distances: {},
        adjustments: [],
        extras: {
          servicePct: scenarioId === 'restaurant' ? 10 : 0,
          vatPct: scenarioId === 'restaurant' ? 15 : 0,
          vatOnService: true,
          discountType: 'flat',
          discount: 0,
          tip: 0,
          tipMode: 'proportional',
          deliveryFee: scenarioId === 'lunch' ? 60 : 0,
          deliveryMode: 'equal'
        },
        items: [
          { id: VK.sanitize.generateId('it'), name: scenarioId === 'bazar' ? 'Rice & Dal' : 'Shared Platter', price: 0, qty: 1, assignees: allIds.slice() }
        ]
      });
    } else if (scenarioId === 'rent') {
      expenses.push({
        id: VK.sanitize.generateId('e'),
        title: 'Monthly House Rent',
        category: 'rent',
        amount: 0,
        payers: firstId ? [{ personId: firstId, amount: 0, autoFull: true }] : [],
        participants: allIds.slice(),
        splitMode: 'equal',
        weights: {},
        percents: {},
        exact: {},
        units: {},
        days: {},
        distances: {},
        adjustments: [],
        extras: { servicePct: 0, vatPct: 0, vatOnService: true, discountType: 'flat', discount: 0, tip: 0, tipMode: 'proportional', deliveryFee: 0, deliveryMode: 'equal' },
        items: []
      });
      expenses.push({
        id: VK.sanitize.generateId('e'),
        title: 'Electricity / Mess Meals',
        category: 'utilities',
        amount: 0,
        payers: firstId ? [{ personId: firstId, amount: 0, autoFull: true }] : [],
        participants: allIds.slice(),
        splitMode: 'consumption',
        unitRate: 0,
        usePoolRate: true,
        weights: {},
        percents: {},
        exact: {},
        units: {},
        days: {},
        distances: {},
        adjustments: [],
        extras: { servicePct: 0, vatPct: 0, vatOnService: true, discountType: 'flat', discount: 0, tip: 0, tipMode: 'proportional', deliveryFee: 0, deliveryMode: 'equal' },
        items: []
      });
    }

    return {
      id: VK.sanitize.generateId('sess'),
      title: opts.title || sc.name,
      scenario: sc.id,
      currency: 'BDT',
      exchangeRate: 1,
      roundingStep: 0.01,
      settlementMode: 'min',
      hubPersonId: firstId,
      createdAt: today,
      updatedAt: new Date().toISOString(),
      people,
      expenses,
      payments: []
    };
  }

  function createDemoRestaurantSession() {
    const p1 = makePerson('Sifat', 0, { walletProvider: 'bKash', walletNumber: '01711-000001' });
    const p2 = makePerson('Kawsar', 1, { walletProvider: 'Nagad', walletNumber: '01811-000002' });
    const p3 = makePerson('Rakib', 2, { walletProvider: 'bKash', walletNumber: '01911-000003' });
    const p4 = makePerson('Abir', 3, { walletProvider: 'Rocket', walletNumber: '01611-000004' });
    const people = [p1, p2, p3, p4];
    return {
      id: VK.sanitize.generateId('sess'),
      title: 'Dinner @ Star Kabab (Demo)',
      scenario: 'restaurant',
      currency: 'BDT',
      exchangeRate: 1,
      roundingStep: 0.01,
      settlementMode: 'min',
      hubPersonId: p3.id,
      createdAt: VK.sanitize.todayISO(),
      updatedAt: new Date().toISOString(),
      people,
      expenses: [
        {
          id: VK.sanitize.generateId('e'),
          title: 'Dinner Bill',
          category: 'food',
          amount: 2000,
          payers: [{ personId: p3.id, amount: 2430, autoFull: true }],
          participants: people.map((p) => p.id),
          splitMode: 'items',
          weights: {},
          percents: {},
          exact: {},
          units: {},
          days: {},
          distances: {},
          adjustments: [],
          extras: {
            servicePct: 10,
            vatPct: 15,
            vatOnService: true,
            discountType: 'flat',
            discount: 100,
            tip: 0,
            tipMode: 'proportional',
            deliveryFee: 0,
            deliveryMode: 'equal'
          },
          items: [
            { id: VK.sanitize.generateId('it'), name: 'Beef Burger', price: 400, qty: 1, assignees: [p1.id] },
            { id: VK.sanitize.generateId('it'), name: 'Creamy Pasta', price: 500, qty: 1, assignees: [p2.id] },
            { id: VK.sanitize.generateId('it'), name: 'Chicken Salad', price: 300, qty: 1, assignees: [p3.id] },
            { id: VK.sanitize.generateId('it'), name: 'Shared Pizza', price: 600, qty: 1, assignees: [p1.id, p2.id, p3.id] },
            { id: VK.sanitize.generateId('it'), name: 'Cold Drinks', price: 200, qty: 1, assignees: [p4.id] }
          ]
        }
      ],
      payments: []
    };
  }

  function createDemoTravelSession() {
    const p1 = makePerson('Sifat', 0, { walletProvider: 'bKash', walletNumber: '01711-000001' });
    const p2 = makePerson('Kawsar', 1, { walletProvider: 'Nagad', walletNumber: '01811-000002' });
    const p3 = makePerson('Jonaid', 2);
    const p4 = makePerson('Rakib', 3, { walletProvider: 'bKash', walletNumber: '01911-000003' });
    const p5 = makePerson('Abir', 4);
    const people = [p1, p2, p3, p4, p5];
    const allIds = people.map((p) => p.id);
    return {
      id: VK.sanitize.generateId('sess'),
      title: 'Weekend Trip — 5 Friends (Demo)',
      scenario: 'travel',
      currency: 'BDT',
      exchangeRate: 1,
      roundingStep: 1,
      settlementMode: 'min',
      hubPersonId: p1.id,
      createdAt: VK.sanitize.todayISO(),
      updatedAt: new Date().toISOString(),
      people,
      expenses: [
        {
          id: VK.sanitize.generateId('e'),
          title: 'Going (Bus)',
          category: 'transport',
          amount: 1200,
          payers: [{ personId: p1.id, amount: 1200, autoFull: true }],
          participants: allIds.slice(),
          splitMode: 'equal',
          weights: {}, percents: {}, exact: {}, units: {}, days: {}, distances: {}, adjustments: [],
          extras: { servicePct: 0, vatPct: 0, vatOnService: true, discountType: 'flat', discount: 0, tip: 0, tipMode: 'proportional', deliveryFee: 0, deliveryMode: 'equal' },
          items: []
        },
        {
          id: VK.sanitize.generateId('e'),
          title: 'Returning (CNG — Jonaid stayed)',
          category: 'transport',
          amount: 900,
          payers: [{ personId: p4.id, amount: 900, autoFull: true }],
          participants: [p1.id, p2.id, p4.id, p5.id],
          splitMode: 'equal',
          weights: {}, percents: {}, exact: {}, units: {}, days: {}, distances: {}, adjustments: [],
          extras: { servicePct: 0, vatPct: 0, vatOnService: true, discountType: 'flat', discount: 0, tip: 0, tipMode: 'proportional', deliveryFee: 0, deliveryMode: 'equal' },
          items: []
        },
        {
          id: VK.sanitize.generateId('e'),
          title: 'Highway Toll & Snacks',
          category: 'transport',
          amount: 350,
          payers: [{ personId: p5.id, amount: 350, autoFull: true }],
          participants: allIds.slice(),
          splitMode: 'equal',
          weights: {}, percents: {}, exact: {}, units: {}, days: {}, distances: {}, adjustments: [],
          extras: { servicePct: 0, vatPct: 0, vatOnService: true, discountType: 'flat', discount: 0, tip: 0, tipMode: 'proportional', deliveryFee: 0, deliveryMode: 'equal' },
          items: []
        }
      ],
      payments: []
    };
  }

  const api = {
    AVATAR_COLORS,
    SCENARIOS,
    getScenario,
    makePerson,
    createSessionFromScenario,
    createDemoRestaurantSession,
    createDemoTravelSession
  };

  VK.templates = api;
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
})(typeof window !== 'undefined' ? window : globalThis);
