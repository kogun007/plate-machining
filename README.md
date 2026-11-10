# Plate Machining Cost Estimator

A React + Vite single-page app for estimating the machining cost of rectangular plates. Enter plate dimensions, choose material, machining accuracy, finish and grinding options, and get a live, itemised cost breakdown.

## Features

- **Live 3D plate preview** (`three` / `PlateViewer3D`)
- **Unit switching** between mm, cm, inch and m, with automatic dimension conversion
- **Material selection** – MS, EN8, Aluminium
- **Machining options** – part description (punch / cavity / back plate), accuracy (1 mm / 0.5 mm / 0.1 mm), finish (milling / shaping), chamfer, grinding (surface / rotary) and grinding accuracy
- **Itemised cost breakdown** – raw material weight, machining time, grinding and overheads
- **Spec sheet modal** – printable summary of the configured job
- **Reference notes modal** – transcribed notes from the original hand-written specification sheets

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
  App.jsx                 app state, unit conversion, live costing
  index.css
  components/
    Header.jsx            top bar + unit switcher
    DimensionInputs.jsx   length / breadth / height inputs and presets
    MachiningOptions.jsx  material, accuracy, finish, grinding
    PlateViewer3D.jsx     3D plate preview
    CostBreakdownCard.jsx itemised cost output
    SpecSheetModal.jsx    printable job summary
    ReferenceViewerModal.jsx  transcribed reference notes
  utils/
    costingCalculator.js  pricing formulas and unit constants
```

## Notes

The original hand-written reference photos and OCR output are kept locally and are not part of this repository (see `.gitignore`). Their contents are transcribed into `src/components/ReferenceViewerModal.jsx` and `src/utils/costingCalculator.js`.
