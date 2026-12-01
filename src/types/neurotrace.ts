export type ScreenId =
  | 'command-centre'
  | 'assay-sentinel'
  | 'trust-gate'
  | 'dual-zone-vision'
  | 'organoid-passport'
  | 'phenotype'
  | 'response-attribution'
  | 'failure-autopsy'
  | 'evidence-navigator'
  | 'reports-export';

export type ECarfaStatus =
  | 'Supported'
  | 'Caution'
  | 'Insufficient evidence'
  | 'Not assessed';

export type ECarfaDimensionId =
  | 'D01'
  | 'D02'
  | 'D03'
  | 'D04'
  | 'D05'
  | 'D06';

export interface ECarfaDimension {
  id: ECarfaDimensionId;
  number: string;
  name: string;
  shortName: string;
  status: ECarfaStatus;
  summary: string;
  supportingEvidence: string[];
  identifiedIssues: string[];
  missingEvidence: string[];
  dependencies: string[];
  suggestedAction: string;
  targetScreen: ScreenId;
}

export type ExperimentStatus =
  | 'Draft'
  | 'Design in progress'
  | 'Ready for review'
  | 'Requires attention';

export type ConditionCategory =
  | 'Untreated control'
  | 'Vehicle control'
  | 'Positive control'
  | 'Compound treatment'
  | 'Blank/media control'
  | 'Custom condition';

export interface ExperimentalCondition {
  id: string;
  name: string;
  category: ConditionCategory;
  compoundName: string;
  concentration: string;
  concentrationUnit: 'µM' | 'nM' | 'mM' | '% v/v' | 'N/A';
  vehicle: string;
  exposureDuration: string;
  biologicalRationale: string;
  notes: string;
  color: string;
}

export type PlateRow = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G' | 'H';
export type WellId = string; // e.g. 'A01'..'H12'

export interface ExperimentPlan {
  id: string;
  name: string;
  objective: string;
  organoidModel: string;
  cloneInfo: string;
  plateFormat: '96-well' | '24-well (preview disabled)';
  treatmentDuration: string;
  notes: string;
  researchGroup: string;
  status: ExperimentStatus;
  biologicalReplicates: number;
  minBiologicalReplicates: number;
  technicalReplicatesPerBio: number;
  treatTechAsIndependent: boolean;
}

export interface ConcentrationLevel {
  step: number;
  concentration: number;
  formatted: string;
  unit: string;
  replicates: number;
}

export interface ConcentrationSeriesConfig {
  compoundName: string;
  startConcentration: number;
  unit: 'µM' | 'nM' | 'mM';
  dilutionFactor: number;
  levels: number;
  replicatesPerLevel: number;
}

export type RandomisationBlockMode =
  | 'complete'
  | 'row-blocked'
  | 'column-blocked'
  | 'exclude-perimeter';

export type StagedFileCategory =
  | 'csv-manifest'
  | 'jpeg-image'
  | 'png-image'
  | 'tiff-image'
  | 'numpy-mask'
  | 'metadata';

export type StagedFileStatus =
  | 'Staged'
  | 'Parsed locally'
  | 'Preview ready'
  | 'Unsupported in browser'
  | 'Parse error';

export interface StagedFile {
  id: string;
  name: string;
  sizeBytes: number;
  category: StagedFileCategory;
  status: StagedFileStatus;
  importedAt: string;
  previewUrl?: string;
  parseMessage?: string;
  rowCount?: number;
  measurementEligible: boolean;
  measurementIneligibilityReasons: string[];
  pixelScaleUmPerPx?: number | null;
  scaleVerified?: boolean;
  enhancementHistory: string[];
}

export interface ManifestRow {
  org_id: string;
  img_id: string;
  Day: number | null;
  Clone: string;
  Imaging: string;
  org_size_px2: number | null;
  org_size_um2: number | null;
}

export interface ManifestParseResult {
  rows: ManifestRow[];
  headers: string[];
  errors: string[];
  warnings: string[];
  fatalError: boolean;
}

export interface ManifestReconciliation {
  hasManifest: boolean;
  manifestFilename: string | null;
  parsedRowCount: number;
  availableImageCount: number;
  matchingImageCount: number;
  matchedMaskCount: number;
  missingImageRefs: string[];
  missingMaskRefs: string[];
  duplicateImageIds: string[];
  unsupportedFiles: string[];
  parseErrors: string[];
  fatalHeaderError: boolean;
  rows: ManifestRow[];
}

export type QcSeverity = 'Information' | 'Caution' | 'Critical' | 'Not assessed';

export interface QcFinding {
  id: string;
  domain: string;
  severity: QcSeverity;
  title: string;
  detail: string;
  evidenceBasis: 'Synthetic demonstration' | 'Local file metadata' | 'Unassessed';
  observationRef?: string;
  recommendedCheck: string;
}

