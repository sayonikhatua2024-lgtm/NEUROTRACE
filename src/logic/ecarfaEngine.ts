import type {
  ConcentrationSeriesConfig,
  ECarfaDimension,
  ECarfaStatus,
  ExperimentalCondition,
  ExperimentPlan,
  ManifestReconciliation,
  OrganoidLineage,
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
  randomisationInvalidatedReason?: string | null;
  localLineages?: OrganoidLineage[];
}

/**
 * Evaluates all 6 E-CARFA dimensions independently.
 * Never produces a collapsed single percentage or fabricated certainty.
 * Uses protocol-configured `experimentPlan.minBiologicalReplicates` rather than
 * treating n = 3 as a universal rule.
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
    randomisationInvalidatedReason = null,
    localLineages = [],
  } = input;

  const minBio = Math.max(1, Math.floor(experimentPlan.minBiologicalReplicates || 3));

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
    designSupporting.push(
      `Experiment plan "${experimentPlan.id}" defines research objective and organoid model (${experimentPlan.organoidModel || 'unspecified model'}).`
    );
  } else {
    designMissing.push('Experiment title or research objective is incomplete.');
  }

  if (conditions.length === 0) {
    designMissing.push(
      'No experimental conditions have been registered in this workspace yet.'
    );
  } else if (!hasUntreated && !hasVehicle) {
    designIssues.push('No untreated or vehicle control condition is defined.');
  } else if (hasVehicle) {
    designSupporting.push('Vehicle control condition is registered in Condition Manager.');
  } else if (hasUntreated) {
    designSupporting.push('Untreated control condition is registered in Condition Manager.');
  }

  if (conditions.length > 0 && !hasPositive) {
    designMissing.push(
      'No positive reference control condition defined for assay separation checks.'
    );
  } else if (hasPositive) {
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
    designSupporting.push(
      `${counts.totalAssigned} / 96 plate wells allocated across ${assignedCondIds.size} condition(s).`
    );
    if (hasTreatment && !assignedCategories.has('Vehicle control')) {
      designIssues.push(
        'Treatment wells are allocated on plate without assigned vehicle control wells.'
      );
    }
    if (counts.perimeterAssignedCount > 0) {
      designIssues.push(
        `${counts.perimeterAssignedCount} assigned well(s) lie on the plate perimeter (rows A/H or cols 01/12), elevating evaporation and edge-effect confounding risk.`
      );
    }
  }

  if (!randomisationApplied && counts.totalAssigned > 0) {
    if (randomisationInvalidatedReason) {
      designIssues.push(
        `Seeded randomisation was invalidated (${randomisationInvalidatedReason}); re-apply seeded randomisation before execution to avoid spatial confounding.`
      );
    } else {
      designIssues.push(
        'Manual non-randomised plate allocation may confound treatment groups with spatial position.'
      );
    }
  } else if (randomisationApplied) {
    designSupporting.push(
      'Seeded randomisation layout is currently active to mitigate spatial plate confounding.'
    );
  }

  if (experimentPlan.treatTechAsIndependent) {
    designIssues.push(
      'Replicate hierarchy warning: technical replicates are currently flagged as independent units, which risks pseudoreplication.'
    );
  } else if (experimentPlan.biologicalReplicates >= minBio) {
    designSupporting.push(
      `Replicate hierarchy separates ${experimentPlan.biologicalReplicates} biological replicates (meets protocol minimum n ≥ ${minBio}) × ${experimentPlan.technicalReplicatesPerBio} technical measurements.`
    );
  } else {
    designIssues.push(
      `Planned biological replicates (n = ${experimentPlan.biologicalReplicates}) are below the configured protocol minimum (n ≥ ${minBio}).`
    );
  }

  let d05Status: ECarfaStatus = 'Not assessed';
  if (counts.totalAssigned === 0 && conditions.length === 0 && !demoMode) {
    d05Status = 'Not assessed';
  } else if (counts.totalAssigned === 0) {
    d05Status = 'Insufficient evidence';
  } else if (designIssues.length > 0) {
    d05Status = 'Caution';
  } else if (designMissing.length > 0) {
    d05Status = 'Insufficient evidence';
  } else {
    d05Status = 'Supported';
  }

  // --- Dimension 06: Statistical Sufficiency (live from design + data state) ---
  const series = calculateConcentrationSeries(concentrationConfig, minBio);
  const statIssues: string[] = [];
  const statSupporting: string[] = [];
  const statMissing: string[] = [];

  if (experimentPlan.treatTechAsIndependent) {
    statIssues.push(
      'Pseudoreplication risk: technical replicates must not be pooled as independent biological samples.'
    );
  }

  if (experimentPlan.biologicalReplicates < minBio) {
    statIssues.push(
      `Planned biological replicate count (n = ${experimentPlan.biologicalReplicates}) is below the configured protocol minimum (n ≥ ${minBio} independent biological units per arm).`
    );
  } else {
    statSupporting.push(
      `Planned biological replicate hierarchy targets n = ${experimentPlan.biologicalReplicates} independent units (protocol minimum: n ≥ ${minBio}).`
    );
  }

  if (concentrationConfig.compoundName.trim()) {
    if (series.warnings.length > 0) {
      statIssues.push(...series.warnings);
    } else {
      statSupporting.push(
        `Planned concentration ladder for ${concentrationConfig.compoundName} spans ${series.levels.length} serial dilutions (${series.totalPlannedWells} planned wells).`
      );
    }
  } else {
    statMissing.push('No compound concentration series has been configured in Assay Sentinel.');
  }

  if (!demoMode) {
    statMissing.push(
      'No empirical treatment-response observations with matched vehicle/positive control distributions have been imported.'
    );
    statMissing.push(
      "IC50 / EC50 and Z'-factor calculations remain locked until controlled empirical response observations exist."
    );
  } else {
    statMissing.push(
      'Current curves are synthetic demonstration series only; real pharmacological screening response distributions are absent.'
    );
    statIssues.push(
      'Schröter et al. (2024) public reference corpus lacks matched drug dose-response arms and vehicle controls.'
    );
  }

  const d06Status: ECarfaStatus =
    !demoMode && counts.totalAssigned === 0 && localLineages.length === 0
      ? 'Not assessed'
      : 'Insufficient evidence';

  // --- Dimensions 01-04 depend strictly on Demo Mode vs Local Staged/Hydrated Data ---
  const localObservations = localLineages.flatMap((l) => l.observations);
  const stagedImageFiles = stagedFiles.filter(
    (f) =>
      f.category === 'jpeg-image' ||
      f.category === 'png-image' ||
      f.category === 'tiff-image'
  );
  const stagedPreviewFiles = stagedFiles.filter(
    (f) =>
      (f.category === 'jpeg-image' || f.category === 'png-image') && Boolean(f.previewUrl)
  );
  const stagedMaskFiles = stagedFiles.filter((f) => f.category === 'numpy-mask');
  const hasLocalImages = stagedImageFiles.length > 0;
  const hasLocalManifest =
    reconciliation.hasManifest &&
    !reconciliation.fatalHeaderError &&
    reconciliation.parsedRowCount > 0;
  const hasUnsupported = reconciliation.unsupportedFiles.length > 0;

  // D01: Acquisition Reliability
  let d01: ECarfaDimension;
  if (demoMode) {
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
  } else if (hasLocalImages || hasLocalManifest || reconciliation.fatalHeaderError) {
    const d01Supporting: string[] = [];
    const d01Issues: string[] = [];
    const d01Missing: string[] = [];

    if (stagedFiles.length > 0) {
      d01Supporting.push(
        `${stagedFiles.length} local file(s) staged with preserved filenames and byte sizes (${stagedPreviewFiles.length} browser-previewable JPEG/PNG).`
      );
    }
    if (hasLocalManifest) {
      d01Supporting.push(
        `Manifest "${reconciliation.manifestFilename}" reconciled ${reconciliation.matchingImageCount} / ${reconciliation.parsedRowCount} row(s) to staged image files.`
      );
    }
    if (reconciliation.fatalHeaderError) {
      d01Issues.push(
        ...reconciliation.parseErrors
      );
    }
    if (hasUnsupported) {
      d01Issues.push(
        `${reconciliation.unsupportedFiles.length} TIFF/NumPy file(s) cannot be decoded natively in this browser runtime.`
      );
    }
    if (reconciliation.missingImageRefs.length > 0) {
      d01Issues.push(
        `${reconciliation.missingImageRefs.length} manifest image reference(s) do not match any staged local image file.`
      );
    }
    const distinctLabs = Array.from(
      new Set(
        localObservations
          .map((o) => o.lab)
          .filter((l) => l && l !== 'Unspecified acquisition source')
      )
    );
    if (distinctLabs.length > 1) {
      d01Issues.push(
        `Multiple acquisition sources detected across manifest rows (${distinctLabs.join(', ')}); cross-laboratory optical consistency is unverified.`
      );
    }

    d01Missing.push(
      'Automated optical focus, illumination uniformity, and verified µm/px calibration checks have not been executed on local imagery.'
    );

    d01 = {
      id: 'D01',
      number: '01',
      name: 'Acquisition Reliability',
      shortName: 'Acquisition',
      status: d01Issues.length > 0 ? 'Caution' : 'Insufficient evidence',
      summary:
        reconciliation.fatalHeaderError
          ? 'Local CSV manifest failed required header validation; acquisition reconciliation is blocked.'
          : `${stagedImageFiles.length} local image file(s) and ${reconciliation.parsedRowCount} manifest row(s) staged; optical QC metrics remain uncomputed.`,
      supportingEvidence: d01Supporting,
      identifiedIssues: d01Issues,
      missingEvidence: d01Missing,
      dependencies: ['Staged microscopy files', 'CSV manifest reconciliation'],
      suggestedAction: 'Review staged file reconciliation and preview availability in Trust Gate.',
      targetScreen: 'trust-gate',
    };
  } else {
    d01 = {
      id: 'D01',
      number: '01',
      name: 'Acquisition Reliability',
      shortName: 'Acquisition',
      status: 'Not assessed',
      summary: 'No local microscopy files or manifest rows are imported in this workspace.',
      supportingEvidence: [],
      identifiedIssues: [],
      missingEvidence: [
        'Import brightfield images and a Schröter-format CSV manifest in Trust Gate to initiate reliability checks.',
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
  } else if (hasLocalImages || hasLocalManifest || stagedMaskFiles.length > 0) {
    const d02Supporting: string[] = [];
    const d02Issues: string[] = [];
    const d02Missing: string[] = [];

    if (stagedPreviewFiles.length > 0) {
      d02Supporting.push(
        `${stagedPreviewFiles.length} local JPEG/PNG image(s) rendered directly in Dual-Zone Vision with synthetic contours disabled.`
      );
    }
    if (stagedMaskFiles.length > 0) {
      d02Issues.push(
        `${stagedMaskFiles.length} NumPy mask file(s) staged as inventory only; browser NumPy mask decoding is unsupported.`
      );
    }
    if (reconciliation.missingMaskRefs.length > 0) {
      d02Issues.push(
        `${reconciliation.missingMaskRefs.length} / ${reconciliation.parsedRowCount} manifest observation(s) have no matched mask file.`
      );
    }
    d02Missing.push(
      'Decoded outer organoid binary masks and validated segmentation model outputs (browser does not run automated segmentation or fabricate contours).'
    );

    d02 = {
      id: 'D02',
      number: '02',
      name: 'Segmentation Reliability',
      shortName: 'Segmentation',
      status: d02Issues.length > 0 ? 'Insufficient evidence' : 'Not assessed',
      summary:
        stagedPreviewFiles.length > 0
          ? 'Local image previews are available, but no decoded segmentation masks or validated model contours exist.'
          : 'Segmentation reliability cannot be assessed without decoded images and verified masks.',
      supportingEvidence: d02Supporting,
      identifiedIssues: d02Issues,
      missingEvidence: d02Missing,
      dependencies: ['Dimension 01: Acquisition Reliability', 'Decoded binary masks'],
      suggestedAction: 'Inspect real local previews and mask eligibility status in Dual-Zone Vision.',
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
        'Outer organoid binary masks (.npy or decoded mask layer) and matching brightfield observations.',
      ],
      dependencies: ['Dimension 01: Acquisition Reliability'],
      suggestedAction: 'Stage brightfield images and mask files in Trust Gate.',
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
    const lineagesWithGaps = localLineages.filter((l) => l.missingDays.length > 0);
    const lineagesWithDuplicates = localLineages.filter((l) => l.duplicateWarnings.length > 0);
    const lineagesWithCrossLab = localLineages.filter((l) => l.uncertainLinks.length > 0);
    const missingDayFieldRows = localObservations.filter((o) => o.day === null);

    const d03Supporting = [
      `CSV manifest "${reconciliation.manifestFilename}" hydrated ${localLineages.length} organoid lineage(s) across ${reconciliation.parsedRowCount} observation row(s) grouped by org_id.`,
    ];
    const d03Issues: string[] = [];
    if (reconciliation.duplicateImageIds.length > 0) {
      d03Issues.push(
        `Duplicate img_id values detected: ${reconciliation.duplicateImageIds.slice(0, 4).join(', ')}.`
      );
    }
    if (lineagesWithDuplicates.length > 0) {
      d03Issues.push(
        `${lineagesWithDuplicates.length} lineage(s) contain duplicate same-day rows requiring identity reconciliation.`
      );
    }
    if (lineagesWithCrossLab.length > 0) {
      d03Issues.push(
        `${lineagesWithCrossLab.length} lineage(s) transition across different Imaging/lab sources without verified handoff logs.`
      );
    }
    if (missingDayFieldRows.length > 0) {
      d03Issues.push(
        `${missingDayFieldRows.length} observation row(s) omit imaging Day metadata (preserved as unspecified, never interpolated).`
      );
    }

    const d03Missing: string[] = [];
    if (lineagesWithGaps.length > 0) {
      d03Missing.push(
        `${lineagesWithGaps.length} / ${localLineages.length} lineage(s) have missing schedule days relative to the 7-day reference series.`
      );
    }
    if (reconciliation.missingImageRefs.length > 0) {
      d03Missing.push(
        `${reconciliation.missingImageRefs.length} manifest img_id reference(s) lack matched local image files for visual continuity review.`
      );
    }

    const d03Status: ECarfaStatus =
      d03Issues.length > 0
        ? 'Caution'
        : d03Missing.length > 0
          ? 'Insufficient evidence'
          : 'Supported';

    d03 = {
      id: 'D03',
      number: '03',
      name: 'Identity & Tracking Continuity',
      shortName: 'Identity & Tracking',
      status: d03Status,
      summary: `Hydrated ${localLineages.length} lineage(s) from ${reconciliation.parsedRowCount} valid CSV row(s) grouped by org_id.`,
      supportingEvidence: d03Supporting,
      identifiedIssues: d03Issues,
      missingEvidence: d03Missing,
      dependencies: ['CSV manifest org_id / img_id linkage'],
      suggestedAction: 'Audit hydrated longitudinal lineages and preserved gaps in Organoid Passport.',
      targetScreen: 'organoid-passport',
    };
  } else {
    d03 = {
      id: 'D03',
      number: '03',
      name: 'Identity & Tracking Continuity',
      shortName: 'Identity & Tracking',
      status: 'Not assessed',
      summary: 'No valid manifest rows or organoid lineages are currently loaded.',
      supportingEvidence: [],
      identifiedIssues: reconciliation.fatalHeaderError ? [...reconciliation.parseErrors] : [],
      missingEvidence: ['Valid Schröter-format CSV manifest containing org_id and img_id columns.'],
      dependencies: ['CSV manifest ingestion'],
      suggestedAction: 'Import a valid CSV manifest in Trust Gate.',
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
  } else if (hasLocalManifest || hasLocalImages) {
    const withUm2 = localObservations.filter((o) => o.sourceReportedAreaUm2 !== null);
    const withPx2Only = localObservations.filter(
      (o) => o.sourceReportedAreaUm2 === null && (o.sourceReportedAreaPx2 ?? null) !== null
    );
    const eligibleCount = localObservations.filter((o) => o.measurementEligible).length;

    const d04Supporting: string[] = [];
    const d04Issues: string[] = [];
    const d04Missing: string[] = [];

    if (withUm2.length > 0) {
      d04Supporting.push(
        `${withUm2.length} / ${localObservations.length} hydrated observation(s) carry source-reported org_size_µm2 values preserved directly from the CSV manifest.`
      );
    }
    if (withPx2Only.length > 0) {
      d04Supporting.push(
        `${withPx2Only.length} observation(s) report pixel-space org_size_px2 (displayed strictly in px² without uncalibrated µm² conversion).`
      );
      d04Issues.push(
        `${withPx2Only.length} observation(s) lack physical µm² values; calibrated pixel-scale (µm/px) metadata is required before physical-unit comparison.`
      );
    }
    if (eligibleCount === 0) {
      d04Issues.push(
        '0 local images are eligible for independent mask-derived physical measurement (previewed JPEG/PNG files require matched decoded masks and verified µm/px calibration).'
      );
    }
    d04Missing.push(
      'Verified stage micrometre (µm/px) calibration records and decoded binary segmentation masks for independent mask-derived morphometry.'
    );

    d04 = {
      id: 'D04',
      number: '04',
      name: 'Measurement Validity',
      shortName: 'Measurement',
      status: hasLocalManifest ? 'Caution' : 'Insufficient evidence',
      summary: hasLocalManifest
        ? `${withUm2.length} source-reported µm² and ${withPx2Only.length} px²-only manifest record(s) loaded; independent mask-derived morphometry remains locked.`
        : 'Staged local images are preview-only and not measurement eligible without matched masks and verified calibration.',
      supportingEvidence: d04Supporting,
      identifiedIssues: d04Issues,
      missingEvidence: d04Missing,
      dependencies: [
        'Dimension 01: Acquisition Reliability',
        'Dimension 02: Segmentation Reliability',
      ],
      suggestedAction: 'Inspect source-reported µm² / px² trajectories and calibration status in Phenotype.',
      targetScreen: 'phenotype',
    };
  } else {
    d04 = {
      id: 'D04',
      number: '04',
      name: 'Measurement Validity',
      shortName: 'Measurement',
      status: 'Not assessed',
      summary: 'No measurements or manifest records have been imported in this workspace.',
      supportingEvidence: [],
      identifiedIssues: [],
      missingEvidence: [
        'CSV manifest area columns (org_size_px2 / org_size_µm2), verified outer organoid masks, and calibrated µm/px metadata.',
      ],
      dependencies: [
        'Dimension 01: Acquisition Reliability',
        'Dimension 02: Segmentation Reliability',
      ],
      suggestedAction: 'Import a CSV manifest and supporting files in Trust Gate.',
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
        d05Status === 'Not assessed'
          ? 'Local workspace has no experimental conditions or plate wells configured yet.'
          : d05Status === 'Supported'
            ? 'Planned plate allocation, control groups, and replicate hierarchy satisfy configured prospective checks.'
            : counts.totalAssigned === 0
              ? 'Assay plan is defined, but 0 / 96 plate wells are assigned. Complete plate allocation to evaluate confounding risks.'
              : `${designIssues.length} prospective design issue(s) detected in current plate or condition structure.`,
      supportingEvidence: designSupporting,
      identifiedIssues: designIssues,
      missingEvidence: designMissing,
      dependencies: ['Condition metadata', '96-well plate allocation', 'Replicate hierarchy'],
      suggestedAction: 'Configure conditions, protocol replicate minimums, plate wells, and randomisation in Assay Sentinel.',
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
