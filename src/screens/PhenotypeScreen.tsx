import React, { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useNeurotrace } from '../context/NeurotraceContext';
import type { OrganoidObservation } from '../types/neurotrace';

type MetricKey =
  | 'sourceReportedAreaUm2'
  | 'sourceReportedAreaPx2'
  | 'maskDerivedAreaUm2'
  | 'perimeterUm'
  | 'circularity'
  | 'aspectRatio'
  | 'darkCoreCandidateRatio';

const METRIC_META: Record<
  MetricKey,
  {
    label: string;
    unit: string;
    provenanceDemo: string;
    provenanceLocal: string;
    requiresMask: boolean;
    format: (v: number) => string;
  }
> = {
  sourceReportedAreaUm2: {
    label: 'Projected Area (Source-Reported µm²)',
    unit: 'µm²',
    provenanceDemo: 'Source-reported manifest field (synthetic)',
    provenanceLocal: 'Source-reported CSV org_size_µm2 (preserved verbatim)',
    requiresMask: false,
    format: (v) => `${Math.round(v).toLocaleString()} µm²`,
  },
  sourceReportedAreaPx2: {
    label: 'Projected Area (Uncalibrated px²)',
    unit: 'px²',
    provenanceDemo: 'Pixel-space area (not calibrated)',
    provenanceLocal: 'Source-reported CSV org_size_px2 (uncalibrated pixel space)',
    requiresMask: false,
    format: (v) => `${Math.round(v).toLocaleString()} px²`,
  },
  maskDerivedAreaUm2: {
    label: 'Projected Area (Mask-Derived µm²)',
    unit: 'µm²',
    provenanceDemo: 'Illustrative mask-derived geometry (synthetic)',
    provenanceLocal: 'Locked — requires decoded binary mask & verified µm/px calibration',
    requiresMask: true,
    format: (v) => `${Math.round(v).toLocaleString()} µm²`,
  },
  perimeterUm: {
    label: 'Outer Boundary Perimeter',
    unit: 'µm',
    provenanceDemo: 'Illustrative contour descriptor (synthetic)',
    provenanceLocal: 'Locked — requires decoded binary mask & verified µm/px calibration',
    requiresMask: true,
    format: (v) => `${Math.round(v).toLocaleString()} µm`,
  },
  circularity: {
    label: 'Circularity (4πA / P²)',
    unit: '0–1 index',
    provenanceDemo: 'Shape descriptor (synthetic)',
    provenanceLocal: 'Locked — requires decoded binary mask',
    requiresMask: true,
    format: (v) => v.toFixed(2),
  },
  aspectRatio: {
    label: 'Aspect Ratio (Major / Minor)',
    unit: 'ratio',
    provenanceDemo: 'Shape descriptor (synthetic)',
    provenanceLocal: 'Locked — requires decoded binary mask',
    requiresMask: true,
    format: (v) => v.toFixed(2),
  },
  darkCoreCandidateRatio: {
    label: 'Dark-Core Candidate Proportion',
    unit: 'fraction',
    provenanceDemo: 'Optical candidate region — not confirmed necrosis',
    provenanceLocal: 'Locked — no automated dark-core segmentation run in browser',
    requiresMask: true,
    format: (v) => `${(v * 100).toFixed(1)}%`,
  },
};

const PALETTE_COLORS = ['#356657', '#D55C43', '#D5AD67', '#2B4C6F', '#6B5B7B', '#4A7C59'];

function getLineageColor(orgId: string, index: number): string {
  const known: Record<string, string> = {
    'DEMO-ORG-001': '#356657',
    'DEMO-ORG-002': '#D55C43',
    'DEMO-ORG-003': '#D5AD67',
    'DEMO-ORG-004': '#2B4C6F',
  };
  return known[orgId] ?? PALETTE_COLORS[index % PALETTE_COLORS.length];
}

