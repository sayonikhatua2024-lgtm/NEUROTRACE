import type {
  ECarfaDimension,
  EvidenceCategory,
  EvidenceEdge,
  EvidenceNode,
  ExperimentalCondition,
  ExperimentPlan,
  FailureAutopsyCase,
  FailureLayer,
  ManifestReconciliation,
  OrganoidLineage,
  StagedFile,
  WellId,
} from '../types/neurotrace';
import { countAssignmentsByCondition } from './plateEngine';

export function getUpstreamNodeIds(
  startNodeId: string,
  edges: EvidenceEdge[]
): Set<string> {
  const visited = new Set<string>();
  const queue = [startNodeId];
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const edge of edges) {
      if (edge.to === current && !visited.has(edge.from)) {
        visited.add(edge.from);
        queue.push(edge.from);
      }
    }
  }
  return visited;
}

export function getDownstreamNodeIds(
  startNodeId: string,
  edges: EvidenceEdge[]
): Set<string> {
  const visited = new Set<string>();
  const queue = [startNodeId];
  while (queue.length > 0) {
    const current = queue.shift()!;
    for (const edge of edges) {
      if (edge.from === current && !visited.has(edge.to)) {
        visited.add(edge.to);
        queue.push(edge.to);
      }
    }
  }
  return visited;
}

export function filterEvidenceNodes(
  nodes: EvidenceNode[],
  options: {
    searchQuery: string;
    hiddenCategories: Set<EvidenceCategory>;
  }
): EvidenceNode[] {
  const q = options.searchQuery.trim().toLowerCase();
  return nodes.filter((node) => {
    if (options.hiddenCategories.has(node.category)) return false;
    if (!q) return true;
    return (
      node.label.toLowerCase().includes(q) ||
      node.identifier.toLowerCase().includes(q) ||
      node.category.toLowerCase().includes(q) ||
      node.summary.toLowerCase().includes(q)
    );
  });
}

export interface LocalEvidenceGraphInput {
  experimentPlan: ExperimentPlan;
  conditions: ExperimentalCondition[];
  plateAssignments: Record<WellId, string>;
  randomisationApplied: boolean;
  stagedFiles: StagedFile[];
  reconciliation: ManifestReconciliation;
  localLineages: OrganoidLineage[];
  ecarfaDimensions: ECarfaDimension[];
}

/**
 * Constructs a non-synthetic provenance graph from actual local experiment metadata,
 * staged files, hydrated manifest lineages, and live E-CARFA dimension evaluations.
 * Never invents observations or asserts biological causality.
 */
