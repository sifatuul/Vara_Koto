# 💸 Vara Koto Pro — All-in-One Shared Cost Calculator

> From a simple "travel fare splitter" to a complete **group expense, bill-splitting & settlement platform** for real-life situations: trips, restaurants, rent, bazar, parties, office lunch, rides and more.

---

## 1. Where We Are Now (Current App Review)

**What exists**
- Fixed 5 friends (Sifat, Kawsar, Jonaid, Rakib, Abir), add/remove friend
- Two inputs per person: *Going* and *Returning* amount paid
- Equal split of the total, balance per person, simple settlement (who pays whom)
- Invoice-style output, gradient UI

**Limitations**
| Problem | Real-life impact |
|---|---|
| Only **equal split** | Can't handle "I didn't eat that", "I took extra" |
| Only 2 payment fields | Can't handle many expenses (food, ticket, toll, snacks) |
| No participation control | A friend who skipped the return trip still pays equally |
| No tax / VAT / service charge / discount | Restaurant bills are wrong |
| No saving | Data lost on refresh |
| No sharing / export | Can't send invoice to the group |
| Names inserted via `innerHTML` | Potential XSS bug, should be sanitized |
| Single use-case | Not reusable for other situations |

---

## 2. Vision

**One app. Any shared cost. Fair to everyone.**

User picks a **Scenario (Case Template)** → adds people → adds expenses → app picks the right **split rule** automatically → shows a clear invoice + **minimum number of payments** to settle → share via WhatsApp / Messenger / PDF / image.

**Tagline ideas:** "ভাড়া কত?" · "Hisab Kitab" · "Fair Share" · "Kar Koto?"

**Target users:** friends, university students, hostel/mess members, families, office teams, tour groups, event organizers, roommates.

---

## 3. Core Concept: Scenario Templates

The home screen is a grid of **case cards**. Each template pre-configures fields, split rules and invoice layout.

| # | Scenario | Icon | Typical split logic |
|---|---|---|---|
| 1 | **Travel / Trip Fare** | 🚌 | Per-leg (going / returning), per-person participation, multi-payer |
| 2 | **Restaurant / Food Bill** | 🍽️ | Item-wise + shared dishes + VAT + service charge + discount + tip |
| 3 | **Tour / Multi-day Trip** | 🏝️ | Many categories (hotel, transport, food, tickets), per-day attendance |
| 4 | **Rent & Utilities (Mess / Flat)** | 🏠 | Room-size / persons-per-room, meter-based electricity, fixed gas/internet |
| 5 | **Bazar / Grocery** | 🛒 | Per-item or per-person consumption, personal items excluded |
| 6 | **Party / Event / Picnic** | 🎉 | Contribution-based, optional guests, plus-ones, shared pool |
| 7 | **Office Lunch / Team Order** | 🍱 | Each pays own order + split delivery fee + discount |
| 8 | **Ride Share (CNG / Uber / Pathao)** | 🛺 | Distance-based / drop-off-based fare split |
| 9 | **Gift / Group Fund** | 🎁 | Target amount, % contribution, who paid how much |
| 10 | **Loan / Udhar Tracker** | 🤝 | Ledger between people, partial repayments |
| 11 | **Custom Case** | ⚙️ | User builds own rules from the engine blocks |

---

## 4. Real-Life Cases the Engine Must Handle

### 4.1 Travel (extends current app)
- **Going / Returning legs** + extra legs (local rickshaw, toll, parking, ferry)
- **Someone didn't come back** → excluded from return leg only
- **Someone joined mid-way** → only pays for legs they used
- **Kids / half-fare** → weight 0.5
- **Different vehicles per leg** (bus going, train returning)
- **Driver paid fuel, someone else paid toll** → multi-payer per expense

### 4.2 Restaurant / Food Bill
- **Individual items**: each person ticks what they ate
- **Shared items**: "Biryani platter shared by 3" → split among selected people only
- **Shared by all**: water, salad, starter
- **Tax, VAT (e.g. 15%), service charge (e.g. 5–10%)** distributed **proportionally** to each person's subtotal
- **Discount / coupon / card offer** (flat or %) distributed proportionally
- **Tip** (equal, proportional or custom)
- **Someone ordered extra** (dessert, extra drink) → belongs only to them
- **Someone ate less** → "light eater" weight
- **Split from common**: item removed from common pool and assigned to a person
- **Paid by one person with card** → everyone owes that person
- **Delivery / packaging fee** → equal or proportional

### 4.3 Rent / Mess / Flat
- Room rent by room size or number of persons
- Electricity by **meter reading** (units × rate) + common area share
- Fixed bills: gas, wifi, maid, water
- Someone away for 10 days → **per-day proration**
- Meal-rate system (mess): total bazar ÷ total meals × my meals

