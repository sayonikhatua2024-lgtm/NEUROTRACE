import {
  INITIAL_CONCENTRATION_CONFIG,
  INITIAL_CONDITIONS,
  INITIAL_EXPERIMENT_PLAN,
} from '../data/syntheticDemoData';
import type {
  ExperimentalCondition,
  ExperimentPlan,
  WellId,
  WorkspaceState,
} from '../types/neurotrace';

export const LOCAL_INITIAL_EXPERIMENT_PLAN: ExperimentPlan = {
  id: 'LOCAL-EXP-001',
  name: 'Untitled Local Organoid Assay',
  objective: '',
  organoidModel: '',
  cloneInfo: '',
  plateFormat: '96-well',
  treatmentDuration: '',
  notes:
    'Isolated local research workspace. No synthetic NT-402 conditions or demonstration records are preloaded.',
  researchGroup: '',
  status: 'Draft',
  biologicalReplicates: 3,
  minBiologicalReplicates: 3,
  technicalReplicatesPerBio: 1,
  treatTechAsIndependent: false,
};

/**
 * Creates a clean Synthetic Demonstration Workspace.
 * Ensures initial selectedLineageId ('DEMO-ORG-002') and selectedObservationId ('DEMO-IMG-004')
 * are strictly coherent (DEMO-IMG-004 belongs to DEMO-ORG-002 and matches DEMO-CASE-01).
 */
export function createSyntheticWorkspaceState(): WorkspaceState {
  return {
    experimentPlan: { ...INITIAL_EXPERIMENT_PLAN },
    conditions: INITIAL_CONDITIONS.map((c) => ({ ...c })),
    plateAssignments: {},
    randomisationApplied: false,
    randomisationInvalidatedReason: null,
    concentrationConfig: { ...INITIAL_CONCENTRATION_CONFIG },
    selectedLineageId: 'DEMO-ORG-002',
    selectedObservationId: 'DEMO-IMG-004',
    selectedEvidenceNodeId: 'N-ECARFA',
  };
}

/**
 * Creates a completely isolated Local Research Workspace with zero synthetic conditions,
 * zero synthetic plate assignments, and zero synthetic lineage selections.
 */
export function createLocalWorkspaceState(): WorkspaceState {
  return {
    experimentPlan: { ...LOCAL_INITIAL_EXPERIMENT_PLAN },
    conditions: [],
    plateAssignments: {},
    randomisationApplied: false,
    randomisationInvalidatedReason: null,
    concentrationConfig: {
      compoundName: '',
      startConcentration: 10,
      unit: 'µM',
      dilutionFactor: 3,
      levels: 6,
      replicatesPerLevel: 3,
    },
    selectedLineageId: '',
    selectedObservationId: '',
    selectedEvidenceNodeId: '',
  };
}

export function applyWellAssignment(
  workspace: WorkspaceState,
  wellIds: WellId[],
  conditionId: string
): WorkspaceState {
  if (wellIds.length === 0) return workspace;
  const nextPlate = { ...workspace.plateAssignments };
  for (const w of wellIds) {
    nextPlate[w] = conditionId;
  }
  const wasRandomised = workspace.randomisationApplied;
  return {
    ...workspace,
    plateAssignments: nextPlate,
    randomisationApplied: false,
    randomisationInvalidatedReason: wasRandomised
      ? `Manual well assignment (${wellIds.length} well${wellIds.length > 1 ? 's' : ''}) modified the seeded layout`
      : workspace.randomisationInvalidatedReason,
  };
}

export function applyClearWells(
  workspace: WorkspaceState,
  wellIds: WellId[]
): WorkspaceState {
  if (wellIds.length === 0) return workspace;
  const nextPlate = { ...workspace.plateAssignments };
  let removedCount = 0;
  for (const w of wellIds) {
    if (w in nextPlate) {
      delete nextPlate[w];
      removedCount += 1;
    }
  }
  if (removedCount === 0) return workspace;
  const wasRandomised = workspace.randomisationApplied;
  return {
    ...workspace,
    plateAssignments: nextPlate,
    randomisationApplied: false,
    randomisationInvalidatedReason: wasRandomised
      ? `Manual clearing of ${removedCount} assigned well${removedCount > 1 ? 's' : ''} altered the seeded layout`
      : workspace.randomisationInvalidatedReason,
  };
}

export function applyClearAllWells(workspace: WorkspaceState): WorkspaceState {
  const hadWells = Object.keys(workspace.plateAssignments).length > 0;
  if (!hadWells && !workspace.randomisationApplied) return workspace;
  return {
    ...workspace,
    plateAssignments: {},
    randomisationApplied: false,
    randomisationInvalidatedReason: workspace.randomisationApplied
      ? 'All plate assignments were cleared manually'
      : null,
  };
}

export function applyRandomisedLayout(
  workspace: WorkspaceState,
  layout: Record<WellId, string>
): WorkspaceState {
  return {
    ...workspace,
    plateAssignments: { ...layout },
    randomisationApplied: Object.keys(layout).length > 0,
    randomisationInvalidatedReason: null,
  };
}

export function applyDeleteCondition(
  workspace: WorkspaceState,
  conditionId: string
): WorkspaceState {
  const existed = workspace.conditions.some((c) => c.id === conditionId);
  if (!existed) return workspace;

  const nextConditions = workspace.conditions.filter((c) => c.id !== conditionId);
  const nextPlate = { ...workspace.plateAssignments };
  let removedAssignedWells = 0;
  for (const [well, cId] of Object.entries(nextPlate)) {
    if (cId === conditionId) {
      delete nextPlate[well];
      removedAssignedWells += 1;
    }
  }

  const shouldInvalidate = workspace.randomisationApplied && (removedAssignedWells > 0 || Object.keys(nextPlate).length > 0);
  return {
    ...workspace,
    conditions: nextConditions,
    plateAssignments: nextPlate,
    randomisationApplied: shouldInvalidate ? false : workspace.randomisationApplied,
    randomisationInvalidatedReason: shouldInvalidate
      ? `Condition deletion removed ${removedAssignedWells} assigned well${removedAssignedWells === 1 ? '' : 's'} from the seeded layout`
      : workspace.randomisationInvalidatedReason,
  };
}

export function applyUpdateCondition(
  workspace: WorkspaceState,
  updated: ExperimentalCondition
): WorkspaceState {
  const prev = workspace.conditions.find((c) => c.id === updated.id);
  if (!prev) return workspace;

  const nextConditions = workspace.conditions.map((c) =>
    c.id === updated.id ? updated : c
  );

  const isAssignedOnPlate = Object.values(workspace.plateAssignments).includes(updated.id);
  const treatmentChanged =
    prev.category !== updated.category ||
    prev.compoundName !== updated.compoundName ||
    prev.concentration !== updated.concentration ||
    prev.concentrationUnit !== updated.concentrationUnit ||
    prev.vehicle !== updated.vehicle ||
    prev.exposureDuration !== updated.exposureDuration;

  const shouldInvalidate =
    workspace.randomisationApplied && isAssignedOnPlate && treatmentChanged;

  return {
    ...workspace,
    conditions: nextConditions,
    randomisationApplied: shouldInvalidate ? false : workspace.randomisationApplied,
    randomisationInvalidatedReason: shouldInvalidate
      ? `Treatment parameters for assigned condition "${updated.name}" were edited after randomisation`
      : workspace.randomisationInvalidatedReason,
  };
}
