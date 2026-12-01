import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type {
  ConcentrationSeriesConfig,
  ECarfaDimension,
  ECarfaDimensionId,
  EvidenceEdge,
  EvidenceNode,
  ExperimentalCondition,
  ExperimentPlan,
  FailureAutopsyCase,
  ManifestReconciliation,
  ManifestRow,
  OrganoidLineage,
  OrganoidObservation,
  ReportSectionId,
  ScreenId,
  StagedFile,
  ToastItem,
  WellId,
  WorkspaceState,
} from '../types/neurotrace';
import {
  ALL_REPORT_SECTIONS,
  DEMO_WORKSPACES,
  SYNTHETIC_LINEAGES,
} from '../data/syntheticDemoData';
import { evaluateECarfaDimensions } from '../logic/ecarfaEngine';
import {
  buildLocalEvidenceGraph,
  buildLocalFailureAudit,
} from '../logic/evidenceGraph';
import {
  buildUnlinkedStagedImageObservations,
  hydrateLocalLineages,
} from '../logic/hydrationEngine';
import {
  classifyFileCategory,
  evaluateMeasurementEligibility,
  parseCsvManifest,
  reconcileManifestWithFiles,
} from '../logic/manifestParser';
import {
  applyClearAllWells,
  applyClearWells,
  applyDeleteCondition,
  applyRandomisedLayout,
  applyUpdateCondition,
  applyWellAssignment,
  createLocalWorkspaceState,
  createSyntheticWorkspaceState,
} from '../logic/workspaceState';

export interface VisionLayerState {
  original: boolean;
  outerBoundary: boolean;
  darkCoreCandidate: boolean;
  annotations: boolean;
  scaleBar: boolean;
  inspectionNotes: boolean;
}

interface NeurotraceContextValue {
  activeScreen: ScreenId;
  navigateTo: (screen: ScreenId, options?: { returnFrom?: ScreenId }) => void;
  returnScreen: ScreenId | null;
  clearReturnScreen: () => void;

  demoMode: boolean;
  setDemoMode: (next: boolean) => void;
  workspaceId: string;
  setWorkspaceId: (id: string) => void;

  // Cross-screen Lineage & Observation selection (strictly isolated per workspace)
  lineages: OrganoidLineage[];
  localLineages: OrganoidLineage[];
  selectedLineageId: string;
  setSelectedLineageId: (orgId: string) => void;
  selectedObservationId: string;
  setSelectedObservationId: (imgId: string) => void;
  openLineageInPassport: (orgId: string) => void;
  openObservationInScreen: (imgId: string, target: ScreenId, returnFrom?: ScreenId) => void;
  allActiveObservations: OrganoidObservation[];
  allDemoObservations: OrganoidObservation[];

  // Assay Sentinel State (isolated per workspace; 96-well plate starts unassigned 0/96)
  experimentPlan: ExperimentPlan;
  setExperimentPlan: React.Dispatch<React.SetStateAction<ExperimentPlan>>;
  conditions: ExperimentalCondition[];
  addCondition: (cond: Omit<ExperimentalCondition, 'id'>) => ExperimentalCondition;
  updateCondition: (cond: ExperimentalCondition) => void;
  duplicateCondition: (condId: string) => void;
  deleteCondition: (condId: string) => void;
  plateAssignments: Record<WellId, string>;
  assignWellsToCondition: (wells: WellId[], condId: string) => void;
  clearWells: (wells: WellId[]) => void;
  clearAllWells: () => void;
  applyRandomisedPlate: (previewMap: Record<WellId, string>) => void;
  randomisationApplied: boolean;
  randomisationInvalidatedReason: string | null;
  concentrationConfig: ConcentrationSeriesConfig;
  setConcentrationConfig: React.Dispatch<React.SetStateAction<ConcentrationSeriesConfig>>;

