import React, { useMemo, useState } from 'react';
import { ArrowUpRight, ExternalLink } from 'lucide-react';
import { useNeurotrace } from '../context/NeurotraceContext';
import { PUBLISHED_DATASET_CONTEXT } from '../data/publishedDataset';
import {
  DEMO_WORKSPACES,
  SYNTHETIC_ACTIVITY_EVENTS,
  SYNTHETIC_FAILURE_CASE,
} from '../data/syntheticDemoData';
import { HeroOrganoidSculpture } from '../components/shared/OrganoidSculpture';
import { ECarfaSummary } from '../components/shared/ECarfaSummary';
import { QcSeverityText } from '../components/shared/StatusLabel';
import { countAssignmentsByCondition } from '../logic/plateEngine';
import type { ScreenId } from '../types/neurotrace';

const QUICK_ACTIONS: { label: string; detail: string; screen: ScreenId }[] = [
  { label: 'Plan an assay', detail: 'Assay Sentinel · 96-well plate', screen: 'assay-sentinel' },
  { label: 'Import a dataset', detail: 'Trust Gate · CSV & images', screen: 'trust-gate' },
  { label: 'Inspect an image', detail: 'Dual-Zone Vision · Layers', screen: 'dual-zone-vision' },
  { label: 'Investigate a result', detail: 'Failure Autopsy · 6 layers', screen: 'failure-autopsy' },
  { label: 'Explore evidence', detail: 'Evidence Navigator · Graph', screen: 'evidence-navigator' },
  { label: 'Generate a report', detail: 'Reports & Export · Preview', screen: 'reports-export' },
];

