# Plate Machining Cost Estimator

A React + Vite single-page app for estimating the machining cost of rectangular plates. Enter plate dimensions, choose material, machining accuracy, finish and grinding options, and get a live, itemised cost breakdown.

The app is being built up into an online plate-ordering tool — see [`docs/implementation-plan.md`](docs/implementation-plan.md) for the roadmap.

## Features

- **Multi-plate orders** — add any number of plates; each new plate can inherit every parameter from plate 1 or be configured separately
- **Order header** — customer order number, order date and "order entered by"
- **Live 3D plate preview** — a simple box view with the finished part and raw blank outline
- **Unit switching** between mm, cm, inch and m, with automatic dimension conversion
- **Material selection** – MS, EN8, Aluminium
- **Machining options** – part description (punch / cavity / back plate), accuracy (1 mm / 0.5 mm / 0.1 mm), finish (milling / shaping), chamfer, grinding (surface / rotary) and grinding accuracy
- **Itemised cost breakdown** – raw material weight, machining time, grinding and overheads
- **Order summary & review** – per-plate quotes, order total, and JSON export
- **Spec sheet modal** – printable summary of the selected plate
- **Autosaved draft** – the order is kept in `localStorage`, so a refresh does not lose it

## Getting started

```bash
npm install
npm run dev      # http://localhost:3000
```

Build for production:

```bash
npm run build
npm run preview
```

## Project structure

```
index.html
vite.config.js
src/
  main.jsx
  App.jsx                    renders the order page
  index.css
  pages/
    NewOrderPage.jsx         multi-plate order form and order-level totals
  hooks/
    useOrderDraft.js         reducer + localStorage draft, plate helpers
  components/
    Header.jsx               top bar and unit switcher
    DimensionInputs.jsx      length / breadth / height and presets
    MachiningOptions.jsx     material, accuracy, finish, grinding
    PlateViewer3D.jsx        simple 3D plate preview
    CostBreakdownCard.jsx    itemised cost for the selected plate
    SpecSheetModal.jsx       printable plate summary
    ReferenceViewerModal.jsx transcribed reference notes
    order/
      OrderHeader.jsx        order number, date, entered by
      PlateTabs.jsx          plate switcher and remove action
      PlateForm.jsx          size + same-as-first choice + machining options
      OrderActionsBar.jsx    "Add another plate" / "Order complete, please quote"
      OrderSummary.jsx       all plates with line totals and order total
      OrderReviewModal.jsx   final review and JSON export
  utils/
    costingCalculator.js     pricing formulas and unit constants
```

## Status

This is **phase 1**: the complete multi-plate order flow runs locally in the browser. There is no backend yet — nothing is saved to a server, and no WhatsApp/email is sent. The review step offers a JSON export of the order. Authentication, database storage, quoting/acceptance numbers and sharing arrive in the next phases described in the implementation plan.

## Notes

The original hand-written reference photos and OCR output are kept locally and are not part of this repository (see `.gitignore`). Their contents are transcribed into `src/components/ReferenceViewerModal.jsx` and `src/utils/costingCalculator.js`.
