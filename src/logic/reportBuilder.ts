import { PUBLISHED_DATASET_CONTEXT } from '../data/publishedDataset';
import { ALL_REPORT_SECTIONS, SYNTHETIC_FAILURE_CASE } from '../data/syntheticDemoData';
import type {
  ConcentrationSeriesConfig,
  ECarfaDimension,
  ExperimentalCondition,
  ExperimentPlan,
  FailureAutopsyCase,
  ManifestReconciliation,
  OrganoidLineage,
  ReportSectionId,
  StagedFile,
  WellId,
} from '../types/neurotrace';
import { countAssignmentsByCondition } from './plateEngine';

export interface ReportBuilderInput {
  demoMode: boolean;
  experimentPlan: ExperimentPlan;
  conditions: ExperimentalCondition[];
  plateAssignments: Record<WellId, string>;
  randomisationApplied: boolean;
  randomisationInvalidatedReason: string | null;
  concentrationConfig: ConcentrationSeriesConfig;
  stagedFiles: StagedFile[];
  reconciliation: ManifestReconciliation;
  activeLineages: OrganoidLineage[];
  ecarfaDimensions: ECarfaDimension[];
  selectedSections: ReportSectionId[];
  localFailureAudit: FailureAutopsyCase | null;
  generatedAtIso?: string;
}

export interface ReportSectionBlock {
  id: ReportSectionId;
  orderNumber: string;
  title: string;
  lead: string;
  bullets: string[];
  table?: {
    headers: string[];
    rows: string[][];
  };
  callout?: {
    tone: 'neutral' | 'caution';
    text: string;
  };
}

export interface AuditableReportModel {
  title: string;
  subtitle: string;
  reportId: string;
  generatedDate: string;
  isSyntheticMode: boolean;
  watermark: string;
  workspaceLabel: string;
  experimentId: string;
  readinessGaps: string[];
  selectedSectionIds: ReportSectionId[];
  sections: ReportSectionBlock[];
}

function formatAreaSummary(obs: {
  sourceReportedAreaUm2: number | null;
  sourceReportedAreaPx2?: number | null;
}): string {
  if (obs.sourceReportedAreaUm2 !== null) {
    return `${obs.sourceReportedAreaUm2.toLocaleString()} µm²`;
  }
  if (obs.sourceReportedAreaPx2 !== undefined && obs.sourceReportedAreaPx2 !== null) {
    return `${obs.sourceReportedAreaPx2.toLocaleString()} px² (uncalibrated)`;
  }
  return 'Not reported';
}

/**
 * Single shared report model powering the live preview, browser print output,
 * and downloaded Markdown (.md) report. Strictly respects `selectedSections`,
 * preserves exact provenance, units (µm² vs px²), limitations, and synthetic watermarks.
 */