export const PhenotypeScreen: React.FC = () => {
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

  const [requestedMetric, setRequestedMetric] = useState<MetricKey>('sourceReportedAreaUm2');
  const [cloneFilter, setCloneFilter] = useState<string>('All');
  const [dayFilter, setDayFilter] = useState<number | 'All'>('All');
  const [chartTab, setChartTab] = useState<'longitudinal' | 'distribution' | 'shape'>(
    'longitudinal'
  );
  const [hoveredObs, setHoveredObs] = useState<OrganoidObservation | null>(null);

  const availableClones = useMemo(
    () => Array.from(new Set(lineages.map((l) => l.clone).filter(Boolean))),
    [lineages]
  );

  const effectiveCloneFilter =
    cloneFilter === 'All' || availableClones.includes(cloneFilter) ? cloneFilter : 'All';

  const visibleLineages = useMemo(
    () =>
      lineages.filter(
        (l) => effectiveCloneFilter === 'All' || l.clone === effectiveCloneFilter
      ),
    [lineages, effectiveCloneFilter]
  );

  const allLineageObs = useMemo(
    () => visibleLineages.flatMap((l) => l.observations),
    [visibleLineages]
  );

  const hasUm2Data = useMemo(
    () => allLineageObs.some((o) => o.sourceReportedAreaUm2 !== null),
    [allLineageObs]
  );
  const hasPx2Data = useMemo(
    () => allLineageObs.some((o) => (o.sourceReportedAreaPx2 ?? null) !== null),
    [allLineageObs]
  );

  // Automatic scientific unit safeguard: in local mode, never plot locked mask metrics,
  // and automatically fall back to px² when calibrated µm² is unavailable.
  const effectiveMetric: MetricKey = useMemo(() => {
    if (demoMode) {
      return requestedMetric === 'sourceReportedAreaPx2'
        ? 'sourceReportedAreaUm2'
        : requestedMetric;
    }
    if (METRIC_META[requestedMetric].requiresMask) {
      return hasUm2Data ? 'sourceReportedAreaUm2' : 'sourceReportedAreaPx2';
    }
    if (requestedMetric === 'sourceReportedAreaUm2' && !hasUm2Data && hasPx2Data) {
      return 'sourceReportedAreaPx2';
    }
    if (requestedMetric === 'sourceReportedAreaPx2' && !hasPx2Data && hasUm2Data) {
      return 'sourceReportedAreaUm2';
    }
    return requestedMetric;
  }, [demoMode, requestedMetric, hasUm2Data, hasPx2Data]);

  const availableDays = useMemo(() => {
    const days = Array.from(
      new Set(allLineageObs.map((o) => o.day).filter((d): d is number => d !== null))
    ).sort((a, b) => a - b);
    return days;
  }, [allLineageObs]);

  const allVisibleObs = useMemo(() => {
    return dayFilter === 'All'
      ? allLineageObs
      : allLineageObs.filter((o) => o.day === dayFilter);
  }, [allLineageObs, dayFilter]);

  const selectedObs = useMemo(() => {
    return (
      allVisibleObs.find((o) => o.img_id === selectedObservationId) ??
      allVisibleObs[0] ??
      null
    );
  }, [allVisibleObs, selectedObservationId]);

  const metricInfo = METRIC_META[effectiveMetric];

  const getMetricVal = (o: OrganoidObservation): number | null => {
    if (effectiveMetric === 'sourceReportedAreaPx2') {
      return o.sourceReportedAreaPx2 ?? null;
    }
    const v = o[effectiveMetric];
    return typeof v === 'number' ? v : null;
  };

  const plottableValues = useMemo(
    () =>
      visibleLineages
        .flatMap((l) => l.observations.map(getMetricVal))
        .filter((v): v is number => v !== null),
    [visibleLineages, effectiveMetric]
  );

  const maxVal = useMemo(() => {
    if (plottableValues.length === 0) return 100;
    return Math.max(1, ...plottableValues) * 1.1;
  }, [plottableValues]);

  const minVal = useMemo(() => {
    if (effectiveMetric === 'circularity' || effectiveMetric === 'aspectRatio') return 0.5;
    return 0;
  }, [effectiveMetric]);

  const minDay = availableDays.length > 0 ? Math.min(2, availableDays[0]) : 2;
  const maxDay = availableDays.length > 0 ? Math.max(30, availableDays[availableDays.length - 1]) : 30;
  const daySpan = Math.max(1, maxDay - minDay);

  const xScale = (day: number) => 60 + ((day - minDay) / daySpan) * 510;
  const yScale = (val: number) =>
    225 - ((val - minVal) / Math.max(0.001, maxVal - minVal)) * 190;

  const distributionMax = useMemo(() => {
    const vals = allVisibleObs.flatMap((o) => {
      if (effectiveMetric === 'sourceReportedAreaPx2') {
        return [o.sourceReportedAreaPx2 ?? 0];
      }
      return [o.sourceReportedAreaUm2 ?? 0, o.maskDerivedAreaUm2 ?? 0];
    });
    return Math.max(1, ...vals);
  }, [allVisibleObs, effectiveMetric]);

  const effectiveChartTab = !demoMode && chartTab === 'shape' ? 'longitudinal' : chartTab;

  return (
    <div className="space-y-7">
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#D9D5CA]">
        <div>
          <div className="font-mono text-[11px] text-[#356657] mb-1.5">
            06 · PHENOTYPE · MORPHOLOGICAL MEASUREMENT EXPLORER
          </div>
          <h1 className="font-serif text-[34px] sm:text-[40px] leading-tight text-[#172923]">
            Translate morphology into measurable evidence.
          </h1>
          <p className="font-editorial text-[14px] text-[#4E5E57] mt-2 max-w-2xl leading-relaxed">
            Compare longitudinal trajectories and source-reported measurements. Uses{' '}
            <span className="font-mono">px²</span> whenever physical calibration is unavailable;
            morphological change alone never establishes toxicity or causality.
          </p>
        </div>

        {lineages.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <select
              aria-label="Select morphology metric"
              value={effectiveMetric}
              onChange={(e) => setRequestedMetric(e.target.value as MetricKey)}
              className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[8px] px-3 py-2 text-[12px] text-[#172923] font-medium"
            >
              {Object.entries(METRIC_META).map(([k, meta]) => {
                const key = k as MetricKey;
                const disabledInLocal = !demoMode && meta.requiresMask;
                const hiddenInDemo = demoMode && key === 'sourceReportedAreaPx2';
                if (hiddenInDemo) return null;
                return (
                  <option key={k} value={k} disabled={disabledInLocal}>
                    {meta.label}
                    {disabledInLocal ? ' (Locked — requires mask)' : ''}
                  </option>
                );
              })}
            </select>
            <select
              aria-label="Filter by clone"
              value={effectiveCloneFilter}
              onChange={(e) => setCloneFilter(e.target.value)}
              className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[8px] px-3 py-2 text-[12px] font-mono text-[#172923]"
            >
              <option value="All">All clones</option>
              {availableClones.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
        )}
      </section>

      {lineages.length === 0 ? (
        <section className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-10 text-center space-y-4">
          <h2 className="font-serif text-[26px] text-[#172923]">
            No morphological measurements imported
          </h2>
          <p className="text-[14px] text-[#4E5E57] max-w-xl mx-auto font-editorial leading-relaxed">
            Import a Schröter-format CSV manifest containing{' '}
            <span className="font-mono">org_size_µm2</span> or{' '}
            <span className="font-mono">org_size_px2</span> in Trust Gate to plot real longitudinal
            trajectories, or switch on Synthetic Demo Workspace.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigateTo('trust-gate')}
              className="px-4 py-2 rounded-[8px] bg-[#356657] text-[#FAF8F4] text-[13px] font-medium"
            >
              Import manifest in Trust Gate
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
          {!demoMode && !hasUm2Data && hasPx2Data && (
            <div
              role="status"
              className="px-4 py-3 rounded-[9px] bg-[#D5AD67]/16 border border-[#D5AD67]/50 text-[12px] text-[#7D5714] font-editorial"
            >
              <span className="font-mono font-semibold">CALIBRATION SAFEGUARD (px² MODE):</span>{' '}
              Your imported CSV rows report pixel-space <span className="font-mono">org_size_px2</span>{' '}
              without physical <span className="font-mono">org_size_µm2</span> or verified µm/px
              calibration. Measurements are plotted strictly in{' '}
              <span className="font-mono font-semibold">px²</span> without inventing micrometre
              conversions.
            </div>
          )}

          {/* Interactive Chart Suite + Selected Observation Evidence */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <section className="xl:col-span-8 bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-[21px] text-[#172923]">{metricInfo.label}</h2>
                  <p className="font-mono text-[11px] text-[#5D6C66] mt-0.5">
                    {demoMode ? metricInfo.provenanceDemo : metricInfo.provenanceLocal} · Unit:{' '}
                    {metricInfo.unit}
                  </p>
                </div>

                {/* Chart display toggle */}
                <div className="flex items-center gap-1 bg-[#F3F0E7] p-0.5 rounded-[7px] border border-[#D9D5CA]">
                  {(
                    [
                      ['longitudinal', 'Over time', false],
                      ['distribution', 'Area comparison', false],
                      ['shape', 'Shape comparison', !demoMode],
                    ] as const
                  ).map(([id, label, disabled]) => (
                    <button
                      key={id}
                      type="button"
                      disabled={disabled}
                      onClick={() => !disabled && setChartTab(id)}
                      title={
                        disabled
                          ? 'Shape descriptors require decoded binary masks (locked in local mode)'
                          : undefined
                      }
                      className={`px-3 py-1 rounded-[5px] text-[11px] font-medium transition-colors disabled:opacity-40 disabled:cursor-not-allowed ${
                        effectiveChartTab === id
                          ? 'bg-[#FAF8F4] text-[#172923]'
                          : 'text-[#5D6C66] hover:text-[#172923]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {!demoMode &&
                effectiveMetric === 'sourceReportedAreaUm2' &&
                hasPx2Data &&
                allLineageObs.some(
                  (o) => o.sourceReportedAreaUm2 === null && (o.sourceReportedAreaPx2 ?? null) !== null
                ) && (
                  <div className="px-3.5 py-2.5 rounded-[8px] bg-[#D5AD67]/14 border border-[#D5AD67]/45 flex flex-wrap items-center justify-between gap-2 text-[12px] text-[#35463F]">
                    <span className="font-editorial">
                      {
                        allLineageObs.filter(
                          (o) =>
                            o.sourceReportedAreaUm2 === null &&
                            (o.sourceReportedAreaPx2 ?? null) !== null
                        ).length
                      }{' '}
                      observation(s) report pixel-space <span className="font-mono">px²</span> only
                      (no verified µm/px calibration for µm² conversion).
                    </span>
                    <button
                      type="button"
                      onClick={() => setRequestedMetric('sourceReportedAreaPx2')}
                      className="font-mono text-[11px] font-medium text-[#8A6118] underline hover:text-[#172923]"
                    >
                      Switch to px² ({allLineageObs.filter((o) => (o.sourceReportedAreaPx2 ?? null) !== null).length}{' '}
                      obs)
                    </button>
                  </div>
                )}

              {/* Chart 1: Longitudinal Morphology Over Time */}
              {effectiveChartTab === 'longitudinal' && (
                <div className="relative">
                  {plottableValues.length === 0 ? (
                    <div className="p-8 rounded-[8px] border border-dashed border-[#B8B2A4] bg-[#F3F0E7]/60 text-center text-[13px] text-[#4E5E57] font-editorial">
                      No numeric values found for <span className="font-mono">{metricInfo.label}</span>{' '}
                      in the currently visible observations.
                    </div>
                  ) : (
                    <svg
                      viewBox="0 0 610 275"
                      className="w-full h-auto block"
                      role="img"
                      aria-label={`${metricInfo.label} longitudinal trajectory`}
                    >
                      {/* Horizontal gridlines */}
                      {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                        const y = 225 - frac * 190;
                        const tickVal = minVal + frac * (maxVal - minVal);
                        return (
                          <g key={frac}>
                            <line
                              x1="60"
                              y1={y}
                              x2="585"
                              y2={y}
                              stroke="#E4E0D5"
                              strokeWidth="1"
                            />
                            <text
                              x="52"
                              y={y + 3}
                              textAnchor="end"
                              fontSize="9.5"
                              fill="#5D6C66"
                              className="font-mono"
                            >
                              {tickVal >= 1000
                                ? `${Math.round(tickVal / 1000)}k`
                                : tickVal.toFixed(tickVal >= 10 ? 0 : 2)}
                            </text>
                          </g>
                        );
                      })}

                      {/* X-axis imaging day ticks */}
                      {(availableDays.length > 0 ? availableDays : [2, 5, 8, 12, 16, 19, 22, 25, 30]).map(
                        (d) => (
                          <g key={d}>
                            <line
                              x1={xScale(d)}
                              y1="225"
                              x2={xScale(d)}
                              y2="230"
                              stroke="#5D6C66"
                              strokeWidth="1"
                            />
                            <text
                              x={xScale(d)}
                              y="244"
                              textAnchor="middle"
                              fontSize="9.5"
                              fill="#5D6C66"
                              className="font-mono"
                            >
                              D{d}
                            </text>
                          </g>
                        )
                      )}

                      <text
                        x="322"
                        y="265"
                        textAnchor="middle"
                        fontSize="10.5"
                        fill="#4E5E57"
                        className="font-mono"
                      >
                        {demoMode
                          ? 'Imaging Day (SYNTHETIC DEMO DATA — NOT EXPERIMENTAL RESULTS)'
                          : `Imaging Day (HYDRATED LOCAL CSV · UNIT: ${metricInfo.unit})`}
                      </text>

                      {/* Lineage trajectories */}
                      {visibleLineages.map((lin, linIdx) => {
                        const color = getLineageColor(lin.org_id, linIdx);
                        const validPoints = lin.observations
                          .map((o) => ({ obs: o, val: getMetricVal(o) }))
                          .filter(
                            (p): p is { obs: OrganoidObservation; val: number } =>
                              p.obs.day !== null && p.val !== null
                          );
                        const pts = validPoints
                          .map(
                            (p) =>
                              `${xScale(p.obs.day!).toFixed(1)},${yScale(p.val).toFixed(1)}`
                          )
                          .join(' ');
                        const isSelLineage = lin.org_id === selectedLineageId;
                        return (
                          <g key={lin.org_id}>
                            {validPoints.length > 1 && (
                              <polyline
                                fill="none"
                                stroke={color}
                                strokeWidth={isSelLineage ? 2.6 : 1.7}
                                strokeOpacity={isSelLineage ? 1 : 0.65}
                                points={pts}
                              />
                            )}
                            {validPoints.map(({ obs, val }) => {
                              const cx = xScale(obs.day!);
                              const cy = yScale(val);
                              const isObsSel = obs.img_id === selectedObs?.img_id;
                              return (
                                <circle
                                  key={`${obs.org_id}-${obs.img_id}`}
                                  cx={cx}
                                  cy={cy}
                                  r={isObsSel ? 6 : 4.2}
                                  fill={isObsSel ? '#172923' : color}
                                  stroke="#FAF8F4"
                                  strokeWidth="1.5"
                                  className="cursor-pointer"
                                  onMouseEnter={() => setHoveredObs(obs)}
                                  onMouseLeave={() => setHoveredObs(null)}
                                  onClick={() => {
                                    setSelectedLineageId(obs.org_id);
                                    setSelectedObservationId(obs.img_id);
                                  }}
                                />
                              );
                            })}
                          </g>
                        );
                      })}
                    </svg>
                  )}

                  {/* Hover Tooltip */}
                  {hoveredObs && getMetricVal(hoveredObs) !== null && (
                    <div className="mt-2 px-3.5 py-2 rounded-[7px] bg-[#172923] text-[#FAF8F4] font-mono text-[11px] flex flex-wrap items-center justify-between gap-2">
                      <span>
                        {hoveredObs.img_id} · {hoveredObs.org_id} ({hoveredObs.clone}) ·{' '}
                        {hoveredObs.day !== null ? `Day ${hoveredObs.day}` : 'Unscheduled'}
                      </span>
                      <span className="text-[#D5AD67]">
                        {metricInfo.format(getMetricVal(hoveredObs)!)}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Chart 2: Area Distribution (Source-Reported vs Mask-Derived Comparison) */}
              {effectiveChartTab === 'distribution' && (
                <div className="space-y-3">
                  <p className="text-[12px] text-[#4E5E57] font-editorial">
                    {demoMode
                      ? 'Comparing source-reported manifest area (solid forest bar) against synthetic mask-derived area (muted gold bar) across observations.'
                      : `Comparing source-reported CSV area (${metricInfo.unit}) across hydrated local observations. Mask-derived bars remain locked until decoded binary masks and verified calibration exist.`}
                  </p>
                  <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                    {allVisibleObs.map((obs) => {
                      const primaryVal =
                        effectiveMetric === 'sourceReportedAreaPx2'
                          ? obs.sourceReportedAreaPx2 ?? 0
                          : obs.sourceReportedAreaUm2 ?? 0;
                      const srcPct = Math.min(100, (primaryVal / distributionMax) * 100);
                      const maskPct =
                        obs.maskDerivedAreaUm2 !== null
                          ? Math.min(100, (obs.maskDerivedAreaUm2 / distributionMax) * 100)
                          : 0;
                      const isSel = obs.img_id === selectedObs?.img_id;
                      return (
                        <button
                          key={`${obs.org_id}-${obs.img_id}`}
                          type="button"
                          onClick={() => {
                            setSelectedLineageId(obs.org_id);
                            setSelectedObservationId(obs.img_id);
                          }}
                          className={`w-full text-left p-2.5 rounded-[7px] border transition-colors ${
                            isSel
                              ? 'bg-[#DCE5D9]/55 border-[#356657]'
                              : 'bg-[#F3F0E7]/50 border-[#D9D5CA] hover:border-[#356657]/50'
                          }`}
                        >
                          <div className="flex justify-between font-mono text-[11px] mb-1.5 gap-2">
                            <span className="text-[#172923] font-medium truncate">
                              {obs.img_id} ({obs.org_id} ·{' '}
                              {obs.day !== null ? `D${obs.day}` : 'Unsp.'})
                            </span>
                            <span className="text-[#4E5E57] shrink-0">
                              {effectiveMetric === 'sourceReportedAreaPx2'
                                ? `${obs.sourceReportedAreaPx2?.toLocaleString() ?? '—'} px²`
                                : demoMode
                                  ? `Src: ${obs.sourceReportedAreaUm2?.toLocaleString() ?? '—'} vs Mask: ${obs.maskDerivedAreaUm2?.toLocaleString() ?? '—'} µm²`
                                  : `${obs.sourceReportedAreaUm2?.toLocaleString() ?? '—'} µm²`}
                            </span>
                          </div>
                          <div className="space-y-1">
                            <div className="h-2 bg-[#E5E1D6] rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#356657]"
                                style={{ width: `${srcPct}%` }}
                              />
                            </div>
                            {obs.maskDerivedAreaUm2 !== null && (
                              <div className="h-2 bg-[#E5E1D6] rounded-full overflow-hidden">
                                <div
                                  className="h-full bg-[#D5AD67]"
                                  style={{ width: `${maskPct}%` }}
                                />
                              </div>
                            )}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Chart 3: Shape Comparison Scatter (Synthetic Demo only — requires decoded mask descriptors) */}
              {effectiveChartTab === 'shape' && demoMode && (
                <div>
                  <svg
                    viewBox="0 0 610 265"
                    className="w-full h-auto block"
                    role="img"
                    aria-label="Circularity versus aspect ratio shape scatter plot"
                  >
                    <line x1="65" y1="215" x2="575" y2="215" stroke="#5D6C66" strokeWidth="1" />
                    <line x1="65" y1="25" x2="65" y2="215" stroke="#5D6C66" strokeWidth="1" />
                    {[0.65, 0.75, 0.85, 0.95].map((c) => {
                      const x = 65 + ((c - 0.6) / 0.4) * 500;
                      return (
                        <g key={c}>
                          <line x1={x} y1="25" x2={x} y2="215" stroke="#E4E0D5" />
                          <text
                            x={x}
                            y="233"
                            textAnchor="middle"
                            fontSize="9.5"
                            fill="#5D6C66"
                            className="font-mono"
                          >
                            {c.toFixed(2)}
                          </text>
                        </g>
                      );
                    })}
                    {[1.0, 1.15, 1.3, 1.45].map((ar) => {
                      const y = 215 - ((ar - 1.0) / 0.45) * 185;
                      return (
                        <g key={ar}>
                          <line x1="65" y1={y} x2="575" y2={y} stroke="#E4E0D5" />
                          <text
                            x="56"
                            y={y + 3}
                            textAnchor="end"
                            fontSize="9.5"
                            fill="#5D6C66"
                            className="font-mono"
                          >
                            {ar.toFixed(2)}
                          </text>
                        </g>
                      );
                    })}
                    <text
                      x="320"
                      y="254"
                      textAnchor="middle"
                      fontSize="10"
                      fill="#4E5E57"
                      className="font-mono"
                    >
                      Circularity (X) vs. Aspect Ratio (Y) · Synthetic Demo
                    </text>

                    {allVisibleObs.map((obs, idx) => {
                      if (obs.circularity === null || obs.aspectRatio === null) return null;
                      const cx = 65 + ((obs.circularity - 0.6) / 0.4) * 500;
                      const cy = 215 - ((obs.aspectRatio - 1.0) / 0.45) * 185;
                      const color = getLineageColor(obs.org_id, idx);
                      const isSel = obs.img_id === selectedObs?.img_id;
                      return (
                        <g key={obs.img_id}>
                          <circle
                            cx={cx}
                            cy={cy}
                            r={isSel ? 7 : 5}
                            fill={color}
                            stroke={isSel ? '#172923' : '#FAF8F4'}
                            strokeWidth={isSel ? 2 : 1.2}
                            className="cursor-pointer"
                            onClick={() => {
                              setSelectedLineageId(obs.org_id);
                              setSelectedObservationId(obs.img_id);
                            }}
                          />
                        </g>
                      );
                    })}
                  </svg>
                </div>
              )}

              {/* Legend + Day Filter */}
              <div className="pt-3 border-t border-[#D9D5CA] flex flex-wrap items-center justify-between gap-3 text-[12px]">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  {visibleLineages.map((lin, idx) => (
                    <button
                      key={lin.org_id}
                      type="button"
                      onClick={() => setSelectedLineageId(lin.org_id)}
                      className={`inline-flex items-center gap-1.5 font-mono text-[11px] ${
                        lin.org_id === selectedLineageId
                          ? 'text-[#172923] font-semibold underline underline-offset-4'
                          : 'text-[#5D6C66]'
                      }`}
                    >
                      <span
                        className="w-2.5 h-2.5 rounded-full"
                        style={{ backgroundColor: getLineageColor(lin.org_id, idx) }}
                      />
                      <span>
                        {lin.org_id} ({lin.clone})
                      </span>
                    </button>
                  ))}
                </div>
                <div className="flex items-center gap-2">
                  <label htmlFor="phen-day-filter" className="font-mono text-[11px] text-[#5D6C66]">
                    Day filter:
                  </label>
                  <select
                    id="phen-day-filter"
                    value={dayFilter}
                    onChange={(e) =>
                      setDayFilter(e.target.value === 'All' ? 'All' : Number(e.target.value))
                    }
                    className="bg-[#F3F0E7] border border-[#D9D5CA] rounded-[6px] px-2 py-1 font-mono text-[11px]"
                  >
                    <option value="All">All days</option>
                    {availableDays.map((d) => (
                      <option key={d} value={d}>
                        Day {d}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </section>

            {/* Right Panel (4 cols): Observation Measurement Evidence & Caveats */}
            <aside className="xl:col-span-4 space-y-5">
              {selectedObs && (
                <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-3 text-[12px]">
                  <div className="border-b border-[#D9D5CA] pb-2.5 flex items-baseline justify-between gap-2">
                    <h2 className="font-serif text-[19px] text-[#172923]">
                      Observation Readout
                    </h2>
                    <span className="font-mono text-[11px] text-[#356657] font-semibold truncate max-w-[155px]">
                      {selectedObs.img_id}
                    </span>
                  </div>
                  <dl className="space-y-2">
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#5D6C66]">Lineage · Clone · Day</dt>
                      <dd className="font-mono text-[#172923] text-right">
                        {selectedObs.org_id} · {selectedObs.clone} ·{' '}
                        {selectedObs.day !== null ? `D${selectedObs.day}` : 'Unsp.'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#5D6C66]">Source area (µm²)</dt>
                      <dd className="font-mono font-semibold text-[#172923]">
                        {selectedObs.sourceReportedAreaUm2 !== null
                          ? `${selectedObs.sourceReportedAreaUm2.toLocaleString()} µm²`
                          : 'Not reported'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#5D6C66]">Source area (px²)</dt>
                      <dd className="font-mono text-[#172923]">
                        {selectedObs.sourceReportedAreaPx2 !== undefined &&
                        selectedObs.sourceReportedAreaPx2 !== null
                          ? `${selectedObs.sourceReportedAreaPx2.toLocaleString()} px²`
                          : 'Not reported'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#5D6C66]">
                        {selectedObs.isSynthetic ? 'Mask-derived area (demo)' : 'Mask-derived area'}
                      </dt>
                      <dd className="font-mono font-semibold text-[#172923]">
                        {selectedObs.maskDerivedAreaUm2 !== null
                          ? `${selectedObs.maskDerivedAreaUm2.toLocaleString()} µm²`
                          : 'Locked'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#5D6C66]">Perimeter</dt>
                      <dd className="font-mono text-[#172923]">
                        {selectedObs.perimeterUm !== null
                          ? `${selectedObs.perimeterUm.toLocaleString()} µm`
                          : 'Locked'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#5D6C66]">Circularity / Aspect</dt>
                      <dd className="font-mono text-[#172923]">
                        {selectedObs.circularity !== null && selectedObs.aspectRatio !== null
                          ? `${selectedObs.circularity.toFixed(2)} / ${selectedObs.aspectRatio.toFixed(2)}`
                          : 'Locked'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#5D6C66]">Dark-core candidate</dt>
                      <dd className="font-mono text-[#B4442E]">
                        {selectedObs.darkCoreCandidateRatio !== null
                          ? `${(selectedObs.darkCoreCandidateRatio * 100).toFixed(1)}% (optical)`
                          : 'Not computed'}
                      </dd>
                    </div>
                    <div className="flex justify-between gap-2">
                      <dt className="text-[#5D6C66]">Calibration scale</dt>
                      <dd
                        className={`font-mono text-right ${
                          selectedObs.pixelScaleUmPerPx &&
                          selectedObs.scaleCalibrationStatus !==
                            'Inferred from manifest (unverified)'
                            ? 'text-[#356657]'
                            : 'text-[#B4442E]'
                        }`}
                      >
                        {selectedObs.pixelScaleUmPerPx
                          ? `${selectedObs.pixelScaleUmPerPx} µm/px${
                              selectedObs.scaleCalibrationStatus ===
                              'Inferred from manifest (unverified)'
                                ? ' (unverified)'
                                : ''
                            }`
                          : 'Unverified'}
                      </dd>
                    </div>
                  </dl>
                  <div className="pt-2 border-t border-[#D9D5CA] flex flex-col gap-1.5">
                    <button
                      type="button"
                      onClick={() =>
                        openObservationInScreen(selectedObs.img_id, 'dual-zone-vision', 'phenotype')
                      }
                      className="inline-flex items-center justify-between text-[#356657] hover:underline font-medium"
                    >
                      <span>Inspect in Dual-Zone Vision</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('failure-autopsy')}
                      className="inline-flex items-center justify-between text-[#B4442E] hover:underline font-medium"
                    >
                      <span>Audit reliability in Failure Autopsy</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}

              <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-2 text-[12px]">
                <h3 className="font-serif text-[18px] text-[#172923]">
                  Scientific Validity Boundaries
                </h3>
                <p className="text-[#4E5E57] font-editorial leading-relaxed">
                  Source-reported manifest area and mask-derived geometry are kept distinct. When
                  verified pixel-scale calibration is unavailable, pixel-space{' '}
                  <span className="font-mono">px²</span> values are preserved directly without
                  inventing µm² conversions. Differences in projected area alone never establish
                  viability loss, neurotoxicity, or biological causality.
                </p>
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
};
