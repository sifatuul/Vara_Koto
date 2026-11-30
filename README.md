# 💸 Vara Koto Pro (ভাড়া কত প্রো)

An all-in-one, 100% offline-first shared cost calculator, bill splitter, and settlement planner built for trips, restaurants, rent/mess bills, bazar, parties, office lunches, ride shares, and more.

## ✨ What's New in Vara Koto Pro

- **11 Scenario Templates:** Travel/Trip Fare, Restaurant/Food Bill, Multi-day Tour, Rent & Utilities (Mess/Flat), Bazar/Grocery, Party/Event, Office Lunch, Ride Share (CNG/Uber/Pathao), Gift/Group Fund, Loan/Udhar Tracker, and Custom Case.
- **Full Split Engine (8 Modes + Adjustments):** Equal, Shares/Weights, Percentage, Exact Amount, Item-wise (with shared dishes), Consumption (meter units or mess meal-rate), Days/Attendance proration, Ride Distance/Drop-off segments, plus per-person `+/-` adjustments.
- **Extras Layer:** Proportional Service Charge (%), VAT (%) on subtotal or subtotal+service, flat/% Discounts, Tips (proportional/equal), Delivery/Fixed Fees, and deterministic Rounding (`0.01`, `1`, `5`, `10`) with zero missing paisa.
- **Multi-Payer & Settlement Optimizer:** Supports multiple payers per expense, greedy minimum-transaction settlement, "Settle to One Person" mode, Paid/Pending tracking, and one-tap **bKash / Nagad / Rocket** number copy.
- **Dedicated Quick Views:** Inline Restaurant Bill Editor (tap colored avatar chips per item) and Quick Attendance / Participation Grid (e.g., exclude someone who skipped the return leg).
- **Explain Mode:** Tap **"How was this calculated?"** on any person's card to inspect every step and formula.
- **Share & Export (100% Offline):** Copy formatted summary (EN / বাংলা), WhatsApp share, offline PNG invoice export, Print/PDF, CSV spreadsheet export, and JSON backup/restore.
- **Bangladesh-Ready UX:** English / বাংলা toggle, Bangla numerals (`০-৯`), ৳ BDT default + multi-currency, Dark/Light mode, Undo/Redo, auto-save (`localStorage`), PWA offline caching, and full XSS sanitization.

## 🚀 Usage

### Local Usage (Zero Build Required)
1. Unzip the folder.
2. Open `index.html` directly in any modern browser (Chrome, Edge, Safari, Firefox).
3. Everything runs locally and works offline.

### Hosting
Push the folder directly to **GitHub Pages**, **Netlify**, or **Vercel** — no build step required. When hosted over HTTPS, the app also works as an installable offline PWA.

### Running Unit Tests
```bash
node tests/engine.test.js
```

## 📁 Folder Structure

```text
vara-koto-pro/
├─ index.html
├─ logo.png
├─ manifest.json
├─ sw.js
├─ css/
│  └─ styles.css
├─ js/
│  ├─ engine/       # rounding.js, splitModes.js, extras.js, settle.js, calculator.js
│  ├─ scenarios/    # templates.js
│  ├─ store/        # storage.js, state.js
│  ├─ i18n/         # en.js, bn.js
│  ├─ utils/        # sanitize.js, currency.js, share.js
│  └─ ui/           # app.js, home.js, workspace.js, invoice.js, modals.js
├─ tests/
│  └─ engine.test.js
└─ README.md
```

---

*Evolved from Vara Koto by Sifatul Islam*