### 4.4 Tour / Multi-day
- Categories: hotel, transport, food, tickets, shopping
- **Attendance matrix** (person × day)
- Shared pool budget: everyone deposits ৳X, expenses deducted, remainder refunded
- Multi-currency (USD, INR, THB) with manual exchange rate

### 4.5 Party / Event
- Fixed contribution vs. actual-cost split
- Plus-ones / guests paid by host
- Surplus refund or deficit top-up

---

## 5. The Split Engine (Brain of the App)

Every expense has: `amount`, `payers[]`, `participants[]`, `splitMode`, `extras[]`.

### 5.1 Split Modes
1. **Equal** — amount ÷ participants
2. **By Shares / Weights** — adult = 1, child = 0.5, big eater = 1.5
3. **By Percentage** — 40 / 30 / 30
4. **By Exact Amount** — manual per-person amounts (must sum to total)
5. **By Item** — each person assigned to line items
6. **By Consumption** — units × rate (electricity, mess meals)
7. **By Days / Time** — attendance-based proration
8. **By Distance / Segment** — ride share drop-off based
9. **Adjustment** — +/- fixed amount per person on top of any mode ("I took extra ৳50", "skip ৳30")

### 5.2 Extras Layer (applied on top)
- **Tax / VAT / Service charge** — % of subtotal, **proportional** to each person's base
- **Discount** — flat or %, proportional
- **Tip** — equal / proportional / custom
- **Delivery / fixed fee** — equal or proportional
- **Rounding rule** — nearest ৳1, ৳5, ৳10; leftover paisa goes to payer or a chosen person

### 5.3 Multi-Payer Support
Any expense can have **several payers** ("Sifat paid 800, Rakib paid 400").
`net balance = total paid − total owed`

### 5.4 Settlement Optimizer
Goal: **minimum number of transactions**.
1. Compute each person's net balance
2. Separate creditors (+) and debtors (−)
3. Greedy: match largest debtor with largest creditor, repeat
4. Output: "Abir → Sifat: ৳320"

Optional: **"Settle to one person"** mode (everyone pays the main payer directly) — easier for casual groups.

---

## 6. Sample Calculation (Restaurant)

**Bill:** 4 friends. Subtotal ৳2,000 · Service charge 10% · VAT 15% (on subtotal + service) · Discount ৳100.

| Person | Ate | Base |
|---|---|---|
| A | Burger 400 + Shared pizza (1/3 of 600 = 200) | 600 |
| B | Pasta 500 + Shared pizza 200 | 700 |
| C | Salad 300 + Shared pizza 200 | 500 |
| D | Drinks only 200 | 200 |

Total base = 2,000. Each person's share of extras = `base / 2000`.

- Service 10% = 200 → A 60, B 70, C 50, D 20
- VAT 15% on 2,200 = 330 → A 99, B 115.5, C 82.5, D 33
- Discount 100 → A −30, B −35, C −25, D −10
- **Final:** A 729 · B 850.5 · C 607.5 · D 243 → total 2,430 ✔

App shows this as a **per-person receipt** with a "How was this calculated?" breakdown.

---

## 7. Features List

### 7.1 Must-Have (MVP)
- Scenario picker home screen
- People manager (add / remove / edit, avatar color, phone number optional)
- Multiple expenses per session with title, amount, payer(s), participants
- Split modes: equal, shares, percentage, exact, by-item
- Extras: VAT, service charge, discount, tip
- Per-person invoice + group invoice
- Settlement optimizer
- Auto-save (localStorage / IndexedDB)
- Share as text, image, PDF
- Bangla / English toggle, ৳ currency
- Mobile-first, dark / light mode

### 7.2 Should-Have
- **Participation toggles** (checkbox grid: person × expense)
- **"Exclude me"** / "Took extra" quick actions
- Templates saved by user ("Weekend Cox's Bazar trip")
- History of past sessions, search & filter
- Edit / undo / redo
- Receipt photo attach (and optional OCR scan)
- Payment status: ☐ pending ☑ paid, partial payments
- **bKash / Nagad / Rocket** deep-link or number copy for settlement
- Export CSV / Excel

### 7.3 Nice-to-Have
- QR code to share a session read-only
- Real-time collaboration (everyone adds their own items on their phone)
- Reminders ("Kawsar still owes ৳250")
- Charts: who spent most, category breakdown
- Multi-currency with live rates
- Group wallet / pool tracking
- Smart suggestions ("Same group as last trip — load members?")
- Voice input in Bangla ("Rakib 500 taka dise")
- PWA install + offline-first
- Cloud sync with login (Google / phone OTP)

