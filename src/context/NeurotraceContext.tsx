import React, { createContext, useCallback, useContext, useMemo, useState } from 'react';
import type {
  ConcentrationSeriesConfig,
  ECarfaDimension,
  ECarfaDimensionId,
  ExperimentalCondition,
  ExperimentPlan,
  ManifestReconciliation,
  ManifestRow,
  OrganoidLineage,
  OrganoidObservation,
  ReportSectionId,
  ScreenId,
  StagedFile,
  ToastItem,
  WellId,
} from '../types/neurotrace';
import {
  ALL_REPORT_SECTIONS,
  DEMO_WORKSPACES,
  INITIAL_CONCENTRATION_CONFIG,
  INITIAL_CONDITIONS,
  INITIAL_EXPERIMENT_PLAN,
  SYNTHETIC_LINEAGES,
} from '../data/syntheticDemoData';
import { evaluateECarfaDimensions } from '../logic/ecarfaEngine';
import {
  classifyFileCategory,
  parseCsvManifest,
  reconcileManifestWithFiles,
} from '../logic/manifestParser';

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

  // Cross-screen Lineage & Observation selection
  lineages: OrganoidLineage[];
  selectedLineageId: string;
  setSelectedLineageId: (orgId: string) => void;
  selectedObservationId: string;
  setSelectedObservationId: (imgId: string) => void;
  openLineageInPassport: (orgId: string) => void;
  openObservationInScreen: (imgId: string, target: ScreenId, returnFrom?: ScreenId) => void;
  allDemoObservations: OrganoidObservation[];

  // Assay Sentinel State (96-well plate starts unassigned: 0/96)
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
  concentrationConfig: ConcentrationSeriesConfig;
  setConcentrationConfig: React.Dispatch<React.SetStateAction<ConcentrationSeriesConfig>>;

  // Trust Gate Local Staged Files & Parsed Manifest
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

  const [selectedLineageId, setSelectedLineageId] = useState<string>('DEMO-ORG-001');
  const [selectedObservationId, setSelectedObservationId] = useState<string>('DEMO-IMG-004');

  // Assay Sentinel state — starts with 0 / 96 wells assigned per specification
  const [experimentPlan, setExperimentPlan] = useState<ExperimentPlan>(INITIAL_EXPERIMENT_PLAN);
  const [conditions, setConditions] = useState<ExperimentalCondition[]>(INITIAL_CONDITIONS);
  const [plateAssignments, setPlateAssignments] = useState<Record<WellId, string>>({});
  const [randomisationApplied, setRandomisationApplied] = useState<boolean>(false);
  const [concentrationConfig, setConcentrationConfig] = useState<ConcentrationSeriesConfig>(
    INITIAL_CONCENTRATION_CONFIG
  );

  // Trust Gate local user-data state — starts genuinely empty (0 files)
  const [stagedFiles, setStagedFiles] = useState<StagedFile[]>([]);
  const [manifestFilename, setManifestFilename] = useState<string | null>(null);
  const [parsedManifestRows, setParsedManifestRows] = useState<ManifestRow[]>([]);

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
  const [selectedEvidenceNodeId, setSelectedEvidenceNodeId] = useState<string | null>('N-ACQ');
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
        next ? 'Synthetic demo workspace enabled' : 'Switched to local empty-data workspace',
        next
          ? 'Illustrative synthetic records are visibly labelled and separated from published source context.'
          : 'Synthetic records hidden. Local imported file counts reflect genuine browser state.',
        next ? 'caution' : 'neutral'
      );
    },
    [pushToast]
  );

  const allDemoObservations = useMemo(
    () => SYNTHETIC_LINEAGES.flatMap((l) => l.observations),
    []
  );

  const openLineageInPassport = useCallback(
    (orgId: string) => {
      setSelectedLineageId(orgId);
      const found = SYNTHETIC_LINEAGES.find((l) => l.org_id === orgId);
      if (found && found.observations.length > 0) {
        setSelectedObservationId(found.observations[found.observations.length - 1].img_id);
      }
      navigateTo('organoid-passport');
    },
    [navigateTo]
  );

  const openObservationInScreen = useCallback(
    (imgId: string, target: ScreenId, returnFrom?: ScreenId) => {
      setSelectedObservationId(imgId);
      const owner = SYNTHETIC_LINEAGES.find((l) =>
        l.observations.some((o) => o.img_id === imgId)
      );
      if (owner) {
        setSelectedLineageId(owner.org_id);
      }
      navigateTo(target, returnFrom ? { returnFrom } : undefined);
    },
    [navigateTo]
  );

  // Condition CRUD
  const addCondition = useCallback(
    (cond: Omit<ExperimentalCondition, 'id'>) => {
      const nextNum = conditions.length + 1;
      const created: ExperimentalCondition = {
        ...cond,
        id: `COND-${String(nextNum).padStart(2, '0')}-${Math.random().toString(36).slice(2, 4).toUpperCase()}`,
      };
      setConditions((prev) => [...prev, created]);
      pushToast('Condition created', `${created.name} added to Assay Sentinel.`, 'success');
      return created;
    },
    [conditions.length, pushToast]
  );

  const updateCondition = useCallback(
    (updated: ExperimentalCondition) => {
      setConditions((prev) => prev.map((c) => (c.id === updated.id ? updated : c)));
      pushToast('Condition updated', `${updated.name} metadata saved.`, 'success');
    },
    [pushToast]
  );

  const duplicateCondition = useCallback(
    (condId: string) => {
      const target = conditions.find((c) => c.id === condId);
      if (!target) return;
      const copy: ExperimentalCondition = {
        ...target,
        id: `COND-${String(conditions.length + 1).padStart(2, '0')}-${Math.random().toString(36).slice(2, 4).toUpperCase()}`,
        name: `${target.name} (Copy)`,
      };
      setConditions((prev) => [...prev, copy]);
      pushToast('Condition duplicated', copy.name, 'neutral');
    },
    [conditions, pushToast]
  );

  const deleteCondition = useCallback(
    (condId: string) => {
      const target = conditions.find((c) => c.id === condId);
      setConditions((prev) => prev.filter((c) => c.id !== condId));
      setPlateAssignments((prev) => {
        const next: Record<WellId, string> = {};
        for (const [well, assignedId] of Object.entries(prev)) {
          if (assignedId !== condId) next[well] = assignedId;
        }
        return next;
      });
      if (target) {
        pushToast('Condition removed', `${target.name} and its plate assignments cleared.`, 'caution');
      }
    },
    [conditions, pushToast]
  );

  const assignWellsToCondition = useCallback(
    (wells: WellId[], condId: string) => {
      if (wells.length === 0) return;
      setPlateAssignments((prev) => {
        const next = { ...prev };
        for (const w of wells) {
          next[w] = condId;
        }
        return next;
      });
      setRandomisationApplied(false);
    },
    []
  );

  const clearWells = useCallback((wells: WellId[]) => {
    setPlateAssignments((prev) => {
      const next = { ...prev };
      for (const w of wells) {
        delete next[w];
      }
      return next;
    });
  }, []);

  const clearAllWells = useCallback(() => {
    setPlateAssignments({});
    setRandomisationApplied(false);
    pushToast('Plate cleared', 'All 96 wells reset to unassigned state.', 'neutral');
  }, [pushToast]);

  const applyRandomisedPlate = useCallback(
    (previewMap: Record<WellId, string>) => {
      setPlateAssignments(previewMap);
      setRandomisationApplied(true);
      pushToast(
        'Randomised allocation applied',
        `${Object.keys(previewMap).length} planned wells allocated using reproducible seed.`,
        'success'
      );
    },
    [pushToast]
  );

  // Local file staging in Trust Gate (genuine browser parsing for CSV + preview for JPEG/PNG)
  const stageLocalFiles = useCallback(
    async (fileInput: FileList | File[]) => {
      const filesArray = Array.from(fileInput);
      if (filesArray.length === 0) return;

      const added: StagedFile[] = [];

      for (const file of filesArray) {
        const category = classifyFileCategory(file.name);
        const nowIso = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const base: StagedFile = {
          id: `file-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          name: file.name,
          sizeBytes: file.size,
          category,
          status: 'Staged',
          importedAt: `Today ${nowIso}`,
          measurementEligible: false,
          enhancementHistory: ['Original file preserved untouched'],
        };

        if (category === 'csv-manifest') {
          try {
            const text = await file.text();
            const parsed = parseCsvManifest(text);
            if (parsed.errors.length > 0 && parsed.rows.length === 0) {
              base.status = 'Parse error';
              base.parseMessage = parsed.errors[0];
            } else {
              base.status = 'Parsed locally';
              base.rowCount = parsed.rows.length;
              base.parseMessage =
                parsed.errors.length > 0
                  ? `Parsed ${parsed.rows.length} rows with note: ${parsed.errors[0]}`
                  : `Parsed ${parsed.rows.length} observation row(s) from CSV manifest.`;
              setManifestFilename(file.name);
              setParsedManifestRows(parsed.rows);
            }
          } catch {
            base.status = 'Parse error';
            base.parseMessage = 'Unable to read CSV text in browser.';
          }
        } else if (category === 'jpeg-image' || category === 'png-image') {
          base.previewUrl = URL.createObjectURL(file);
          base.status = 'Preview ready';
          base.measurementEligible = true;
          base.parseMessage = 'Local image preview available; optical QC metrics not yet computed.';
        } else if (category === 'tiff-image') {
          base.status = 'Unsupported in browser';
          base.parseMessage =
            'TIFF file staged. Browser prototype does not run a native TIFF decoder or compute optical QC.';
        } else if (category === 'numpy-mask') {
          base.status = 'Unsupported in browser';
          base.parseMessage =
            'NumPy mask staged for inventory matching. Browser prototype does not decode binary .npy arrays.';
        } else {
          base.status = 'Staged';
          base.parseMessage = 'Metadata file staged locally.';
        }

        added.push(base);
      }

      setStagedFiles((prev) => [...prev, ...added]);
      pushToast(
        `Staged ${added.length} local file${added.length > 1 ? 's' : ''}`,
        'Files remain strictly in browser memory (no external upload).',
        'success'
      );
    },
    [pushToast]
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
    pushToast('Local staged files cleared', 'Imported counts returned to 0.', 'neutral');
  }, [stagedFiles, pushToast]);

  const reconciliation = useMemo(
    () => reconcileManifestWithFiles(manifestFilename, parsedManifestRows, stagedFiles),
    [manifestFilename, parsedManifestRows, stagedFiles]
  );

  const ecarfaDimensions: ECarfaDimension[] = useMemo(
    () =>
      evaluateECarfaDimensions({
        demoMode,
        experimentPlan,
        conditions,
        plateAssignments,
        concentrationConfig,
        stagedFiles,
        reconciliation,
        randomisationApplied,
      }),
    [
      demoMode,
      experimentPlan,
      conditions,
      plateAssignments,
      concentrationConfig,
      stagedFiles,
      reconciliation,
      randomisationApplied,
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
    lineages: demoMode ? SYNTHETIC_LINEAGES : [],
    selectedLineageId,
    setSelectedLineageId,
    selectedObservationId,
    setSelectedObservationId,
    openLineageInPassport,
    openObservationInScreen,
    allDemoObservations,
    experimentPlan,
    setExperimentPlan,
    conditions,
    addCondition,
    updateCondition,
    duplicateCondition,
    deleteCondition,
    plateAssignments,
    assignWellsToCondition,
    clearWells,
    clearAllWells,
    applyRandomisedPlate,
    randomisationApplied,
    concentrationConfig,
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
    selectedEvidenceNodeId,
    setSelectedEvidenceNodeId,
    focusedECarfaDim,
    setFocusedECarfaDim,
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
