import React, { useState, useMemo } from 'react';
import Header from './components/Header';
import PlateViewer3D from './components/PlateViewer3D';
import DimensionInputs from './components/DimensionInputs';
import MachiningOptions from './components/MachiningOptions';
import CostBreakdownCard from './components/CostBreakdownCard';
import SpecSheetModal from './components/SpecSheetModal';
import ReferenceViewerModal from './components/ReferenceViewerModal';
import { calculateMachiningCost, UNITS } from './utils/costingCalculator';

export default function App() {
  // Unit & Dimensions
  const [unit, setUnit] = useState('mm');
  const [length, setLength] = useState('200');
  const [breadth, setBreadth] = useState('150');
  const [height, setHeight] = useState('25');

  // Machining Parameters from IMG_0670.JPG
  const [material, setMaterial] = useState('MS'); // MS, EN8, Aluminium
  const [description, setDescription] = useState('Punch'); // Punch, Cavity, Back plate
  const [accuracy, setAccuracy] = useState('1mm'); // 1mm, 0.5mm, 0.1mm
  const [finish, setFinish] = useState('milling'); // milling, shaping
  const [chamfer, setChamfer] = useState(false); // Y / N
  const [grindingRequired, setGrindingRequired] = useState(false); // Y / N
  const [grindingType, setGrindingType] = useState('surface'); // surface, rotary
  const [grindingAccuracy, setGrindingAccuracy] = useState('0.1'); // 0.1, 0.02

  // Order Details
  const [quantity, setQuantity] = useState(1);
  const [isSpecSheetOpen, setIsSpecSheetOpen] = useState(false);
  const [isReferenceOpen, setIsReferenceOpen] = useState(false);

  // Unit conversion handler
  const handleUnitChange = (newUnit) => {
    if (newUnit === unit) return;
    const oldFactor = UNITS[unit].factorToMm;
    const newFactor = UNITS[newUnit].factorToMm;

    // Convert current dimension values to maintain physical size
    const l_mm = (parseFloat(length) || 0) * oldFactor;
    const b_mm = (parseFloat(breadth) || 0) * oldFactor;
    const h_mm = (parseFloat(height) || 0) * oldFactor;

    setLength(parseFloat((l_mm / newFactor).toFixed(2)).toString());
    setBreadth(parseFloat((b_mm / newFactor).toFixed(2)).toString());
    setHeight(parseFloat((h_mm / newFactor).toFixed(2)).toString());
    setUnit(newUnit);
  };

  const handleApplyPreset = (pL, pB, pH) => {
    // Presets are defined in mm, convert to active unit
    const factor = UNITS[unit].factorToMm;
    setLength(parseFloat((pL / factor).toFixed(2)).toString());
    setBreadth(parseFloat((pB / factor).toFixed(2)).toString());
    setHeight(parseFloat((pH / factor).toFixed(2)).toString());
  };

  // Real-time Costing Calculation
  const costing = useMemo(() => {
    return calculateMachiningCost({
      length,
      breadth,
      height,
      unit,
      material,
      accuracy,
      finish,
      chamfer,
      grindingRequired,
      grindingType,
      grindingAccuracy
    });
  }, [
    length,
    breadth,
    height,
    unit,
    material,
    accuracy,
    finish,
    chamfer,
    grindingRequired,
    grindingType,
    grindingAccuracy
  ]);

  return (
    <div className="app-container">
      {/* Top Header */}
      <Header
        unit={unit}
        onUnitChange={handleUnitChange}
        onOpenReference={() => setIsReferenceOpen(true)}
        onOpenSpecSheet={() => setIsSpecSheetOpen(true)}
      />

      {/* Main Workspace */}
      <main className="main-content">
        <div className="grid-workspace">
          {/* Left Column: Form Controls (Dimensions + Machining Specs) */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem' }}>
            {/* Dimensions Card */}
            <DimensionInputs
              length={length}
              breadth={breadth}
              height={height}
              unit={unit}
              rawDimensions={costing.dimensionsRawInActiveUnit}
              onChangeLength={setLength}
              onChangeBreadth={setBreadth}
              onChangeHeight={setHeight}
              onApplyPreset={handleApplyPreset}
            />

            {/* Machining Options Card (Materials, Accuracy, Chamfer, Grinding) */}
            <MachiningOptions
              material={material}
              onChangeMaterial={setMaterial}
              description={description}
              onChangeDescription={setDescription}
              accuracy={accuracy}
              onChangeAccuracy={setAccuracy}
              finish={finish}
              onChangeFinish={setFinish}
              chamfer={chamfer}
              onToggleChamfer={() => setChamfer(!chamfer)}
              grindingRequired={grindingRequired}
              onToggleGrindingRequired={() => setGrindingRequired(!grindingRequired)}
              grindingType={grindingType}
              onChangeGrindingType={setGrindingType}
              grindingAccuracy={grindingAccuracy}
              onChangeGrindingAccuracy={setGrindingAccuracy}
            />
          </div>

          {/* Right Column: 3D Visualization + Costing Calculator */}
          <div style={{ display: 'flex', flexDirection: 'column', gap: '1.5rem', position: 'sticky', top: '5.5rem' }}>
            {/* Interactive 3D CAD Plate View */}
            <PlateViewer3D
              length={costing.dimensionsFinishedMm?.l || 200}
              breadth={costing.dimensionsFinishedMm?.b || 150}
              height={costing.dimensionsFinishedMm?.h || 25}
              rawLength={costing.dimensionsRawMm?.l || 205}
              rawBreadth={costing.dimensionsRawMm?.b || 155}
              rawHeight={costing.dimensionsRawMm?.h || 27}
              unit={unit}
              material={material}
              chamfer={chamfer}
              grindingRequired={grindingRequired}
              grindingType={grindingType}
              description={description}
            />

            {/* Instant Cost Breakdown & Order Card */}
            <CostBreakdownCard
              costing={costing}
              material={material}
              description={description}
              accuracy={accuracy}
              finish={finish}
              chamfer={chamfer}
              grindingRequired={grindingRequired}
              grindingType={grindingType}
              grindingAccuracy={grindingAccuracy}
              quantity={quantity}
              onChangeQuantity={setQuantity}
              onOpenSpecSheet={() => setIsSpecSheetOpen(true)}
            />
          </div>
        </div>
      </main>

      {/* Modals */}
      <SpecSheetModal
        isOpen={isSpecSheetOpen}
        onClose={() => setIsSpecSheetOpen(false)}
        costing={costing}
        length={length}
        breadth={breadth}
        height={height}
        unit={unit}
        material={material}
        description={description}
        accuracy={accuracy}
        finish={finish}
        chamfer={chamfer}
        grindingRequired={grindingRequired}
        grindingType={grindingType}
        grindingAccuracy={grindingAccuracy}
        quantity={quantity}
      />

      <ReferenceViewerModal
        isOpen={isReferenceOpen}
        onClose={() => setIsReferenceOpen(false)}
      />
    </div>
  );
}