export function buildAuditableReportModel(
  input: ReportBuilderInput
): AuditableReportModel {
  const {
    demoMode,
    experimentPlan,
    conditions,
    plateAssignments,
    randomisationApplied,
    randomisationInvalidatedReason,
    concentrationConfig,
    stagedFiles,
    reconciliation,
    activeLineages,
    ecarfaDimensions,
    selectedSections,
    localFailureAudit,
  } = input;

  const generatedDate = (input.generatedAtIso ?? new Date().toISOString()).slice(0, 10);
  const plateCounts = countAssignmentsByCondition(plateAssignments, conditions);
  const allObs = activeLineages.flatMap((l) => l.observations);
  const selectedSet = new Set<ReportSectionId>(selectedSections);
  const minBio = Math.max(1, Math.floor(experimentPlan.minBiologicalReplicates || 3));

  const um2ObsCount = allObs.filter((o) => o.sourceReportedAreaUm2 !== null).length;
  const px2OnlyObsCount = allObs.filter(
    (o) => o.sourceReportedAreaUm2 === null && (o.sourceReportedAreaPx2 ?? null) !== null
  ).length;
  const previewImagesCount = stagedFiles.filter(
    (f) => (f.category === 'jpeg-image' || f.category === 'png-image') && Boolean(f.previewUrl)
  ).length;

  const readinessGaps: string[] = [];
  if (demoMode) {
    readinessGaps.push(
      'Synthetic demonstration mode is active — specimen values, DEMO-CASE-01, and illustrative dose curves are non-empirical.'
    );
  } else {
    if (stagedFiles.length === 0) {
      readinessGaps.push('No local files are currently staged in Trust Gate.');
    }
    if (reconciliation.fatalHeaderError) {
      readinessGaps.push('Latest CSV manifest failed required `org_id`/`img_id` header validation.');
    }
    if (reconciliation.unsupportedFiles.length > 0) {
      readinessGaps.push(
        `${reconciliation.unsupportedFiles.length} staged TIFF/NumPy file(s) are unsupported in this browser runtime.`
      );
    }
    if (px2OnlyObsCount > 0) {
      readinessGaps.push(
        `${px2OnlyObsCount} imported observation(s) have pixel-space px² only (no verified µm/px calibration for µm² conversion).`
      );
    }
  }
  if (plateCounts.totalAssigned === 0) {
    readinessGaps.push('0 / 96 plate wells are assigned in Assay Sentinel.');
  }
  if (plateCounts.perimeterAssignedCount > 0) {
    readinessGaps.push(
      `${plateCounts.perimeterAssignedCount} assigned well(s) occupy the 96-well plate perimeter (edge-effect risk).`
    );
  }
  if (!randomisationApplied && plateCounts.totalAssigned > 0) {
    readinessGaps.push(
      randomisationInvalidatedReason
        ? `Seeded randomisation was invalidated (${randomisationInvalidatedReason}).`
        : 'Plate allocation is currently non-randomised.'
    );
  }
  readinessGaps.push(
    "Controlled empirical drug-response observations are absent; IC50 / EC50 and Z'-factor remain gated."
  );

  const watermark = demoMode
    ? 'SYNTHETIC DEMONSTRATION REPORT — NON-EMPIRICAL ILLUSTRATIVE DATA ONLY'
    : 'LOCAL RESEARCH WORKSPACE REPORT — NON-CAUSAL EVIDENCE AUDIT';

  const builders: Record<ReportSectionId, () => Omit<ReportSectionBlock, 'orderNumber'>> = {
    'executive-overview': () => ({
      id: 'executive-overview',
      title: 'Executive Overview',
      lead: demoMode
        ? `Synthetic demonstration summary for ${experimentPlan.id} (${experimentPlan.name}). Illustrative findings cannot support biological or drug-toxicity conclusions until upstream E-CARFA gaps are resolved.`
        : `Local research evidence summary for ${experimentPlan.id} (${experimentPlan.name}). Currently tracking ${activeLineages.length} hydrated organoid lineage(s), ${allObs.length} manifest observation(s), and ${plateCounts.totalAssigned}/96 assigned plate wells.`,
      bullets: [
        `Active workspace mode: ${demoMode ? 'Synthetic Demonstration Workspace (non-empirical)' : 'Local Research Workspace (user-imported files & metadata)'}.`,
        `E-CARFA six-dimension status snapshot: ${ecarfaDimensions.map((d) => `${d.id} ${d.shortName}: ${d.status}`).join(' | ')}.`,
        'No collapsed reliability score is computed; every evidence caveat is preserved independently.',
      ],
      callout: {
        tone: 'caution',
        text: demoMode
          ? 'Mandatory watermark: All specimen trajectories, overlays, and Failure Autopsy case DEMO-CASE-01 in this report are synthetic demonstration records.'
          : 'Non-causal safeguard: Brightfield morphology records and uncalibrated local previews do not establish pharmacological efficacy or cytotoxicity.',
      },
    }),

    'experiment-metadata': () => ({
      id: 'experiment-metadata',
      title: 'Experiment Metadata & Prospective Plate Design',
      lead: `Assay Sentinel protocol configuration for ${experimentPlan.id}.`,
      bullets: [
        `Title: ${experimentPlan.name || 'Untitled experiment'}`,
        `Objective: ${experimentPlan.objective || 'Not specified'}`,
        `Organoid model & clone context: ${experimentPlan.organoidModel || 'Unspecified'} (${experimentPlan.cloneInfo || 'Unspecified'})`,
        `Plate allocation: ${plateCounts.totalAssigned} / 96 wells assigned (${plateCounts.perimeterAssignedCount} perimeter wells); seeded randomisation: ${randomisationApplied ? 'Active' : randomisationInvalidatedReason ? `Invalidated (${randomisationInvalidatedReason})` : 'Not applied'}.`,
        `Replicate hierarchy: ${experimentPlan.biologicalReplicates} biological replicates (protocol minimum: n ≥ ${minBio}) × ${experimentPlan.technicalReplicatesPerBio} technical measurements per biological unit${experimentPlan.treatTechAsIndependent ? ' [WARNING: pseudoreplication toggle enabled]' : ''}.`,
        `Concentration ladder: ${concentrationConfig.compoundName.trim() ? `${concentrationConfig.compoundName} (${concentrationConfig.levels} levels from ${concentrationConfig.startConcentration} ${concentrationConfig.unit}, ${concentrationConfig.dilutionFactor}× dilution, n = ${concentrationConfig.replicatesPerLevel}/level)` : 'Not configured in this workspace'}.`,
      ],
      table:
        conditions.length > 0
          ? {
              headers: ['Condition', 'Category', 'Compound', 'Concentration', 'Vehicle', 'Assigned Wells'],
              rows: conditions.map((c) => [
                c.name,
                c.category,
                c.compoundName || '—',
                `${c.concentration} ${c.concentrationUnit}`,
                c.vehicle || '—',
                String(plateCounts.byCondition[c.id] ?? 0),
              ]),
            }
          : undefined,
    }),

    'data-provenance': () => ({
      id: 'data-provenance',
      title: 'Data Provenance & Workspace Isolation',
      lead: 'NEUROTRACE enforces strict three-tier provenance separation across published dataset context, synthetic demonstration fixtures, and local browser-imported research state.',
      bullets: [
        `Published dataset context: ${PUBLISHED_DATASET_CONTEXT.citation} (${PUBLISHED_DATASET_CONTEXT.journal}; Zenodo DOI: ${PUBLISHED_DATASET_CONTEXT.doi}) — ${PUBLISHED_DATASET_CONTEXT.lineageCount} organoids, ${PUBLISHED_DATASET_CONTEXT.imageCountLabel} across Days ${PUBLISHED_DATASET_CONTEXT.imagingDays.join(', ')}.`,
        `Current active tier: ${demoMode ? 'Synthetic Demonstration Workspace (isolated from local user data)' : 'Local Research Workspace (isolated from synthetic NT-402 fixtures)'}.`,
        `Local staged file count: ${stagedFiles.length} file(s); manifest reconciliation: ${reconciliation.manifestFilename ?? 'No local CSV manifest loaded'}.`,
      ],
    }),

    'source-image-inventory': () => ({
      id: 'source-image-inventory',
      title: 'Source Image & File Inventory',
      lead: demoMode
        ? `Synthetic demonstration cohort contains ${activeLineages.length} illustrative lineages and ${allObs.length} synthetic observation records.`
        : `Local Trust Gate inventory contains ${stagedFiles.length} staged file(s) and ${reconciliation.parsedRowCount} valid CSV manifest row(s).`,
      bullets: demoMode
        ? [
            `Synthetic observations: ${allObs.length} illustrative brightfield records across Lab A (JPEG 1024×768) and Lab B (TIFF 1388×1040).`,
            'No local raw microscopy files are merged into synthetic demonstration inventory.',
          ]
        : [
            `Manifest file: ${reconciliation.manifestFilename ?? 'None staged'}${reconciliation.fatalHeaderError ? ' [FATAL HEADER ERROR — 0 rows imported]' : ''}.`,
            `Browser-previewable local JPEG/PNG files: ${previewImagesCount} (all marked preview-only / not measurement eligible).`,
            `Matched manifest image references: ${reconciliation.matchingImageCount} / ${reconciliation.parsedRowCount}; missing image references: ${reconciliation.missingImageRefs.length}.`,
            `Matched NumPy mask inventory: ${reconciliation.matchedMaskCount} (browser NumPy decoding unsupported); unsupported TIFF/NPY files: ${reconciliation.unsupportedFiles.length}.`,
          ],
      table:
        !demoMode && stagedFiles.length > 0
          ? {
              headers: ['Filename', 'Category', 'Status', 'Measurement Eligible', 'Note'],
              rows: stagedFiles.map((f) => [
                f.name,
                f.category,
                f.status,
                f.measurementEligible ? 'Yes' : 'No (preview/inventory only)',
                f.parseMessage || f.measurementIneligibilityReasons[0] || '—',
              ]),
            }
          : undefined,
    }),

    'acquisition-qc': () => {
      const d01 = ecarfaDimensions.find((d) => d.id === 'D01');
      return {
        id: 'acquisition-qc',
        title: 'Acquisition Quality Control (E-CARFA D01)',
        lead: d01?.summary ?? 'Acquisition QC status unavailable.',
        bullets: [
          `D01 status: ${d01?.status ?? 'Not assessed'}.`,
          ...(d01?.supportingEvidence.map((s) => `Supporting: ${s}`) ?? []),
          ...(d01?.identifiedIssues.map((i) => `Issue: ${i}`) ?? []),
          ...(d01?.missingEvidence.map((m) => `Missing evidence: ${m}`) ?? []),
        ],
      };
    },

    'segmentation-summary': () => {
      const d02 = ecarfaDimensions.find((d) => d.id === 'D02');
      return {
        id: 'segmentation-summary',
        title: 'Segmentation Scope & Dual-Zone Safeguards (E-CARFA D02)',
        lead: demoMode
          ? 'Synthetic Dual-Zone Vision illustrates separate outer organoid boundary and internal dark-core candidate overlays without equating dark-core candidates with confirmed necrosis.'
          : 'Real imported JPEG/PNG images are displayed directly without fabricated contours; independent segmentation requires a validated model output or decoded binary mask.',
        bullets: [
          `D02 status: ${d02?.status ?? 'Not assessed'}.`,
          'Outer organoid boundary and internal dark-core candidate are never conflated; brightfield optical darkening is not ground-truth necrosis.',
          'Display-only brightness/contrast adjustments never mutate underlying pixel buffers or measurement records.',
          ...(d02?.missingEvidence.map((m) => `Missing evidence: ${m}`) ?? []),
        ],
      };
    },

    'organoid-tracking': () => ({
      id: 'organoid-tracking',
      title: 'Organoid Longitudinal Tracking & Identity Continuity (E-CARFA D03)',
      lead: `${activeLineages.length} organoid lineage(s) tracked strictly by org_id across ${allObs.length} observation(s). Missing imaging days are preserved as explicit gaps without interpolation.`,
      bullets: [
        `D03 status: ${ecarfaDimensions.find((d) => d.id === 'D03')?.status ?? 'Not assessed'}.`,
        ...(reconciliation.duplicateImageIds.length > 0 && !demoMode
          ? [`Duplicate img_id values flagged in manifest: ${reconciliation.duplicateImageIds.join(', ')}.`]
          : []),
      ],
      table:
        activeLineages.length > 0
          ? {
              headers: ['org_id', 'Clone', 'Observations', 'Continuity', 'Missing Reference Days'],
              rows: activeLineages.map((l) => [
                l.org_id,
                l.clone,
                String(l.observations.length),
                l.trackingContinuity,
                l.missingDays.length > 0 ? l.missingDays.map((d) => `D${d}`).join(', ') : 'None',
              ]),
            }
          : undefined,
    }),

    'morphology-analysis': () => ({
      id: 'morphology-analysis',
      title: 'Morphology Analysis & Unit Provenance (E-CARFA D04)',
      lead: `Unit accounting across ${allObs.length} observation(s): ${um2ObsCount} with source-reported µm², ${px2OnlyObsCount} with uncalibrated pixel-space px² only.`,
      bullets: [
        `D04 status: ${ecarfaDimensions.find((d) => d.id === 'D04')?.status ?? 'Not assessed'}.`,
        demoMode
          ? 'Synthetic demo observations report source-reported µm² alongside illustrative mask-derived µm² for divergence demonstration.'
          : 'Local workspace preserves exact manifest org_size_µm2 where present and falls back strictly to px² when physical calibration is absent; mask-derived morphometry remains locked until decoded masks and verified µm/px calibration exist.',
        'Projected 2D area alone cannot distinguish biological toxicity from optical defocus or focal-plane shift.',
      ],
      table:
        allObs.length > 0
          ? {
              headers: ['img_id', 'org_id', 'Day', 'Source / Lab', 'Reported Area & Unit', 'Calibration'],
              rows: allObs.slice(0, 15).map((o) => [
                o.img_id,
                o.org_id,
                o.day !== null ? `Day ${o.day}` : 'Unspecified',
                o.lab,
                formatAreaSummary(o),
                o.scaleCalibrationStatus ??
                  (o.pixelScaleUmPerPx !== null ? `${o.pixelScaleUmPerPx} µm/px` : 'Unverified'),
              ]),
            }
          : undefined,
    }),

    'pharmacological-response': () => ({
      id: 'pharmacological-response',
      title: 'Pharmacological Response & Statistical Sufficiency (E-CARFA D06)',
      lead: "Dose-response potency estimation (IC50 / EC50) and assay quality (Z'-factor) remain gated.",
      bullets: [
        `D06 status: ${ecarfaDimensions.find((d) => d.id === 'D06')?.status ?? 'Not assessed'}.`,
        `Configured protocol minimum biological replicates: n ≥ ${minBio} independent units per arm (current plan: n = ${experimentPlan.biologicalReplicates}).`,
        demoMode
          ? 'Response Attribution displays clearly watermarked illustrative compound series only; the published Schröter et al. (2024) reference corpus contains no matched drug-treatment arms.'
          : 'No empirical treatment-response curves or positive/vehicle control distributions have been imported in this local workspace.',
      ],
    }),

    'ecarfa-findings': () => ({
      id: 'ecarfa-findings',
      title: 'E-CARFA Six-Dimension Reliability Matrix',
      lead: 'Independent reliability assessment across Dimensions D01–D06. Dimensions are never averaged into a single composite percentage.',
      bullets: ecarfaDimensions.map(
        (d) =>
          `${d.id} ${d.name} [${d.status}]: ${d.summary} Verification step: ${d.suggestedAction}`
      ),
      table: {
        headers: ['Dimension', 'Status', 'Key Supporting / Issue Summary', 'Suggested Verification'],
        rows: ecarfaDimensions.map((d) => [
          `${d.id} · ${d.name}`,
          d.status,
          d.identifiedIssues[0] ?? d.missingEvidence[0] ?? d.supportingEvidence[0] ?? d.summary,
          d.suggestedAction,
        ]),
      },
    }),

    'failure-autopsy': () => {
      const activeCase = demoMode ? SYNTHETIC_FAILURE_CASE : localFailureAudit;
      return {
        id: 'failure-autopsy',
        title: demoMode
          ? `Failure Autopsy — ${SYNTHETIC_FAILURE_CASE.caseId} (SYNTHETIC DEMONSTRATION CASE)`
          : 'Failure Autopsy — Local Workspace Non-Causal Reliability Audit',
        lead: activeCase
          ? activeCase.qualifiedOutcome
          : 'No local files, lineages, or plate conditions are loaded yet to construct a Failure Autopsy audit.',
        bullets: activeCase
          ? [
              `Case identifier: ${activeCase.caseId}${demoMode ? ' [SYNTHETIC DEMONSTRATION — NON-EMPIRICAL]' : ' [LOCAL WORKSPACE AUDIT]'}.`,
              `Observed/apparent signal: ${activeCase.apparentFinding}`,
              ...activeCase.layers.map(
                (layer) =>
                  `${layer.dimensionId} (${layer.status}): ${layer.suspectedFailureSignal} Alternative non-drug explanation: ${layer.alternativeExplanation}`
              ),
            ]
          : ['Import a CSV manifest or configure an Assay Sentinel plan in Local Research Workspace to populate a local 6-layer audit.'],
      };
    },

    'evidence-limitations': () => ({
      id: 'evidence-limitations',
      title: 'Evidence Limitations & Non-Causal Safeguards',
      lead: 'Explicit scientific boundaries governing any interpretation of this report.',
      bullets: [
        ...readinessGaps,
        'Brightfield dark-core candidates are optical intensity regions and must not be equated with confirmed necrosis without orthogonal viability assays.',
        'TIFF (.tif/.tiff) and NumPy (.npy/.npz) binary decoders are explicitly unsupported in this browser runtime.',
        'No biological causality is asserted from observational brightfield morphology or uncalibrated pixel measurements.',
      ],
    }),

    methodology: () => ({
      id: 'methodology',
      title: 'Methodology & Reproducibility Safeguards',
      lead: 'Architectural guarantees enforced across NEUROTRACE.',
      bullets: [
        'Original imported files are never mutated; visual brightness/contrast preview controls operate exclusively on CSS rendering.',
        'CSV ingestion uses RFC-4180 quoted parsing and rejects manifests missing required `org_id` or `img_id` columns rather than fabricating identifiers.',
        'Browser-previewed JPEG/PNG files remain ineligible for calibrated physical measurements until matched decoded masks and verified µm/px calibration exist.',
        'Seeded plate randomisation is automatically invalidated whenever plate assignments or treatment condition allocations are manually edited.',
      ],
    }),

    references: () => ({
      id: 'references',
      title: 'References & Published Dataset Context',
      lead: 'Verified citation grounding the public reference schema.',
      bullets: [
        `${PUBLISHED_DATASET_CONTEXT.citation} ${PUBLISHED_DATASET_CONTEXT.journal}.`,
        `Zenodo repository DOI: ${PUBLISHED_DATASET_CONTEXT.doi} (${PUBLISHED_DATASET_CONTEXT.url}).`,
        'Published dataset facts are cited strictly as reference context and are never merged with synthetic demonstration metrics or local user uploads.',
      ],
    }),
  };

  const orderedSections: ReportSectionBlock[] = [];
  let seq = 1;
  for (const def of ALL_REPORT_SECTIONS) {
    if (!selectedSet.has(def.id)) continue;
    const built = builders[def.id]();
    orderedSections.push({
      ...built,
      orderNumber: String(seq).padStart(2, '0'),
    });
    seq += 1;
  }

  return {
    title: 'NEUROTRACE — Auditable Evidence Report',
    subtitle: `${experimentPlan.id} · ${experimentPlan.name || 'Untitled Experiment'}`,
    reportId: demoMode ? 'DEMO-RPT-001' : `LOCAL-RPT-${experimentPlan.id}`,
    generatedDate,
    isSyntheticMode: demoMode,
    watermark,
    workspaceLabel: demoMode ? 'Synthetic Demonstration Workspace' : 'Local Research Workspace',
    experimentId: experimentPlan.id,
    readinessGaps,
    selectedSectionIds: orderedSections.map((s) => s.id),
    sections: orderedSections,
  };
}

