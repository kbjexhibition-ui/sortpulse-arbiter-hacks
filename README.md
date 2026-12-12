# SortPulse — Circular Waste Triage & Diversion Engine

> **Live Web App**: https://kbjexhibition-ui.github.io/sortpulse-arbiter-hacks/  
> **Built for**: Arbiter Hacks V1 (*Theme Track: Rethinking Waste*)

---

## Overview

Over 25% of curbside recycling loads are rejected and landfilled because of **"wish-cycling"** — well-meaning users placing greasy pizza boxes, BPA/BPS thermal receipts, PE-lined coffee cups, or lithium batteries into recycling bins.

**SortPulse** is a zero-latency, deterministic client-side waste triage and circular-diversion audit engine built with React 19, TypeScript, and Tailwind CSS v4. It classifies everyday household, campus, and office items in real time, flags contamination traps with concrete remediation steps, and computes live **EPA WARM** CO2e savings.

---

## Core Capabilities

| Module | What It Does |
| --- | --- |
| **Instant Circular Triage Engine** | Parses natural-language item entries (with optional quantities/weights like `2x Greasy Pizza Box`, `Unopened Catering Tray (2.4kg)`) and routes them into `Recycle`, `Compost`, `Donate`, `E-Waste`, or `Landfill`. |
| **Wish-Cycling Contamination Guard** | Detects hidden contamination hazards (oil-soaked fiber, thermal paper chemical coatings, lithium thermal runaway risk, PE-lined cups) and highlights actionable tear/rinse/drop-off remediation steps. |
| **EPA WARM Diversion Analytics** | Computes live Diversion Rate (`%`), mass distribution by stream (`kg`), avoided `CO2e` (`kg`), and contamination alert counts. |
| **Batch Presets & Audit Export** | Supports one-click scenario presets (`Campus Lab & Event`, `Daily Cafe & Office`), CSV/TXT batch import, stream filtering, and audit-ready CSV export. |

---

## Tech Stack

- **Frontend**: React 19 + TypeScript 5.8 + Vite 6 + Tailwind CSS v4 + Lucide Icons
- **Methodology**: Deterministic rule/material taxonomy + EPA WARM emission factors
- **Deployment**: Automated GitHub Actions workflow → GitHub Pages

---

## Run Locally

```bash
npm install
npm run dev      # Starts local dev server at http://localhost:5183
npm run build    # Type-checks and builds production bundle into dist/
```

## License

MIT License — see [LICENSE](./LICENSE).
