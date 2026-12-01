import test from 'node:test';
import assert from 'node:assert/strict';
import {
  calculateConcentrationSeries,
  countAssignmentsByCondition,
  generateAll96WellIds,
  generateRandomisedPlatePreview,
  getWellsInRange,
  isPerimeterWell,
} from './plateEngine';
import {
  classifyFileCategory,
  evaluateMeasurementEligibility,
  parseCsvManifest,
  parseCsvRecords,
  reconcileManifestWithFiles,
} from './manifestParser';
import {
  buildUnlinkedStagedImageObservations,
  hydrateLocalLineages,
} from './hydrationEngine';
import {
  applyClearAllWells,
  applyClearWells,
  applyDeleteCondition,
  applyRandomisedLayout,
  applyUpdateCondition,
  applyWellAssignment,
  createLocalWorkspaceState,
  createSyntheticWorkspaceState,
} from './workspaceState';
import {
  buildLocalEvidenceGraph,
  buildLocalFailureAudit,
  filterEvidenceNodes,
  getDownstreamNodeIds,
  getUpstreamNodeIds,
} from './evidenceGraph';
import { evaluateECarfaDimensions } from './ecarfaEngine';
import { buildAuditableReportModel, renderReportToMarkdown } from './reportBuilder';
import {
  INITIAL_CONCENTRATION_CONFIG,
  INITIAL_CONDITIONS,
  INITIAL_EXPERIMENT_PLAN,
  SYNTHETIC_EVIDENCE_EDGES,
  SYNTHETIC_EVIDENCE_NODES,
  SYNTHETIC_LINEAGES,
} from '../data/syntheticDemoData';
import type { StagedFile } from '../types/neurotrace';

function makeStagedFile(partial: Partial<StagedFile> & Pick<StagedFile, 'id' | 'name'>): StagedFile {
  const category = partial.category ?? classifyFileCategory(partial.name);
  const elig = evaluateMeasurementEligibility({
    category,
    hasMatchedImage: partial.status === 'Preview ready',
    hasMatchedMask: false,
    maskDecoded: false,
    pixelScaleUmPerPx: partial.pixelScaleUmPerPx ?? null,
    scaleVerified: partial.scaleVerified ?? false,
  });
  return {
    id: partial.id,
    name: partial.name,
    sizeBytes: partial.sizeBytes ?? 120000,
    category,
    status: partial.status ?? 'Preview ready',
    importedAt: partial.importedAt ?? '2026-12-01',
    previewUrl: partial.previewUrl,
    measurementEligible: partial.measurementEligible ?? elig.measurementEligible,
    measurementIneligibilityReasons: partial.measurementIneligibilityReasons ?? elig.reasons,
    pixelScaleUmPerPx: partial.pixelScaleUmPerPx ?? null,
    scaleVerified: partial.scaleVerified ?? false,
    enhancementHistory: partial.enhancementHistory ?? [],
    parseMessage: partial.parseMessage,
  };
}

test('plateEngine generates 96 unique well IDs, range selection, and perimeter detection', () => {
  const wells = generateAll96WellIds();
  assert.equal(wells.length, 96);
  assert.equal(wells[0], 'A01');
  assert.equal(wells[95], 'H12');
  assert.equal(new Set(wells).size, 96);

  const range = getWellsInRange('B02', 'C04');
  assert.deepEqual(range, ['B02', 'B03', 'B04', 'C02', 'C03', 'C04']);
  assert.equal(isPerimeterWell('A05'), true);
  assert.equal(isPerimeterWell('H12'), true);
  assert.equal(isPerimeterWell('D06'), false);
});

test('plateEngine seeded randomisation is deterministic and respects exclude-perimeter', () => {
  const first = generateRandomisedPlatePreview(
    INITIAL_CONDITIONS,
    'SEED-42',
    'exclude-perimeter',
    4
  );
  const second = generateRandomisedPlatePreview(
    INITIAL_CONDITIONS,
    'SEED-42',
    'exclude-perimeter',
    4
  );
  assert.deepEqual(first, second);
  const assignedWells = Object.keys(first);
  assert.equal(assignedWells.length, INITIAL_CONDITIONS.length * 4);
  assert.equal(
    assignedWells.every((w) => !isPerimeterWell(w)),
    true
  );
});