export type ScaleCalibrationStatus =
  | 'Verified'
  | 'Inferred from manifest (unverified)'
  | 'Unverified';

export interface OrganoidObservation {
  img_id: string;
  org_id: string;
  day: number | null;
  clone: string;
  lab: string;
  resolution: string;
  pixelScaleUmPerPx: number | null;
  scaleCalibrationStatus?: ScaleCalibrationStatus;
  maskRef: string | null;
  sourceReportedAreaPx2?: number | null;
  sourceReportedAreaUm2: number | null;
  maskDerivedAreaUm2: number | null;
  perimeterUm: number | null;
  circularity: number | null;
  aspectRatio: number | null;
  darkCoreCandidateRatio: number | null;
  outerSeed?: number;
  coreOffsetX?: number;
  coreOffsetY?: number;
  coreRadiusFactor?: number;
  previewUrl?: string;
  stagedFileName?: string;
  stagedFileCategory?: StagedFileCategory;
  stagedFileStatus?: StagedFileStatus;
  hasMatchedMask?: boolean;
  measurementEligible?: boolean;
  measurementIneligibilityReasons?: string[];
  qcFlag: QcSeverity;
  qcNote: string;
  acquisitionNote: string;
  trackingNote: string;
  conditionLabel?: string;
  isSynthetic: boolean;
}

export interface OrganoidLineage {
  org_id: string;
  clone: string;
  workspaceId: string;
  conditionArm: string;
  trackingContinuity: 'Continuous' | 'Gaps present' | 'Verification required';
  continuitySummary: string;
  missingDays: number[];
  duplicateWarnings: string[];
  uncertainLinks: string[];
  observations: OrganoidObservation[];
  isSynthetic: boolean;
}

export interface DoseResponsePoint {
  concentrationUm: number;
  label: string;
  bioReplicates: number;
  techReplicates: number;
  meanAreaChangePct: number;
  sdPct: number;
  qcWarning?: string;
}

export interface IllustrativeCompoundSeries {
  id: string;
  name: string;
  vehicle: string;
  targetArm: string;
  points: DoseResponsePoint[];
  vehicleControlMeanPct: number;
  vehicleControlSdPct: number;
  positiveControlMeanPct: number | null;
  positiveControlSdPct: number | null;
  illustrativeHalfMaxUm: number;
  limitations: string[];
}

export interface FailureLayer {
  id: string;
  dimensionId: ECarfaDimensionId;
  dimensionTitle: string;
  status: ECarfaStatus;
  suspectedFailureSignal: string;
  supportingEvidence: string;
  alternativeExplanation: string;
  missingInformation: string;
  downstreamImpact: string;
  verificationAction: string;
  evidenceSourceRef: string;
  targetScreen: ScreenId;
  targetLabel: string;
  sourceObservationId?: string;
}

export interface FailureAutopsyCase {
  caseId: string;
  experimentId: string;
  title: string;
  apparentFinding: string;
  investigationStatus: 'Active investigation' | 'Verification pending';
  qualifiedOutcome: string;
  layers: FailureLayer[];
}

export type EvidenceCategory =
  | 'Design'
  | 'Treatment'
  | 'Acquisition'
  | 'Identity'
  | 'Segmentation'
  | 'Measurement'
  | 'Statistics'
  | 'Conclusion';

export interface EvidenceNode {
  id: string;
  label: string;
  identifier: string;
  category: EvidenceCategory;
  status: ECarfaStatus;
  x: number;
  y: number;
  summary: string;
  provenanceDetail: string;
  limitations: string;
  targetScreen: ScreenId;
  isSynthetic: boolean;
}

export interface EvidenceEdge {
  from: string;
  to: string;
  relation: string;
}

export type ReportSectionId =
  | 'executive-overview'
  | 'experiment-metadata'
  | 'data-provenance'
  | 'source-image-inventory'
  | 'acquisition-qc'
  | 'segmentation-summary'
  | 'organoid-tracking'
  | 'morphology-analysis'
  | 'pharmacological-response'
  | 'ecarfa-findings'
  | 'failure-autopsy'
  | 'evidence-limitations'
  | 'methodology'
  | 'references';

export interface ActivityEvent {
  id: string;
  timestamp: string;
  category: 'Design' | 'Ingestion' | 'Vision' | 'Autopsy' | 'Report';
  title: string;
  detail: string;
  refId: string;
  targetScreen: ScreenId;
}

export interface ToastItem {
  id: string;
  title: string;
  detail?: string;
  tone: 'neutral' | 'success' | 'caution';
}

export interface WorkspaceState {
  experimentPlan: ExperimentPlan;
  conditions: ExperimentalCondition[];
  plateAssignments: Record<WellId, string>;
  randomisationApplied: boolean;
  randomisationInvalidatedReason: string | null;
  concentrationConfig: ConcentrationSeriesConfig;
  selectedLineageId: string;
  selectedObservationId: string;
  selectedEvidenceNodeId: string;
}