  // Trust Gate Local Staged Files & Parsed Manifest (belongs strictly to Local Research state)
  stagedFiles: StagedFile[];
  stageLocalFiles: (files: FileList | File[]) => Promise<void>;
  removeStagedFile: (fileId: string) => void;
  clearStagedFiles: () => void;
  reconciliation: ManifestReconciliation;

  // Dual-Zone Vision State
  visionLayers: VisionLayerState;
  setVisionLayers: React.Dispatch<React.SetStateAction<VisionLayerState>>;
  visionZoom: number;
  setVisionZoom: React.Dispatch<React.SetStateAction<number>>;
  visionContrast: number;
  setVisionContrast: React.Dispatch<React.SetStateAction<number>>;
  visionBrightness: number;
  setVisionBrightness: React.Dispatch<React.SetStateAction<number>>;
  visionThreshold: number;
  setVisionThreshold: React.Dispatch<React.SetStateAction<number>>;

  // Failure Autopsy & Evidence Navigator cross-screen state
  activeAutopsyLayerId: string;
  setActiveAutopsyLayerId: (id: string) => void;
  selectedEvidenceNodeId: string | null;
  setSelectedEvidenceNodeId: (id: string | null) => void;
  focusedECarfaDim: ECarfaDimensionId | null;
  setFocusedECarfaDim: (dim: ECarfaDimensionId | null) => void;
  localEvidenceGraph: { nodes: EvidenceNode[]; edges: EvidenceEdge[] };
  localFailureAudit: FailureAutopsyCase | null;

  // Reports & Export State
  selectedReportSections: ReportSectionId[];
  toggleReportSection: (id: ReportSectionId) => void;
  resetReportSections: () => void;
  lastGeneratedReportMeta: { id: string; timestamp: string; format: string } | null;
  setLastGeneratedReportMeta: (meta: { id: string; timestamp: string; format: string } | null) => void;

  // Global E-CARFA Live Dimensions
  ecarfaDimensions: ECarfaDimension[];

  // Global UI Modals & Notifications
  glossaryOpen: boolean;
  setGlossaryOpen: (open: boolean) => void;
  notificationsOpen: boolean;
  setNotificationsOpen: (open: boolean) => void;
  toasts: ToastItem[];
  pushToast: (title: string, detail?: string, tone?: ToastItem['tone']) => void;
  dismissToast: (id: string) => void;
}

const NeurotraceContext = createContext<NeurotraceContextValue | null>(null);

const DEFAULT_REPORT_SECTIONS: ReportSectionId[] = ALL_REPORT_SECTIONS.map((s) => s.id);

