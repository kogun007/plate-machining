// Engineering constants and costing rates

export const UNITS = {
  mm: { label: 'Millimeters (mm)', factorToMm: 1, factorToInch: 1 / 25.4, factorToCm: 0.1 },
  inch: { label: 'Inches (in)', factorToMm: 25.4, factorToInch: 1, factorToCm: 2.54 },
  cm: { label: 'Centimeters (cm)', factorToMm: 10, factorToInch: 1 / 2.54, factorToCm: 1 },
  m: { label: 'Meters (m)', factorToMm: 1000, factorToInch: 1000 / 25.4, factorToCm: 100 }
};

// Default Machining Allowance added to entered finished size for every order
// (+5mm in Length, +5mm in Breadth, +2mm in Thickness)
export const DEFAULT_RAW_ALLOWANCE_MM = {
  length: 5,   // +5 mm in length
  breadth: 5,  // +5 mm in breadth
  height: 2    // +2 mm in thickness
};

export const MATERIALS = {
  MS: {
    id: 'MS',
    name: 'Mild Steel (MS)',
    densityGcm3: 7.85,
    ratePerKg: 78, // ₹ / kg raw plate standard
    description: 'IS 2062 Grade / Low Carbon structural steel, easy to machine and weld.'
  },
  EN8: {
    id: 'EN8',
    name: 'Steel EN8 (080M40)',
    densityGcm3: 7.85,
    ratePerKg: 115, // ₹ / kg
    description: 'Medium carbon alloy steel with high tensile strength for robust tooling.'
  },
  Aluminium: {
    id: 'Aluminium',
    name: 'Aluminium 6061-T6',
    densityGcm3: 2.70,
    ratePerKg: 320, // ₹ / kg
    description: 'High strength aerospace-grade aluminium, excellent machinability.'
  }
};

export const DESCRIPTIONS = [
  { id: 'Punch', label: 'Punch', desc: 'Press tool punch plate, hardened core compatibility' },
  { id: 'Cavity', label: 'Cavity', desc: 'Precision mold/die cavity plate' },
  { id: 'Back plate', label: 'Back plate', desc: 'Bolster or backing support plate for die sets' }
];

export const ACCURACY_OPTIONS = [
  { id: '1mm', label: '±1 mm', tolerance: 1.0, costMultiplier: 1.0 },
  { id: '0.5mm', label: '±0.5 mm', tolerance: 0.5, costMultiplier: 1.15 },
  { id: '0.1mm', label: '±0.1 mm', tolerance: 0.1, costMultiplier: 1.35 }
];

export const FINISH_OPTIONS = [
  { id: 'milling', label: 'Milling', desc: 'High-speed rotary fly-cutter / face mill finish' },
  { id: 'shaping', label: 'Shaping', desc: 'Linear stroke shaper machine finish' }
];

export const GRINDING_TYPES = [
  { id: 'surface', label: 'Surface Grinding', desc: 'Reciprocating horizontal spindle table' },
  { id: 'rotary', label: 'Rotary Grinding', desc: 'Vertical rotary table (Blanchard style)' }
];

export const GRINDING_ACCURACY = [
  { id: '0.1', label: '0.1 mm', costPerSqInch: 3.0 },
  { id: '0.02', label: '0.02 mm (High Precision)', costPerSqInch: 4.5 }
];

/**
 * Calculate volume, weight, and pricing based on handwritten specs
 * Reference: IMG_0671.JPG
 * Default Machining Allowance:
 * +5mm in Length, +5mm in Breadth, +2mm in Thickness added to final finish size.
 *
 * 1) Weight of raw plate: Raw Volume * Density * Rate/kg
 * 2) Top/Bottom size in inches: 2 Rs. / sq. inch
 * 3) Grinding: 3 Rs. / inch (or sq. inch) Top/Bottom
 */