export function buildLocalEvidenceGraph(input: LocalEvidenceGraphInput): {
  nodes: EvidenceNode[];
  edges: EvidenceEdge[];
} {
  const {
    experimentPlan,
    conditions,
    plateAssignments,
    randomisationApplied,
    stagedFiles,
    reconciliation,
    localLineages,
    ecarfaDimensions,
  } = input;

  const dMap = new Map(ecarfaDimensions.map((d) => [d.id, d]));
  const counts = countAssignmentsByCondition(plateAssignments, conditions);
  const localObs = localLineages.flatMap((l) => l.observations);
  const previewImages = stagedFiles.filter(
    (f) => (f.category === 'jpeg-image' || f.category === 'png-image') && Boolean(f.previewUrl)
  );
  const withUm2 = localObs.filter((o) => o.sourceReportedAreaUm2 !== null).length;
  const withPx2Only = localObs.filter(
    (o) => o.sourceReportedAreaUm2 === null && (o.sourceReportedAreaPx2 ?? null) !== null
  ).length;

  const hasAnyData =
    conditions.length > 0 ||
    counts.totalAssigned > 0 ||
    stagedFiles.length > 0 ||
    localLineages.length > 0;

  if (!hasAnyData) {
    return { nodes: [], edges: [] };
  }

  const nodes: EvidenceNode[] = [];
  const edges: EvidenceEdge[] = [];

  // 1. Local Experiment Plan node (always present once workspace has data)
  nodes.push({
    id: 'L-DESIGN',
    label: 'Experiment Design',
    identifier: experimentPlan.id,
    category: 'Design',
    status: dMap.get('D05')?.status ?? 'Not assessed',
    x: 90,
    y: 120,
    summary: `${experimentPlan.name} (${experimentPlan.organoidModel || 'model unspecified'}). Protocol minimum: n ≥ ${experimentPlan.minBiologicalReplicates} biological replicates.`,
    provenanceDetail: `Local research workspace metadata (${conditions.length} condition(s), ${counts.totalAssigned}/96 wells assigned).`,
    limitations:
      counts.totalAssigned === 0
        ? 'No 96-well plate positions assigned yet.'
        : randomisationApplied
          ? 'Seeded randomisation layout active.'
          : 'Plate allocation is currently non-randomised or manually modified.',
    targetScreen: 'assay-sentinel',
    isSynthetic: false,
  });

  if (conditions.length > 0) {
    nodes.push({
      id: 'L-COND',
      label: 'Conditions & Arms',
      identifier: `${conditions.length} COND`,
      category: 'Treatment',
      status: dMap.get('D05')?.status ?? 'Insufficient evidence',
      x: 280,
      y: 70,
      summary: `${conditions.length} local condition(s): ${conditions
        .slice(0, 3)
        .map((c) => c.name)
        .join(', ')}${conditions.length > 3 ? '…' : ''}.`,
      provenanceDetail: 'User-defined Assay Sentinel condition records in isolated local workspace.',
      limitations: 'Condition definitions represent prospective experimental metadata, not observed efficacy.',
      targetScreen: 'assay-sentinel',
      isSynthetic: false,
    });
    edges.push({ from: 'L-DESIGN', to: 'L-COND', relation: 'defines' });
  }

  if (counts.totalAssigned > 0) {
    nodes.push({
      id: 'L-PLATE',
      label: '96-Well Allocation',
      identifier: `${counts.totalAssigned}/96 WELLS`,
      category: 'Design',
      status: counts.perimeterAssignedCount > 0 || !randomisationApplied ? 'Caution' : 'Supported',
      x: 280,
      y: 230,
      summary: `${counts.totalAssigned} assigned wells (${counts.perimeterAssignedCount} on perimeter; randomisation ${randomisationApplied ? 'active' : 'not active'}).`,
      provenanceDetail: 'Interactive Assay Sentinel 96-well plate state.',
      limitations:
        counts.perimeterAssignedCount > 0
          ? 'Perimeter well occupancy increases edge-evaporation confounding risk.'
          : 'Interior well placement only.',
      targetScreen: 'assay-sentinel',
      isSynthetic: false,
    });
    edges.push({ from: 'L-DESIGN', to: 'L-PLATE', relation: 'allocates' });
    if (conditions.length > 0) {
      edges.push({ from: 'L-COND', to: 'L-PLATE', relation: 'maps to wells' });
    }
  }

  // 2. Local Staged Files / Acquisition Inventory
  if (stagedFiles.length > 0) {
    nodes.push({
      id: 'L-ACQ',
      label: 'Staged Files & QC',
      identifier: `${stagedFiles.length} FILES`,
      category: 'Acquisition',
      status: dMap.get('D01')?.status ?? 'Insufficient evidence',
      x: 490,
      y: 110,
      summary: `${stagedFiles.length} local file(s) staged (${previewImages.length} previewable JPEG/PNG, ${reconciliation.unsupportedFiles.length} unsupported TIFF/NPY).`,
      provenanceDetail: reconciliation.manifestFilename
        ? `Manifest "${reconciliation.manifestFilename}" reconciled ${reconciliation.matchingImageCount}/${reconciliation.parsedRowCount} rows.`
        : 'Staged browser-local files without a parsed CSV manifest.',
      limitations:
        'Automated optical focus/illumination QC and TIFF/NPY decoding are not executed in this browser runtime.',
      targetScreen: 'trust-gate',
      isSynthetic: false,
    });
    edges.push({ from: 'L-DESIGN', to: 'L-ACQ', relation: 'scopes ingestion' });
  }

  // 3. Hydrated Organoid Lineages (org_id)
  if (localLineages.length > 0) {
    const sampleIds = localLineages
      .slice(0, 2)
      .map((l) => l.org_id)
      .join(', ');
    nodes.push({
      id: 'L-ID',
      label: 'Hydrated Lineages',
      identifier:
        localLineages.length === 1
          ? localLineages[0].org_id
          : `${localLineages[0].org_id} (+${localLineages.length - 1})`,
      category: 'Identity',
      status: dMap.get('D03')?.status ?? 'Caution',
      x: 490,
      y: 265,
      summary: `${localLineages.length} organoid lineage(s) (${sampleIds}${localLineages.length > 2 ? '…' : ''}) hydrated across ${localObs.length} CSV row(s).`,
      provenanceDetail: `Grouped strictly by original org_id and img_id from "${reconciliation.manifestFilename}".`,
      limitations:
        'Missing imaging days are preserved as gaps without interpolation; cross-lab continuity requires external verification.',
      targetScreen: 'organoid-passport',
      isSynthetic: false,
    });
    if (stagedFiles.length > 0) {
      edges.push({ from: 'L-ACQ', to: 'L-ID', relation: 'hydrates' });
    } else {
      edges.push({ from: 'L-DESIGN', to: 'L-ID', relation: 'tracks' });
    }
  }

  // 4. Segmentation & Measurement Safeguard nodes
  if (stagedFiles.length > 0 || localLineages.length > 0) {
    nodes.push({
      id: 'L-SEG',
      label: 'Mask & Vision Gate',
      identifier: `${reconciliation.matchedMaskCount} MASKS`,
      category: 'Segmentation',
      status: dMap.get('D02')?.status ?? 'Not assessed',
      x: 710,
      y: 110,
      summary: `${previewImages.length} preview-only local image(s); 0 decoded segmentation masks (synthetic contours disabled).`,
      provenanceDetail:
        'JPEG/PNG preview availability is strictly separated from segmentation & measurement eligibility.',
      limitations:
        'No validated segmentation model output or decoded NumPy mask is available in browser.',
      targetScreen: 'dual-zone-vision',
      isSynthetic: false,
    });
    if (stagedFiles.length > 0) {
      edges.push({ from: 'L-ACQ', to: 'L-SEG', relation: 'previews' });
    }

    nodes.push({
      id: 'L-MEAS',
      label: 'Morphology Readouts',
      identifier: withUm2 > 0 ? `${withUm2} µm² / ${withPx2Only} px²` : `${withPx2Only} px²`,
      category: 'Measurement',
      status: dMap.get('D04')?.status ?? 'Not assessed',
      x: 710,
      y: 265,
      summary:
        localObs.length > 0
          ? `${withUm2} observation(s) with source-reported µm², ${withPx2Only} with pixel-space px² only; 0 mask-derived browser measurements.`
          : 'No manifest area measurements loaded yet.',
      provenanceDetail:
        'Source-reported CSV areas preserved verbatim; physical µm² conversion is never fabricated from px².',
      limitations:
        'Verified pixel-scale (µm/px) calibration and decoded masks are required before independent morphometry.',
      targetScreen: 'phenotype',
      isSynthetic: false,
    });
    if (localLineages.length > 0) {
      edges.push({ from: 'L-ID', to: 'L-MEAS', relation: 'anchors series' });
    }
    edges.push({ from: 'L-SEG', to: 'L-MEAS', relation: 'gates morphometry' });
  }

  // 5. Live E-CARFA 6D Audit & Non-Causal Qualified Conclusion
  nodes.push({
    id: 'L-ECARFA',
    label: 'E-CARFA 6D Audit',
    identifier: 'D01–D06 LIVE',
    category: 'Statistics',
    status: ecarfaDimensions.some((d) => d.status === 'Insufficient evidence')
      ? 'Insufficient evidence'
      : ecarfaDimensions.some((d) => d.status === 'Caution')
        ? 'Caution'
        : 'Not assessed',
    x: 940,
    y: 185,
    summary: `Six independent dimensions evaluated live from local workspace state: ${ecarfaDimensions
      .map((d) => `${d.id}=${d.status}`)
      .join(', ')}.`,
    provenanceDetail: 'Evaluated deterministically with no collapsed composite percentage.',
    limitations: 'Audit reflects current local evidence completeness and does not assert biological causality.',
    targetScreen: 'failure-autopsy',
    isSynthetic: false,
  });

  if (nodes.some((n) => n.id === 'L-PLATE')) {
    edges.push({ from: 'L-PLATE', to: 'L-ECARFA', relation: 'audits D05' });
  } else {
    edges.push({ from: 'L-DESIGN', to: 'L-ECARFA', relation: 'audits D05' });
  }
  if (nodes.some((n) => n.id === 'L-SEG')) {
    edges.push({ from: 'L-SEG', to: 'L-ECARFA', relation: 'audits D02' });
  }
  if (nodes.some((n) => n.id === 'L-MEAS')) {
    edges.push({ from: 'L-MEAS', to: 'L-ECARFA', relation: 'audits D04' });
  }

  nodes.push({
    id: 'L-CONCL',
    label: 'Qualified Evidence State',
    identifier: 'NON-CAUSAL',
    category: 'Conclusion',
    status: 'Insufficient evidence',
    x: 1130,
    y: 185,
    summary:
      'Local evidence state is non-causal: biological or pharmacological efficacy cannot be inferred without controlled arms, decoded masks, verified calibration, and replicated response data.',
    provenanceDetail: `Derived from local workspace "${experimentPlan.id}" and exported via the shared report model.`,
    limitations:
      'NEUROTRACE never asserts biological causality from uncalibrated or uncontrolled brightfield records.',
    targetScreen: 'reports-export',
    isSynthetic: false,
  });
  edges.push({ from: 'L-ECARFA', to: 'L-CONCL', relation: 'qualifies conclusion' });

  return { nodes, edges };
}

