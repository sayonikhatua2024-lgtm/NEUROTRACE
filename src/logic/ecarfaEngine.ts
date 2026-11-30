import type {
  ConcentrationSeriesConfig,
  ECarfaDimension,
  ECarfaStatus,
  ExperimentalCondition,
  ExperimentPlan,
  ManifestReconciliation,
  StagedFile,
  WellId,
} from '../types/neurotrace';
import { calculateConcentrationSeries, countAssignmentsByCondition } from './plateEngine';

export interface ECarfaEvaluationInput {
  demoMode: boolean;
  experimentPlan: ExperimentPlan;
  conditions: ExperimentalCondition[];
  plateAssignments: Record<WellId, string>;
  concentrationConfig: ConcentrationSeriesConfig;
  stagedFiles: StagedFile[];
  reconciliation: ManifestReconciliation;
  randomisationApplied: boolean;
}

/**
 * Evaluates all 6 E-CARFA dimensions independently.
 * Never produces a collapsed single percentage or fabricated certainty.
 */
export function evaluateECarfaDimensions(
  input: ECarfaEvaluationInput
): ECarfaDimension[] {
  const {
    demoMode,
    experimentPlan,
    conditions,
    plateAssignments,
    concentrationConfig,
    stagedFiles,
    reconciliation,
    randomisationApplied,
  } = input;

  // --- Dimension 05: Experimental-Design Integrity (always evaluated live from Assay Sentinel state) ---
  const counts = countAssignmentsByCondition(plateAssignments, conditions);
  const designIssues: string[] = [];
  const designSupporting: string[] = [];
  const designMissing: string[] = [];

  const hasUntreated = conditions.some((c) => c.category === 'Untreated control');
  const hasVehicle = conditions.some((c) => c.category === 'Vehicle control');
  const hasPositive = conditions.some((c) => c.category === 'Positive control');
  const hasTreatment = conditions.some((c) => c.category === 'Compound treatment');

  const assignedCondIds = new Set(Object.values(plateAssignments).filter(Boolean));
  const assignedCategories = new Set(
    conditions.filter((c) => assignedCondIds.has(c.id)).map((c) => c.category)
  );

  if (experimentPlan.name.trim() && experimentPlan.objective.trim()) {
    designSupporting.push(`Experiment plan "${experimentPlan.id}" defines research objective and organoid model.`);
  } else {
    designMissing.push('Experiment title or research objective is incomplete.');
  }

  if (!hasUntreated && !hasVehicle) {
    designIssues.push('No untreated or vehicle control condition is defined.');
  } else if (hasVehicle) {
    designSupporting.push('Vehicle control condition is registered in Condition Manager.');
  }

  if (!hasPositive) {
    designMissing.push('No positive reference control condition defined for assay separation checks.');
  } else {
    designSupporting.push('Positive reference control condition is defined.');
  }

  const incompleteConds = conditions.filter(
    (c) =>
      c.category === 'Compound treatment' &&
      (!c.compoundName.trim() || !c.vehicle.trim() || !c.exposureDuration.trim())
  );
  if (incompleteConds.length > 0) {
    designIssues.push(
      `${incompleteConds.length} compound treatment condition(s) have incomplete compound, vehicle, or exposure metadata.`
    );
  }

  if (counts.totalAssigned === 0) {
    designMissing.push('No 96-well plate positions are currently assigned (0 / 96 wells).');
  } else {
    designSupporting.push(`${counts.totalAssigned} / 96 plate wells allocated across ${assignedCondIds.size} condition(s).`);
    if (hasTreatment && !assignedCategories.has('Vehicle control')) {
      designIssues.push('Treatment wells are allocated on plate without assigned vehicle control wells.');
    }
    if (counts.perimeterAssignedCount > 0) {
      designIssues.push(
        `${counts.perimeterAssignedCount} assigned well(s) lie on the plate perimeter (rows A/H or cols 01/12), elevating evaporation and edge-effect confounding risk.`
      );
    }
  }

  if (!randomisationApplied && counts.totalAssigned > 0) {
    designIssues.push('Manual non-randomised plate allocation may confound treatment groups with spatial position.');
  } else if (randomisationApplied) {
    designSupporting.push('Seeded randomisation layout applied to mitigate spatial plate confounding.');
  }

  if (experimentPlan.treatTechAsIndependent) {
    designIssues.push(
      'Replicate hierarchy warning: technical replicates are currently flagged as independent units, which risks pseudoreplication.'
    );
  } else if (experimentPlan.biologicalReplicates >= 3) {
    designSupporting.push(
      `Replicate hierarchy separates ${experimentPlan.biologicalReplicates} biological replicates × ${experimentPlan.technicalReplicatesPerBio} technical measurements.`
    );
  }

  let d05Status: ECarfaStatus = 'Not assessed';
  if (counts.totalAssigned === 0 && !demoMode) {
    d05Status = 'Insufficient evidence';
  } else if (designIssues.length > 0) {
    d05Status = counts.totalAssigned === 0 ? 'Insufficient evidence' : 'Caution';
  } else if (designMissing.length > 0) {
    d05Status = 'Insufficient evidence';
  } else {
    d05Status = 'Supported';
  }

  // --- Dimension 06: Statistical Sufficiency (live from design + data state) ---
  const series = calculateConcentrationSeries(concentrationConfig);
  const statIssues: string[] = [];
  const statSupporting: string[] = [];
  const statMissing: string[] = [];

  if (experimentPlan.treatTechAsIndependent) {
    statIssues.push('Pseudoreplication risk: technical replicates must not be pooled as independent biological samples.');
  }

  if (experimentPlan.biologicalReplicates < 3) {
    statIssues.push(
      `Planned biological replicate count (n = ${experimentPlan.biologicalReplicates}) is below n = 3 independent organoid lineages per arm.`
    );
  } else {
    statSupporting.push(`Planned biological replicate hierarchy targets n = ${experimentPlan.biologicalReplicates} independent units.`);
  }

  if (series.warnings.length > 0) {
    statIssues.push(...series.warnings);
  } else {
    statSupporting.push(
      `Planned concentration ladder spans ${series.levels.length} serial dilutions (${series.totalPlannedWells} planned wells).`
    );
  }

  if (!demoMode) {
    statMissing.push('No empirical treatment response observations or control distributions have been imported.');
    statMissing.push('IC50 / EC50 and Z\'-factor calculations remain locked until observed response data exist.');
  } else {
    statMissing.push(
      'Current curves are synthetic demonstration series only; real pharmacological screening response distributions are absent.'
    );
    statIssues.push(
      'Schröter et al. (2024) public reference corpus lacks matched drug dose-response arms and vehicle controls.'
    );
  }

  const d06Status: ECarfaStatus =
    !demoMode && counts.totalAssigned === 0
      ? 'Not assessed'
      : 'Insufficient evidence';

  // --- Dimensions 01-04 depend strictly on Demo Mode vs Local Staged/Parsed Files ---
  const hasLocalImages = stagedFiles.some(
    (f) =>
      f.category === 'jpeg-image' ||
      f.category === 'png-image' ||
      f.category === 'tiff-image'
  );
  const hasLocalManifest = reconciliation.hasManifest && reconciliation.parsedRowCount > 0;
  const hasUnsupported = reconciliation.unsupportedFiles.length > 0;

  // D01: Acquisition Reliability
  let d01: ECarfaDimension;
  if (demoMode && !hasLocalImages) {
    d01 = {
      id: 'D01',
      number: '01',
      name: 'Acquisition Reliability',
      shortName: 'Acquisition',
      status: 'Caution',
      summary:
        'Synthetic demo observations include cross-laboratory resolution differences and one flagged illumination/focus drift event on Day 19.',
      supportingEvidence: [
        'Demo lineage observations document nominal resolution (1024×768 JPEG vs 1388×1040 TIFF) and pixel-scale provenance.',
        'Original unenhanced observation buffers remain separated from visual contrast previews.',
      ],
      identifiedIssues: [
        'DEMO-IMG-004 (Day 19, Lab B) exhibits elevated background illumination gradient and mild defocus.',
        'Cross-laboratory acquisition shifts between Lab A and Lab B require normalisation checks.',
      ],
      missingEvidence: [
        'No locally acquired brightfield images have been processed through real optical QC metrics.',
      ],
      dependencies: ['Microscopy file inventory', 'Pixel-scale calibration metadata'],
      suggestedAction: 'Inspect acquisition QC findings and file provenance in Trust Gate.',
      targetScreen: 'trust-gate',
    };
  } else if (hasLocalImages || hasLocalManifest) {
    d01 = {
      id: 'D01',
      number: '01',
      name: 'Acquisition Reliability',
      shortName: 'Acquisition',
      status: hasUnsupported || reconciliation.missingImageRefs.length > 0 ? 'Caution' : 'Not assessed',
      summary:
        'Local files are staged in the browser; automated optical blur, illumination, and saturation metrics have not been computed.',
      supportingEvidence: [
        `${stagedFiles.length} local file(s) staged with preserved filenames and byte sizes.`,
      ],
      identifiedIssues: [
        ...(hasUnsupported
          ? [`${reconciliation.unsupportedFiles.length} TIFF/NumPy file(s) cannot be decoded natively in this browser prototype.`]
          : []),
        ...(reconciliation.missingImageRefs.length > 0
          ? [`${reconciliation.missingImageRefs.length} manifest image reference(s) do not match staged local files.`]
          : []),
      ],
      missingEvidence: [
        'Optical focus, illumination uniformity, and calibrated µm/px verification require downstream image-QC execution.',
      ],
      dependencies: ['Staged microscopy files', 'CSV manifest reconciliation'],
      suggestedAction: 'Review staged file reconciliation in Trust Gate.',
      targetScreen: 'trust-gate',
    };
  } else {
    d01 = {
      id: 'D01',
      number: '01',
      name: 'Acquisition Reliability',
      shortName: 'Acquisition',
      status: 'Not assessed',
      summary: 'No local microscopy files or manifest rows are imported.',
      supportingEvidence: [],
      identifiedIssues: [],
      missingEvidence: [
        'Import brightfield images and acquisition metadata in Trust Gate to initiate reliability checks.',
      ],
      dependencies: ['Microscopy ingestion', 'Acquisition metadata'],
      suggestedAction: 'Stage a CSV manifest or brightfield images in Trust Gate.',
      targetScreen: 'trust-gate',
    };
  }

  // D02: Segmentation Reliability
  let d02: ECarfaDimension;
  if (demoMode) {
    d02 = {
      id: 'D02',
      number: '02',
      name: 'Segmentation Reliability',
      shortName: 'Segmentation',
      status: 'Caution',
      summary:
        'Illustrative outer organoid boundary and dark-core candidate overlays show potential boundary leakage on low-contrast Day 19 demo imagery.',
      supportingEvidence: [
        'Outer organoid boundary and internal dark-core candidate are explicitly separated as distinct regions.',
      ],
      identifiedIssues: [
        'Low edge contrast on DEMO-IMG-004 risks boundary underestimation near the lower-right perimeter.',
        'Dark-core candidate contour is sensitive to optical threshold adjustments and is not ground-truth necrosis.',
      ],
      missingEvidence: [
        'No validated segmentation model output or manually curated internal dark-core ground-truth mask is present.',
      ],
      dependencies: ['Dimension 01: Acquisition Reliability', 'Reference binary masks'],
      suggestedAction: 'Inspect boundary and dark-core candidate overlays in Dual-Zone Vision.',
      targetScreen: 'dual-zone-vision',
    };
  } else {
    d02 = {
      id: 'D02',
      number: '02',
      name: 'Segmentation Reliability',
      shortName: 'Segmentation',
      status: 'Not assessed',
      summary: 'Segmentation reliability cannot be assessed without imported images and verified masks.',
      supportingEvidence: [],
      identifiedIssues: [],
      missingEvidence: [
        'Outer organoid binary masks (.npy or mask inventory) and matching brightfield observations.',
      ],
      dependencies: ['Dimension 01: Acquisition Reliability'],
      suggestedAction: 'Inspect Dual-Zone Vision or stage masks in Trust Gate.',
      targetScreen: 'dual-zone-vision',
    };
  }

  // D03: Identity & Tracking Continuity
  let d03: ECarfaDimension;
  if (demoMode) {
    d03 = {
      id: 'D03',
      number: '03',
      name: 'Identity & Tracking Continuity',
      shortName: 'Identity & Tracking',
      status: 'Caution',
      summary:
        'Synthetic lineages preserve realistic missing imaging-day gaps; DEMO-ORG-002 contains an unverified Lab A → Lab B handoff between Day 12 and Day 19.',
      supportingEvidence: [
        'Distinct org_id (lineage) and img_id (observation) identifiers are tracked without fabricating missing days.',
      ],
      identifiedIssues: [
        'DEMO-ORG-002 is missing Day 16 and switches acquisition laboratory between Day 12 and Day 19.',
        'DEMO-ORG-003 has a flagged duplicate-day acquisition candidate requiring identity reconciliation.',
      ],
      missingEvidence: [
        'Cross-laboratory plate transfer log confirming physical organoid identity across Lab A and Lab B.',
      ],
      dependencies: ['CSV manifest org_id / img_id linkage'],
      suggestedAction: 'Audit longitudinal lineage continuity in Organoid Passport.',
      targetScreen: 'organoid-passport',
    };
  } else if (hasLocalManifest) {
    d03 = {
      id: 'D03',
      number: '03',
      name: 'Identity & Tracking Continuity',
      shortName: 'Identity & Tracking',
      status: reconciliation.duplicateImageIds.length > 0 ? 'Caution' : 'Insufficient evidence',
      summary: `Parsed ${reconciliation.parsedRowCount} manifest row(s); cross-day identity verification requires matched observations.`,
      supportingEvidence: [`CSV manifest "${reconciliation.manifestFilename}" parsed locally.`],
      identifiedIssues:
        reconciliation.duplicateImageIds.length > 0
          ? [`Duplicate img_id values detected: ${reconciliation.duplicateImageIds.slice(0, 3).join(', ')}.`]
          : [],
      missingEvidence: ['Complete matched image series across imaging days.'],
      dependencies: ['CSV manifest org_id / img_id linkage'],
      suggestedAction: 'Inspect manifest reconciliation in Trust Gate.',
      targetScreen: 'trust-gate',
    };
  } else {
    d03 = {
      id: 'D03',
      number: '03',
      name: 'Identity & Tracking Continuity',
      shortName: 'Identity & Tracking',
      status: 'Not assessed',
      summary: 'No manifest rows or organoid lineages are currently loaded.',
      supportingEvidence: [],
      identifiedIssues: [],
      missingEvidence: ['CSV manifest containing org_id, img_id, Day, and Imaging columns.'],
      dependencies: ['CSV manifest ingestion'],
      suggestedAction: 'Import a CSV manifest in Trust Gate.',
      targetScreen: 'organoid-passport',
    };
  }

  // D04: Measurement Validity
  let d04: ECarfaDimension;
  if (demoMode) {
    d04 = {
      id: 'D04',
      number: '04',
      name: 'Measurement Validity',
      shortName: 'Measurement',
      status: 'Caution',
      summary:
        'Synthetic demo metrics separate source-reported area from illustrative mask-derived area, but one Lab B observation lacks verified µm/px calibration.',
      supportingEvidence: [
        'Source-reported area (µm²) and illustrative mask-derived area (µm²) are displayed as separate fields.',
        'Display brightness/contrast sliders do not mutate underlying morphological readouts.',
      ],
      identifiedIssues: [
        'DEMO-IMG-004 lacks a verified pixel-to-micrometre calibration factor; area conversion uses an unverified nominal scale.',
        'Projected 2D area shrinkage alone cannot distinguish cytotoxicity from optical plane shift.',
      ],
      missingEvidence: [
        'Calibrated stage micrometre reference for Lab B TIFF acquisitions.',
      ],
      dependencies: [
        'Dimension 01: Acquisition Reliability',
        'Dimension 02: Segmentation Reliability',
      ],
      suggestedAction: 'Review metric provenance and calibration flags in Phenotype.',
      targetScreen: 'phenotype',
    };
  } else {
    d04 = {
      id: 'D04',
      number: '04',
      name: 'Measurement Validity',
      shortName: 'Measurement',
      status: 'Not assessed',
      summary: 'No calibrated measurements have been generated from local research data.',
      supportingEvidence: [],
      identifiedIssues: [],
      missingEvidence: [
        'Verified outer organoid masks and calibrated pixel-to-micrometre conversion metadata.',
      ],
      dependencies: [
        'Dimension 01: Acquisition Reliability',
        'Dimension 02: Segmentation Reliability',
      ],
      suggestedAction: 'Import manifest and masks to enable morphological measurement checks.',
      targetScreen: 'phenotype',
    };
  }

  return [
    d01,
    d02,
    d03,
    d04,
    {
      id: 'D05',
      number: '05',
      name: 'Experimental-Design Integrity',
      shortName: 'Design Integrity',
      status: d05Status,
      summary:
        d05Status === 'Supported'
          ? 'Planned plate allocation, control groups, and replicate hierarchy satisfy baseline prospective checks.'
          : counts.totalAssigned === 0
            ? 'Assay plan is defined, but 0 / 96 plate wells are assigned. Complete plate allocation to evaluate confounding risks.'
            : `${designIssues.length} prospective design issue(s) detected in current plate or condition structure.`,
      supportingEvidence: designSupporting,
      identifiedIssues: designIssues,
      missingEvidence: designMissing,
      dependencies: ['Condition metadata', '96-well plate allocation', 'Replicate hierarchy'],
      suggestedAction: 'Configure conditions, plate wells, and randomisation in Assay Sentinel.',
      targetScreen: 'assay-sentinel',
    },
    {
      id: 'D06',
      number: '06',
      name: 'Statistical Sufficiency',
      shortName: 'Statistical Sufficiency',
      status: d06Status,
      summary:
        'Pharmacological potency and Z\'-factor estimates remain gated because controlled empirical dose-response distributions are not yet present.',
      supportingEvidence: statSupporting,
      identifiedIssues: statIssues,
      missingEvidence: statMissing,
      dependencies: [
        'Dimension 04: Measurement Validity',
        'Dimension 05: Experimental-Design Integrity',
      ],
      suggestedAction: 'Inspect statistical gating and missing evidence in Response Attribution.',
      targetScreen: 'response-attribution',
    },
  ];
}
