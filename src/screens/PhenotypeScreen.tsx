import React, { useMemo, useState } from 'react';
import { ArrowUpRight } from 'lucide-react';
import { useNeurotrace } from '../context/NeurotraceContext';
import type { OrganoidObservation } from '../types/neurotrace';

type MetricKey =
  | 'sourceReportedAreaUm2'
  | 'maskDerivedAreaUm2'
  | 'perimeterUm'
  | 'circularity'
  | 'aspectRatio'
  | 'darkCoreCandidateRatio';

const METRIC_META: Record<
  MetricKey,
  { label: string; unit: string; provenance: string; format: (v: number) => string }
> = {
  sourceReportedAreaUm2: {
    label: 'Projected Area (Source-Reported)',
    unit: 'µm²',
    provenance: 'Source-reported manifest field (synthetic)',
    format: (v) => `${Math.round(v).toLocaleString()} µm²`,
  },
  maskDerivedAreaUm2: {
    label: 'Projected Area (Mask-Derived)',
    unit: 'µm²',
    provenance: 'Illustrative mask-derived geometry (synthetic)',
    format: (v) => `${Math.round(v).toLocaleString()} µm²`,
  },
  perimeterUm: {
    label: 'Outer Boundary Perimeter',
    unit: 'µm',
    provenance: 'Illustrative contour descriptor (synthetic)',
    format: (v) => `${Math.round(v).toLocaleString()} µm`,
  },
  circularity: {
    label: 'Circularity (4πA / P²)',
    unit: '0–1 index',
    provenance: 'Shape descriptor (synthetic)',
    format: (v) => v.toFixed(2),
  },
  aspectRatio: {
    label: 'Aspect Ratio (Major / Minor)',
    unit: 'ratio',
    provenance: 'Shape descriptor (synthetic)',
    format: (v) => v.toFixed(2),
  },
  darkCoreCandidateRatio: {
    label: 'Dark-Core Candidate Proportion',
    unit: 'fraction',
    provenance: 'Optical candidate region — not confirmed necrosis',
    format: (v) => `${(v * 100).toFixed(1)}%`,
  },
};

