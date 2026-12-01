import React, { useMemo, useState } from 'react';
import { Copy, Edit3, Plus, Shuffle, Trash2, X } from 'lucide-react';
import { useNeurotrace } from '../context/NeurotraceContext';
import {
  PLATE_COLS,
  PLATE_ROWS,
  calculateConcentrationSeries,
  countAssignmentsByCondition,
  formatWellId,
  generateRandomisedPlatePreview,
  getWellsInColumn,
  getWellsInRange,
  getWellsInRow,
  isPerimeterWell,
} from '../logic/plateEngine';
import { ECarfaSummary } from '../components/shared/ECarfaSummary';
import type {
  ConditionCategory,
  ExperimentalCondition,
  ExperimentStatus,
  PlateRow,
  RandomisationBlockMode,
  WellId,
} from '../types/neurotrace';

const CONDITION_CATEGORIES: ConditionCategory[] = [
  'Untreated control',
  'Vehicle control',
  'Positive control',
  'Compound treatment',
  'Blank/media control',
  'Custom condition',
];

const CONDITION_SWATCHES = [
  '#356657',
  '#5B8070',
  '#2B4C6F',
  '#D5AD67',
  '#C78A52',
  '#D55C43',
  '#6E5A7A',
  '#4A6B6E',
];

const EXPERIMENT_STATUSES: ExperimentStatus[] = [
  'Draft',
  'Design in progress',
  'Ready for review',
  'Requires attention',
];

