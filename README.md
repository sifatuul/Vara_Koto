# 🚌 Vara Koto 😁 — Shared Cost Calculator

Split any shared cost fairly: travel fares, restaurant bills, rent and utilities, bazar, parties, office lunch and ride shares.
Pick a case, add the people, enter the bills, and Vara Koto shows **who pays whom** with the fewest payments.

100% client-side. No server, no sign-up, no build step. Your data stays in your browser.

## Open it

Double-click `index.html`. That's it. (Works offline; fonts fall back to system fonts when offline.)

To share a link with friends, host the folder for free on **GitHub Pages**, **Netlify** or **Vercel**.
When served over https it also installs as an app (PWA) and works offline via `sw.js`.

## What's new compared with v1

| v1 | Pro |
|---|---|
| One "going" and one "returning" box per person | Any number of expenses, each with its own payer(s), participants and split rule |
| Equal split only | Equal, **shares** (days, km, meter units, child = 0.5), **percent**, **exact**, **by item** |
| Everyone pays every leg | Pick who shared each expense (skipped the return trip? just untick them) |
| No tax handling | **Service charge, VAT, discount, tip, delivery fee**, shared in proportion to what each person had |
| One payer | **Several people can pay** one bill |
| "Took extra" not possible | **Took extra / skipped** adjustments on any shared bill |
| Fixed 5 friends | Saved friends, add late joiners, rename, remove |
| Lost on refresh | **Auto-saved**, history of splits, duplicate, backup and restore |
| Text invoice | Ticket-style result with a balance table, tick-off payments, per-person "how was this calculated", category chart |
| – | Share as text, **WhatsApp**, **PNG image**, **print / PDF**, **CSV** |
| English | **English and বাংলা** (with Bangla numerals), light and dark theme |

## Cases (templates)

Travel fare · Restaurant bill · Tour or trip · Rent and utilities · Bazar · Party or event · Office lunch · Ride share · Custom.
A case only sets sensible defaults (split mode, VAT / service charge, quick-add buttons). Every expense can use any split mode.

## How the maths works

- **By item**: each item's price is shared between the people you tap (nobody tapped = everyone).
- **Adjustments**: the amount already includes them. *Took extra ৳100* charges that person ৳100 on top of an equal share of the rest; *skipped ৳80* credits them and the others cover it.
- **Extras**: service charge is on the subtotal, VAT on subtotal + service charge, then the discount is subtracted. All three are shared in proportion to each person's base. Tip and delivery fee can be shared proportionally or equally.
- **Rounding**: whole taka by default, or exact to 0.01. Rounding uses the largest-remainder method, so the shares **always add up to the bill to the last paisa**.
- **Settlement**: *Fewest payments* splits the group into the largest possible sub-groups that cancel out and settles each (exact for up to 15 people with a balance). *Everyone via one person* picks a collector who receives from or pays everyone else.

Worked example (also available through **Try a sample**): items ৳2,000 + 10% service + 15% VAT − ৳100 discount = **৳2,430**.

## Project layout

```
index.html            page shell
css/style.css         design tokens, light/dark, ticket, print styles
js/engine.js          pure calculation (also runs in Node)
js/i18n.js            English + Bangla strings, number formatting
js/store.js           localStorage: sessions, friends, preferences
js/ui.js              DOM helpers (no innerHTML, so names can't inject HTML)
js/scenarios.js       case templates and categories
js/editor.js          expense editor sheet with live preview
js/export.js          text, CSV, PNG receipt
js/app.js             routing, home, tabs, settlement
sw.js, manifest.webmanifest, icons/    offline + install
tests/                node tests for the engine and translations
docs/IDEA-AND-ROADMAP.md   the full product idea and next steps
```

## Tests

```
node tests/engine.test.js   # 28 tests: split modes, extras, rounding, settlement, 300 random sessions
node tests/i18n.test.js     # every text key exists in English and Bangla
```

## Ideas for later

Loan / udhar tracker, group fund with target, receipt photo and OCR, voice input in Bangla, cloud sync with shared live sessions, bKash / Nagad numbers on settlement.
See `docs/IDEA-AND-ROADMAP.md`.

---
*Original app by Sifatul Islam. Pro upgrade built on the same idea.*
