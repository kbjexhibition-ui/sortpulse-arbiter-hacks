// -*- coding: utf-8 -*-
/**
 * SortPulse Circularity & Material Triage Engine (Arbiter Hacks V1 · Rethinking Waste)
 * - Deterministic EPA WARM-aligned CO2e diversion factor & material stream classifier
 * - Detects hidden contamination traps (greasy pizza box, thermal receipts, black plastic, lithium batteries)
 * - Supports bulk CSV/receipt paste & campus/office/food-donation routing
 */

export type WasteStream = 'Recycle' | 'Compost' | 'Donate' | 'E-Waste' | 'Landfill';

export interface WasteItem {
  id: string;
  name: string;
  material: string;
  stream: WasteStream;
  weightKg: number;
  co2SavedKg: number;
  contaminationRisk: 'Low' | 'Medium' | 'High';
  actionNote: string;
  source: string;
  checked: boolean;
}

interface RuleDef {
  pattern: RegExp;
  material: string;
  stream: WasteStream;
  defaultWeightKg: number;
  co2FactorPerKg: number;
  contaminationRisk: 'Low' | 'Medium' | 'High';
  actionNote: string;
}

const RULES: RuleDef[] = [
  {
    pattern: /greasy|oil|pizza box|soiled paper|dirty napkin/i,
    material: 'Oil-Soiled Fiber',
    stream: 'Compost',
    defaultWeightKg: 0.35,
    co2FactorPerKg: 0.85,
    contaminationRisk: 'High',
    actionNote: 'Tear off clean lid for paper recycling; compost grease-soaked bottom to prevent pulping contamination.',
  },
  {
    pattern: /receipt|thermal paper/i,
    material: 'BPA/BPS Thermal Paper',
    stream: 'Landfill',
    defaultWeightKg: 0.01,
    co2FactorPerKg: 0.0,
    contaminationRisk: 'High',
    actionNote: 'Do NOT recycle thermal receipts—chemical coating contaminates recycled paper batches.',
  },
  {
    pattern: /battery|lithium|power bank|charger|cable|earbud|laptop|phone|usb/i,
    material: 'Li-Ion / Electronic Assembly',
    stream: 'E-Waste',
    defaultWeightKg: 0.25,
    co2FactorPerKg: 4.8,
    contaminationRisk: 'High',
    actionNote: 'Tape battery terminals and drop at certified e-waste / fire-safe collection bin. Never bin in curbside.',
  },
  {
    pattern: /unopened|surplus|sandwich|bakery|bread|fruit|catering|canned|sealed/i,
    material: 'Edible Surplus Food',
    stream: 'Donate',
    defaultWeightKg: 1.2,
    co2FactorPerKg: 3.6,
    contaminationRisk: 'Low',
    actionNote: 'Route to local campus pantry or community fridge within 2 hours under Good Samaritan food-recovery policy.',
  },
  {
    pattern: /coffee cup|paper cup|poly-coated|tetrapak|carton|milk carton/i,
    material: 'PE-Lined Composite Paper',
    stream: 'Landfill',
    defaultWeightKg: 0.03,
    co2FactorPerKg: 0.0,
    contaminationRisk: 'Medium',
    actionNote: 'Plastic liner prevents standard paper recycling. Separate lid (#5 PP) and cardboard sleeve before disposal.',
  },
  {
    pattern: /aluminum|can|soda|sparkling|foil/i,
    material: 'Aluminum Alloy (UBC)',
    stream: 'Recycle',
    defaultWeightKg: 0.04,
    co2FactorPerKg: 9.1,
    contaminationRisk: 'Low',
    actionNote: 'Empty liquid completely and place loose (un-crushed for optical sorters) in single-stream recycling.',
  },
  {
    pattern: /pet|water bottle|clear bottle|plastic bottle|hdpe|jug|container|cup lid/i,
    material: 'PET #1 / HDPE #2 Rigid Plastic',
    stream: 'Recycle',
    defaultWeightKg: 0.05,
    co2FactorPerKg: 1.65,
    contaminationRisk: 'Low',
    actionNote: 'Quick rinse, remove shrink-sleeve label if possible, and screw cap back on so small caps do not fall through screens.',
  },
  {
    pattern: /cardboard|amazon box|shipping box|corrugated|kraft/i,
    material: 'Corrugated Cardboard (OCC)',
    stream: 'Recycle',
    defaultWeightKg: 0.65,
    co2FactorPerKg: 3.12,
    contaminationRisk: 'Low',
    actionNote: 'Flatten completely and keep dry; remove foam inserts and bubble wrap before bundling.',
  },
  {
    pattern: /glass|jar|wine bottle/i,
    material: 'Clear / Amber Container Glass',
    stream: 'Recycle',
    defaultWeightKg: 0.4,
    co2FactorPerKg: 0.31,
    contaminationRisk: 'Low',
    actionNote: 'Rinse residue and detach metal lid separately. Infinitely recyclable without quality loss.',
  },
  {
    pattern: /coffee grounds|banana|peel|vegetable|salad|food scrap|compostable/i,
    material: 'Organic Biomass',
    stream: 'Compost',
    defaultWeightKg: 0.45,
    co2FactorPerKg: 0.92,
    contaminationRisk: 'Low',
    actionNote: 'Divert to organics bin to avoid anaerobic methane generation in landfills.',
  },
];

export function classifyWasteLine(rawLine: string, source = 'Manual Entry'): WasteItem | null {
  const cleaned = rawLine.trim();
  if (!cleaned) return null;

  // 선택적 수량/무게 파싱 (예: "3x Aluminum Soda Can" 또는 "Cardboard Box (1.2kg)")
  const qtyMatch = cleaned.match(/^(\d+)\s*[x×]\s*/i);
  const qty = qtyMatch ? Math.max(1, parseInt(qtyMatch[1], 10)) : 1;
  const kgMatch = cleaned.match(/(\d+(?:\.\d+)?)\s*kg/i);

  const matched = RULES.find((r) => r.pattern.test(cleaned));
  const baseWeight = kgMatch
    ? parseFloat(kgMatch[1])
    : (matched?.defaultWeightKg ?? 0.15) * qty;
  const co2Saved = matched ? Number((baseWeight * matched.co2FactorPerKg).toFixed(2)) : 0;

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: cleaned.replace(/^\d+\s*[x×]\s*/i, '').trim(),
    material: matched?.material ?? 'Mixed Residual Material',
    stream: matched?.stream ?? 'Landfill',
    weightKg: Number(baseWeight.toFixed(2)),
    co2SavedKg: co2Saved,
    contaminationRisk: matched?.contaminationRisk ?? 'Medium',
    actionNote:
      matched?.actionNote ??
      'Unverified composite material—verify resin code or place in residual bin to prevent wish-cycling contamination.',
    source,
    checked: false,
  };
}

export const SAMPLE_BATCHES: Record<string, string[]> = {
  'Campus Lab & Event': [
    '6x Aluminum Sparkling Water Cans',
    '2x Greasy Pizza Box (event leftovers)',
    'Unopened Catering Sandwich Tray (2.4kg)',
    'Shipping Cardboard Box (1.8kg)',
    'Dead Lithium Power Bank (0.3kg)',
    '4x Thermal Paper Receipts',
    '5x Clear PET Water Bottles',
  ],
  'Daily Cafe & Office': [
    'Paper Coffee Cup (PE-lined)',
    'Organic Coffee Grounds (0.6kg)',
    'Corrugated Delivery Box (0.9kg)',
    'Broken USB-C Charger Cable',
    'Glass Jam Jar',
    'Sealed Surplus Bakery Box (1.5kg)',
  ],
};