test('plateEngine respects configurable minBiologicalReplicates instead of hardcoded n=3', () => {
  const withStrictMin = calculateConcentrationSeries(
    {
      compoundName: 'NT-402',
      startConcentration: 10,
      unit: 'µM',
      dilutionFactor: 2,
      levels: 6,
      replicatesPerLevel: 4,
    },
    5
  );
  assert.equal(
    withStrictMin.warnings.some((w) => w.includes('n ≥ 5')),
    true
  );

  const withLowerProtocolMin = calculateConcentrationSeries(
    {
      compoundName: 'NT-402',
      startConcentration: 10,
      unit: 'µM',
      dilutionFactor: 2,
      levels: 6,
      replicatesPerLevel: 2,
    },
    2
  );
  assert.equal(
    withLowerProtocolMin.warnings.some((w) => w.includes('protocol minimum')),
    false
  );
});

test('manifestParser handles RFC-4180 quoted fields, escaped quotes, and embedded newlines', () => {
  const csv = [
    'org_id,img_id,Day,Clone,Imaging,org_size_px2,org_size_µm2',
    '"ORG-01","img_001.png",2,"wt2D, ""passage 4""","Lab A\nScope 2",71000,184200',
    '"ORG-01","img_002.png",5,"wt2D","Lab A",85200,',
  ].join('\r\n');

  const { records, hasUnclosedQuote } = parseCsvRecords(csv);
  assert.equal(hasUnclosedQuote, false);
  assert.equal(records.length, 3);
  assert.equal(records[1][3], 'wt2D, "passage 4"');
  assert.equal(records[1][4], 'Lab A\nScope 2');

  const parsed = parseCsvManifest(csv);
  assert.equal(parsed.fatalError, false);
  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.rows.length, 2);
  assert.equal(parsed.rows[0].Clone, 'wt2D, "passage 4"');
  assert.equal(parsed.rows[0].org_size_um2, 184200);
  assert.equal(parsed.rows[1].org_size_px2, 85200);
  assert.equal(parsed.rows[1].org_size_um2, null);
});

test('manifestParser rejects CSV manifests missing required org_id or img_id with fatalError and 0 rows', () => {
  const invalidCsv = [
    'sample_name,day,area_um2',
    'S1,2,180000',
    'S2,5,210000',
  ].join('\n');

  const parsed = parseCsvManifest(invalidCsv);
  assert.equal(parsed.fatalError, true);
  assert.equal(parsed.rows.length, 0);
  assert.ok(parsed.errors.some((e) => e.includes('org_id')));
  assert.ok(parsed.errors.some((e) => e.includes('img_id')));
});

test('scientific measurement safeguards never mark browser-previewed JPEG/PNG eligible without decoded mask & verified scale', () => {
  const previewOnly = evaluateMeasurementEligibility({
    category: 'png-image',
    hasMatchedImage: true,
    hasMatchedMask: false,
    maskDecoded: false,
    pixelScaleUmPerPx: null,
    scaleVerified: false,
  });
  assert.equal(previewOnly.measurementEligible, false);
  assert.ok(previewOnly.reasons.length >= 2);

  const scaleWithoutMask = evaluateMeasurementEligibility({
    category: 'jpeg-image',
    hasMatchedImage: true,
    hasMatchedMask: true,
    maskDecoded: false,
    pixelScaleUmPerPx: 1.48,
    scaleVerified: true,
  });
  assert.equal(scaleWithoutMask.measurementEligible, false);

  const fullyQualified = evaluateMeasurementEligibility({
    category: 'png-image',
    hasMatchedImage: true,
    hasMatchedMask: true,
    maskDecoded: true,
    pixelScaleUmPerPx: 1.48,
    scaleVerified: true,
  });
  assert.equal(fullyQualified.measurementEligible, true);
  assert.equal(fullyQualified.reasons.length, 0);
});

