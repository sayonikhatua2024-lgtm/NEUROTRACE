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
  parseCsvManifest,
  reconcileManifestWithFiles,
} from './manifestParser';
import {
  filterEvidenceNodes,
  getDownstreamNodeIds,
  getUpstreamNodeIds,
} from './evidenceGraph';
import { evaluateECarfaDimensions } from './ecarfaEngine';
import {
  INITIAL_CONCENTRATION_CONFIG,
  INITIAL_CONDITIONS,
  INITIAL_EXPERIMENT_PLAN,
  SYNTHETIC_EVIDENCE_EDGES,
  SYNTHETIC_EVIDENCE_NODES,
} from '../data/syntheticDemoData';

test('plateEngine generates exactly 96 unique well IDs from A01 to H12', () => {
  const wells = generateAll96WellIds();
  assert.equal(wells.length, 96);
  assert.equal(wells[0], 'A01');
  assert.equal(wells[95], 'H12');
  assert.equal(new Set(wells).size, 96);
});

test('plateEngine range selection and perimeter detection work accurately', () => {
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

test('plateEngine concentration series calculates dilutions and emits warnings for small series', () => {
  const shortSeries = calculateConcentrationSeries({
    compoundName: 'NT-402',
    startConcentration: 10,
    unit: 'µM',
    dilutionFactor: 2,
    levels: 4,
    replicatesPerLevel: 2,
  });
  assert.equal(shortSeries.levels.length, 4);
  assert.equal(shortSeries.levels[0].concentration, 10);
  assert.equal(shortSeries.levels[3].concentration, 1.25);
  assert.equal(shortSeries.totalPlannedWells, 8);
  assert.ok(shortSeries.warnings.length >= 2);
});

test('manifestParser parses genuine CSV rows and reconciles missing images, masks, and duplicates', () => {
  const csv = [
    'org_id,img_id,Day,Clone,Imaging,org_size_px2,org_size_µm2',
    'ORG1,img_001.jpg,2,wt2D,LabA,71000,184200',
    'ORG1,img_002.tif,5,wt2D,LabB,120000,268400',
    'ORG1,img_001.jpg,8,wt2D,LabA,140000,310000',
  ].join('\n');

  const parsed = parseCsvManifest(csv);
  assert.equal(parsed.errors.length, 0);
  assert.equal(parsed.rows.length, 3);
  assert.equal(parsed.rows[0].org_size_um2, 184200);

  const recon = reconcileManifestWithFiles('manifest.csv', parsed.rows, [
    {
      id: 'f1',
      name: 'img_001.jpg',
      sizeBytes: 120000,
      category: classifyFileCategory('img_001.jpg'),
      status: 'Preview ready',
      importedAt: '2026-11-30',
      measurementEligible: true,
      enhancementHistory: [],
    },
    {
      id: 'f2',
      name: 'img_002.tif',
      sizeBytes: 980000,
      category: classifyFileCategory('img_002.tif'),
      status: 'Unsupported in browser',
      importedAt: '2026-11-30',
      measurementEligible: false,
      enhancementHistory: [],
    },
  ]);

  assert.equal(recon.parsedRowCount, 3);
  assert.equal(recon.matchingImageCount, 3);
  assert.deepEqual(recon.duplicateImageIds, ['img_001.jpg']);
  assert.deepEqual(recon.unsupportedFiles, ['img_002.tif']);
  assert.equal(recon.missingMaskRefs.length, 3);
});

test('evidenceGraph traces upstream and downstream dependencies cleanly', () => {
  const upstream = getUpstreamNodeIds('N-MEAS', SYNTHETIC_EVIDENCE_EDGES);
  assert.equal(upstream.has('N-SEG'), true);
  assert.equal(upstream.has('N-ACQ'), true);
  assert.equal(upstream.has('N-DESIGN'), true);
  assert.equal(upstream.has('N-CONCL'), false);

  const downstream = getDownstreamNodeIds('N-ACQ', SYNTHETIC_EVIDENCE_EDGES);
  assert.equal(downstream.has('N-SEG'), true);
  assert.equal(downstream.has('N-MEAS'), true);
  assert.equal(downstream.has('N-CONCL'), true);
  assert.equal(downstream.has('N-DESIGN'), false);

  const filtered = filterEvidenceNodes(SYNTHETIC_EVIDENCE_NODES, {
    searchQuery: 'DEMO-IMG-004',
    hiddenCategories: new Set(),
  });
  assert.equal(filtered.length, 1);
  assert.equal(filtered[0].id, 'N-ACQ');
});

test('ecarfaEngine returns 6 independent dimensions and uses Not assessed in empty mode', () => {
  const emptyDims = evaluateECarfaDimensions({
    demoMode: false,
    experimentPlan: INITIAL_EXPERIMENT_PLAN,
    conditions: INITIAL_CONDITIONS,
    plateAssignments: {},
    concentrationConfig: INITIAL_CONCENTRATION_CONFIG,
    stagedFiles: [],
    reconciliation: {
      hasManifest: false,
      manifestFilename: null,
      parsedRowCount: 0,
      availableImageCount: 0,
      matchingImageCount: 0,
      missingImageRefs: [],
      missingMaskRefs: [],
      duplicateImageIds: [],
      unsupportedFiles: [],
      rows: [],
    },
    randomisationApplied: false,
  });

  assert.equal(emptyDims.length, 6);
  assert.equal(emptyDims[0].status, 'Not assessed');
  assert.equal(emptyDims[1].status, 'Not assessed');
  assert.equal(emptyDims[2].status, 'Not assessed');
  assert.equal(emptyDims[3].status, 'Not assessed');
  assert.equal(emptyDims[4].status, 'Insufficient evidence');
  assert.equal(emptyDims[5].status, 'Not assessed');

  const assigned = generateRandomisedPlatePreview(
    INITIAL_CONDITIONS,
    'TEST-SEED',
    'exclude-perimeter',
    4
  );
  const counts = countAssignmentsByCondition(assigned, INITIAL_CONDITIONS);
  assert.equal(counts.totalAssigned, 24);
  assert.equal(counts.perimeterAssignedCount, 0);

  const designedDims = evaluateECarfaDimensions({
    demoMode: false,
    experimentPlan: INITIAL_EXPERIMENT_PLAN,
    conditions: INITIAL_CONDITIONS,
    plateAssignments: assigned,
    concentrationConfig: INITIAL_CONCENTRATION_CONFIG,
    stagedFiles: [],
    reconciliation: {
      hasManifest: false,
      manifestFilename: null,
      parsedRowCount: 0,
      availableImageCount: 0,
      matchingImageCount: 0,
      missingImageRefs: [],
      missingMaskRefs: [],
      duplicateImageIds: [],
      unsupportedFiles: [],
      rows: [],
    },
    randomisationApplied: true,
  });
  assert.equal(designedDims[4].status, 'Supported');
});