export const NeurotraceProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [activeScreen, setActiveScreen] = useState<ScreenId>('command-centre');
  const [returnScreen, setReturnScreen] = useState<ScreenId | null>(null);

  const [demoMode, setDemoModeState] = useState<boolean>(true);
  const [workspaceId, setWorkspaceId] = useState<string>(DEMO_WORKSPACES[0].id);

  // Strictly isolated workspace state: Synthetic Demonstration vs Local User-Imported Research
  const [syntheticWorkspace, setSyntheticWorkspace] = useState<WorkspaceState>(() =>
    createSyntheticWorkspaceState()
  );
  const [localWorkspace, setLocalWorkspace] = useState<WorkspaceState>(() =>
    createLocalWorkspaceState()
  );

  // Trust Gate local user-data state — starts genuinely empty (0 files)
  const [stagedFiles, setStagedFiles] = useState<StagedFile[]>([]);
  const [manifestFilename, setManifestFilename] = useState<string | null>(null);
  const [parsedManifestRows, setParsedManifestRows] = useState<ManifestRow[]>([]);
  const [manifestParseErrors, setManifestParseErrors] = useState<string[]>([]);
  const [manifestFatalHeaderError, setManifestFatalHeaderError] = useState<boolean>(false);

  // Dual-Zone Vision state
  const [visionLayers, setVisionLayers] = useState<VisionLayerState>({
    original: true,
    outerBoundary: true,
    darkCoreCandidate: true,
    annotations: true,
    scaleBar: true,
    inspectionNotes: false,
  });
  const [visionZoom, setVisionZoom] = useState<number>(1);
  const [visionContrast, setVisionContrast] = useState<number>(100);
  const [visionBrightness, setVisionBrightness] = useState<number>(100);
  const [visionThreshold, setVisionThreshold] = useState<number>(52);

  // Failure Autopsy & Evidence Navigator state
  const [activeAutopsyLayerId, setActiveAutopsyLayerId] = useState<string>('FA-L2');
  const [focusedECarfaDim, setFocusedECarfaDim] = useState<ECarfaDimensionId | null>(null);

  // Reports & Export state
  const [selectedReportSections, setSelectedReportSections] =
    useState<ReportSectionId[]>(DEFAULT_REPORT_SECTIONS);
  const [lastGeneratedReportMeta, setLastGeneratedReportMeta] = useState<{
    id: string;
    timestamp: string;
    format: string;
  } | null>(null);

  // Global UI state
  const [glossaryOpen, setGlossaryOpen] = useState<boolean>(false);
  const [notificationsOpen, setNotificationsOpen] = useState<boolean>(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const activeWorkspace = demoMode ? syntheticWorkspace : localWorkspace;

  const updateActiveWorkspace = useCallback(
    (updater: (prev: WorkspaceState) => WorkspaceState) => {
      if (demoMode) {
        setSyntheticWorkspace(updater);
      } else {
        setLocalWorkspace(updater);
      }
    },
    [demoMode]
  );

  const pushToast = useCallback(
    (title: string, detail?: string, tone: ToastItem['tone'] = 'neutral') => {
      const id = `toast-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
      setToasts((prev) => [...prev.slice(-2), { id, title, detail, tone }]);
      window.setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 4200);
    },
    []
  );

  const dismissToast = useCallback((id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const navigateTo = useCallback(
    (screen: ScreenId, options?: { returnFrom?: ScreenId }) => {
      if (options?.returnFrom) {
        setReturnScreen(options.returnFrom);
      } else if (screen === returnScreen) {
        setReturnScreen(null);
      }
      setActiveScreen(screen);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    },
    [returnScreen]
  );

  const clearReturnScreen = useCallback(() => setReturnScreen(null), []);

  const setDemoMode = useCallback(
    (next: boolean) => {
      setDemoModeState(next);
      pushToast(
        next ? 'Synthetic demo workspace enabled' : 'Switched to isolated Local Research Workspace',
        next
          ? 'Synthetic NT-402 records are visibly labelled and isolated from local imported data.'
          : 'Local workspace is isolated from synthetic demonstration state. Only your local conditions and imported files appear.',
        next ? 'caution' : 'neutral'
      );
    },
    [pushToast]
  );

  // Reconciliation & Real Manifest-to-Lineage Hydration (strictly for local data)
  const reconciliation = useMemo(
    () =>
      reconcileManifestWithFiles(
        manifestFilename,
        parsedManifestRows,
        stagedFiles,
        manifestParseErrors,
        manifestFatalHeaderError
      ),
    [
      manifestFilename,
      parsedManifestRows,
      stagedFiles,
      manifestParseErrors,
      manifestFatalHeaderError,
    ]
  );

  const localLineages = useMemo(
    () =>
      hydrateLocalLineages(
        reconciliation.rows,
        stagedFiles,
        localWorkspace.experimentPlan.id
      ),
    [reconciliation.rows, stagedFiles, localWorkspace.experimentPlan.id]
  );

  const unlinkedLocalObservations = useMemo(
    () => buildUnlinkedStagedImageObservations(stagedFiles, localLineages),
    [stagedFiles, localLineages]
  );

  const allDemoObservations = useMemo(
    () => SYNTHETIC_LINEAGES.flatMap((l) => l.observations),
    []
  );

  const allLocalObservations = useMemo(
    () => [
      ...localLineages.flatMap((l) => l.observations),
      ...unlinkedLocalObservations,
    ],
    [localLineages, unlinkedLocalObservations]
  );

  const lineages = demoMode ? SYNTHETIC_LINEAGES : localLineages;
  const allActiveObservations = demoMode ? allDemoObservations : allLocalObservations;

  // Ensure selected lineage & observation stay coherent with active workspace's available records
  const resolvedSelectedLineageId = useMemo(() => {
    const current = activeWorkspace.selectedLineageId;
    if (current && lineages.some((l) => l.org_id === current)) {
      return current;
    }
    return lineages[0]?.org_id ?? '';
  }, [activeWorkspace.selectedLineageId, lineages]);

  const resolvedSelectedObservationId = useMemo(() => {
    const current = activeWorkspace.selectedObservationId;
    if (current && allActiveObservations.some((o) => o.img_id === current)) {
      return current;
    }
    return allActiveObservations[0]?.img_id ?? '';
  }, [activeWorkspace.selectedObservationId, allActiveObservations]);

  const setSelectedLineageId = useCallback(
    (orgId: string) => {
      updateActiveWorkspace((prev) => ({ ...prev, selectedLineageId: orgId }));
    },
    [updateActiveWorkspace]
  );

  const setSelectedObservationId = useCallback(
    (imgId: string) => {
      updateActiveWorkspace((prev) => ({ ...prev, selectedObservationId: imgId }));
    },
    [updateActiveWorkspace]
  );

  const setSelectedEvidenceNodeId = useCallback(
    (nodeId: string | null) => {
      updateActiveWorkspace((prev) => ({
        ...prev,
        selectedEvidenceNodeId: nodeId ?? '',
      }));
    },
    [updateActiveWorkspace]
  );

  const openLineageInPassport = useCallback(
    (orgId: string) => {
      const targetList = demoMode ? SYNTHETIC_LINEAGES : localLineages;
      const found = targetList.find((l) => l.org_id === orgId);
      updateActiveWorkspace((prev) => ({
        ...prev,
        selectedLineageId: orgId,
        selectedObservationId:
          found && found.observations.length > 0
            ? found.observations[found.observations.length - 1].img_id
            : prev.selectedObservationId,
      }));
      navigateTo('organoid-passport');
    },
    [demoMode, localLineages, updateActiveWorkspace, navigateTo]
  );

  const openObservationInScreen = useCallback(
    (imgId: string, target: ScreenId, returnFrom?: ScreenId) => {
      const targetList = demoMode ? SYNTHETIC_LINEAGES : localLineages;
      const owner = targetList.find((l) =>
        l.observations.some((o) => o.img_id === imgId)
      );
      updateActiveWorkspace((prev) => ({
        ...prev,
        selectedObservationId: imgId,
        selectedLineageId: owner ? owner.org_id : prev.selectedLineageId,
      }));
      navigateTo(target, returnFrom ? { returnFrom } : undefined);
    },
    [demoMode, localLineages, updateActiveWorkspace, navigateTo]
  );

  // Isolated Assay Sentinel State setters
  const setExperimentPlan: React.Dispatch<React.SetStateAction<ExperimentPlan>> = useCallback(
    (updater) => {
      updateActiveWorkspace((prev) => ({
        ...prev,
        experimentPlan:
          typeof updater === 'function' ? updater(prev.experimentPlan) : updater,
      }));
    },
    [updateActiveWorkspace]
  );

  const setConcentrationConfig: React.Dispatch<React.SetStateAction<ConcentrationSeriesConfig>> =
    useCallback(
      (updater) => {
        updateActiveWorkspace((prev) => ({
          ...prev,
          concentrationConfig:
            typeof updater === 'function' ? updater(prev.concentrationConfig) : updater,
        }));
      },
      [updateActiveWorkspace]
    );

  // Condition CRUD (strictly isolated to active workspace + randomisation invalidation)
  const addCondition = useCallback(
    (cond: Omit<ExperimentalCondition, 'id'>) => {
      const nextNum = activeWorkspace.conditions.length + 1;
      const created: ExperimentalCondition = {
        ...cond,
        id: `${demoMode ? 'COND' : 'LCOND'}-${String(nextNum).padStart(2, '0')}-${Math.random().toString(36).slice(2, 4).toUpperCase()}`,
      };
      updateActiveWorkspace((prev) => ({
        ...prev,
        conditions: [...prev.conditions, created],
      }));
      pushToast('Condition created', `${created.name} added to Assay Sentinel.`, 'success');
      return created;
    },
    [activeWorkspace.conditions.length, demoMode, updateActiveWorkspace, pushToast]
  );

  const updateCondition = useCallback(
    (updated: ExperimentalCondition) => {
      const prevWasRandomised = activeWorkspace.randomisationApplied;
      const nextWs = applyUpdateCondition(activeWorkspace, updated);
      updateActiveWorkspace((prev) => applyUpdateCondition(prev, updated));
      if (prevWasRandomised && !nextWs.randomisationApplied) {
        pushToast(
          'Condition updated — randomisation invalidated',
          `${updated.name} changed after randomisation; re-apply seeded randomisation before execution.`,
          'caution'
        );
      } else {
        pushToast('Condition updated', `${updated.name} metadata saved.`, 'success');
      }
    },
    [activeWorkspace, updateActiveWorkspace, pushToast]
  );

  const duplicateCondition = useCallback(
    (condId: string) => {
      const target = activeWorkspace.conditions.find((c) => c.id === condId);
      if (!target) return;
      const copy: ExperimentalCondition = {
        ...target,
        id: `${demoMode ? 'COND' : 'LCOND'}-${String(activeWorkspace.conditions.length + 1).padStart(2, '0')}-${Math.random().toString(36).slice(2, 4).toUpperCase()}`,
        name: `${target.name} (Copy)`,
      };
      updateActiveWorkspace((prev) => ({
        ...prev,
        conditions: [...prev.conditions, copy],
      }));
      pushToast('Condition duplicated', copy.name, 'neutral');
    },
    [activeWorkspace.conditions, demoMode, updateActiveWorkspace, pushToast]
  );

  const deleteCondition = useCallback(
    (condId: string) => {
      const target = activeWorkspace.conditions.find((c) => c.id === condId);
      const prevWasRandomised = activeWorkspace.randomisationApplied;
      const nextWs = applyDeleteCondition(activeWorkspace, condId);
      updateActiveWorkspace((prev) => applyDeleteCondition(prev, condId));
      if (target) {
        pushToast(
          prevWasRandomised && !nextWs.randomisationApplied
            ? 'Condition removed — randomisation invalidated'
            : 'Condition removed',
          `${target.name} and its plate assignments were cleared.`,
          'caution'
        );
      }
    },
    [activeWorkspace, updateActiveWorkspace, pushToast]
  );

  const assignWellsToCondition = useCallback(
    (wells: WellId[], condId: string) => {
      if (wells.length === 0) return;
      updateActiveWorkspace((prev) => applyWellAssignment(prev, wells, condId));
    },
    [updateActiveWorkspace]
  );

  const clearWells = useCallback(
    (wells: WellId[]) => {
      if (wells.length === 0) return;
      updateActiveWorkspace((prev) => applyClearWells(prev, wells));
    },
    [updateActiveWorkspace]
  );

  const clearAllWells = useCallback(() => {
    updateActiveWorkspace((prev) => applyClearAllWells(prev));
    pushToast('Plate cleared', 'All 96 wells reset to unassigned state.', 'neutral');
  }, [updateActiveWorkspace, pushToast]);

  const applyRandomisedPlate = useCallback(
    (previewMap: Record<WellId, string>) => {
      updateActiveWorkspace((prev) => applyRandomisedLayout(prev, previewMap));
      pushToast(
        'Randomised allocation applied',
        `${Object.keys(previewMap).length} planned wells allocated using reproducible seed.`,
        'success'
      );
    },
    [updateActiveWorkspace, pushToast]
  );

  // Local file staging in Trust Gate (genuine RFC-4180 CSV parsing + real JPEG/PNG preview with safeguards)
  const stageLocalFiles = useCallback(
    async (fileInput: FileList | File[]) => {
      const filesArray = Array.from(fileInput);
      if (filesArray.length === 0) return;

      const added: StagedFile[] = [];
      let hadFatalManifestError = false;
      let parsedManifestRowCount = 0;

      for (const file of filesArray) {
        const category = classifyFileCategory(file.name);
        const nowIso = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const initialEligibility = evaluateMeasurementEligibility({
          category,
          hasMatchedImage: category === 'jpeg-image' || category === 'png-image',
          hasMatchedMask: false,
          maskDecoded: false,
          pixelScaleUmPerPx: null,
          scaleVerified: false,
        });

        const base: StagedFile = {
          id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          sizeBytes: file.size,
          category,
          status: 'Staged',
          importedAt: `Today ${nowIso}`,
          measurementEligible: initialEligibility.measurementEligible,
          measurementIneligibilityReasons: initialEligibility.reasons,
          pixelScaleUmPerPx: null,
          scaleVerified: false,
          enhancementHistory: ['Original file preserved untouched'],
        };

        if (category === 'csv-manifest') {
          try {
            const text = await file.text();
            const parsed = parseCsvManifest(text);
            if (parsed.fatalError) {
              hadFatalManifestError = true;
              base.status = 'Parse error';
              base.rowCount = 0;
              base.parseMessage = parsed.errors[0] ?? 'Manifest failed required header validation.';
              setManifestFilename(file.name);
              setParsedManifestRows([]);
              setManifestParseErrors(parsed.errors);
              setManifestFatalHeaderError(true);
            } else {
              base.status = 'Parsed locally';
              base.rowCount = parsed.rows.length;
              parsedManifestRowCount = parsed.rows.length;
              const notes = [...parsed.errors, ...parsed.warnings];
              base.parseMessage =
                notes.length > 0
                  ? `Parsed ${parsed.rows.length} valid row(s) (${notes.length} note/warning: ${notes[0]})`
                  : `Parsed ${parsed.rows.length} valid observation row(s) grouped by org_id.`;
              setManifestFilename(file.name);
              setParsedManifestRows(parsed.rows);
              setManifestParseErrors(parsed.errors);
              setManifestFatalHeaderError(false);
            }
          } catch {
            hadFatalManifestError = true;
            base.status = 'Parse error';
            base.parseMessage = 'Unable to read CSV text in browser.';
            setManifestParseErrors(['Unable to read CSV text in browser.']);
            setManifestFatalHeaderError(true);
          }
        } else if (category === 'jpeg-image' || category === 'png-image') {
          base.previewUrl = URL.createObjectURL(file);
          base.status = 'Preview ready';
          // Priority 3 safeguard: a browser-previewable JPEG/PNG is NEVER automatically measurement eligible
          base.measurementEligible = false;
          base.parseMessage =
            'Browser preview ready — NOT measurement eligible (requires matched decoded mask and verified µm/px calibration).';
        } else if (category === 'tiff-image') {
          base.status = 'Unsupported in browser';
          base.measurementEligible = false;
          base.parseMessage =
            'TIFF file staged as inventory only. Browser runtime does not implement a TIFF decoder.';
        } else if (category === 'numpy-mask') {
          base.status = 'Unsupported in browser';
          base.measurementEligible = false;
          base.parseMessage =
            'NumPy mask staged for filename reconciliation only. Browser runtime does not decode binary .npy/.npz arrays.';
        } else {
          base.status = 'Staged';
          base.measurementEligible = false;
          base.parseMessage = 'Metadata file staged locally.';
        }

        added.push(base);
      }

      setStagedFiles((prev) => [...prev, ...added]);

      if (hadFatalManifestError) {
        pushToast(
          'CSV manifest rejected — missing required headers',
          'Required columns `org_id` and `img_id` must be present. Zero rows were imported.',
          'caution'
        );
      } else if (parsedManifestRowCount > 0) {
        pushToast(
          `Hydrated ${parsedManifestRowCount} manifest observation(s)`,
          demoMode
            ? 'Switch Synthetic Demo Workspace OFF to inspect your hydrated local lineages across all screens.'
            : 'Open Organoid Passport, Dual-Zone Vision, or Phenotype to inspect your hydrated local lineages.',
          'success'
        );
      } else {
        pushToast(
          `Staged ${added.length} local file${added.length > 1 ? 's' : ''}`,
          'Files remain strictly in browser memory. Previewed images are not measurement eligible until mask & calibration are verified.',
          'success'
        );
      }
    },
    [pushToast, demoMode]
  );

  const removeStagedFile = useCallback(
    (fileId: string) => {
      setStagedFiles((prev) => {
        const target = prev.find((f) => f.id === fileId);
        if (target?.previewUrl) {
          URL.revokeObjectURL(target.previewUrl);
        }
        if (target && target.name === manifestFilename) {
          setManifestFilename(null);
          setParsedManifestRows([]);
          setManifestParseErrors([]);
          setManifestFatalHeaderError(false);
        }
        return prev.filter((f) => f.id !== fileId);
      });
    },
    [manifestFilename]
  );

  const clearStagedFiles = useCallback(() => {
    stagedFiles.forEach((f) => {
      if (f.previewUrl) URL.revokeObjectURL(f.previewUrl);
    });
    setStagedFiles([]);
    setManifestFilename(null);
    setParsedManifestRows([]);
    setManifestParseErrors([]);
    setManifestFatalHeaderError(false);
    pushToast('Local staged files cleared', 'Imported counts returned to 0.', 'neutral');
  }, [stagedFiles, pushToast]);

  const ecarfaDimensions: ECarfaDimension[] = useMemo(
    () =>
      evaluateECarfaDimensions({
        demoMode,
        experimentPlan: activeWorkspace.experimentPlan,
        conditions: activeWorkspace.conditions,
        plateAssignments: activeWorkspace.plateAssignments,
        concentrationConfig: activeWorkspace.concentrationConfig,
        stagedFiles,
        reconciliation,
        randomisationApplied: activeWorkspace.randomisationApplied,
        randomisationInvalidatedReason: activeWorkspace.randomisationInvalidatedReason,
        localLineages,
      }),
    [
      demoMode,
      activeWorkspace.experimentPlan,
      activeWorkspace.conditions,
      activeWorkspace.plateAssignments,
      activeWorkspace.concentrationConfig,
      activeWorkspace.randomisationApplied,
      activeWorkspace.randomisationInvalidatedReason,
      stagedFiles,
      reconciliation,
      localLineages,
    ]
  );

  const localEcarfaForAudit = useMemo(
    () =>
      evaluateECarfaDimensions({
        demoMode: false,
        experimentPlan: localWorkspace.experimentPlan,
        conditions: localWorkspace.conditions,
        plateAssignments: localWorkspace.plateAssignments,
        concentrationConfig: localWorkspace.concentrationConfig,
        stagedFiles,
        reconciliation,
        randomisationApplied: localWorkspace.randomisationApplied,
        randomisationInvalidatedReason: localWorkspace.randomisationInvalidatedReason,
        localLineages,
      }),
    [
      localWorkspace.experimentPlan,
      localWorkspace.conditions,
      localWorkspace.plateAssignments,
      localWorkspace.concentrationConfig,
      localWorkspace.randomisationApplied,
      localWorkspace.randomisationInvalidatedReason,
      stagedFiles,
      reconciliation,
      localLineages,
    ]
  );

  const localEvidenceGraph = useMemo(
    () =>
      buildLocalEvidenceGraph({
        experimentPlan: localWorkspace.experimentPlan,
        conditions: localWorkspace.conditions,
        plateAssignments: localWorkspace.plateAssignments,
        randomisationApplied: localWorkspace.randomisationApplied,
        stagedFiles,
        reconciliation,
        localLineages,
        ecarfaDimensions: localEcarfaForAudit,
      }),
    [
      localWorkspace.experimentPlan,
      localWorkspace.conditions,
      localWorkspace.plateAssignments,
      localWorkspace.randomisationApplied,
      stagedFiles,
      reconciliation,
      localLineages,
      localEcarfaForAudit,
    ]
  );

  const localFailureAudit = useMemo(
    () =>
      buildLocalFailureAudit({
        experimentPlan: localWorkspace.experimentPlan,
        conditions: localWorkspace.conditions,
        plateAssignments: localWorkspace.plateAssignments,
        randomisationApplied: localWorkspace.randomisationApplied,
        stagedFiles,
        reconciliation,
        localLineages,
        ecarfaDimensions: localEcarfaForAudit,
      }),
    [
      localWorkspace.experimentPlan,
      localWorkspace.conditions,
      localWorkspace.plateAssignments,
      localWorkspace.randomisationApplied,
      stagedFiles,
      reconciliation,
      localLineages,
      localEcarfaForAudit,
    ]
  );

  const toggleReportSection = useCallback((id: ReportSectionId) => {
    setSelectedReportSections((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  }, []);

  const resetReportSections = useCallback(() => {
    setSelectedReportSections(DEFAULT_REPORT_SECTIONS);
    setLastGeneratedReportMeta(null);
    pushToast('Report configuration reset', 'All 14 auditable sections selected.', 'neutral');
  }, [pushToast]);

  const value: NeurotraceContextValue = {
    activeScreen,
    navigateTo,
    returnScreen,
    clearReturnScreen,
    demoMode,
    setDemoMode,
    workspaceId,
    setWorkspaceId,
    lineages,
    localLineages,
    selectedLineageId: resolvedSelectedLineageId,
    setSelectedLineageId,
    selectedObservationId: resolvedSelectedObservationId,
    setSelectedObservationId,
    openLineageInPassport,
    openObservationInScreen,
    allActiveObservations,
    allDemoObservations,
    experimentPlan: activeWorkspace.experimentPlan,
    setExperimentPlan,
    conditions: activeWorkspace.conditions,
    addCondition,
    updateCondition,
    duplicateCondition,
    deleteCondition,
    plateAssignments: activeWorkspace.plateAssignments,
    assignWellsToCondition,
    clearWells,
    clearAllWells,
    applyRandomisedPlate,
    randomisationApplied: activeWorkspace.randomisationApplied,
    randomisationInvalidatedReason: activeWorkspace.randomisationInvalidatedReason,
    concentrationConfig: activeWorkspace.concentrationConfig,
    setConcentrationConfig,
    stagedFiles,
    stageLocalFiles,
    removeStagedFile,
    clearStagedFiles,
    reconciliation,
    visionLayers,
    setVisionLayers,
    visionZoom,
    setVisionZoom,
    visionContrast,
    setVisionContrast,
    visionBrightness,
    setVisionBrightness,
    visionThreshold,
    setVisionThreshold,
    activeAutopsyLayerId,
    setActiveAutopsyLayerId,
    selectedEvidenceNodeId: activeWorkspace.selectedEvidenceNodeId || null,
    setSelectedEvidenceNodeId,
    focusedECarfaDim,
    setFocusedECarfaDim,
    localEvidenceGraph,
    localFailureAudit,
    selectedReportSections,
    toggleReportSection,
    resetReportSections,
    lastGeneratedReportMeta,
    setLastGeneratedReportMeta,
    ecarfaDimensions,
    glossaryOpen,
    setGlossaryOpen,
    notificationsOpen,
    setNotificationsOpen,
    toasts,
    pushToast,
    dismissToast,
  };

  return (
    <NeurotraceContext.Provider value={value}>{children}</NeurotraceContext.Provider>
  );
};

export function useNeurotrace(): NeurotraceContextValue {
  const ctx = useContext(NeurotraceContext);
  if (!ctx) {
    throw new Error('useNeurotrace must be used within NeurotraceProvider');
  }
  return ctx;
}