export const CommandCentreScreen: React.FC = () => {
  const {
    demoMode,
    setDemoMode,
    workspaceId,
    setWorkspaceId,
    experimentPlan,
    lineages,
    allActiveObservations,
    openLineageInPassport,
    openObservationInScreen,
    navigateTo,
    stagedFiles,
    reconciliation,
    plateAssignments,
    conditions,
    ecarfaDimensions,
  } = useNeurotrace();

  const [activityFilter, setActivityFilter] = useState<string>('All');
  const [selectedDaySlot, setSelectedDaySlot] = useState<number | null>(null);

  const activeWorkspace =
    DEMO_WORKSPACES.find((w) => w.id === workspaceId) ?? DEMO_WORKSPACES[0];

  const plateCounts = useMemo(
    () => countAssignmentsByCondition(plateAssignments, conditions),
    [plateAssignments, conditions]
  );

  const localImageCount = stagedFiles.filter(
    (f) =>
      f.category === 'jpeg-image' ||
      f.category === 'png-image' ||
      f.category === 'tiff-image'
  ).length;
  const localMaskCount = stagedFiles.filter((f) => f.category === 'numpy-mask').length;
  const localManifestCount = stagedFiles.filter((f) => f.category === 'csv-manifest').length;

  const filteredActivity = useMemo(() => {
    if (!demoMode) return [];
    if (activityFilter === 'All') return SYNTHETIC_ACTIVITY_EVENTS;
    return SYNTHETIC_ACTIVITY_EVENTS.filter((e) => e.category === activityFilter);
  }, [demoMode, activityFilter]);

  const recentObservations = useMemo(() => {
    const flat = demoMode
      ? lineages.flatMap((l) => l.observations)
      : allActiveObservations;
    return selectedDaySlot !== null
      ? flat.filter((o) => o.day === selectedDaySlot)
      : flat.slice(0, 8);
  }, [demoMode, lineages, allActiveObservations, selectedDaySlot]);

  return (
    <div className="space-y-8">
      {/* Editorial Hero Header */}
      <section className="flex flex-col xl:flex-row xl:items-end justify-between gap-6 pb-6 border-b border-[#D9D5CA]">
        <div className="max-w-3xl">
          <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 font-mono text-[11px] text-[#4E5E57] mb-3">
            <span>NEUROTRACE · THE EVIDENCE ATLAS</span>
            <span aria-hidden="true">/</span>
            <span>{demoMode ? activeWorkspace.experimentId : experimentPlan.id}</span>
            <span aria-hidden="true">/</span>
            <span className={demoMode ? 'text-[#9A6F22]' : 'text-[#356657]'}>
              {demoMode
                ? 'Synthetic demonstration active'
                : lineages.length > 0
                  ? `Local research workspace (${lineages.length} hydrated lineage${lineages.length === 1 ? '' : 's'})`
                  : 'Local research workspace (empty)'}
            </span>
          </div>
          <h1 className="font-serif text-[40px] sm:text-[48px] leading-[1.08] text-[#172923] tracking-tight">
            The evidence behind every observation.
          </h1>
          <p className="font-editorial text-[15px] text-[#3B4C45] mt-3 max-w-2xl leading-relaxed">
            Explore organoid development, experimental integrity, microscopy quality and the
            reliability of screening evidence from one connected research workspace.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          {demoMode ? (
            <div className="flex flex-col gap-1">
              <label htmlFor="cc-experiment-select" className="font-mono text-[10px] text-[#5D6C66]">
                Synthetic demo workspace
              </label>
              <select
                id="cc-experiment-select"
                value={workspaceId}
                onChange={(e) => setWorkspaceId(e.target.value)}
                className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[8px] px-3 py-2 text-[13px] text-[#172923] font-medium"
              >
                {DEMO_WORKSPACES.map((ws) => (
                  <option key={ws.id} value={ws.id}>
                    {ws.experimentId} — {ws.name}
                  </option>
                ))}
              </select>
            </div>
          ) : (
            <div className="flex flex-col gap-1">
              <span className="font-mono text-[10px] text-[#5D6C66]">Local workspace</span>
              <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[8px] px-3 py-2 text-[13px] text-[#172923] font-medium">
                {experimentPlan.id} — {experimentPlan.name || 'Untitled Local Assay'}
              </div>
            </div>
          )}
          <button
            type="button"
            onClick={() => navigateTo('failure-autopsy')}
            className="self-end px-4 py-2 rounded-[8px] bg-[#172923] text-[#FAF8F4] text-[13px] font-medium hover:bg-[#243F36] transition-colors whitespace-nowrap"
          >
            Open Failure Autopsy
          </button>
        </div>
      </section>

      {/* Quick Actions Strip */}
      <nav aria-label="Research workflow shortcuts" className="grid grid-cols-2 md:grid-cols-3 xl:grid-cols-6 gap-3">
        {QUICK_ACTIONS.map((action) => (
          <button
            key={action.screen}
            type="button"
            onClick={() => navigateTo(action.screen)}
            className="group bg-[#FAF8F4] border border-[#D9D5CA] hover:border-[#356657] rounded-[9px] px-4 py-3 text-left transition-colors"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[13px] font-semibold text-[#172923] group-hover:text-[#356657] transition-colors">
                {action.label}
              </span>
              <ArrowUpRight className="w-3.5 h-3.5 text-[#64736C] group-hover:text-[#356657] shrink-0" />
            </div>
            <div className="font-mono text-[11px] text-[#5D6C66] mt-1 truncate">
              {action.detail}
            </div>
          </button>
        ))}
      </nav>

      {/* Asymmetric Main Editorial Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-7 items-start">
        {/* Left/Main Column (7 cols): Sculptural Organoid, Longitudinal Timeline, Lineage Explorer */}
        <div className="xl:col-span-7 space-y-7">
          <HeroOrganoidSculpture
            demoMode={demoMode}
            activeLabel={
              demoMode
                ? 'DEMO-ORG-002 · Day 19 Synthetic Reference Specimen'
                : undefined
            }
          />

          {/* Longitudinal Imaging Day Timeline (Schröter et al. 10 actual imaging days) */}
          <section className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5">
            <div className="flex flex-wrap items-baseline justify-between gap-2 mb-4">
              <div>
                <h2 className="font-serif text-[20px] text-[#172923]">
                  Longitudinal Imaging Timeline
                </h2>
                <p className="text-[12px] text-[#4E5E57] font-editorial mt-0.5">
                  Schema aligned to the ten published imaging days (Days 2–30). Click a day to filter observations without inventing missing time points.
                </p>
              </div>
              {selectedDaySlot !== null && (
                <button
                  type="button"
                  onClick={() => setSelectedDaySlot(null)}
                  className="font-mono text-[11px] text-[#356657] underline underline-offset-4"
                >
                  Show all days
                </button>
              )}
            </div>

            <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
              {PUBLISHED_DATASET_CONTEXT.imagingDays.map((day) => {
                const countForDay = demoMode
                  ? lineages.reduce(
                      (acc, l) => acc + l.observations.filter((o) => o.day === day).length,
                      0
                    )
                  : reconciliation.rows.filter((r) => r.Day === day).length;
                const isActive = selectedDaySlot === day;
                return (
                  <button
                    key={day}
                    type="button"
                    onClick={() => setSelectedDaySlot(isActive ? null : day)}
                    className={`px-2 py-2.5 rounded-[7px] border text-center transition-colors ${
                      isActive
                        ? 'bg-[#172923] border-[#172923] text-[#FAF8F4]'
                        : 'bg-[#F3F0E7]/70 border-[#D9D5CA] text-[#172923] hover:border-[#356657]'
                    }`}
                  >
                    <div className="font-mono text-[10px] opacity-75">Day</div>
                    <div className="font-mono text-[14px] font-semibold mt-0.5">{day}</div>
                    <div
                      className={`font-mono text-[10px] mt-1 ${
                        isActive ? 'text-[#D5AD67]' : 'text-[#5D6C66]'
                      }`}
                    >
                      {demoMode ? `${countForDay} demo` : `${countForDay} obs`}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Lineage Explorer */}
          <section className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] overflow-hidden">
            <div className="px-5 py-4 border-b border-[#D9D5CA] flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="font-serif text-[20px] text-[#172923]">
                  Cohort & Lineage Explorer
                </h2>
                <p className="text-[12px] text-[#4E5E57] font-editorial mt-0.5">
                  {demoMode
                    ? 'Synthetic demonstration lineages (DEMO-ORG-001 to 004). Select any lineage to open its Organoid Passport.'
                    : 'Lineages populate strictly from imported CSV manifest org_id records.'}
                </p>
              </div>
              <span className="font-mono text-[11px] text-[#5D6C66]">
                {demoMode
                  ? `${lineages.length} synthetic lineages`
                  : `${lineages.length} hydrated local lineage${lineages.length === 1 ? '' : 's'}`}
              </span>
            </div>

            {lineages.length > 0 ? (
              <div className="divide-y divide-[#D9D5CA]">
                {lineages.map((lin) => (
                  <button
                    key={lin.org_id}
                    type="button"
                    onClick={() => openLineageInPassport(lin.org_id)}
                    className="w-full px-5 py-4 text-left hover:bg-[#F3F0E7]/65 transition-colors flex flex-wrap items-center justify-between gap-4"
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1">
                        <span className="font-mono text-[13px] font-semibold text-[#172923]">
                          {lin.org_id}
                        </span>
                        <span className="text-[#B8B3A6]" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono text-[12px] text-[#356657]">
                          {lin.clone}
                        </span>
                        <span className="text-[#B8B3A6]" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-[12px] text-[#4E5E57]">{lin.conditionArm}</span>
                      </div>
                      <p className="text-[12px] text-[#4E5E57] mt-1 font-editorial">
                        {lin.continuitySummary}
                      </p>
                    </div>
                    <div className="flex items-center gap-4 shrink-0">
                      <div className="text-right font-mono text-[11px]">
                        <div className="text-[#172923] font-medium">
                          {lin.observations.length} obs
                        </div>
                        <div
                          className={
                            lin.trackingContinuity === 'Verification required'
                              ? 'text-[#B4442E]'
                              : lin.trackingContinuity === 'Gaps present'
                                ? 'text-[#9A6F22]'
                                : 'text-[#356657]'
                          }
                        >
                          {lin.trackingContinuity}
                        </div>
                      </div>
                      <ArrowUpRight className="w-4 h-4 text-[#5D6C66]" />
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="p-8 text-center space-y-3">
                <p className="font-serif text-[20px] text-[#172923]">
                  No local organoid lineages imported
                </p>
                <p className="text-[13px] text-[#4E5E57] max-w-md mx-auto font-editorial leading-relaxed">
                  Import a Schröter-formatted CSV manifest in Trust Gate to enumerate genuine{' '}
                  <span className="font-mono">org_id</span> lineages, or re-enable Synthetic Demo
                  Workspace to inspect illustrative records.
                </p>
                <div className="flex flex-wrap justify-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => navigateTo('trust-gate')}
                    className="px-4 py-2 rounded-[8px] bg-[#356657] text-[#FAF8F4] text-[13px] font-medium hover:bg-[#295145]"
                  >
                    Import manifest in Trust Gate
                  </button>
                  <button
                    type="button"
                    onClick={() => setDemoMode(true)}
                    className="px-4 py-2 rounded-[8px] border border-[#D9D5CA] bg-[#F3F0E7] text-[#172923] text-[13px] font-medium hover:border-[#356657]"
                  >
                    Enable Synthetic Demo Workspace
                  </button>
                </div>
              </div>
            )}
          </section>
        </div>

        {/* Right/Secondary Column (5 cols): E-CARFA Overview, Critical Gaps, Activity Timeline */}
        <div className="xl:col-span-5 space-y-7">
          <ECarfaSummary
            dimensions={ecarfaDimensions}
            compact
            title="E-CARFA Evidence Overview"
            subtitle="Six independent reliability states · Click any dimension to inspect"
          />

          {/* Critical Evidence Gaps & Active Investigation */}
          <section className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-3">
            <div className="flex items-baseline justify-between gap-2">
              <h2 className="font-serif text-[19px] text-[#172923]">
                Critical Evidence Gaps
              </h2>
              <span className="font-mono text-[11px] text-[#B4442E]">
                Sufficiency gates active
              </span>
            </div>
            <ul className="space-y-2.5 text-[13px] text-[#2A3B34] font-editorial">
              <li className="pb-2.5 border-b border-[#D9D5CA]/80 flex items-start justify-between gap-3">
                <div>
                  <span className="font-medium text-[#172923]">
                    96-well plate allocation ({plateCounts.totalAssigned} / 96 assigned)
                  </span>
                  <p className="text-[12px] text-[#4E5E57] mt-0.5">
                    Prospective condition assignment and randomisation checks live in Assay Sentinel.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('assay-sentinel')}
                  className="font-mono text-[11px] text-[#356657] hover:underline shrink-0"
                >
                  Open
                </button>
              </li>
              <li className="pb-2.5 border-b border-[#D9D5CA]/80 flex items-start justify-between gap-3">
                <div>
                  <span className="font-medium text-[#172923]">
                    Pharmacological potency (IC50 / EC50 & Z&apos;-factor) gated
                  </span>
                  <p className="text-[12px] text-[#4E5E57] mt-0.5">
                    Published corpus lacks controlled compound dose-response arms and vehicle controls.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => navigateTo('response-attribution')}
                  className="font-mono text-[11px] text-[#356657] hover:underline shrink-0"
                >
                  Inspect
                </button>
              </li>
              <li className="flex items-start justify-between gap-3">
                <div>
                  <span className="font-medium text-[#172923]">
                    {demoMode
                      ? `Pending autopsy: ${SYNTHETIC_FAILURE_CASE.caseId}`
                      : lineages.length > 0
                        ? `Local reliability audit (${lineages.length} lineage${lineages.length === 1 ? '' : 's'})`
                        : 'No local microscopy observations processed'}
                  </span>
                  <p className="text-[12px] text-[#4E5E57] mt-0.5">
                    {demoMode
                      ? 'Apparent Day 19 area reduction has 6 upstream alternative explanations.'
                      : lineages.length > 0
                        ? 'Review non-causal local E-CARFA audit findings across D01–D06.'
                        : 'Stage local CSV manifest and brightfield images in Trust Gate.'}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() =>
                    navigateTo(demoMode || lineages.length > 0 ? 'failure-autopsy' : 'trust-gate')
                  }
                  className="font-mono text-[11px] text-[#356657] hover:underline shrink-0"
                >
                  Review
                </button>
              </li>
            </ul>
          </section>

          {/* Research Activity Timeline */}
          <section className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
              <h2 className="font-serif text-[19px] text-[#172923]">Research Activity</h2>
              <div className="flex items-center gap-1 bg-[#F3F0E7] p-0.5 rounded-[7px] border border-[#D9D5CA]">
                {['All', 'Autopsy', 'Vision', 'Design'].map((tab) => (
                  <button
                    key={tab}
                    type="button"
                    onClick={() => setActivityFilter(tab)}
                    className={`px-2.5 py-1 rounded-[5px] text-[11px] font-medium transition-colors ${
                      activityFilter === tab
                        ? 'bg-[#FAF8F4] text-[#172923] shadow-xs'
                        : 'text-[#5D6C66] hover:text-[#172923]'
                    }`}
                  >
                    {tab}
                  </button>
                ))}
              </div>
            </div>

            {demoMode ? (
              <div className="space-y-3">
                {filteredActivity.map((ev) => (
                  <button
                    key={ev.id}
                    type="button"
                    onClick={() => navigateTo(ev.targetScreen)}
                    className="w-full text-left pb-3 border-b border-[#D9D5CA]/80 last:border-b-0 last:pb-0 group"
                  >
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px] text-[#5D6C66]">
                      <span>
                        {ev.category} · {ev.refId}
                      </span>
                      <span>{ev.timestamp}</span>
                    </div>
                    <div className="text-[13px] font-semibold text-[#172923] group-hover:text-[#356657] mt-1 transition-colors">
                      {ev.title}
                    </div>
                    <p className="text-[12px] text-[#4E5E57] mt-0.5 font-editorial">
                      {ev.detail}
                    </p>
                  </button>
                ))}
              </div>
            ) : (
              <p className="text-[13px] text-[#5D6C66] font-editorial py-4">
                No synthetic activity events shown while Synthetic Demo Workspace is OFF. Local
                design and ingestion actions appear as you work.
              </p>
            )}
          </section>
        </div>
      </div>

      {/* Lower Area: Strict Data Provenance Separation (State A vs State B) + Recent Observations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-7">
        {/* State A: Published Source Dataset Information */}
        <section className="lg:col-span-6 bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-6 space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#D9D5CA] pb-3">
            <div>
              <div className="font-mono text-[11px] text-[#356657] font-medium">
                SOURCE DATASET INFORMATION (PUBLISHED CONTEXT)
              </div>
              <h2 className="font-serif text-[21px] text-[#172923] mt-0.5">
                Schröter et al. (Scientific Data, 2024)
              </h2>
            </div>
            <a
              href={PUBLISHED_DATASET_CONTEXT.url}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-mono text-[11px] text-[#356657] hover:text-[#172923] underline underline-offset-4"
            >
              <span>DOI: {PUBLISHED_DATASET_CONTEXT.doi}</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>

          <p className="text-[13px] text-[#2A3B34] font-editorial leading-relaxed">
            {PUBLISHED_DATASET_CONTEXT.citation}
          </p>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
            <div className="p-3 bg-[#F3F0E7]/75 rounded-[8px] border border-[#D9D5CA]">
              <div className="font-mono text-[10px] text-[#5D6C66]">Brightfield corpus</div>
              <div className="font-mono text-[16px] font-semibold text-[#172923] mt-0.5">
                1,400+
              </div>
            </div>
            <div className="p-3 bg-[#F3F0E7]/75 rounded-[8px] border border-[#D9D5CA]">
              <div className="font-mono text-[10px] text-[#5D6C66]">Trackable lineages</div>
              <div className="font-mono text-[16px] font-semibold text-[#172923] mt-0.5">
                64
              </div>
            </div>
            <div className="p-3 bg-[#F3F0E7]/75 rounded-[8px] border border-[#D9D5CA]">
              <div className="font-mono text-[10px] text-[#5D6C66]">Clones</div>
              <div className="font-mono text-[13px] font-semibold text-[#172923] mt-1">
                4 clones
              </div>
            </div>
            <div className="p-3 bg-[#F3F0E7]/75 rounded-[8px] border border-[#D9D5CA]">
              <div className="font-mono text-[10px] text-[#5D6C66]">Laboratories</div>
              <div className="font-mono text-[13px] font-semibold text-[#172923] mt-1">
                Lab A · Lab B
              </div>
            </div>
          </div>

          <div className="text-[12px] text-[#4E5E57] space-y-1.5 font-editorial pt-1">
            <div>
              <span className="font-mono text-[11px] text-[#172923]">Clones:</span>{' '}
              {PUBLISHED_DATASET_CONTEXT.clones.join(', ')} ·{' '}
              <span className="font-mono text-[11px] text-[#172923]">Formats:</span> Lab A JPEG
              1024×768 · Lab B TIFF 1388×1040
            </div>
            <p className="text-[#5D6C66]">{PUBLISHED_DATASET_CONTEXT.maskScopeNote}</p>
            <p className="text-[#9A6F22]">{PUBLISHED_DATASET_CONTEXT.screeningLimitationNote}</p>
          </div>
        </section>

        {/* State B: Local User-Data Inventory + Recent Observations */}
        <section className="lg:col-span-6 bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-6 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#D9D5CA] pb-3">
            <div>
              <div className="font-mono text-[11px] text-[#5D6C66] font-medium">
                LOCAL USER-DATA INVENTORY (BROWSER SESSION)
              </div>
              <h2 className="font-serif text-[21px] text-[#172923] mt-0.5">
                Imported Project Files
              </h2>
            </div>
            <button
              type="button"
              onClick={() => navigateTo('trust-gate')}
              className="font-mono text-[11px] text-[#356657] hover:underline"
            >
              Manage in Trust Gate
            </button>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
            {[
              { label: 'Manifest', value: localManifestCount },
              { label: 'Images', value: localImageCount },
              { label: 'Masks', value: localMaskCount },
              { label: 'Parsed rows', value: reconciliation.parsedRowCount },
              { label: 'Measurements', value: 0 },
            ].map((stat) => (
              <div
                key={stat.label}
                className="p-3 bg-[#F3F0E7]/75 rounded-[8px] border border-[#D9D5CA]"
              >
                <div className="font-mono text-[10px] text-[#5D6C66] truncate">{stat.label}</div>
                <div className="font-mono text-[18px] font-semibold text-[#172923] mt-0.5">
                  {stat.value}
                </div>
              </div>
            ))}
          </div>

          {/* Recent Observations Table */}
          <div>
            <div className="flex items-center justify-between mb-2.5">
              <h3 className="text-[14px] font-semibold text-[#172923]">
                {demoMode
                  ? `Recent Observations (Synthetic${selectedDaySlot !== null ? ` · Day ${selectedDaySlot}` : ''})`
                  : `Hydrated Local Observations${selectedDaySlot !== null ? ` · Day ${selectedDaySlot}` : ''}`}
              </h3>
              <button
                type="button"
                onClick={() => navigateTo('reports-export')}
                className="font-mono text-[11px] text-[#356657] hover:underline"
              >
                Open report preview
              </button>
            </div>

            {recentObservations.length > 0 ? (
              <div className="border border-[#D9D5CA] rounded-[8px] overflow-x-auto">
                <table className="w-full text-left text-[12px]">
                  <thead className="bg-[#F3F0E7] text-[#4E5E57] font-mono text-[11px] border-b border-[#D9D5CA]">
                    <tr>
                      <th className="px-3 py-2 font-medium">img_id</th>
                      <th className="px-3 py-2 font-medium">org_id</th>
                      <th className="px-3 py-2 font-medium">Day</th>
                      <th className="px-3 py-2 font-medium">QC</th>
                      <th className="px-3 py-2 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#D9D5CA]">
                    {recentObservations.map((obs) => (
                      <tr key={`${obs.org_id}-${obs.img_id}`} className="hover:bg-[#F3F0E7]/50">
                        <td className="px-3 py-2 font-mono text-[#172923] max-w-[160px] truncate">
                          {obs.img_id}
                        </td>
                        <td className="px-3 py-2 font-mono text-[#4E5E57]">{obs.org_id}</td>
                        <td className="px-3 py-2 font-mono text-[#172923]">
                          {obs.day !== null ? `D${obs.day}` : 'Unsp.'}
                        </td>
                        <td className="px-3 py-2">
                          <QcSeverityText severity={obs.qcFlag} />
                        </td>
                        <td className="px-3 py-2 text-right">
                          <button
                            type="button"
                            onClick={() =>
                              openObservationInScreen(obs.img_id, 'dual-zone-vision')
                            }
                            className="font-mono text-[11px] text-[#356657] hover:underline"
                          >
                            Inspect
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div className="p-4 bg-[#F3F0E7]/60 rounded-[8px] border border-[#D9D5CA] text-[12px] text-[#4E5E57] font-editorial">
                {selectedDaySlot !== null
                  ? `No observations recorded on Day ${selectedDaySlot} (preserved imaging gap). Click "Show all days" above.`
                  : 'No local observations imported yet. Stage a Schröter-format CSV manifest and brightfield images in Trust Gate.'}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  );
};