test('hydrationEngine builds real lineages from CSV rows, preserves gaps & px² fallback, links JPEG/PNG previews, and keeps TIFF/NPY unsupported', () => {
  const csv = [
    'org_id,img_id,Day,Clone,Imaging,org_size_px2,org_size_µm2',
    'ORG-A1,a1_d02.png,2,wt2D,LabA,70500,182400',
    'ORG-A1,a1_d08.tif,8,wt2D,LabB,114000,',
    'ORG-B2,b2_d05.jpg,5,TH2-7,LabA,93000,',
  ].join('\n');

  const parsed = parseCsvManifest(csv);
  const stagedFiles: StagedFile[] = [
    makeStagedFile({
      id: 'f-png',
      name: 'a1_d02.png',
      status: 'Preview ready',
      previewUrl: 'blob:local-a1-d02',
    }),
    makeStagedFile({
      id: 'f-tif',
      name: 'a1_d08.tif',
      status: 'Unsupported in browser',
    }),
    makeStagedFile({
      id: 'f-npy',
      name: 'a1_d02.npy',
      status: 'Unsupported in browser',
    }),
    makeStagedFile({
      id: 'f-unlinked',
      name: 'extra_well.png',
      status: 'Preview ready',
      previewUrl: 'blob:local-extra',
    }),
  ];

  const lineages = hydrateLocalLineages(parsed.rows, stagedFiles, 'LOCAL-EXP-001');
  assert.equal(lineages.length, 2);

  const orgA1 = lineages.find((l) => l.org_id === 'ORG-A1');
  assert.ok(orgA1);
  assert.equal(orgA1.isSynthetic, false);
  assert.equal(orgA1.observations.length, 2);
  assert.equal(orgA1.observations[0].img_id, 'a1_d02.png');
  assert.equal(orgA1.observations[0].previewUrl, 'blob:local-a1-d02');
  assert.equal(orgA1.observations[0].measurementEligible, false);
  assert.equal(orgA1.observations[0].hasMatchedMask, true);
  assert.equal(orgA1.observations[0].maskDerivedAreaUm2, null);

  // Day 5 gap between Day 2 and Day 8 is preserved, never invented
  assert.equal(orgA1.missingDays.includes(5), true);

  // TIFF observation stays unpreviewable and uses px² fallback without invented µm²
  const tiffObs = orgA1.observations[1];
  assert.equal(tiffObs.img_id, 'a1_d08.tif');
  assert.equal(Boolean(tiffObs.previewUrl), false);
  assert.equal(tiffObs.stagedFileStatus, 'Unsupported in browser');
  assert.equal(tiffObs.sourceReportedAreaPx2, 114000);
  assert.equal(tiffObs.sourceReportedAreaUm2, null);

  // Unlinked staged PNG is surfaced separately for Dual-Zone Vision preview without inventing an org_id
  const unlinked = buildUnlinkedStagedImageObservations(stagedFiles, lineages);
  assert.equal(unlinked.length, 1);
  assert.equal(unlinked[0].img_id, 'extra_well.png');
  assert.equal(unlinked[0].previewUrl, 'blob:local-extra');
  assert.equal(unlinked[0].measurementEligible, false);

  const recon = reconcileManifestWithFiles('local.csv', parsed.rows, stagedFiles);
  assert.equal(recon.matchingImageCount, 2);
  assert.deepEqual(recon.missingImageRefs, ['b2_d05.jpg']);
  assert.equal(recon.matchedMaskCount, 1);
  assert.deepEqual(recon.unsupportedFiles, ['a1_d08.tif', 'a1_d02.npy']);
});

test('workspaceState isolates synthetic demo state from local research state and fixes initial DEMO-ORG-002/DEMO-IMG-004 coherence', () => {
  const synthetic = createSyntheticWorkspaceState();
  const local = createLocalWorkspaceState();

  // Coherent initial demo selection: DEMO-IMG-004 belongs to DEMO-ORG-002
  const selectedDemoLineage = SYNTHETIC_LINEAGES.find(
    (l) => l.org_id === synthetic.selectedLineageId
  );
  assert.ok(selectedDemoLineage);
  assert.equal(
    selectedDemoLineage.observations.some((o) => o.img_id === synthetic.selectedObservationId),
    true
  );

  // Local workspace starts clean with zero synthetic NT-402 conditions or plate assignments
  assert.equal(local.experimentPlan.id, 'LOCAL-EXP-001');
  assert.equal(local.conditions.length, 0);
  assert.equal(Object.keys(local.plateAssignments).length, 0);
  assert.equal(local.concentrationConfig.compoundName, '');
  assert.equal(
    local.conditions.some((c) => c.name.includes('NT-402')),
    false
  );
});