export function calculateMachiningCost({
  length,
  breadth,
  height,
  unit = 'mm',
  material = 'MS',
  accuracy = '1mm',
  finish = 'milling',
  chamfer = false,
  grindingRequired = false,
  grindingType = 'surface',
  grindingAccuracy = '0.1',
  allowance = DEFAULT_RAW_ALLOWANCE_MM
}) {
  const l = parseFloat(length) || 0;
  const b = parseFloat(breadth) || 0;
  const h = parseFloat(height) || 0;

  if (l <= 0 || b <= 0 || h <= 0) {
    return {
      isValid: false,
      dimensionsFinishedMm: { l: 0, b: 0, h: 0 },
      dimensionsRawMm: { l: 0, b: 0, h: 0 },
      dimensionsRawInActiveUnit: { l: 0, b: 0, h: 0 },
      allowanceMm: DEFAULT_RAW_ALLOWANCE_MM,
      weightKg: 0,
      finishedWeightKg: 0,
      areaSqInches: 0,
      rawPlateCost: 0,
      machiningCost: 0,
      grindingCost: 0,
      chamferCost: 0,
      totalCost: 0
    };
  }

  // Convert entered Finished Dimensions to Millimeters first
  const unitFactorToMm = UNITS[unit]?.factorToMm || 1;
  const finished_l_mm = l * unitFactorToMm;
  const finished_b_mm = b * unitFactorToMm;
  const finished_h_mm = h * unitFactorToMm;

  // Add default machining allowance (+5mm L, +5mm B, +2mm H)
  const raw_l_mm = finished_l_mm + (allowance?.length ?? DEFAULT_RAW_ALLOWANCE_MM.length);
  const raw_b_mm = finished_b_mm + (allowance?.breadth ?? DEFAULT_RAW_ALLOWANCE_MM.breadth);
  const raw_h_mm = finished_h_mm + (allowance?.height ?? DEFAULT_RAW_ALLOWANCE_MM.height);

  // Raw dimensions converted back to currently selected unit for display
  const raw_l_unit = parseFloat((raw_l_mm / unitFactorToMm).toFixed(2));
  const raw_b_unit = parseFloat((raw_b_mm / unitFactorToMm).toFixed(2));
  const raw_h_unit = parseFloat((raw_h_mm / unitFactorToMm).toFixed(2));

  // Volumes in cm³
  const raw_l_cm = raw_l_mm / 10;
  const raw_b_cm = raw_b_mm / 10;
  const raw_h_cm = raw_h_mm / 10;
  const rawVolumeCm3 = raw_l_cm * raw_b_cm * raw_h_cm;

  const finished_l_cm = finished_l_mm / 10;
  const finished_b_cm = finished_b_mm / 10;
  const finished_h_cm = finished_h_mm / 10;
  const finishedVolumeCm3 = finished_l_cm * finished_b_cm * finished_h_cm;

  // Material data & Weights
  const mat = MATERIALS[material] || MATERIALS.MS;
  const rawWeightGrams = rawVolumeCm3 * mat.densityGcm3;
  const rawWeightKg = Math.max(rawWeightGrams / 1000, 0.05);

  const finishedWeightGrams = finishedVolumeCm3 * mat.densityGcm3;
  const finishedWeightKg = Math.max(finishedWeightGrams / 1000, 0.05);

  // Raw material base cost (Calculated on RAW PLATE WEIGHT, from IMG_0671.JPG)
  const rawPlateCost = rawWeightKg * mat.ratePerKg;

  // Dimensions in Inches for Top / Bottom machining and grinding calculation
  const raw_l_inch = raw_l_mm / 25.4;
  const raw_b_inch = raw_b_mm / 25.4;
  const areaOneFaceSqInch = raw_l_inch * raw_b_inch;
  const totalTopBottomSqInch = areaOneFaceSqInch * 2; // Top + Bottom faces

  // Cost factor (2) from IMG_0671.JPG:
  // "Top/Bottom size in inches. 2 Rs. / sq. inch"
  const machiningRatePerSqInch = 2.0;
  let baseMachiningCost = totalTopBottomSqInch * machiningRatePerSqInch;

  // Apply tolerance multiplier
  const accOption = ACCURACY_OPTIONS.find((a) => a.id === accuracy);
  if (accOption) {
    baseMachiningCost *= accOption.costMultiplier;
  }

  // Finish adjustment (Milling vs Shaping)
  if (finish === 'shaping') {
    baseMachiningCost *= 0.95; // Shaping base cost difference
  }

  // Machine chamfer
  const perimeterInches = 2 * (raw_l_inch + raw_b_inch);
  const chamferCost = chamfer ? Math.max(perimeterInches * 1.5, 50) : 0;

  // Grinding cost from IMG_0671.JPG:
  // "Grinding 3 Rs./inch. Top/Bottom"
  let grindingCost = 0;
  if (grindingRequired) {
    const grindRate = grindingAccuracy === '0.02' ? 4.5 : 3.0; // ₹3.0 default as per note
    grindingCost = totalTopBottomSqInch * grindRate;
    if (grindingType === 'rotary') {
      grindingCost *= 1.1; // rotary setup cost
    }
  }

  const subtotal = rawPlateCost + baseMachiningCost + grindingCost + chamferCost;
  const handlingAndPackaging = Math.max(subtotal * 0.05, 40);
  const totalCost = Math.round(subtotal + handlingAndPackaging);

  return {
    isValid: true,
    allowanceMm: DEFAULT_RAW_ALLOWANCE_MM,
    dimensionsFinishedMm: {
      l: Math.round(finished_l_mm * 100) / 100,
      b: Math.round(finished_b_mm * 100) / 100,
      h: Math.round(finished_h_mm * 100) / 100
    },
    dimensionsRawMm: {
      l: Math.round(raw_l_mm * 100) / 100,
      b: Math.round(raw_b_mm * 100) / 100,
      h: Math.round(raw_h_mm * 100) / 100
    },
    dimensionsRawInActiveUnit: {
      l: raw_l_unit,
      b: raw_b_unit,
      h: raw_h_unit
    },
    volumeCm3: Math.round(rawVolumeCm3 * 10) / 10,
    finishedVolumeCm3: Math.round(finishedVolumeCm3 * 10) / 10,
    weightKg: Math.round(rawWeightKg * 100) / 100,
    finishedWeightKg: Math.round(finishedWeightKg * 100) / 100,
    areaOneFaceSqInch: Math.round(areaOneFaceSqInch * 100) / 100,
    totalTopBottomSqInch: Math.round(totalTopBottomSqInch * 100) / 100,
    rawPlateCost: Math.round(rawPlateCost),
    machiningCost: Math.round(baseMachiningCost),
    grindingCost: Math.round(grindingCost),
    chamferCost: Math.round(chamferCost),
    handlingAndPackaging: Math.round(handlingAndPackaging),
    totalCost,
    estimatedDays: grindingRequired ? (grindingAccuracy === '0.02' ? 3 : 2) : 1
  };
}