/**
 * Serializes the shared AuditableReportModel into Markdown (.md).
 * Because both the live React preview and this Markdown serializer consume the exact
 * same `AuditableReportModel`, selected sections, units, provenance, and watermarks
 * are guaranteed to match 1:1.
 */
export function renderReportToMarkdown(model: AuditableReportModel): string {
  const lines: string[] = [
    `# ${model.title}`,
    '',
    `> **${model.watermark}**`,
    '',
    `- **Report ID:** ${model.reportId}`,
    `- **Workspace:** ${model.workspaceLabel}`,
    `- **Experiment ID:** ${model.experimentId}`,
    `- **Generated:** ${model.generatedDate}`,
    `- **Included Sections (${model.sections.length}):** ${model.sections.map((s) => s.title).join(', ') || 'None selected'}`,
    '',
    '---',
    '',
  ];

  for (const section of model.sections) {
    lines.push(`## ${section.orderNumber}. ${section.title}`);
    lines.push('');
    lines.push(section.lead);
    lines.push('');

    if (section.callout) {
      lines.push(`> **Notice:** ${section.callout.text}`);
      lines.push('');
    }

    for (const bullet of section.bullets) {
      lines.push(`- ${bullet}`);
    }
    if (section.bullets.length > 0) {
      lines.push('');
    }

    if (section.table && section.table.rows.length > 0) {
      lines.push(`| ${section.table.headers.join(' | ')} |`);
      lines.push(`| ${section.table.headers.map(() => '---').join(' | ')} |`);
      for (const row of section.table.rows) {
        lines.push(`| ${row.map((cell) => cell.replace(/\|/g, '\\|')).join(' | ')} |`);
      }
      lines.push('');
    }
  }

  return lines.join('\n');
}
