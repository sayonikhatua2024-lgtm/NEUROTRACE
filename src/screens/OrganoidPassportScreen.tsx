import React, { useMemo, useState } from 'react';
import { ArrowLeftRight, ArrowUpRight, ChevronLeft, ChevronRight } from 'lucide-react';
import { useNeurotrace } from '../context/NeurotraceContext';
import { PUBLISHED_DATASET_CONTEXT } from '../data/publishedDataset';
import { BrightfieldOrganoidCanvas } from '../components/shared/OrganoidSculpture';
import { QcSeverityText } from '../components/shared/StatusLabel';
import type { OrganoidObservation } from '../types/neurotrace';

const LocalObservationVisual: React.FC<{
  obs: OrganoidObservation;
  compact?: boolean;
  onGoTrustGate: () => void;
}> = ({ obs, compact = false, onGoTrustGate }) => {
  const minH = compact ? 'min-h-[210px]' : 'min-h-[300px]';

  if (obs.previewUrl) {
    return (
      <div className="rounded-[9px] border border-[#243B33] bg-[#14231E] overflow-hidden">
        <div className="px-3 py-1.5 bg-[#172923] border-b border-[#263F37] flex items-center justify-between gap-2 font-mono text-[10px]">
          <span className="text-[#8CB6A4] truncate">{obs.stagedFileName ?? obs.img_id}</span>
          <span className="text-[#D5AD67] shrink-0">Real local preview</span>
        </div>
        <div className={`${minH} flex items-center justify-center bg-[#101D19] p-2`}>
          <img
            src={obs.previewUrl}
            alt={`Local brightfield preview for ${obs.img_id}`}
            referrerPolicy="no-referrer"
            className={`${compact ? 'max-h-[210px]' : 'max-h-[300px]'} max-w-full object-contain`}
          />
        </div>
      </div>
    );
  }

  if (obs.stagedFileCategory === 'tiff-image') {
    return (
      <div
        className={`rounded-[9px] border border-[#D55C43]/40 bg-[#172923] text-[#F3F0E7] p-6 ${minH} flex flex-col items-center justify-center text-center space-y-2`}
      >
        <div className="font-mono text-[10px] text-[#E7C682] uppercase">
          TIFF DECODER UNSUPPORTED IN BROWSER
        </div>
        <div className="font-mono text-[13px] font-semibold">{obs.stagedFileName ?? obs.img_id}</div>
        <p className="text-[12px] text-[#B9CAC2] max-w-sm font-editorial">
          File is matched in inventory, but TIFF pixel decoding is unsupported in browser. No
          synthetic illustration is substituted.
        </p>
      </div>
    );
  }

  return (
    <div
      className={`rounded-[9px] border border-dashed border-[#B8B2A4] bg-[#F3F0E7]/70 p-6 ${minH} flex flex-col items-center justify-center text-center space-y-2.5`}
    >
      <div className="font-mono text-[10px] text-[#9A6F22] uppercase">
        MANIFEST OBSERVATION · IMAGE FILE NOT STAGED
      </div>
      <div className="font-mono text-[14px] font-semibold text-[#172923]">{obs.img_id}</div>
      <p className="text-[12px] text-[#4E5E57] max-w-sm font-editorial">
        Hydrated from CSV manifest without a matching local JPEG/PNG preview file. Synthetic
        organoid renderings are disabled for real imported records.
      </p>
      <button
        type="button"
        onClick={onGoTrustGate}
        className="px-3 py-1.5 rounded-[6px] border border-[#356657] text-[#356657] hover:bg-[#356657] hover:text-[#FAF8F4] text-[11px] font-medium transition-colors"
      >
        Stage image in Trust Gate
      </button>
    </div>
  );
};