const LINEAGE_COLORS: Record<string, string> = {
  'DEMO-ORG-001': '#356657',
  'DEMO-ORG-002': '#D55C43',
  'DEMO-ORG-003': '#D5AD67',
  'DEMO-ORG-004': '#2B4C6F',
};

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

  const [metric, setMetric] = useState<MetricKey>('sourceReportedAreaUm2');
  const [cloneFilter, setCloneFilter] = useState<string>('All');
  const [dayFilter, setDayFilter] = useState<number | 'All'>('All');
  const [chartTab, setChartTab] = useState<'longitudinal' | 'distribution' | 'shape'>('longitudinal');
  const [hoveredObs, setHoveredObs] = useState<OrganoidObservation | null>(null);

  const visibleLineages = useMemo(() => {
    if (!demoMode) return [];
    return lineages.filter((l) => cloneFilter === 'All' || l.clone === cloneFilter);
  }, [demoMode, lineages, cloneFilter]);

  const allVisibleObs = useMemo(() => {
    const flat = visibleLineages.flatMap((l) => l.observations);
    return dayFilter === 'All' ? flat : flat.filter((o) => o.day === dayFilter);
  }, [visibleLineages, dayFilter]);

  const selectedObs = useMemo(() => {
    return (
      allVisibleObs.find((o) => o.img_id === selectedObservationId) ??
      allVisibleObs[0] ??
      null
    );
  }, [allVisibleObs, selectedObservationId]);

  const metricInfo = METRIC_META[metric];
  const getMetricVal = (o: OrganoidObservation): number => {
    const v = o[metric];
    return typeof v === 'number' ? v : 0;
  };

  const maxVal = useMemo(() => {
    const vals = visibleLineages.flatMap((l) => l.observations.map(getMetricVal));
    return Math.max(1, ...vals) * 1.1;
  }, [visibleLineages, metric]);

  const minVal = useMemo(() => {
    if (metric === 'circularity' || metric === 'aspectRatio') return 0.5;
    return 0;
  }, [metric]);

  const xScale = (day: number) => 60 + ((day - 2) / 28) * 510;
  const yScale = (val: number) =>
    225 - ((val - minVal) / Math.max(0.001, maxVal - minVal)) * 190;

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
            Compare longitudinal trajectories, shape descriptors, and source-reported versus
            mask-derived area. Morphological change alone never establishes toxicity or causality.
          </p>
        </div>

        {demoMode && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <select
              aria-label="Select morphology metric"
              value={metric}
              onChange={(e) => setMetric(e.target.value as MetricKey)}
              className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[8px] px-3 py-2 text-[12px] text-[#172923] font-medium"
            >
              {Object.entries(METRIC_META).map(([k, meta]) => (
                <option key={k} value={k}>
                  {meta.label}
                </option>
              ))}
            </select>
            <select
              aria-label="Filter by clone"
              value={cloneFilter}
              onChange={(e) => setCloneFilter(e.target.value)}
              className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[8px] px-3 py-2 text-[12px] font-mono text-[#172923]"
            >
              <option value="All">All clones</option>
              <option value="wt2D">wt2D</option>
              <option value="A1A-1">A1A-1</option>
              <option value="TH2-7">TH2-7</option>
              <option value="B2A-2">B2A-2</option>
            </select>
          </div>
        )}
      </section>

      {!demoMode ? (
        <section className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-10 text-center space-y-4">
          <h2 className="font-serif text-[26px] text-[#172923]">
            No morphological measurements available
          </h2>
          <p className="text-[14px] text-[#4E5E57] max-w-xl mx-auto font-editorial leading-relaxed">
            Mask-derived morphology measurements are only calculated when verified outer-organoid
            masks are available and processed. Import a manifest in Trust Gate or switch on
            Synthetic Demo Workspace.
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
          {/* Interactive Chart Suite + Selected Observation Evidence */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <section className="xl:col-span-8 bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="font-serif text-[21px] text-[#172923]">{metricInfo.label}</h2>
                  <p className="font-mono text-[11px] text-[#5D6C66] mt-0.5">
                    {metricInfo.provenance} · Unit: {metricInfo.unit}
                  </p>
                </div>

                {/* Chart display toggle */}
                <div className="flex items-center gap-1 bg-[#F3F0E7] p-0.5 rounded-[7px] border border-[#D9D5CA]">
                  {(
                    [
                      ['longitudinal', 'Over time'],
                      ['distribution', 'Area distribution'],
                      ['shape', 'Shape comparison'],
                    ] as const
                  ).map(([id, label]) => (
                    <button
                      key={id}
                      type="button"
                      onClick={() => setChartTab(id)}
                      className={`px-3 py-1 rounded-[5px] text-[11px] font-medium transition-colors ${
                        chartTab === id
                          ? 'bg-[#FAF8F4] text-[#172923]'
                          : 'text-[#5D6C66] hover:text-[#172923]'
                      }`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Chart 1: Longitudinal Morphology Over Time */}
              {chartTab === 'longitudinal' && (
                <div className="relative">
                  <svg
                    viewBox="0 0 610 275"
                    className="w-full h-auto block"
                    role="img"
                    aria-label={`${metricInfo.label} over imaging days 2 to 30`}
                  >
                    {/* Horizontal gridlines */}
                    {[0, 0.25, 0.5, 0.75, 1].map((frac) => {
                      const y = 225 - frac * 190;
                      const tickVal = minVal + frac * (maxVal - minVal);
                      return (
                        <g key={frac}>
                          <line x1="60" y1={y} x2="585" y2={y} stroke="#E4E0D5" strokeWidth="1" />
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
                              : tickVal.toFixed(2)}
                          </text>
                        </g>
                      );
                    })}

                    {/* X-axis imaging day ticks */}
                    {[2, 5, 8, 12, 16, 19, 22, 25, 30].map((d) => (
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
                    ))}

                    <text
                      x="322"
                      y="265"
                      textAnchor="middle"
                      fontSize="10.5"
                      fill="#4E5E57"
                      className="font-mono"
                    >
                      Imaging Day (SYNTHETIC DEMO DATA — NOT EXPERIMENTAL RESULTS)
                    </text>

                    {/* Lineage trajectories */}
                    {visibleLineages.map((lin) => {
                      const color = LINEAGE_COLORS[lin.org_id] ?? '#356657';
                      const pts = lin.observations
                        .map((o) => `${xScale(o.day).toFixed(1)},${yScale(getMetricVal(o)).toFixed(1)}`)
                        .join(' ');
                      const isSelLineage = lin.org_id === selectedLineageId;
                      return (
                        <g key={lin.org_id}>
                          <polyline
                            fill="none"
                            stroke={color}
                            strokeWidth={isSelLineage ? 2.6 : 1.7}
                            strokeOpacity={isSelLineage ? 1 : 0.65}
                            points={pts}
                          />
                          {lin.observations.map((obs) => {
                            const cx = xScale(obs.day);
                            const cy = yScale(getMetricVal(obs));
                            const isObsSel = obs.img_id === selectedObs?.img_id;
                            return (
                              <circle
                                key={obs.img_id}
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

                  {/* Hover Tooltip */}
                  {hoveredObs && (
                    <div className="mt-2 px-3.5 py-2 rounded-[7px] bg-[#172923] text-[#FAF8F4] font-mono text-[11px] flex flex-wrap items-center justify-between gap-2">
                      <span>
                        {hoveredObs.img_id} · {hoveredObs.org_id} ({hoveredObs.clone}) · Day{' '}
                        {hoveredObs.day}
                      </span>
                      <span className="text-[#D5AD67]">
                        {metricInfo.format(getMetricVal(hoveredObs))}
                      </span>
                    </div>
                  )}
                </div>
              )}

              {/* Chart 2: Area Distribution (Source-Reported vs Mask-Derived Comparison) */}
              {chartTab === 'distribution' && (
                <div className="space-y-3">
                  <p className="text-[12px] text-[#4E5E57] font-editorial">
                    Comparing source-reported manifest area (solid forest bar) against synthetic
                    mask-derived area (muted gold bar) across observations. Notice the 9.0% gap on
                    flagged observation DEMO-IMG-004.
                  </p>
                  <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                    {allVisibleObs.map((obs) => {
                      const srcPct = Math.min(100, ((obs.sourceReportedAreaUm2 ?? 0) / 1000000) * 100);
                      const maskPct = Math.min(100, ((obs.maskDerivedAreaUm2 ?? 0) / 1000000) * 100);
                      const isSel = obs.img_id === selectedObs?.img_id;
                      return (
                        <button
                          key={obs.img_id}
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
                          <div className="flex justify-between font-mono text-[11px] mb-1.5">
                            <span className="text-[#172923] font-medium">
                              {obs.img_id} ({obs.org_id} · D{obs.day})
                            </span>
                            <span className="text-[#4E5E57]">
                              Src: {obs.sourceReportedAreaUm2?.toLocaleString()} vs Mask:{' '}
                              {obs.maskDerivedAreaUm2?.toLocaleString()} µm²
                            </span>
                          </div>
                          <div className="space-y-1">
                            <div className="h-2 bg-[#E5E1D6] rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#356657]"
                                style={{ width: `${srcPct}%` }}
                              />
                            </div>
                            <div className="h-2 bg-[#E5E1D6] rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#D5AD67]"
                                style={{ width: `${maskPct}%` }}
                              />
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Chart 3: Shape Comparison Scatter (Circularity vs Aspect Ratio) */}
              {chartTab === 'shape' && (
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

                    {allVisibleObs.map((obs) => {
                      const cx = 65 + ((obs.circularity - 0.6) / 0.4) * 500;
                      const cy = 215 - ((obs.aspectRatio - 1.0) / 0.45) * 185;
                      const color = LINEAGE_COLORS[obs.org_id] ?? '#356657';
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
                  {visibleLineages.map((lin) => (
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
                        style={{ backgroundColor: LINEAGE_COLORS[lin.org_id] }}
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
                    {[2, 5, 8, 10, 12, 19, 22, 25, 30].map((d) => (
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
                  <div className="border-b border-[#D9D5CA] pb-2.5 flex items-baseline justify-between">
                    <h2 className="font-serif text-[19px] text-[#172923]">
                      Observation Readout
                    </h2>
                    <span className="font-mono text-[11px] text-[#356657] font-semibold">
                      {selectedObs.img_id}
                    </span>
                  </div>
                  <dl className="space-y-2">
                    <div className="flex justify-between">
                      <dt className="text-[#5D6C66]">Lineage · Clone · Day</dt>
                      <dd className="font-mono text-[#172923]">
                        {selectedObs.org_id} · {selectedObs.clone} · D{selectedObs.day}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#5D6C66]">Source-reported area</dt>
                      <dd className="font-mono font-semibold text-[#172923]">
                        {selectedObs.sourceReportedAreaUm2?.toLocaleString()} µm²
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#5D6C66]">Mask-derived area (demo)</dt>
                      <dd className="font-mono font-semibold text-[#172923]">
                        {selectedObs.maskDerivedAreaUm2?.toLocaleString()} µm²
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#5D6C66]">Perimeter</dt>
                      <dd className="font-mono text-[#172923]">
                        {selectedObs.perimeterUm.toLocaleString()} µm
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#5D6C66]">Circularity / Aspect</dt>
                      <dd className="font-mono text-[#172923]">
                        {selectedObs.circularity.toFixed(2)} / {selectedObs.aspectRatio.toFixed(2)}
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#5D6C66]">Dark-core candidate</dt>
                      <dd className="font-mono text-[#B4442E]">
                        {(selectedObs.darkCoreCandidateRatio * 100).toFixed(1)}% (optical)
                      </dd>
                    </div>
                    <div className="flex justify-between">
                      <dt className="text-[#5D6C66]">Calibration scale</dt>
                      <dd
                        className={`font-mono ${
                          selectedObs.pixelScaleUmPerPx ? 'text-[#356657]' : 'text-[#B4442E]'
                        }`}
                      >
                        {selectedObs.pixelScaleUmPerPx
                          ? `${selectedObs.pixelScaleUmPerPx} µm/px`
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
                      <span>Inspect contours in Dual-Zone Vision</span>
                      <ArrowUpRight className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('failure-autopsy')}
                      className="inline-flex items-center justify-between text-[#B4442E] hover:underline font-medium"
                    >
                      <span>Trace discrepancy in Failure Autopsy</span>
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
                  Source-reported manifest area and mask-derived geometry are kept distinct.
                  Differences in projected area or dark-core proportion alone cannot establish
                  viability loss, neurotoxicity, or drug mechanism without orthogonal confirmation.
                </p>
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
};