test('workspaceState invalidates seeded randomisation on manual well or assigned-condition edits', () => {
  const base = createSyntheticWorkspaceState();
  const randMap = generateRandomisedPlatePreview(
    base.conditions,
    'SEED-INV-1',
    'exclude-perimeter',
    4
  );
  const randomised = applyRandomisedLayout(base, randMap);
  assert.equal(randomised.randomisationApplied, true);
  assert.equal(randomised.randomisationInvalidatedReason, null);

  // 1) Manual well assignment invalidates randomisation
  const afterManualAssign = applyWellAssignment(randomised, ['A01'], base.conditions[0].id);
  assert.equal(afterManualAssign.randomisationApplied, false);
  assert.ok(afterManualAssign.randomisationInvalidatedReason?.includes('Manual well assignment'));

  // 2) Clearing assigned wells invalidates randomisation
  const assignedWell = Object.keys(randMap)[0];
  const afterClear = applyClearWells(randomised, [assignedWell]);
  assert.equal(afterClear.randomisationApplied, false);
  assert.ok(afterClear.randomisationInvalidatedReason?.includes('Manual clearing'));

  // 3) Editing treatment parameters of an assigned condition invalidates randomisation
  const assignedCond = base.conditions[0];
  const afterEditTreatment = applyUpdateCondition(randomised, {
    ...assignedCond,
    concentration: '999',
  });
  assert.equal(afterEditTreatment.randomisationApplied, false);
  assert.ok(afterEditTreatment.randomisationInvalidatedReason?.includes('Treatment parameters'));

  // 4) Deleting an assigned condition invalidates randomisation
  const afterDelete = applyDeleteCondition(randomised, assignedCond.id);
  assert.equal(afterDelete.randomisationApplied, false);
  assert.ok(afterDelete.randomisationInvalidatedReason?.includes('Condition deletion'));

  // 5) Clearing entire plate resets randomisation
  const afterClearAll = applyClearAllWells(randomised);
  assert.equal(afterClearAll.randomisationApplied, false);
  assert.equal(Object.keys(afterClearAll.plateAssignments).length, 0);
});

test('ecarfaEngine uses configurable minBiologicalReplicates and reflects hydrated local workspaces', () => {
  const local = createLocalWorkspaceState();
  const emptyRecon = reconcileManifestWithFiles(null, [], []);
  const emptyDims = evaluateECarfaDimensions({
    demoMode: false,
    experimentPlan: local.experimentPlan,
    conditions: local.conditions,
    plateAssignments: local.plateAssignments,
    concentrationConfig: local.concentrationConfig,
    stagedFiles: [],
    reconciliation: emptyRecon,
    randomisationApplied: false,
    randomisationInvalidatedReason: null,
    localLineages: [],
  });

  assert.equal(emptyDims.length, 6);
  assert.equal(emptyDims[0].status, 'Not assessed');
  assert.equal(emptyDims[1].status, 'Not assessed');
  assert.equal(emptyDims[2].status, 'Not assessed');
  assert.equal(emptyDims[3].status, 'Not assessed');
  assert.equal(emptyDims[4].status, 'Not assessed');
  assert.equal(emptyDims[5].status, 'Not assessed');

  // Configurable protocol minBiologicalReplicates = 6 flags plan with biologicalReplicates = 4
  const assigned = generateRandomisedPlatePreview(
    INITIAL_CONDITIONS,
    'TEST-SEED',
    'exclude-perimeter',
    4
  );
  const counts = countAssignmentsByCondition(assigned, INITIAL_CONDITIONS);
  assert.equal(counts.totalAssigned, 24);
  assert.equal(counts.perimeterAssignedCount, 0);

  const strictPlanDims = evaluateECarfaDimensions({
    demoMode: false,
    experimentPlan: {
      ...INITIAL_EXPERIMENT_PLAN,
      biologicalReplicates: 4,
      minBiologicalReplicates: 6,
    },
    conditions: INITIAL_CONDITIONS,
    plateAssignments: assigned,
    concentrationConfig: INITIAL_CONCENTRATION_CONFIG,
    stagedFiles: [],
    reconciliation: emptyRecon,
    randomisationApplied: true,
    randomisationInvalidatedReason: null,
    localLineages: [],
  });
  assert.equal(strictPlanDims[4].status, 'Caution');
  assert.ok(
    strictPlanDims[4].identifiedIssues.some((issue) => issue.includes('protocol minimum (n ≥ 6)'))
  );
});