---

## 8. UX / UI Design

### 8.1 Screens
1. **Home** — scenario cards + recent sessions
2. **Setup** — name session, add people (chips), currency, date
3. **Expenses** — list + floating **"+ Add Expense"** button
4. **Add Expense sheet** — amount, title, category, *Paid by*, *Split between*, split mode, extras
5. **Restaurant Mode** — items table; tap avatars on each item to assign; bottom bar shows live totals
6. **Attendance Grid** — people × days / legs with tap toggles
7. **Summary** — per-person cards (paid / owes / balance)
8. **Settlement** — who pays whom + mark as paid
9. **Share / Export** — invoice preview, PDF, image, WhatsApp text
10. **History & Insights**

### 8.2 UI Principles
- **Big tap targets**, bottom sheets, one-hand use
- **Live preview**: totals update as you type
- **Color-coded balances**: green = gets money, red = owes
- **Avatars + colors** for each person so assigning items is fast
- **Explain mode**: tap any number → see formula
- **Invoice style** kept from the current design (navy header, clean table) — it already looks professional

### 8.3 Restaurant UI Idea
```
┌─────────────────────────────────┐
│ 🍽️ Dinner @ Star Kabab          │
│ [Sifat][Kawsar][Rakib][Abir] +  │
├─────────────────────────────────┤
│ Item          Price   Who ate   │
│ Beef Burger    400    (S)       │
│ Pizza (shared) 600    (S)(K)(R) │
│ Cold Drinks    200    (A)       │
│ [+ Add item]                    │
├─────────────────────────────────┤
│ Service 10%  ☑   VAT 15% ☑      │
│ Discount  [100]   Tip [__]      │
├─────────────────────────────────┤
│ Paid by: [Rakib ▼]  [Calculate] │
└─────────────────────────────────┘
```

### 8.4 Travel UI Idea
```
Leg            Cost   Paid by   Who traveled
Going (bus)    1200   Sifat     ✔S ✔K ✔J ✔R ✔A
Return (CNG)    900   Rakib     ✔S ✔K ✖J ✔R ✔A
Toll             100   Abir      ✔ all
```
Jonaid didn't return → automatically excluded from return leg.

---

## 9. Data Model (JSON)

```json
{
  "session": {
    "id": "uuid",
    "title": "Cox's Bazar Trip",
    "scenario": "tour",
    "currency": "BDT",
    "createdAt": "2026-11-30",
    "people": [
      { "id": "p1", "name": "Sifat", "color": "#6e8efb", "weight": 1 }
    ],
    "expenses": [
      {
        "id": "e1",
        "title": "Bus (Going)",
        "category": "transport",
        "amount": 1200,
        "payers": [ { "personId": "p1", "amount": 1200 } ],
        "participants": ["p1", "p2", "p3"],
        "splitMode": "shares",
        "weights": { "p1": 1, "p2": 1, "p3": 0.5 },
        "adjustments": [ { "personId": "p2", "amount": 50, "note": "extra snack" } ],
        "extras": { "vatPct": 0, "servicePct": 0, "discount": 0, "tip": 0 },
        "items": []
      }
    ],
    "payments": [ { "from": "p3", "to": "p1", "amount": 300, "status": "paid" } ]
  }
}
```

---

## 10. Core Algorithms (Pseudo-code)

**Per-expense share calculation**
```text
function calcExpense(exp):
  base = {}                              # person -> base amount
  switch exp.splitMode:
    equal:      each participant = amount / n
    shares:     each = amount * w[p] / sum(w)
    percent:    each = amount * pct[p] / 100
    exact:      each = exact[p]
    items:      each = sum(item.price / item.assignees.length for items they have)
  apply adjustments (+/-) to base
  sub = sum(base)
  service  = sub * servicePct/100
  vat      = (sub + service) * vatPct/100
  disc     = flat or sub * discPct/100
  for p in base:
    ratio = base[p] / sub
    owed[p] = base[p] + service*ratio + vat*ratio - disc*ratio + tipShare(p)
  round owed[] and fix leftover on chosen person
  return owed
```

**Net balance & settlement**
```text
net[p] = sum(paid[p]) - sum(owed[p])
creditors = sorted desc where net > 0
debtors   = sorted desc where net < 0 (abs)
while both non-empty:
  t = min(debtor.amt, creditor.amt)
  record(debtor -> creditor, t)
  reduce both; pop whichever hits 0
```

**Rounding safety:** always verify `sum(owed) == total` (± 0.01) and push the remainder to one person to avoid "missing paisa".

