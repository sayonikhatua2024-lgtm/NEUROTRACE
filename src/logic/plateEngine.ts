import type {
  ConcentrationLevel,
  ConcentrationSeriesConfig,
  ExperimentalCondition,
  PlateRow,
  RandomisationBlockMode,
  WellId,
} from '../types/neurotrace';

export const PLATE_ROWS: PlateRow[] = ['A', 'B', 'C', 'D', 'E', 'F', 'G', 'H'];
export const PLATE_COLS: number[] = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

export function formatWellId(row: PlateRow, col: number): WellId {
  return `${row}${String(col).padStart(2, '0')}`;
}

export function generateAll96WellIds(): WellId[] {
  const ids: WellId[] = [];
  for (const row of PLATE_ROWS) {
    for (const col of PLATE_COLS) {
      ids.push(formatWellId(row, col));
    }
  }
  return ids;
}

export function parseWellId(wellId: WellId): { rowIndex: number; colIndex: number } {
  const rowChar = wellId.slice(0, 1) as PlateRow;
  const colNum = Number(wellId.slice(1));
  return {
    rowIndex: PLATE_ROWS.indexOf(rowChar),
    colIndex: colNum - 1,
  };
}

export function isPerimeterWell(wellId: WellId): boolean {
  const { rowIndex, colIndex } = parseWellId(wellId);
  return rowIndex === 0 || rowIndex === 7 || colIndex === 0 || colIndex === 11;
}

export function getWellsInRow(row: PlateRow): WellId[] {
  return PLATE_COLS.map((c) => formatWellId(row, c));
}

export function getWellsInColumn(col: number): WellId[] {
  return PLATE_ROWS.map((r) => formatWellId(r, col));
}

export function getWellsInRange(startWell: WellId, endWell: WellId): WellId[] {
  const a = parseWellId(startWell);
  const b = parseWellId(endWell);
  const minRow = Math.min(a.rowIndex, b.rowIndex);
  const maxRow = Math.max(a.rowIndex, b.rowIndex);
  const minCol = Math.min(a.colIndex, b.colIndex);
  const maxCol = Math.max(a.colIndex, b.colIndex);

  const selected: WellId[] = [];
  for (let r = minRow; r <= maxRow; r++) {
    for (let c = minCol; c <= maxCol; c++) {
      selected.push(formatWellId(PLATE_ROWS[r], PLATE_COLS[c]));
    }
  }
  return selected;
}

export function countAssignmentsByCondition(
  assignments: Record<WellId, string>,
  conditions: ExperimentalCondition[]
): {
  totalAssigned: number;
  unassignedCount: number;
  perimeterAssignedCount: number;
  byCondition: Record<string, number>;
} {
  const byCondition: Record<string, number> = {};
  for (const cond of conditions) {
    byCondition[cond.id] = 0;
  }

  let totalAssigned = 0;
  let perimeterAssignedCount = 0;

  for (const [wellId, condId] of Object.entries(assignments)) {
    if (!condId) continue;
    if (condId in byCondition) {
      byCondition[condId] += 1;
      totalAssigned += 1;
      if (isPerimeterWell(wellId)) {
        perimeterAssignedCount += 1;
      }
    }
  }

  return {
    totalAssigned,
    unassignedCount: 96 - totalAssigned,
    perimeterAssignedCount,
    byCondition,
  };
}

/**
 * Deterministic Mulberry32 PRNG seeded from a string so plate randomisation is reproducible.
 */