test('evidenceGraph constructs real non-synthetic local provenance graph and local failure audit without asserting causality', () => {
  const upstream = getUpstreamNodeIds('N-MEAS', SYNTHETIC_EVIDENCE_EDGES);
  assert.equal(upstream.has('N-SEG'), true);
  assert.equal(upstream.has('N-CONCL'), false);

  const downstream = getDownstreamNodeIds('N-ACQ', SYNTHETIC_EVIDENCE_EDGES);
  assert.equal(downstream.has('N-CONCL'), true);
  assert.equal(downstream.has('N-DESIGN'), false);

  const filtered = filterEvidenceNodes(SYNTHETIC_EVIDENCE_NODES, {
    searchQuery: 'DEMO-IMG-004',
    hiddenCategories: new Set(),
  });
  assert.equal(filtered.length, 1);

  const csv = [
    'org_id,img_id,Day,Clone,Imaging,org_size_px2,org_size_µm2',
    'ORG-LOCAL-1,local_01.png,2,wt2D,LabLocal,88000,',
  ].join('\n');
  const parsed = parseCsvManifest(csv);
  const staged = [
    makeStagedFile({
      id: 'f1',
      name: 'local_01.png',
      status: 'Preview ready',
      previewUrl: 'blob:local-01',
    }),
  ];
  const lineages = hydrateLocalLineages(parsed.rows, staged, 'LOCAL-EXP-001');
  const recon = reconcileManifestWithFiles('study.csv', parsed.rows, staged);
  const local = createLocalWorkspaceState();
  const dims = evaluateECarfaDimensions({
    demoMode: false,
    experimentPlan: local.experimentPlan,
    conditions: local.conditions,
    plateAssignments: local.plateAssignments,
    concentrationConfig: local.concentrationConfig,
    stagedFiles: staged,
    reconciliation: recon,
    randomisationApplied: false,
    randomisationInvalidatedReason: null,
    localLineages: lineages,
  });

  const graph = buildLocalEvidenceGraph({
    experimentPlan: local.experimentPlan,
    conditions: local.conditions,
    plateAssignments: local.plateAssignments,
    randomisationApplied: false,
    stagedFiles: staged,
    reconciliation: recon,
    localLineages: lineages,
    ecarfaDimensions: dims,
  });
  assert.ok(graph.nodes.length >= 6);
  assert.equal(graph.nodes.every((n) => n.isSynthetic === false), true);
  assert.ok(
    graph.nodes.some(
      (n) => n.summary.includes('ORG-LOCAL-1') || n.identifier.includes('ORG-LOCAL-1')
    )
  );

  const audit = buildLocalFailureAudit({
    experimentPlan: local.experimentPlan,
    conditions: local.conditions,
    plateAssignments: local.plateAssignments,
    randomisationApplied: false,
    stagedFiles: staged,
    reconciliation: recon,
    localLineages: lineages,
    ecarfaDimensions: dims,
  });
  assert.ok(audit);
  assert.equal(audit.layers.length, 6);
  assert.equal(audit.caseId.startsWith('LOCAL-AUDIT-'), true);
});

test('reportBuilder drives preview and Markdown export from one shared model honoring selected sections, px² units, and watermarks', () => {
  const csv = [
    'org_id,img_id,Day,Clone,Imaging,org_size_px2,org_size_µm2',
    'ORG-PX-1,px_only.png,4,wt2D,LabLocal,64200,',
  ].join('\n');
  const parsed = parseCsvManifest(csv);
  const staged = [
    makeStagedFile({
      id: 'fp1',
      name: 'px_only.png',
      status: 'Preview ready',
      previewUrl: 'blob:px-only',
    }),
  ];
  const lineages = hydrateLocalLineages(parsed.rows, staged, 'LOCAL-EXP-001');
  const recon = reconcileManifestWithFiles('px.csv', parsed.rows, staged);
  const local = createLocalWorkspaceState();
  const dims = evaluateECarfaDimensions({
    demoMode: false,
    experimentPlan: local.experimentPlan,
    conditions: local.conditions,
    plateAssignments: local.plateAssignments,
    concentrationConfig: local.concentrationConfig,
    stagedFiles: staged,
    reconciliation: recon,
    randomisationApplied: false,
    randomisationInvalidatedReason: null,
    localLineages: lineages,
  });

  const model = buildAuditableReportModel({
    demoMode: false,
    experimentPlan: local.experimentPlan,
    conditions: local.conditions,
    plateAssignments: local.plateAssignments,
    randomisationApplied: false,
    randomisationInvalidatedReason: null,
    concentrationConfig: local.concentrationConfig,
    stagedFiles: staged,
    reconciliation: recon,
    activeLineages: lineages,
    ecarfaDimensions: dims,
    selectedSections: ['executive-overview', 'morphology-analysis', 'references'],
    localFailureAudit: null,
    generatedAtIso: '2026-12-01T12:00:00.000Z',
  });

  assert.deepEqual(model.selectedSectionIds, [
    'executive-overview',
    'morphology-analysis',
    'references',
  ]);
  assert.equal(model.sections.length, 3);
  assert.equal(model.isSyntheticMode, false);

  const md = renderReportToMarkdown(model);
  assert.ok(md.includes('LOCAL RESEARCH WORKSPACE REPORT'));
  assert.ok(md.includes('64,200 px² (uncalibrated)'));
  assert.ok(md.includes('10.5281/zenodo.10301912'));
  assert.equal(md.includes('Failure Autopsy'), false);
});