export const OrganoidPassportScreen: React.FC = () => {
  const {
    demoMode,
    setDemoMode,
    lineages,
    selectedLineageId,
    setSelectedLineageId,
    selectedObservationId,
    setSelectedObservationId,
    openObservationInScreen,
    navigateTo,
  } = useNeurotrace();

  const [labFilter, setLabFilter] = useState<string>('All');
  const [compareMode, setCompareMode] = useState<boolean>(false);
  const [compareObsId, setCompareObsId] = useState<string>('');

  const activeLineage = useMemo(() => {
    if (lineages.length === 0) return null;
    return lineages.find((l) => l.org_id === selectedLineageId) ?? lineages[0] ?? null;
  }, [lineages, selectedLineageId]);

  const availableLabFilters = useMemo(() => {
    if (!activeLineage) return ['All'];
    if (activeLineage.isSynthetic) return ['All', 'Lab A', 'Lab B'];
    const distinct = Array.from(new Set(activeLineage.observations.map((o) => o.lab)));
    return ['All', ...distinct];
  }, [activeLineage]);

  const effectiveLabFilter = availableLabFilters.includes(labFilter) ? labFilter : 'All';

  const filteredObservations = useMemo(() => {
    if (!activeLineage) return [];
    return activeLineage.observations.filter((o) => {
      if (effectiveLabFilter === 'All') return true;
      return activeLineage.isSynthetic
        ? o.lab.startsWith(effectiveLabFilter)
        : o.lab === effectiveLabFilter;
    });
  }, [activeLineage, effectiveLabFilter]);

  const activeObs = useMemo(() => {
    if (filteredObservations.length === 0) return null;
    return (
      filteredObservations.find((o) => o.img_id === selectedObservationId) ??
      filteredObservations[filteredObservations.length - 1]
    );
  }, [filteredObservations, selectedObservationId]);

  const activeIndex = activeObs
    ? filteredObservations.findIndex((o) => o.img_id === activeObs.img_id)
    : -1;

  const secondaryObs = useMemo(() => {
    if (!compareMode || filteredObservations.length < 2) return null;
    return (
      filteredObservations.find(
        (o) => o.img_id === compareObsId && o.img_id !== activeObs?.img_id
      ) ??
      filteredObservations.find((o) => o.img_id !== activeObs?.img_id) ??
      null
    );
  }, [compareMode, filteredObservations, compareObsId, activeObs]);

  const unscheduledObservations = useMemo(() => {
    if (!activeLineage) return [];
    const standardDays = new Set<number>(PUBLISHED_DATASET_CONTEXT.imagingDays);
    return activeLineage.observations.filter(
      (o) => o.day === null || !standardDays.has(o.day)
    );
  }, [activeLineage]);

  const handleSelectLineage = (orgId: string) => {
    setSelectedLineageId(orgId);
    setLabFilter('All');
    const next = lineages.find((l) => l.org_id === orgId);
    if (next && next.observations.length > 0) {
      setSelectedObservationId(next.observations[next.observations.length - 1].img_id);
      if (next.observations.length > 1) {
        setCompareObsId(next.observations[0].img_id);
      }
    }
  };

  const renderObservationVisual = (obs: OrganoidObservation, compact = false) => {
    if (obs.isSynthetic) {
      return (
        <BrightfieldOrganoidCanvas
          seed={obs.outerSeed ?? 17}
          coreOffsetX={obs.coreOffsetX ?? 0}
          coreOffsetY={obs.coreOffsetY ?? 0}
          coreRadiusFactor={obs.coreRadiusFactor ?? 0.42}
          day={obs.day ?? 0}
          imgId={obs.img_id}
          isDefocused={obs.qcFlag === 'Critical'}
          areaUm2={obs.sourceReportedAreaUm2}
          pixelScaleUmPerPx={obs.pixelScaleUmPerPx}
          compact={compact}
        />
      );
    }
    return (
      <LocalObservationVisual
        obs={obs}
        compact={compact}
        onGoTrustGate={() => navigateTo('trust-gate')}
      />
    );
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#D9D5CA]">
        <div>
          <div className="font-mono text-[11px] text-[#356657] mb-1.5">
            05 · ORGANOID PASSPORT · LONGITUDINAL LINEAGE IDENTITY
          </div>
          <h1 className="font-serif text-[34px] sm:text-[40px] leading-tight text-[#172923]">
            Every lineage has a history. Preserve it.
          </h1>
          <p className="font-editorial text-[14px] text-[#4E5E57] mt-2 max-w-2xl leading-relaxed">
            Audit organoid identity across actual acquired imaging days (Days 2–30) without
            inventing missing time points or masking cross-laboratory handoffs.
          </p>
        </div>

        {activeLineage && (
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <label htmlFor="passport-lineage-select" className="font-mono text-[11px] text-[#5D6C66]">
              Lineage:
            </label>
            <select
              id="passport-lineage-select"
              value={activeLineage.org_id}
              onChange={(e) => handleSelectLineage(e.target.value)}
              className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[8px] px-3 py-2 text-[13px] font-mono text-[#172923]"
            >
              {lineages.map((l) => (
                <option key={l.org_id} value={l.org_id}>
                  {l.org_id} · {l.clone} ({l.observations.length} obs)
                </option>
              ))}
            </select>
          </div>
        )}
      </section>

      {!activeLineage ? (
        <section className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-10 text-center space-y-4">
          <h2 className="font-serif text-[26px] text-[#172923]">No organoid lineages imported</h2>
          <p className="text-[14px] text-[#4E5E57] max-w-xl mx-auto font-editorial leading-relaxed">
            Organoid Passports are constructed strictly from CSV manifest{' '}
            <span className="font-mono">org_id</span> and <span className="font-mono">img_id</span>{' '}
            records. Import a valid Schröter-format manifest in Trust Gate or switch on Synthetic
            Demo Workspace.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigateTo('trust-gate')}
              className="px-4 py-2 rounded-[8px] bg-[#356657] text-[#FAF8F4] text-[13px] font-medium"
            >
              Go to Trust Gate
            </button>
            <button
              type="button"
              onClick={() => setDemoMode(true)}
              className="px-4 py-2 rounded-[8px] border border-[#D9D5CA] bg-[#F3F0E7] text-[#172923] text-[13px] font-medium"
            >
              Enable Synthetic Demo Workspace
            </button>
          </div>
        </section>
      ) : (
        <>
          {/* Top Identity Strip */}
          <section className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 grid grid-cols-2 md:grid-cols-5 gap-4 text-[12px]">
            <div>
              <div className="font-mono text-[10px] text-[#5D6C66]">Lineage ID (org_id)</div>
              <div className="font-mono text-[16px] font-semibold text-[#172923] mt-0.5 truncate">
                {activeLineage.org_id}
              </div>
            </div>
            <div>
              <div className="font-mono text-[10px] text-[#5D6C66]">Clone</div>
              <div className="font-mono text-[15px] font-semibold text-[#356657] mt-0.5 truncate">
                {activeLineage.clone}
              </div>
            </div>
            <div>
              <div className="font-mono text-[10px] text-[#5D6C66]">Planned arm</div>
              <div className="text-[13px] font-medium text-[#172923] mt-1">
                {activeLineage.conditionArm}
              </div>
            </div>
            <div>
              <div className="font-mono text-[10px] text-[#5D6C66]">Source status</div>
              <div
                className={`font-mono text-[12px] mt-1 ${
                  activeLineage.isSynthetic ? 'text-[#9A6F22]' : 'text-[#2B5A4C]'
                }`}
              >
                {activeLineage.isSynthetic ? 'Synthetic demonstration' : 'Hydrated local CSV'}
              </div>
            </div>
            <div>
              <div className="font-mono text-[10px] text-[#5D6C66]">Tracking continuity</div>
              <div
                className={`font-mono text-[12px] font-semibold mt-1 ${
                  activeLineage.trackingContinuity === 'Verification required'
                    ? 'text-[#B4442E]'
                    : activeLineage.trackingContinuity === 'Gaps present'
                      ? 'text-[#9A6F22]'
                      : 'text-[#356657]'
                }`}
              >
                {activeLineage.trackingContinuity}
              </div>
            </div>
          </section>

          {/* Main Grid: Observation Canvas + Timeline (8 cols) | Side Details & Continuity (4 cols) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <div className="xl:col-span-8 space-y-5">
              {/* Toolbar: Lab Filter, Prev/Next, Longitudinal Compare */}
              <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-4 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      disabled={activeIndex <= 0}
                      onClick={() =>
                        activeIndex > 0 &&
                        setSelectedObservationId(filteredObservations[activeIndex - 1].img_id)
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] border border-[#D9D5CA] bg-[#F3F0E7] text-[12px] disabled:opacity-40 hover:border-[#356657]"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                      <span>Previous</span>
                    </button>
                    <button
                      type="button"
                      disabled={activeIndex < 0 || activeIndex >= filteredObservations.length - 1}
                      onClick={() =>
                        activeIndex >= 0 &&
                        activeIndex < filteredObservations.length - 1 &&
                        setSelectedObservationId(filteredObservations[activeIndex + 1].img_id)
                      }
                      className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] border border-[#D9D5CA] bg-[#F3F0E7] text-[12px] disabled:opacity-40 hover:border-[#356657]"
                    >
                      <span>Next</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setCompareMode((v) => !v)}
                      disabled={filteredObservations.length < 2}
                      className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] border text-[12px] font-medium transition-colors disabled:opacity-40 ${
                        compareMode
                          ? 'bg-[#172923] border-[#172923] text-[#FAF8F4]'
                          : 'bg-[#F3F0E7] border-[#D9D5CA] text-[#172923] hover:border-[#356657]'
                      }`}
                    >
                      <ArrowLeftRight className="w-3.5 h-3.5" />
                      <span>Compare two days</span>
                    </button>
                  </div>

                  {/* Dynamic Lab/Source Filter */}
                  <div className="flex flex-wrap items-center gap-1 bg-[#F3F0E7] p-0.5 rounded-[7px] border border-[#D9D5CA]">
                    {availableLabFilters.map((lab) => (
                      <button
                        key={lab}
                        type="button"
                        onClick={() => setLabFilter(lab)}
                        className={`px-2.5 py-1 rounded-[5px] text-[11px] font-medium ${
                          effectiveLabFilter === lab
                            ? 'bg-[#FAF8F4] text-[#172923]'
                            : 'text-[#5D6C66] hover:text-[#172923]'
                        }`}
                      >
                        {lab}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Main Morphology Image(s) */}
                {activeObs ? (
                  compareMode && secondaryObs ? (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div className="space-y-2">
                        <div className="flex items-center justify-between font-mono text-[11px] text-[#172923]">
                          <span className="truncate">
                            Primary: {activeObs.img_id} (
                            {activeObs.day !== null ? `Day ${activeObs.day}` : 'Unsched.'})
                          </span>
                          <span className="text-[#5D6C66] shrink-0">{activeObs.lab}</span>
                        </div>
                        {renderObservationVisual(activeObs, true)}
                      </div>
                      <div className="space-y-2">
                        <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                          <label htmlFor="passport-compare-select" className="text-[#172923]">
                            Comparator:
                          </label>
                          <select
                            id="passport-compare-select"
                            value={secondaryObs.img_id}
                            onChange={(e) => setCompareObsId(e.target.value)}
                            className="bg-[#F3F0E7] border border-[#D9D5CA] rounded-[5px] px-2 py-0.5 text-[11px] max-w-[180px]"
                          >
                            {filteredObservations
                              .filter((o) => o.img_id !== activeObs.img_id)
                              .map((o) => (
                                <option key={o.img_id} value={o.img_id}>
                                  {o.img_id} ({o.day !== null ? `Day ${o.day}` : 'Unsched.'})
                                </option>
                              ))}
                          </select>
                        </div>
                        {renderObservationVisual(secondaryObs, true)}
                      </div>
                    </div>
                  ) : (
                    renderObservationVisual(activeObs, false)
                  )
                ) : (
                  <div className="p-8 text-center bg-[#F3F0E7]/65 rounded-[8px] border border-[#D9D5CA] text-[13px] text-[#4E5E57]">
                    No observations match source filter "{effectiveLabFilter}" for{' '}
                    {activeLineage.org_id}.
                  </div>
                )}

                {/* 10-Day Reference Observation Timeline Preserving Real Missing Gaps */}
                <div>
                  <div className="flex items-center justify-between mb-2">
                    <h2 className="font-serif text-[18px] text-[#172923]">
                      Observation Timeline (Preserved Gaps)
                    </h2>
                    <span className="font-mono text-[11px] text-[#5D6C66]">
                      {activeLineage.observations.length} acquired · {activeLineage.missingDays.length}{' '}
                      absent
                    </span>
                  </div>
                  <div className="grid grid-cols-5 sm:grid-cols-10 gap-2">
                    {PUBLISHED_DATASET_CONTEXT.imagingDays.map((day) => {
                      const obs = activeLineage.observations.find((o) => o.day === day);
                      const isCurrent = obs && activeObs?.img_id === obs.img_id;
                      if (!obs) {
                        return (
                          <div
                            key={day}
                            className="p-2 rounded-[7px] border border-dashed border-[#CFCAC0] bg-[#F3F0E7]/45 text-center opacity-70"
                            title={`Day ${day}: no observation acquired (preserved gap)`}
                          >
                            <div className="font-mono text-[10px] text-[#6E7C76]">D{day}</div>
                            <div className="font-mono text-[10px] text-[#8B867A] mt-1">Gap</div>
                          </div>
                        );
                      }
                      const shortLab = obs.lab.length > 9 ? obs.lab.slice(0, 8) : obs.lab;
                      return (
                        <button
                          key={day}
                          type="button"
                          onClick={() => {
                            setLabFilter('All');
                            setSelectedObservationId(obs.img_id);
                          }}
                          className={`p-2 rounded-[7px] border text-center transition-colors ${
                            isCurrent
                              ? 'bg-[#172923] border-[#172923] text-[#FAF8F4]'
                              : 'bg-[#FAF8F4] border-[#D9D5CA] hover:border-[#356657] text-[#172923]'
                          }`}
                        >
                          <div className="font-mono text-[11px] font-semibold">D{day}</div>
                          <div
                            className={`font-mono text-[9.5px] mt-0.5 truncate ${
                              isCurrent
                                ? 'text-[#D5AD67]'
                                : obs.qcFlag === 'Critical'
                                  ? 'text-[#B4442E]'
                                  : 'text-[#356657]'
                            }`}
                          >
                            {obs.lab.startsWith('Lab A')
                              ? 'Lab A'
                              : obs.lab.startsWith('Lab B')
                                ? 'Lab B'
                                : shortLab}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {unscheduledObservations.length > 0 && (
                    <div className="mt-3 pt-3 border-t border-[#D9D5CA] space-y-1.5">
                      <div className="font-mono text-[10.5px] text-[#5D6C66]">
                        Additional / non-standard day observations preserved verbatim:
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {unscheduledObservations.map((obs) => {
                          const isCurrent = activeObs?.img_id === obs.img_id;
                          return (
                            <button
                              key={obs.img_id}
                              type="button"
                              onClick={() => {
                                setLabFilter('All');
                                setSelectedObservationId(obs.img_id);
                              }}
                              className={`px-2.5 py-1 rounded-[6px] border font-mono text-[11px] transition-colors ${
                                isCurrent
                                  ? 'bg-[#172923] border-[#172923] text-[#FAF8F4]'
                                  : 'bg-[#F3F0E7] border-[#D9D5CA] text-[#172923] hover:border-[#356657]'
                              }`}
                            >
                              {obs.img_id} ({obs.day !== null ? `Day ${obs.day}` : 'Day unspecified'})
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Right Panel (4 cols): Selected Observation Details & Tracking Continuity */}
            <aside className="xl:col-span-4 space-y-5">
              {activeObs && (
                <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-3 text-[12px]">
                  <div className="flex items-baseline justify-between border-b border-[#D9D5CA] pb-2.5">
                    <h2 className="font-serif text-[19px] text-[#172923]">Selected Observation</h2>
                    <QcSeverityText severity={activeObs.qcFlag} />
                  </div>
                  <dl className="space-y-2">
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#5D6C66]">Image identifier</dt>
                      <dd className="font-mono font-semibold text-[#172923] truncate max-w-[175px]">
                        {activeObs.img_id}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#5D6C66]">Imaging day</dt>
                      <dd className="font-mono text-[#172923]">
                        {activeObs.day !== null ? `Day ${activeObs.day}` : 'Unspecified in CSV'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#5D6C66]">Acquisition source</dt>
                      <dd className="font-mono text-[#172923] text-right">{activeObs.lab}</dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#5D6C66]">Mask reference</dt>
                      <dd className="font-mono text-[#4E5E57] truncate max-w-[170px]">
                        {activeObs.maskRef ?? 'None matched'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#5D6C66]">Source-reported area</dt>
                      <dd className="font-mono text-[#172923] text-right">
                        {activeObs.sourceReportedAreaUm2 !== null
                          ? `${activeObs.sourceReportedAreaUm2.toLocaleString()} µm²`
                          : activeObs.sourceReportedAreaPx2 !== undefined &&
                              activeObs.sourceReportedAreaPx2 !== null
                            ? `${activeObs.sourceReportedAreaPx2.toLocaleString()} px² (uncalibrated)`
                            : 'Not reported'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#5D6C66]">
                        {activeObs.isSynthetic ? 'Mask-derived area (demo)' : 'Mask-derived area'}
                      </dt>
                      <dd className="font-mono text-[#172923] text-right">
                        {activeObs.maskDerivedAreaUm2 !== null
                          ? `${activeObs.maskDerivedAreaUm2.toLocaleString()} µm²`
                          : 'Locked (no decoded mask)'}
                      </dd>
                    </div>
                  </dl>
                  <p className="text-[#4E5E57] font-editorial pt-2 border-t border-[#D9D5CA]">
                    {activeObs.trackingNote}
                  </p>
                  <div className="pt-2 flex flex-col gap-2">
                    <button
                      type="button"
                      onClick={() =>
                        openObservationInScreen(activeObs.img_id, 'phenotype', 'organoid-passport')
                      }
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-[7px] bg-[#356657] text-[#FAF8F4] text-[12px] font-medium hover:bg-[#284E42]"
                    >
                      <span>Analyse morphology in Phenotype</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        openObservationInScreen(
                          activeObs.img_id,
                          'dual-zone-vision',
                          'organoid-passport'
                        )
                      }
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-[7px] border border-[#D9D5CA] bg-[#F3F0E7] text-[#172923] text-[12px] font-medium hover:border-[#356657]"
                    >
                      <span>Inspect in Dual-Zone Vision</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              {/* Tracking Continuity Diagnostics */}
              <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-3 text-[12px]">
                <h3 className="font-serif text-[19px] text-[#172923] border-b border-[#D9D5CA] pb-2">
                  Tracking Continuity Audit
                </h3>
                <p className="text-[#2A3B34] font-editorial leading-relaxed">
                  {activeLineage.continuitySummary}
                </p>
                <div className="space-y-2 pt-1">
                  <div>
                    <div className="font-mono text-[11px] text-[#5D6C66]">
                      Preserved missing reference days
                    </div>
                    <div className="font-mono text-[#172923] mt-0.5">
                      {activeLineage.missingDays.length > 0
                        ? activeLineage.missingDays.map((d) => `Day ${d}`).join(' · ')
                        : 'None'}
                    </div>
                  </div>
                  {activeLineage.uncertainLinks.length > 0 && (
                    <div className="p-2.5 rounded-[7px] bg-[#D55C43]/10 border border-[#D55C43]/30 text-[#9E3520]">
                      <div className="font-mono text-[10.5px] font-semibold">Uncertain link</div>
                      {activeLineage.uncertainLinks.map((u, i) => (
                        <p key={i} className="mt-0.5 font-editorial">
                          {u}
                        </p>
                      ))}
                    </div>
                  )}
                  {activeLineage.duplicateWarnings.length > 0 && (
                    <div className="p-2.5 rounded-[7px] bg-[#D5AD67]/16 border border-[#D5AD67]/50 text-[#8A6118]">
                      <div className="font-mono text-[10.5px] font-semibold">
                        Duplicate acquisition warning
                      </div>
                      {activeLineage.duplicateWarnings.map((d, i) => (
                        <p key={i} className="mt-0.5 font-editorial">
                          {d}
                        </p>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
};