/**
 * Constructs a non-synthetic, non-causal 6-layer reliability audit for the Local Research
 * Workspace from actual imported observations, staged files, and Assay Sentinel metadata.
 */
export function buildLocalFailureAudit(
  input: LocalEvidenceGraphInput
): FailureAutopsyCase | null {
  const {
    experimentPlan,
    conditions,
    plateAssignments,
    stagedFiles,
    reconciliation,
    localLineages,
    ecarfaDimensions,
  } = input;

  const counts = countAssignmentsByCondition(plateAssignments, conditions);
  const hasAnyLocalEvidence =
    stagedFiles.length > 0 ||
    localLineages.length > 0 ||
    conditions.length > 0 ||
    counts.totalAssigned > 0;

  if (!hasAnyLocalEvidence) return null;

  const firstObsId = localLineages[0]?.observations[0]?.img_id;
  const labels: Record<string, { targetLabel: string; alternative: string; impact: string }> = {
    D01: {
      targetLabel: 'Open Trust Gate',
      alternative: 'Unverified optical focus, illumination drift, or undecodable TIFF formats may distort apparent morphology.',
      impact: 'Downstream segmentation and area comparisons inherit unquantified optical variance.',
    },
    D02: {
      targetLabel: 'Open Dual-Zone Vision',
      alternative: 'Previewed brightfield images without decoded masks cannot substantiate boundary or dark-core changes.',
      impact: 'Independent mask-derived morphometry remains locked to prevent fabricated contours.',
    },
    D03: {
      targetLabel: 'Open Organoid Passport',
      alternative: 'Missing imaging days, duplicate same-day rows, or cross-lab transitions can mimic longitudinal shifts.',
      impact: 'Baseline-normalised growth trajectories require confirmed org_id continuity.',
    },
    D04: {
      targetLabel: 'Open Phenotype',
      alternative: 'Uncalibrated pixel-space (px²) vs physical (µm²) records or unverified µm/px ratios can create scaling artefacts.',
      impact: 'Physical-unit cross-acquisition comparisons cannot be treated as calibrated measurements.',
    },
    D05: {
      targetLabel: 'Open Assay Sentinel',
      alternative: 'Perimeter well placement, missing vehicle controls, or manual non-randomised allocation can confound treatment arms.',
      impact: 'Group differences cannot be attributed to treatment independently of plate position.',
    },
    D06: {
      targetLabel: 'Open Response Attribution',
      alternative: 'Insufficient independent biological replicates or absence of matched empirical control distributions precludes potency estimation.',
      impact: "IC50 / EC50 and Z'-factor inference remain gated; no biological causality is asserted.",
    },
  };

  const layers: FailureLayer[] = ecarfaDimensions.map((dim, idx) => {
    const meta = labels[dim.id];
    return {
      id: `LOCAL-L${idx + 1}`,
      dimensionId: dim.id,
      dimensionTitle: dim.name,
      status: dim.status,
      suspectedFailureSignal:
        dim.identifiedIssues[0] ?? dim.summary,
      supportingEvidence:
        dim.supportingEvidence.join(' ') || 'No supporting local records logged for this dimension yet.',
      alternativeExplanation: meta.alternative,
      missingInformation:
        dim.missingEvidence.join(' ') || 'No additional missing evidence logged.',
      downstreamImpact: meta.impact,
      verificationAction: dim.suggestedAction,
      evidenceSourceRef:
        reconciliation.manifestFilename
          ? `${experimentPlan.id} · ${reconciliation.manifestFilename}`
          : experimentPlan.id,
      targetScreen: dim.targetScreen,
      targetLabel: meta.targetLabel,
      sourceObservationId: dim.id === 'D02' || dim.id === 'D03' || dim.id === 'D04' ? firstObsId : undefined,
    };
  });

  return {
    caseId: `LOCAL-AUDIT-${experimentPlan.id}`,
    experimentId: experimentPlan.id,
    title: `Local Workspace Evidence Reliability Audit (${localLineages.length} lineage${localLineages.length === 1 ? '' : 's'}, ${stagedFiles.length} staged file${stagedFiles.length === 1 ? '' : 's'})`,
    apparentFinding:
      localLineages.length > 0
        ? `${localLineages.length} organoid lineage(s) hydrated from "${reconciliation.manifestFilename ?? 'local manifest'}" alongside ${counts.totalAssigned}/96 assigned plate wells.`
        : `${stagedFiles.length} local file(s) staged and ${conditions.length} experimental condition(s) registered in local workspace.`,
    investigationStatus: 'Verification pending',
    qualifiedOutcome:
      'Non-causal reliability audit: upstream acquisition, mask decoding, calibration, and experimental control requirements must be verified before making any biological or pharmacological claim.',
    layers,
  };
}