---

## 11. Technical Architecture

| Layer | Suggestion |
|---|---|
| **Stage 1 (quick upgrade)** | Single HTML + vanilla JS (like now), split into modules, localStorage |
| **Stage 2 (recommended)** | **PWA**: React / Preact or Svelte + Vite, IndexedDB (Dexie), Service Worker for offline |
| **Stage 3 (social)** | Firebase / Supabase for auth, realtime sync, shared session links |
| **Mobile app** | Wrap PWA with Capacitor, or build Flutter |
| **Export** | `html2canvas` (image), `jsPDF` (PDF), SheetJS (Excel) |
| **i18n** | JSON dictionaries `en.json`, `bn.json` |
| **Testing** | Unit tests for split engine (Vitest/Jest) — the math must be bulletproof |

**Suggested folder structure**
```
vara-koto-pro/
├─ src/
│  ├─ engine/        # splitModes.js, extras.js, settle.js, rounding.js
│  ├─ scenarios/     # travel.js, restaurant.js, rent.js, tour.js ...
│  ├─ store/         # state, persistence
│  ├─ components/    # PersonChip, ExpenseSheet, ItemGrid, Invoice
│  ├─ screens/
│  ├─ i18n/
│  └─ utils/         # currency, sanitize, share
├─ tests/
└─ public/ (manifest, icons)
```

**Security & quality fixes**
- Escape user text (name, titles) before inserting into the DOM
- Validate numbers (no negative / NaN), cap decimals
- Never trust sum of inputs — recompute & reconcile

---

## 12. Bangladesh-Specific Touches 🇧🇩

- Default currency ৳ with Bangla numerals option (০-৯)
- Bangla labels: ভাড়া, বাজার, খাবার, বিল, বাকি, পাবে, দিতে হবে
- VAT 15% / service charge presets common in restaurants
- Transport presets: Bus, Launch, Train, CNG, Rickshaw, Pathao, Uber
- bKash / Nagad / Rocket number saved per person → "Copy number & send"
- Mess meal-rate calculator
- Eid / festival trip templates
- Share-friendly Bangla message:
  > "কাওসার → সিফাত: ৳৩২০ দিতে হবে। হিসাব: [link]"

---

## 13. Roadmap

| Phase | Time | Deliverables |
|---|---|---|
| **0 – Cleanup** | 1–2 days | Modular code, sanitize inputs, auto-save |
| **1 – MVP** | 1–2 weeks | Scenario picker, multi-expense, participants, equal/shares/exact split, settlement, share text |
| **2 – Restaurant & Travel Pro** | 1–2 weeks | Item assignment, VAT/service/discount/tip, per-leg attendance, PDF/image export |
| **3 – Life Cases** | 2 weeks | Rent/mess, bazar, event pool, loan tracker, history |
| **4 – PWA & Polish** | 1 week | Offline, install prompt, dark mode, Bangla, animations |
| **5 – Social** | 3–4 weeks | Login, realtime sessions, QR join, reminders, payment status |
| **6 – Smart** | later | Receipt OCR, voice input, insights, suggestions |

---

## 14. Edge Cases Checklist

- [ ] Person removed after expenses added → warn & reassign
- [ ] Payer not in participants (paid for others only)
- [ ] Total of exact amounts ≠ expense total → show difference live
- [ ] Percentages ≠ 100%
- [ ] Zero participants on an item
- [ ] Negative adjustment bigger than base
- [ ] Rounding leftovers
- [ ] Duplicate names → disambiguate with color / number
- [ ] Very large group (50+) performance
- [ ] Editing an expense after settlement → recalc & show change
- [ ] Offline edits sync conflict (phase 5)

---

## 15. Success Metrics & Monetization (optional)

**Metrics:** sessions created, % completed with settlement shared, repeat usage, share-button taps.

**Monetization ideas (keep core free):** remove branding on PDF, cloud backup, unlimited history, team / organization plan, custom invoice themes.

---

## 16. Quick Win Upgrade Order for the Current Code

1. Replace the two inputs with a **dynamic expense list** (title, amount, payer, who participated)
2. Add **participant checkboxes** per expense (solves "didn't return" case)
3. Add **split mode dropdown** (equal / shares / exact / %)
4. Add **VAT / service / discount** fields
5. Save to **localStorage**
6. Add **Share as text / copy** button
7. Add **scenario picker** with Travel + Restaurant templates first
8. Then continue with the roadmap above

---

**Summary:** Vara Koto Pro = *Splitwise-like flexibility* + *restaurant-bill accuracy* + *Bangladesh-friendly UX*, built on a tested split engine that supports any real-life case through templates.