export const AssaySentinelScreen: React.FC = () => {
  const {
    demoMode,
    experimentPlan,
    setExperimentPlan,
    conditions,
    addCondition,
    updateCondition,
    duplicateCondition,
    deleteCondition,
    plateAssignments,
    assignWellsToCondition,
    clearWells,
    clearAllWells,
    applyRandomisedPlate,
    randomisationApplied,
    randomisationInvalidatedReason,
    concentrationConfig,
    setConcentrationConfig,
    ecarfaDimensions,
    pushToast,
  } = useNeurotrace();

  // Plate interaction state
  const [selectedWells, setSelectedWells] = useState<WellId[]>([]);
  const [rangeAnchor, setRangeAnchor] = useState<WellId | null>(null);
  const [hoveredWell, setHoveredWell] = useState<WellId | null>(null);
  const [assignModalOpen, setAssignModalOpen] = useState<boolean>(false);
  const [assignTargetCondId, setAssignTargetCondId] = useState<string>(conditions[0]?.id ?? '');

  // Condition modal state (create or edit)
  const [condModalOpen, setCondModalOpen] = useState<boolean>(false);
  const [editingCondition, setEditingCondition] = useState<ExperimentalCondition | null>(null);
  const [condForm, setCondForm] = useState<Omit<ExperimentalCondition, 'id'>>({
    name: '',
    category: 'Compound treatment',
    compoundName: '',
    concentration: '1.0',
    concentrationUnit: 'µM',
    vehicle: '0.1% DMSO',
    exposureDuration: '72 h',
    biologicalRationale: '',
    notes: '',
    color: CONDITION_SWATCHES[3],
  });
  const [condFormError, setCondFormError] = useState<string>('');

  // Randomisation state
  const [randSeed, setRandSeed] = useState<string>('NT-2026-SEED-01');
  const [randBlockMode, setRandBlockMode] = useState<RandomisationBlockMode>('exclude-perimeter');
  const [randReplicates, setRandReplicates] = useState<number>(6);
  const [randPreviewMap, setRandPreviewMap] = useState<Record<WellId, string> | null>(null);

  const condById = useMemo(() => {
    const map = new Map<string, ExperimentalCondition>();
    conditions.forEach((c) => map.set(c.id, c));
    return map;
  }, [conditions]);

  const activePlateMap = randPreviewMap ?? plateAssignments;
  const counts = useMemo(
    () => countAssignmentsByCondition(activePlateMap, conditions),
    [activePlateMap, conditions]
  );

  const seriesResult = useMemo(
    () =>
      calculateConcentrationSeries(
        concentrationConfig,
        experimentPlan.minBiologicalReplicates
      ),
    [concentrationConfig, experimentPlan.minBiologicalReplicates]
  );

  const inspectedWellId = hoveredWell ?? selectedWells[selectedWells.length - 1] ?? null;
  const inspectedWellCond = inspectedWellId
    ? condById.get(activePlateMap[inspectedWellId] ?? '') ?? null
    : null;

  // Well selection handlers
  const handleWellClick = (wellId: WellId, e: React.MouseEvent) => {
    if (e.shiftKey && rangeAnchor) {
      const range = getWellsInRange(rangeAnchor, wellId);
      setSelectedWells((prev) => Array.from(new Set([...prev, ...range])));
      return;
    }
    setRangeAnchor(wellId);
    if (e.metaKey || e.ctrlKey) {
      setSelectedWells((prev) =>
        prev.includes(wellId) ? prev.filter((w) => w !== wellId) : [...prev, wellId]
      );
    } else {
      setSelectedWells((prev) =>
        prev.includes(wellId)
          ? prev.filter((w) => w !== wellId)
          : [...prev, wellId]
      );
    }
  };

  const handleRowSelect = (row: PlateRow) => {
    const rowWells = getWellsInRow(row);
    const allAlready = rowWells.every((w) => selectedWells.includes(w));
    if (allAlready) {
      setSelectedWells((prev) => prev.filter((w) => !rowWells.includes(w)));
    } else {
      setSelectedWells((prev) => Array.from(new Set([...prev, ...rowWells])));
    }
  };

  const handleColSelect = (col: number) => {
    const colWells = getWellsInColumn(col);
    const allAlready = colWells.every((w) => selectedWells.includes(w));
    if (allAlready) {
      setSelectedWells((prev) => prev.filter((w) => !colWells.includes(w)));
    } else {
      setSelectedWells((prev) => Array.from(new Set([...prev, ...colWells])));
    }
  };

  const handleOpenAssignModal = () => {
    if (selectedWells.length === 0) {
      pushToast('No wells selected', 'Click one or more wells, rows, or columns first.', 'caution');
      return;
    }
    setAssignTargetCondId(conditions[0]?.id ?? '');
    setAssignModalOpen(true);
  };

  const handleConfirmAssign = () => {
    if (!assignTargetCondId || selectedWells.length === 0) return;
    setRandPreviewMap(null);
    assignWellsToCondition(selectedWells, assignTargetCondId);
    const cond = condById.get(assignTargetCondId);
    pushToast(
      `Assigned ${selectedWells.length} well${selectedWells.length > 1 ? 's' : ''}`,
      cond ? `Allocated to ${cond.name}.` : undefined,
      'success'
    );
    setSelectedWells([]);
    setAssignModalOpen(false);
  };

  // Condition modal helpers
  const openCreateCondition = () => {
    setEditingCondition(null);
    setCondForm({
      name: '',
      category: 'Compound treatment',
      compoundName: concentrationConfig.compoundName,
      concentration: '1.0',
      concentrationUnit: 'µM',
      vehicle: '0.1% DMSO',
      exposureDuration: '72 h',
      biologicalRationale: '',
      notes: '',
      color: CONDITION_SWATCHES[conditions.length % CONDITION_SWATCHES.length],
    });
    setCondFormError('');
    setCondModalOpen(true);
  };

  const openEditCondition = (cond: ExperimentalCondition) => {
    setEditingCondition(cond);
    setCondForm({
      name: cond.name,
      category: cond.category,
      compoundName: cond.compoundName,
      concentration: cond.concentration,
      concentrationUnit: cond.concentrationUnit,
      vehicle: cond.vehicle,
      exposureDuration: cond.exposureDuration,
      biologicalRationale: cond.biologicalRationale,
      notes: cond.notes,
      color: cond.color,
    });
    setCondFormError('');
    setCondModalOpen(true);
  };

  const handleSaveCondition = (e: React.FormEvent) => {
    e.preventDefault();
    if (!condForm.name.trim()) {
      setCondFormError('Condition name is required.');
      return;
    }
    if (editingCondition) {
      updateCondition({ ...condForm, id: editingCondition.id });
    } else {
      addCondition(condForm);
    }
    setCondModalOpen(false);
  };

  const handlePreviewRandomisation = () => {
    if (conditions.length === 0) {
      pushToast('No conditions available', 'Create at least one condition before randomising.', 'caution');
      return;
    }
    const preview = generateRandomisedPlatePreview(
      conditions,
      randSeed,
      randBlockMode,
      randReplicates
    );
    setRandPreviewMap(preview);
    pushToast(
      'Randomised preview ready',
      'Inspect the planned plate allocation and click Apply Preview to commit.',
      'neutral'
    );
  };

  const handleApplyRandomisation = () => {
    if (!randPreviewMap) return;
    applyRandomisedPlate(randPreviewMap);
    setRandPreviewMap(null);
  };

  return (
    <div className="space-y-8">
      {/* Screen Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#D9D5CA]">
        <div>
          <div className="font-mono text-[11px] text-[#356657] mb-1.5">
            02 · ASSAY SENTINEL · PROSPECTIVE EXPERIMENTAL DESIGN
          </div>
          <h1 className="font-serif text-[34px] sm:text-[40px] leading-tight text-[#172923]">
            Design the experiment. Protect the evidence.
          </h1>
          <p className="font-editorial text-[14px] text-[#4E5E57] mt-2 max-w-2xl leading-relaxed">
            Build a traceable experimental plan, organise treatment conditions and inspect plate
            allocation before collecting observations.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <div className="font-mono text-[12px] text-[#172923] bg-[#FAF8F4] border border-[#D9D5CA] rounded-[8px] px-3.5 py-2">
            Plate allocation:{' '}
            <span className="font-semibold text-[#356657]" data-testid="plate-assigned-count">
              {counts.totalAssigned} / 96
            </span>{' '}
            assigned
          </div>
          <button
            type="button"
            onClick={openCreateCondition}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-[#356657] text-[#FAF8F4] text-[13px] font-medium hover:bg-[#295145] transition-colors whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            <span>New condition</span>
          </button>
        </div>
      </section>

      {/* Main Interactive 96-Well Plate + Selected Well Inspector & Condition Legend */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-8 bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2.5">
                <h2 className="font-serif text-[22px] text-[#172923]">
                  Interactive 96-Well Plate ({experimentPlan.plateFormat})
                </h2>
                <span
                  className={`font-mono text-[11px] ${
                    randomisationInvalidatedReason && !randomisationApplied
                      ? 'text-[#B4442E]'
                      : 'text-[#9A6F22]'
                  }`}
                  data-testid="plate-randomisation-badge"
                >
                  {randPreviewMap
                    ? 'PREVIEW — UNCOMMITTED'
                    : randomisationApplied
                      ? 'PLANNED · RANDOMISED'
                      : randomisationInvalidatedReason
                        ? 'RANDOMISATION INVALIDATED'
                        : 'PLANNED ALLOCATION'}
                </span>
              </div>
              <p className="text-[12px] text-[#4E5E57] font-editorial mt-0.5">
                Click individual wells, Shift+Click for rectangular range selection, or click row (A–H) and column (01–12) headers.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleOpenAssignModal}
                disabled={selectedWells.length === 0}
                className="px-3.5 py-1.5 rounded-[7px] bg-[#172923] text-[#FAF8F4] text-[12px] font-medium disabled:opacity-40 hover:bg-[#244036] transition-colors whitespace-nowrap"
              >
                Assign selected ({selectedWells.length})
              </button>
              <button
                type="button"
                onClick={() => {
                  clearWells(selectedWells);
                  setSelectedWells([]);
                }}
                disabled={selectedWells.length === 0}
                className="px-3 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7] text-[#172923] text-[12px] font-medium disabled:opacity-40 hover:border-[#356657] whitespace-nowrap"
              >
                Clear selected
              </button>
              <button
                type="button"
                onClick={() => {
                  setRandPreviewMap(null);
                  setSelectedWells([]);
                  clearAllWells();
                }}
                className="px-3 py-1.5 rounded-[7px] border border-[#D9D5CA] text-[#B4442E] text-[12px] font-medium hover:bg-[#D55C43]/10 whitespace-nowrap"
              >
                Reset plate
              </button>
            </div>
          </div>

          {/* Review-before-apply confirmation banner when randomisation preview is active */}
          {randPreviewMap && (
            <div className="px-4 py-3 rounded-[8px] bg-[#DCE5D9] border border-[#356657]/40 flex flex-wrap items-center justify-between gap-3">
              <div className="text-[12px] text-[#172923]">
                <span className="font-semibold">Randomised layout preview active</span> — Review
                spatial distribution ({Object.keys(randPreviewMap).length} planned wells,{' '}
                {counts.perimeterAssignedCount} perimeter) before applying.
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleApplyRandomisation}
                  className="px-3 py-1.5 rounded-[6px] bg-[#356657] text-[#FAF8F4] text-[12px] font-medium hover:bg-[#284F43]"
                >
                  Apply preview to plate
                </button>
                <button
                  type="button"
                  onClick={() => setRandPreviewMap(null)}
                  className="px-3 py-1.5 rounded-[6px] border border-[#172923]/25 text-[#172923] text-[12px] font-medium hover:bg-[#FAF8F4]"
                >
                  Discard preview
                </button>
              </div>
            </div>
          )}

          {/* 96-Well Interactive Grid */}
          <div className="overflow-x-auto pb-1">
            <div className="min-w-[600px]">
              {/* Column headers 01-12 */}
              <div className="grid grid-cols-[36px_repeat(12,minmax(0,1fr))] gap-1.5 mb-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setSelectedWells(
                      selectedWells.length === 96
                        ? []
                        : PLATE_ROWS.flatMap((r) => PLATE_COLS.map((c) => formatWellId(r, c)))
                    )
                  }
                  aria-label="Toggle select all 96 wells"
                  className="h-7 rounded-[5px] border border-[#D9D5CA] bg-[#F3F0E7] font-mono text-[10px] text-[#4E5E57] hover:border-[#356657]"
                >
                  All
                </button>
                {PLATE_COLS.map((col) => (
                  <button
                    key={col}
                    type="button"
                    onClick={() => handleColSelect(col)}
                    aria-label={`Select column ${String(col).padStart(2, '0')}`}
                    className="h-7 rounded-[5px] bg-[#F3F0E7] hover:bg-[#DCE5D9] font-mono text-[11px] font-medium text-[#35463F] transition-colors"
                  >
                    {String(col).padStart(2, '0')}
                  </button>
                ))}
              </div>

              {/* Rows A-H */}
              <div className="space-y-1.5">
                {PLATE_ROWS.map((row) => (
                  <div
                    key={row}
                    className="grid grid-cols-[36px_repeat(12,minmax(0,1fr))] gap-1.5 items-center"
                  >
                    <button
                      type="button"
                      onClick={() => handleRowSelect(row)}
                      aria-label={`Select row ${row}`}
                      className="h-10 rounded-[5px] bg-[#F3F0E7] hover:bg-[#DCE5D9] font-mono text-[11px] font-semibold text-[#35463F] transition-colors"
                    >
                      {row}
                    </button>

                    {PLATE_COLS.map((col) => {
                      const wellId = formatWellId(row, col);
                      const assignedCondId = activePlateMap[wellId];
                      const assignedCond = assignedCondId ? condById.get(assignedCondId) : null;
                      const isSelected = selectedWells.includes(wellId);
                      const isEdge = isPerimeterWell(wellId);

                      return (
                        <button
                          key={wellId}
                          type="button"
                          onClick={(e) => handleWellClick(wellId, e)}
                          onMouseEnter={() => setHoveredWell(wellId)}
                          onMouseLeave={() => setHoveredWell(null)}
                          aria-label={`Well ${wellId}${assignedCond ? `, assigned to ${assignedCond.name}` : ', unassigned'}`}
                          aria-pressed={isSelected}
                          className={`relative h-10 rounded-full border transition-all flex items-center justify-center font-mono text-[10px] ${
                            isSelected
                              ? 'ring-2 ring-[#172923] ring-offset-1 ring-offset-[#FAF8F4] scale-[1.03]'
                              : ''
                          } ${
                            assignedCond
                              ? 'text-[#FAF8F4] border-transparent font-medium'
                              : isEdge
                                ? 'bg-[#F3F0E7]/65 border-dashed border-[#C7C1B2] text-[#6E7C76] hover:border-[#356657]'
                                : 'bg-[#FAF8F4] border-[#C9C4B7] text-[#5D6C66] hover:border-[#356657]'
                          }`}
                          style={
                            assignedCond
                              ? { backgroundColor: assignedCond.color }
                              : undefined
                          }
                        >
                          <span>{wellId}</span>
                        </button>
                      );
                    })}
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Live Plate Summary & Colour Legend */}
          <div className="pt-3 border-t border-[#D9D5CA] flex flex-wrap items-center justify-between gap-3 text-[12px]">
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
              {conditions.map((cond) => (
                <div key={cond.id} className="inline-flex items-center gap-1.5">
                  <span
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: cond.color }}
                    aria-hidden="true"
                  />
                  <span className="text-[#172923] font-medium">{cond.name}</span>
                  <span className="font-mono text-[11px] text-[#5D6C66]">
                    ({counts.byCondition[cond.id] ?? 0})
                  </span>
                </div>
              ))}
            </div>
            <div className="font-mono text-[11px] text-[#5D6C66]">
              Unassigned: {counts.unassignedCount} · Perimeter assigned: {counts.perimeterAssignedCount}
            </div>
          </div>
        </div>

        {/* Right Panel: Selected Well Inspector + Randomisation Controls */}
        <div className="xl:col-span-4 space-y-6">
          {/* Selected Well Inspector */}
          <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-3">
            <div className="flex items-baseline justify-between gap-2 border-b border-[#D9D5CA] pb-2.5">
              <h3 className="font-serif text-[19px] text-[#172923]">Well Inspector</h3>
              <span className="font-mono text-[12px] text-[#356657] font-semibold">
                {inspectedWellId ?? 'None selected'}
              </span>
            </div>

            {inspectedWellId ? (
              <dl className="space-y-2 text-[12px]">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#5D6C66]">Position zone</dt>
                  <dd className="font-mono text-[#172923]">
                    {isPerimeterWell(inspectedWellId)
                      ? 'Perimeter (edge-effect caution)'
                      : 'Interior well'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#5D6C66]">Assigned condition</dt>
                  <dd className="font-medium text-[#172923] text-right">
                    {inspectedWellCond ? inspectedWellCond.name : 'Unassigned'}
                  </dd>
                </div>
                {inspectedWellCond && (
                  <>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#5D6C66]">Category</dt>
                      <dd className="font-mono text-[#4E5E57]">{inspectedWellCond.category}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#5D6C66]">Dose / Vehicle</dt>
                      <dd className="font-mono text-[#172923]">
                        {inspectedWellCond.concentration} {inspectedWellCond.concentrationUnit} ·{' '}
                        {inspectedWellCond.vehicle}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#5D6C66]">Exposure</dt>
                      <dd className="font-mono text-[#172923]">
                        {inspectedWellCond.exposureDuration}
                      </dd>
                    </div>
                  </>
                )}
              </dl>
            ) : (
              <p className="text-[12px] text-[#5D6C66] font-editorial">
                Hover or click any well on the 96-well plate to inspect its spatial zone and
                planned condition metadata.
              </p>
            )}
          </div>

          {/* Seeded Randomisation Panel */}
          <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-4">
            <div className="flex items-center justify-between gap-2 border-b border-[#D9D5CA] pb-2.5">
              <div>
                <h3 className="font-serif text-[19px] text-[#172923]">Plate Randomisation</h3>
                <p className="text-[11px] text-[#5D6C66] font-editorial">
                  Reproducible seeded allocation · Planned layout only
                </p>
              </div>
              <Shuffle className="w-4 h-4 text-[#356657]" />
            </div>

            {randomisationInvalidatedReason && !randomisationApplied && (
              <div
                className="p-3 rounded-[8px] bg-[#D55C43]/10 border border-[#D55C43]/40 text-[12px] text-[#9E3520] font-editorial"
                data-testid="randomisation-invalidated-banner"
              >
                <div className="font-mono text-[10.5px] font-semibold uppercase tracking-wide mb-0.5">
                  Seeded randomisation invalidated
                </div>
                <p>{randomisationInvalidatedReason}</p>
              </div>
            )}

            <div className="space-y-3 text-[12px]">
              <div>
                <label htmlFor="rand-seed" className="block font-mono text-[11px] text-[#4E5E57] mb-1">
                  Randomisation seed
                </label>
                <input
                  id="rand-seed"
                  type="text"
                  value={randSeed}
                  onChange={(e) => setRandSeed(e.target.value)}
                  className="w-full px-3 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7]/60 font-mono text-[12px] text-[#172923]"
                />
              </div>

              <div>
                <label htmlFor="rand-mode" className="block font-mono text-[11px] text-[#4E5E57] mb-1">
                  Blocking strategy
                </label>
                <select
                  id="rand-mode"
                  value={randBlockMode}
                  onChange={(e) => setRandBlockMode(e.target.value as RandomisationBlockMode)}
                  className="w-full px-3 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7]/60 text-[12px] text-[#172923]"
                >
                  <option value="exclude-perimeter">Interior 60 wells only (avoid edge effects)</option>
                  <option value="row-blocked">Row-blocked randomisation</option>
                  <option value="column-blocked">Column-blocked randomisation</option>
                  <option value="complete">Complete 96-well randomisation</option>
                </select>
              </div>

              <div>
                <label htmlFor="rand-reps" className="block font-mono text-[11px] text-[#4E5E57] mb-1">
                  Planned wells per condition: {randReplicates}
                </label>
                <input
                  id="rand-reps"
                  type="range"
                  min={2}
                  max={10}
                  value={randReplicates}
                  onChange={(e) => setRandReplicates(Number(e.target.value))}
                  className="w-full accent-[#356657]"
                />
              </div>

              <div className="flex items-center gap-2 pt-1">
                <button
                  type="button"
                  onClick={handlePreviewRandomisation}
                  className="flex-1 px-3 py-2 rounded-[7px] bg-[#356657] text-[#FAF8F4] text-[12px] font-medium hover:bg-[#284E42] transition-colors"
                >
                  Preview randomisation
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setRandPreviewMap(null);
                    clearAllWells();
                  }}
                  className="px-3 py-2 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7] text-[#172923] text-[12px] font-medium hover:border-[#356657]"
                >
                  Reset
                </button>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Condition Manager + Concentration-Series Planner */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Condition Manager (7 cols) */}
        <div className="xl:col-span-7 bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] overflow-hidden">
          <div className="px-5 py-4 border-b border-[#D9D5CA] flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="font-serif text-[21px] text-[#172923]">Condition Manager</h2>
              <p className="text-[12px] text-[#4E5E57] font-editorial">
                Create, edit, duplicate, or remove conditions. Changes sync live with plate assignment controls.
              </p>
            </div>
            <button
              type="button"
              onClick={openCreateCondition}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] border border-[#356657] text-[#356657] hover:bg-[#356657] hover:text-[#FAF8F4] text-[12px] font-medium transition-colors"
            >
              <Plus className="w-3.5 h-3.5" />
              <span>Add condition</span>
            </button>
          </div>

          <div className="divide-y divide-[#D9D5CA]">
            {conditions.length === 0 ? (
              <div className="px-5 py-8 text-center space-y-2.5" data-testid="empty-conditions-state">
                <p className="text-[13px] font-medium text-[#172923]">
                  No experimental conditions defined in this{' '}
                  {demoMode ? 'synthetic demonstration' : 'local research'} workspace.
                </p>
                <p className="text-[12px] text-[#5D6C66] font-editorial max-w-md mx-auto">
                  Local research workspaces start clean without pre-loaded synthetic NT-402 arms.
                  Add your own controls and treatment conditions before assigning 96-well positions.
                </p>
                <button
                  type="button"
                  onClick={openCreateCondition}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[7px] bg-[#356657] text-[#FAF8F4] text-[12px] font-medium hover:bg-[#284E42]"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Create first condition</span>
                </button>
              </div>
            ) : (
              conditions.map((cond) => (
              <div
                key={cond.id}
                className="px-5 py-3.5 flex flex-wrap items-start justify-between gap-3 hover:bg-[#F3F0E7]/45 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0 flex-1">
                  <span
                    className="w-3.5 h-3.5 rounded-full mt-1 shrink-0"
                    style={{ backgroundColor: cond.color }}
                    aria-hidden="true"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2 gap-y-0.5">
                      <span className="text-[14px] font-semibold text-[#172923]">{cond.name}</span>
                      <span className="font-mono text-[11px] text-[#5D6C66]">
                        {cond.id} · {cond.category}
                      </span>
                    </div>
                    <div className="font-mono text-[11px] text-[#4E5E57] mt-1">
                      Compound: {cond.compoundName || '—'} · Conc: {cond.concentration}{' '}
                      {cond.concentrationUnit} · Vehicle: {cond.vehicle || '—'} · Exposure:{' '}
                      {cond.exposureDuration || '—'}
                    </div>
                    {cond.biologicalRationale && (
                      <p className="text-[12px] text-[#5D6C66] mt-1 font-editorial">
                        {cond.biologicalRationale}
                      </p>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="font-mono text-[11px] text-[#172923] mr-2">
                    {counts.byCondition[cond.id] ?? 0} wells
                  </span>
                  <button
                    type="button"
                    onClick={() => openEditCondition(cond)}
                    aria-label={`Edit ${cond.name}`}
                    className="p-1.5 rounded-[6px] text-[#4E5E57] hover:bg-[#EAE6DC] hover:text-[#172923]"
                  >
                    <Edit3 className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => duplicateCondition(cond.id)}
                    aria-label={`Duplicate ${cond.name}`}
                    className="p-1.5 rounded-[6px] text-[#4E5E57] hover:bg-[#EAE6DC] hover:text-[#172923]"
                  >
                    <Copy className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => deleteCondition(cond.id)}
                    aria-label={`Delete ${cond.name}`}
                    className="p-1.5 rounded-[6px] text-[#B4442E] hover:bg-[#D55C43]/12"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
              ))
            )}
          </div>
        </div>

        {/* Concentration-Series Planner (5 cols) */}
        <div className="xl:col-span-5 bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-4">
          <div className="border-b border-[#D9D5CA] pb-3">
            <h2 className="font-serif text-[21px] text-[#172923]">Concentration-Series Planner</h2>
            <p className="text-[12px] text-[#4E5E57] font-editorial mt-0.5">
              Transparent dilution ladder preview. Planned concentrations are not observed response
              values and cannot generate IC50/EC50 estimates.
            </p>
          </div>

          <div className="grid grid-cols-2 gap-3 text-[12px]">
            <div className="col-span-2">
              <label htmlFor="conc-compound" className="block font-mono text-[11px] text-[#4E5E57] mb-1">
                Compound
              </label>
              <input
                id="conc-compound"
                type="text"
                value={concentrationConfig.compoundName}
                onChange={(e) =>
                  setConcentrationConfig((p) => ({ ...p, compoundName: e.target.value }))
                }
                className="w-full px-3 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7]/60 text-[#172923]"
              />
            </div>

            <div>
              <label htmlFor="conc-start" className="block font-mono text-[11px] text-[#4E5E57] mb-1">
                Starting conc.
              </label>
              <input
                id="conc-start"
                type="number"
                step="0.1"
                min="0.01"
                value={concentrationConfig.startConcentration}
                onChange={(e) =>
                  setConcentrationConfig((p) => ({
                    ...p,
                    startConcentration: Number(e.target.value) || 0.1,
                  }))
                }
                className="w-full px-3 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7]/60 font-mono"
              />
            </div>

            <div>
              <label htmlFor="conc-unit" className="block font-mono text-[11px] text-[#4E5E57] mb-1">
                Unit
              </label>
              <select
                id="conc-unit"
                value={concentrationConfig.unit}
                onChange={(e) =>
                  setConcentrationConfig((p) => ({
                    ...p,
                    unit: e.target.value as 'µM' | 'nM' | 'mM',
                  }))
                }
                className="w-full px-3 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7]/60 font-mono"
              >
                <option value="µM">µM</option>
                <option value="nM">nM</option>
                <option value="mM">mM</option>
              </select>
            </div>

            <div>
              <label htmlFor="conc-factor" className="block font-mono text-[11px] text-[#4E5E57] mb-1">
                Dilution factor (×)
              </label>
              <input
                id="conc-factor"
                type="number"
                step="0.5"
                min="1.1"
                value={concentrationConfig.dilutionFactor}
                onChange={(e) =>
                  setConcentrationConfig((p) => ({
                    ...p,
                    dilutionFactor: Number(e.target.value) || 2,
                  }))
                }
                className="w-full px-3 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7]/60 font-mono"
              />
            </div>

            <div>
              <label htmlFor="conc-levels" className="block font-mono text-[11px] text-[#4E5E57] mb-1">
                Levels / Replicates
              </label>
              <div className="flex gap-2">
                <input
                  id="conc-levels"
                  aria-label="Number of concentration levels"
                  type="number"
                  min={2}
                  max={10}
                  value={concentrationConfig.levels}
                  onChange={(e) =>
                    setConcentrationConfig((p) => ({
                      ...p,
                      levels: Math.max(2, Math.min(10, Number(e.target.value) || 2)),
                    }))
                  }
                  className="w-1/2 px-2.5 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7]/60 font-mono"
                />
                <input
                  aria-label="Planned replicates per concentration"
                  type="number"
                  min={1}
                  max={8}
                  value={concentrationConfig.replicatesPerLevel}
                  onChange={(e) =>
                    setConcentrationConfig((p) => ({
                      ...p,
                      replicatesPerLevel: Math.max(1, Math.min(8, Number(e.target.value) || 1)),
                    }))
                  }
                  className="w-1/2 px-2.5 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7]/60 font-mono"
                />
              </div>
            </div>
          </div>

          {/* Planned Ladder Preview */}
          <div className="border border-[#D9D5CA] rounded-[8px] overflow-hidden">
            <div className="px-3 py-2 bg-[#F3F0E7] border-b border-[#D9D5CA] flex justify-between font-mono text-[11px] text-[#4E5E57]">
              <span>Planned dilution ladder</span>
              <span>{seriesResult.totalPlannedWells} planned wells</span>
            </div>
            <div className="divide-y divide-[#D9D5CA] max-h-[190px] overflow-y-auto">
              {seriesResult.levels.map((lvl) => (
                <div
                  key={lvl.step}
                  className="px-3 py-1.5 flex items-center justify-between font-mono text-[12px]"
                >
                  <span className="text-[#5D6C66]">Level {lvl.step}</span>
                  <span className="text-[#172923] font-medium">
                    {lvl.formatted} {lvl.unit}
                  </span>
                  <span className="text-[#5D6C66]">n = {lvl.replicates} planned</span>
                </div>
              ))}
            </div>
          </div>

          {seriesResult.warnings.length > 0 && (
            <div className="p-3 rounded-[8px] bg-[#D5AD67]/15 border border-[#D5AD67]/50 space-y-1">
              <div className="font-mono text-[11px] font-semibold text-[#8A6118]">
                Range & design warnings
              </div>
              {seriesResult.warnings.map((w, i) => (
                <p key={i} className="text-[12px] text-[#35463F] font-editorial">
                  {w}
                </p>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Experiment Identity, Replicate Hierarchy & Live E-CARFA D05/D06 Design Review */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Experiment Identity & Replicate Hierarchy (6 cols) */}
        <div className="xl:col-span-6 space-y-6">
          <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#D9D5CA] pb-3">
              <div>
                <h2 className="font-serif text-[20px] text-[#172923]">Experiment Identity</h2>
                <p className="text-[11px] text-[#5D6C66] font-editorial">
                  Completing planning fields does not scientifically validate an assay.
                </p>
              </div>
              <select
                aria-label="Experiment plan status"
                value={experimentPlan.status}
                onChange={(e) =>
                  setExperimentPlan((p) => ({
                    ...p,
                    status: e.target.value as ExperimentStatus,
                  }))
                }
                className="px-2.5 py-1 rounded-[6px] border border-[#D9D5CA] bg-[#F3F0E7] font-mono text-[11px] text-[#172923]"
              >
                {EXPERIMENT_STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-[12px]">
              <div className="sm:col-span-2">
                <label htmlFor="exp-name" className="block font-mono text-[11px] text-[#4E5E57] mb-1">
                  Experiment name
                </label>
                <input
                  id="exp-name"
                  type="text"
                  value={experimentPlan.name}
                  onChange={(e) => setExperimentPlan((p) => ({ ...p, name: e.target.value }))}
                  className="w-full px-3 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7]/60 text-[#172923]"
                />
              </div>
              <div>
                <label htmlFor="exp-id" className="block font-mono text-[11px] text-[#4E5E57] mb-1">
                  Experiment ID
                </label>
                <input
                  id="exp-id"
                  type="text"
                  value={experimentPlan.id}
                  onChange={(e) => setExperimentPlan((p) => ({ ...p, id: e.target.value }))}
                  className="w-full px-3 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7]/60 font-mono"
                />
              </div>
              <div>
                <label htmlFor="exp-duration" className="block font-mono text-[11px] text-[#4E5E57] mb-1">
                  Treatment duration
                </label>
                <input
                  id="exp-duration"
                  type="text"
                  value={experimentPlan.treatmentDuration}
                  onChange={(e) =>
                    setExperimentPlan((p) => ({ ...p, treatmentDuration: e.target.value }))
                  }
                  className="w-full px-3 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7]/60"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="exp-model" className="block font-mono text-[11px] text-[#4E5E57] mb-1">
                  Organoid model & clones
                </label>
                <input
                  id="exp-model"
                  type="text"
                  value={experimentPlan.organoidModel}
                  onChange={(e) =>
                    setExperimentPlan((p) => ({ ...p, organoidModel: e.target.value }))
                  }
                  className="w-full px-3 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7]/60"
                />
              </div>
              <div className="sm:col-span-2">
                <label htmlFor="exp-objective" className="block font-mono text-[11px] text-[#4E5E57] mb-1">
                  Research objective
                </label>
                <textarea
                  id="exp-objective"
                  rows={2}
                  value={experimentPlan.objective}
                  onChange={(e) =>
                    setExperimentPlan((p) => ({ ...p, objective: e.target.value }))
                  }
                  className="w-full px-3 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7]/60"
                />
              </div>
            </div>
          </div>

          {/* Replicate Hierarchy Panel */}
          <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-4">
            <div className="border-b border-[#D9D5CA] pb-2.5">
              <h2 className="font-serif text-[20px] text-[#172923]">Replicate Hierarchy</h2>
              <p className="text-[12px] text-[#4E5E57] font-editorial mt-0.5">
                Independent biological units must remain distinct from repeated technical measurements.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-3.5 rounded-[8px] bg-[#DCE5D9]/55 border border-[#356657]/30">
                <label
                  htmlFor="bio-reps"
                  className="block font-mono text-[11px] text-[#2B5A4C] font-medium"
                >
                  Biological replicates (independent organoids)
                </label>
                <input
                  id="bio-reps"
                  type="number"
                  min={1}
                  max={16}
                  value={experimentPlan.biologicalReplicates}
                  onChange={(e) =>
                    setExperimentPlan((p) => ({
                      ...p,
                      biologicalReplicates: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                  className="mt-2 w-24 px-2.5 py-1 rounded-[6px] border border-[#356657]/40 bg-[#FAF8F4] font-mono text-[14px] font-semibold"
                />
                <p className="text-[11px] text-[#35463F] mt-1.5 font-editorial">
                  Effective statistical sample size per treatment arm.
                </p>
              </div>

              <div className="p-3.5 rounded-[8px] bg-[#F3F0E7] border border-[#D9D5CA]">
                <label
                  htmlFor="min-bio-reps"
                  className="block font-mono text-[11px] text-[#35463F] font-medium"
                >
                  Protocol minimum biological n
                </label>
                <input
                  id="min-bio-reps"
                  type="number"
                  min={1}
                  max={16}
                  value={experimentPlan.minBiologicalReplicates}
                  onChange={(e) =>
                    setExperimentPlan((p) => ({
                      ...p,
                      minBiologicalReplicates: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                  className="mt-2 w-24 px-2.5 py-1 rounded-[6px] border border-[#D9D5CA] bg-[#FAF8F4] font-mono text-[14px] font-semibold"
                />
                <p className="text-[11px] text-[#5D6C66] mt-1.5 font-editorial">
                  Configurable protocol threshold used by E-CARFA D05/D06 and dilution warnings (not a universal constant).
                </p>
              </div>

              <div className="p-3.5 rounded-[8px] bg-[#F3F0E7] border border-[#D9D5CA]">
                <label
                  htmlFor="tech-reps"
                  className="block font-mono text-[11px] text-[#4E5E57] font-medium"
                >
                  Technical replicates (repeated views/well)
                </label>
                <input
                  id="tech-reps"
                  type="number"
                  min={1}
                  max={10}
                  value={experimentPlan.technicalReplicatesPerBio}
                  onChange={(e) =>
                    setExperimentPlan((p) => ({
                      ...p,
                      technicalReplicatesPerBio: Math.max(1, Number(e.target.value) || 1),
                    }))
                  }
                  className="mt-2 w-24 px-2.5 py-1 rounded-[6px] border border-[#D9D5CA] bg-[#FAF8F4] font-mono text-[14px] font-semibold"
                />
                <p className="text-[11px] text-[#5D6C66] mt-1.5 font-editorial">
                  Nested within each biological unit ({experimentPlan.biologicalReplicates * experimentPlan.technicalReplicatesPerBio}{' '}
                  total acquisitions, NOT independent n).
                </p>
              </div>
            </div>

            <label className="flex items-start gap-2.5 text-[12px] text-[#2A3B34] cursor-pointer">
              <input
                type="checkbox"
                checked={experimentPlan.treatTechAsIndependent}
                onChange={(e) =>
                  setExperimentPlan((p) => ({
                    ...p,
                    treatTechAsIndependent: e.target.checked,
                  }))
                }
                className="mt-0.5 accent-[#D55C43]"
              />
              <span>
                Simulate pooling technical replicates as independent samples (triggers E-CARFA
                pseudoreplication warning)
              </span>
            </label>

            {experimentPlan.treatTechAsIndependent && (
              <div className="p-3 rounded-[8px] bg-[#D55C43]/12 border border-[#D55C43]/40 text-[12px] text-[#9E3520] font-editorial">
                Warning: Treating {experimentPlan.biologicalReplicates * experimentPlan.technicalReplicatesPerBio}{' '}
                technical acquisitions as independent biological units inflates degrees of freedom
                and invalidates downstream p-values and confidence intervals.
              </div>
            )}
          </div>
        </div>

        {/* Live E-CARFA Design Review (D05 & D06, 6 cols) */}
        <div className="xl:col-span-6">
          <ECarfaSummary
            dimensions={ecarfaDimensions}
            filterIds={['D05', 'D06']}
            defaultExpandedId="D05"
            title="E-CARFA Prospective Design Review"
            subtitle="Live evaluation of Dimensions 05 & 06 derived strictly from current frontend plan state"
          />
        </div>
      </section>

      {/* Assign Wells to Condition Modal */}
      {assignModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#172923]/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="assign-wells-title"
        >
          <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[12px] max-w-md w-full overflow-hidden">
            <div className="px-5 py-4 border-b border-[#D9D5CA] flex items-center justify-between">
              <div>
                <h2 id="assign-wells-title" className="font-serif text-[22px] text-[#172923]">
                  Assign {selectedWells.length} Selected Well{selectedWells.length > 1 ? 's' : ''}
                </h2>
                <p className="font-mono text-[11px] text-[#5D6C66] mt-0.5 truncate max-w-[320px]">
                  {selectedWells.slice(0, 8).join(', ')}
                  {selectedWells.length > 8 ? ` +${selectedWells.length - 8} more` : ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setAssignModalOpen(false)}
                aria-label="Close assignment dialog"
                className="p-1.5 text-[#5D6C66] hover:text-[#172923]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-2.5 max-h-[340px] overflow-y-auto">
              {conditions.length === 0 ? (
                <p className="text-[12px] text-[#5D6C66] font-editorial">
                  No conditions exist in this workspace yet. Close this dialog and create a
                  condition first.
                </p>
              ) : (
                conditions.map((cond) => (
                  <label
                    key={cond.id}
                    className={`flex items-center gap-3 p-3 rounded-[8px] border cursor-pointer transition-colors ${
                      assignTargetCondId === cond.id
                        ? 'border-[#356657] bg-[#DCE5D9]/55'
                        : 'border-[#D9D5CA] bg-[#F3F0E7]/45 hover:border-[#356657]/50'
                    }`}
                  >
                    <input
                      type="radio"
                      name="assign-condition"
                      value={cond.id}
                      checked={assignTargetCondId === cond.id}
                      onChange={() => setAssignTargetCondId(cond.id)}
                      className="accent-[#356657]"
                    />
                    <span
                      className="w-3 h-3 rounded-full shrink-0"
                      style={{ backgroundColor: cond.color }}
                    />
                    <div className="min-w-0">
                      <div className="text-[13px] font-semibold text-[#172923]">{cond.name}</div>
                      <div className="font-mono text-[11px] text-[#5D6C66]">
                        {cond.category} · {cond.concentration} {cond.concentrationUnit}
                      </div>
                    </div>
                  </label>
                ))
              )}
            </div>
            <div className="px-5 py-3.5 border-t border-[#D9D5CA] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAssignModalOpen(false)}
                className="px-3.5 py-2 rounded-[7px] border border-[#D9D5CA] text-[12px] font-medium text-[#172923]"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleConfirmAssign}
                disabled={!assignTargetCondId || conditions.length === 0}
                className="px-4 py-2 rounded-[7px] bg-[#356657] text-[#FAF8F4] text-[12px] font-medium hover:bg-[#284E42] disabled:opacity-40"
              >
                Confirm assignment
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Create / Edit Condition Modal */}
      {condModalOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#172923]/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="cond-modal-title"
        >
          <form
            onSubmit={handleSaveCondition}
            className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[12px] max-w-lg w-full overflow-hidden"
          >
            <div className="px-5 py-4 border-b border-[#D9D5CA] flex items-center justify-between">
              <h2 id="cond-modal-title" className="font-serif text-[22px] text-[#172923]">
                {editingCondition ? 'Edit Condition' : 'Create Experimental Condition'}
              </h2>
              <button
                type="button"
                onClick={() => setCondModalOpen(false)}
                aria-label="Close condition dialog"
                className="p-1.5 text-[#5D6C66] hover:text-[#172923]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-5 space-y-3 text-[12px] max-h-[70vh] overflow-y-auto">
              {condFormError && (
                <div className="p-2.5 rounded-[6px] bg-[#D55C43]/12 text-[#B4442E] font-medium">
                  {condFormError}
                </div>
              )}

              <div>
                <label htmlFor="cf-name" className="block font-mono text-[11px] text-[#4E5E57] mb-1">
                  Condition name *
                </label>
                <input
                  id="cf-name"
                  type="text"
                  value={condForm.name}
                  onChange={(e) => setCondForm((p) => ({ ...p, name: e.target.value }))}
                  placeholder="e.g., NT-402 Intermediate (1.0 µM)"
                  className="w-full px-3 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7]/60"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="cf-cat" className="block font-mono text-[11px] text-[#4E5E57] mb-1">
                    Category
                  </label>
                  <select
                    id="cf-cat"
                    value={condForm.category}
                    onChange={(e) =>
                      setCondForm((p) => ({ ...p, category: e.target.value as ConditionCategory }))
                    }
                    className="w-full px-3 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7]/60"
                  >
                    {CONDITION_CATEGORIES.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="cf-compound" className="block font-mono text-[11px] text-[#4E5E57] mb-1">
                    Compound name
                  </label>
                  <input
                    id="cf-compound"
                    type="text"
                    value={condForm.compoundName}
                    onChange={(e) => setCondForm((p) => ({ ...p, compoundName: e.target.value }))}
                    className="w-full px-3 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7]/60"
                  />
                </div>

                <div>
                  <label htmlFor="cf-conc" className="block font-mono text-[11px] text-[#4E5E57] mb-1">
                    Concentration
                  </label>
                  <input
                    id="cf-conc"
                    type="text"
                    value={condForm.concentration}
                    onChange={(e) => setCondForm((p) => ({ ...p, concentration: e.target.value }))}
                    className="w-full px-3 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7]/60 font-mono"
                  />
                </div>

                <div>
                  <label htmlFor="cf-unit" className="block font-mono text-[11px] text-[#4E5E57] mb-1">
                    Unit
                  </label>
                  <select
                    id="cf-unit"
                    value={condForm.concentrationUnit}
                    onChange={(e) =>
                      setCondForm((p) => ({
                        ...p,
                        concentrationUnit: e.target.value as ExperimentalCondition['concentrationUnit'],
                      }))
                    }
                    className="w-full px-3 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7]/60 font-mono"
                  >
                    {['µM', 'nM', 'mM', '% v/v', 'N/A'].map((u) => (
                      <option key={u} value={u}>
                        {u}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="cf-vehicle" className="block font-mono text-[11px] text-[#4E5E57] mb-1">
                    Vehicle
                  </label>
                  <input
                    id="cf-vehicle"
                    type="text"
                    value={condForm.vehicle}
                    onChange={(e) => setCondForm((p) => ({ ...p, vehicle: e.target.value }))}
                    className="w-full px-3 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7]/60"
                  />
                </div>

                <div>
                  <label htmlFor="cf-dur" className="block font-mono text-[11px] text-[#4E5E57] mb-1">
                    Exposure duration
                  </label>
                  <input
                    id="cf-dur"
                    type="text"
                    value={condForm.exposureDuration}
                    onChange={(e) =>
                      setCondForm((p) => ({ ...p, exposureDuration: e.target.value }))
                    }
                    className="w-full px-3 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7]/60"
                  />
                </div>
              </div>

              <div>
                <label htmlFor="cf-rat" className="block font-mono text-[11px] text-[#4E5E57] mb-1">
                  Biological rationale
                </label>
                <input
                  id="cf-rat"
                  type="text"
                  value={condForm.biologicalRationale}
                  onChange={(e) =>
                    setCondForm((p) => ({ ...p, biologicalRationale: e.target.value }))
                  }
                  className="w-full px-3 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7]/60"
                />
              </div>

              <div>
                <span className="block font-mono text-[11px] text-[#4E5E57] mb-1.5">
                  Plate colour swatch
                </span>
                <div className="flex items-center gap-2">
                  {CONDITION_SWATCHES.map((swatch) => (
                    <button
                      key={swatch}
                      type="button"
                      onClick={() => setCondForm((p) => ({ ...p, color: swatch }))}
                      aria-label={`Select colour ${swatch}`}
                      className={`w-6 h-6 rounded-full transition-transform ${
                        condForm.color === swatch
                          ? 'ring-2 ring-[#172923] ring-offset-2 ring-offset-[#FAF8F4] scale-110'
                          : ''
                      }`}
                      style={{ backgroundColor: swatch }}
                    />
                  ))}
                </div>
              </div>
            </div>
            <div className="px-5 py-3.5 border-t border-[#D9D5CA] flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setCondModalOpen(false)}
                className="px-3.5 py-2 rounded-[7px] border border-[#D9D5CA] text-[12px] font-medium"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-4 py-2 rounded-[7px] bg-[#356657] text-[#FAF8F4] text-[12px] font-medium hover:bg-[#284E42]"
              >
                {editingCondition ? 'Save changes' : 'Create condition'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
};