export function createSeededRng(seedStr: string): () => number {
  let h = 2166136261 >>> 0;
  for (let i = 0; i < seedStr.length; i++) {
    h ^= seedStr.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  let state = h >>> 0;
  return () => {
    state |= 0;
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function shuffleWithRng<T>(items: T[], rng: () => number): T[] {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Generates a reproducible planned plate allocation preview without mutating live state.
 */
export function generateRandomisedPlatePreview(
  conditions: ExperimentalCondition[],
  seed: string,
  blockMode: RandomisationBlockMode,
  replicatesPerCondition = 6
): Record<WellId, string> {
  if (conditions.length === 0) return {};
  const rng = createSeededRng(`${seed}:${blockMode}`);
  const allWells = generateAll96WellIds();

  let eligibleWells = allWells;
  if (blockMode === 'exclude-perimeter') {
    eligibleWells = allWells.filter((w) => !isPerimeterWell(w));
  }

  const result: Record<WellId, string> = {};

  if (blockMode === 'row-blocked') {
    const rowsToUse = PLATE_ROWS.slice(0, Math.min(8, Math.max(1, replicatesPerCondition)));
    for (const row of rowsToUse) {
      const rowWells = getWellsInRow(row);
      const shuffledConds = shuffleWithRng(
        conditions.map((c) => c.id),
        rng
      );
      shuffledConds.slice(0, rowWells.length).forEach((condId, idx) => {
        result[rowWells[idx]] = condId;
      });
    }
    return result;
  }

  if (blockMode === 'column-blocked') {
    const colsToUse = PLATE_COLS.slice(0, Math.min(12, Math.max(1, replicatesPerCondition)));
    for (const col of colsToUse) {
      const colWells = getWellsInColumn(col);
      const shuffledConds = shuffleWithRng(
        conditions.map((c) => c.id),
        rng
      );
      shuffledConds.slice(0, colWells.length).forEach((condId, idx) => {
        result[colWells[idx]] = condId;
      });
    }
    return result;
  }

  // Complete randomisation or interior-only (exclude-perimeter)
  const pool: string[] = [];
  for (const cond of conditions) {
    for (let i = 0; i < replicatesPerCondition; i++) {
      pool.push(cond.id);
    }
  }
  const cappedPool = pool.slice(0, eligibleWells.length);
  const shuffledWells = shuffleWithRng(eligibleWells, rng);
  const shuffledPool = shuffleWithRng(cappedPool, rng);

  shuffledPool.forEach((condId, idx) => {
    result[shuffledWells[idx]] = condId;
  });

  return result;
}

export function calculateConcentrationSeries(
  config: ConcentrationSeriesConfig,
  minBiologicalReplicates = 3
): {
  levels: ConcentrationLevel[];
  warnings: string[];
  totalPlannedWells: number;
} {
  const warnings: string[] = [];
  const safeLevels = Math.max(1, Math.min(12, Math.floor(config.levels)));
  const safeFactor = config.dilutionFactor > 1 ? config.dilutionFactor : 2;
  const safeStart = config.startConcentration > 0 ? config.startConcentration : 10;
  const safeReps = Math.max(1, Math.min(12, Math.floor(config.replicatesPerLevel)));
  const safeMinBio = Math.max(1, Math.floor(minBiologicalReplicates));

  if (config.dilutionFactor <= 1) {
    warnings.push('Dilution factor must exceed 1.0× to produce a decreasing concentration gradient.');
  }
  if (safeLevels < 6) {
    warnings.push(
      `Only ${safeLevels} planned levels: a robust 4-parameter logistic (4PL) potency curve typically requires ≥ 6–8 spaced concentrations spanning baseline to maximal effect.`
    );
  }
  if (safeReps < safeMinBio) {
    warnings.push(
      `Planned replication (${safeReps} per level) is below the configured protocol minimum (n ≥ ${safeMinBio} independent biological units per arm).`
    );
  }

  const levels: ConcentrationLevel[] = [];
  for (let i = 0; i < safeLevels; i++) {
    const conc = safeStart / Math.pow(safeFactor, i);
    const formatted =
      conc >= 10
        ? conc.toFixed(1)
        : conc >= 1
          ? conc.toFixed(2)
          : conc >= 0.01
            ? conc.toFixed(3)
            : conc.toExponential(2);
    levels.push({
      step: i + 1,
      concentration: conc,
      formatted,
      unit: config.unit,
      replicates: safeReps,
    });
  }

  const spanRatio = safeStart / (levels[levels.length - 1]?.concentration || safeStart);
  if (spanRatio < 100 && safeLevels >= 2) {
    warnings.push(
      `Concentration span is ${spanRatio.toFixed(1)}× (< 2 log units). Consider widening dilution factor or level count to capture full curve asymptotes.`
    );
  }

  const totalPlannedWells = safeLevels * safeReps;
  if (totalPlannedWells > 60) {
    warnings.push(
      `Planned series uses ${totalPlannedWells} wells, leaving limited capacity for untreated, vehicle, and positive controls within the interior 60 wells of a 96-well plate.`
    );
  }

  return {
    levels,
    warnings,
    totalPlannedWells,
  };
}
