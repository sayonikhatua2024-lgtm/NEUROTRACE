import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Lock } from 'lucide-react';
import { useNeurotrace } from '../context/NeurotraceContext';
import { SYNTHETIC_COMPOUND_SERIES } from '../data/syntheticDemoData';
import { ECarfaStatusText } from '../components/shared/StatusLabel';

const ATTRIBUTION_CHAIN = [
  { step: '01', name: 'Experiment design', status: 'Caution' as const, screen: 'assay-sentinel' as const },
  { step: '02', name: 'Condition assignment', status: 'Caution' as const, screen: 'assay-sentinel' as const },
  { step: '03', name: 'Treatment observations', status: 'Caution' as const, screen: 'organoid-passport' as const },
  { step: '04', name: 'Image acquisition', status: 'Caution' as const, screen: 'trust-gate' as const },
  { step: '05', name: 'Measurement validity', status: 'Caution' as const, screen: 'phenotype' as const },
  { step: '06', name: 'Control distribution', status: 'Insufficient evidence' as const, screen: 'response-attribution' as const },
  { step: '07', name: 'Statistical sufficiency', status: 'Insufficient evidence' as const, screen: 'response-attribution' as const },
];

export const ResponseAttributionScreen: React.FC = () => {
  const { demoMode, setDemoMode, navigateTo, ecarfaDimensions } = useNeurotrace();
  const [selectedCompoundId, setSelectedCompoundId] = useState<string>(
    SYNTHETIC_COMPOUND_SERIES[0].id
  );
  const [selectedConcLabel, setSelectedConcLabel] = useState<string>('30 µM');
  const [responseVar, setResponseVar] = useState<'area' | 'circularity' | 'darkCore'>('area');
  const [showIllustrativeFit, setShowIllustrativeFit] = useState<boolean>(false);

  const compound = useMemo(
    () =>
      SYNTHETIC_COMPOUND_SERIES.find((c) => c.id === selectedCompoundId) ??
      SYNTHETIC_COMPOUND_SERIES[0],
    [selectedCompoundId]
  );

  const activePoint =
    compound.points.find((p) => p.label === selectedConcLabel) ??
    compound.points[compound.points.length - 1];

  const statDim = ecarfaDimensions.find((d) => d.id === 'D06');

  // Map log10 concentration to SVG x coordinate
  const xPos = (conc: number) => {
    const logVal = Math.log10(Math.max(0.05, conc));
    // range -1.1 to 1.6
    return 65 + ((logVal - -1.1) / 2.7) * 470;
  };
  const yPos = (pct: number) => 220 - ((pct - -40) / 85) * 185;

  // Smooth illustrative Hill curve path (strictly marked illustrative)
  const illustrativeCurvePath = useMemo(() => {
    const pts: string[] = [];
    for (let i = 0; i <= 40; i++) {
      const logC = -1.0 + (i / 40) * 2.55;
      const c = Math.pow(10, logC);
      const top = compound.vehicleControlMeanPct;
      const bottom = -22;
      const hill = 1.25;
      const val =
        bottom +
        (top - bottom) / (1 + Math.pow(c / compound.illustrativeHalfMaxUm, hill));
      pts.push(`${i === 0 ? 'M' : 'L'} ${xPos(c).toFixed(1)} ${yPos(val).toFixed(1)}`);
    }
    return pts.join(' ');
  }, [compound]);

  return (
    <div className="space-y-7">
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#D9D5CA]">
        <div>
          <div className="font-mono text-[11px] text-[#356657] mb-1.5">
            07 · RESPONSE ATTRIBUTION · PHARMACOLOGICAL SUFFICIENCY GATING
          </div>
          <h1 className="font-serif text-[34px] sm:text-[40px] leading-tight text-[#172923]">
            A response is meaningful only when its evidence is sufficient.
          </h1>
          <p className="font-editorial text-[14px] text-[#4E5E57] mt-2 max-w-2xl leading-relaxed">
            Inspect dose-response coverage, control distributions, and scientific sufficiency gates.
            Potency metrics (IC50/EC50) and assay-separation metrics (Z&apos;-factor) remain locked
            unless empirical experimental requirements are satisfied.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0 font-mono text-[12px]">
          <span className="text-[#5D6C66]">Statistical sufficiency:</span>
          <ECarfaStatusText status={statDim?.status ?? 'Not assessed'} />
        </div>
      </section>

      {!demoMode ? (
        <section className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-10 text-center space-y-4">
          <div className="inline-flex items-center justify-center w-11 h-11 rounded-[9px] bg-[#F3F0E7] border border-[#D9D5CA] text-[#B4442E]">
            <Lock className="w-5 h-5" />
          </div>
          <h2 className="font-serif text-[26px] text-[#172923]">
            IC50 / EC50 & Z&apos;-factor unavailable
          </h2>
          <p className="text-[14px] text-[#4E5E57] max-w-xl mx-auto font-editorial leading-relaxed">
            A valid empirical concentration-response dataset with matched controls has not been
            supplied. Planned concentrations from Assay Sentinel alone are insufficient to compute
            potency or assay quality statistics.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigateTo('assay-sentinel')}
              className="px-4 py-2 rounded-[8px] bg-[#356657] text-[#FAF8F4] text-[13px] font-medium"
            >
              Review planned series in Assay Sentinel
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
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Column (3 cols): Compound, Response Variable & Dose List */}
          <aside className="xl:col-span-3 space-y-5">
            <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-4 space-y-3 text-[12px]">
              <h2 className="font-serif text-[18px] text-[#172923] border-b border-[#D9D5CA] pb-2">
                Series Controls
              </h2>
              <div>
                <label htmlFor="ra-compound" className="block font-mono text-[11px] text-[#5D6C66] mb-1">
                  Synthetic compound arm
                </label>
                <select
                  id="ra-compound"
                  value={compound.id}
                  onChange={(e) => {
                    setSelectedCompoundId(e.target.value);
                    const next = SYNTHETIC_COMPOUND_SERIES.find((c) => c.id === e.target.value);
                    if (next) setSelectedConcLabel(next.points[next.points.length - 1].label);
                  }}
                  className="w-full bg-[#F3F0E7] border border-[#D9D5CA] rounded-[7px] px-2.5 py-1.5 text-[#172923]"
                >
                  {SYNTHETIC_COMPOUND_SERIES.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="ra-var" className="block font-mono text-[11px] text-[#5D6C66] mb-1">
                  Response variable
                </label>
                <select
                  id="ra-var"
                  value={responseVar}
                  onChange={(e) => setResponseVar(e.target.value as typeof responseVar)}
                  className="w-full bg-[#F3F0E7] border border-[#D9D5CA] rounded-[7px] px-2.5 py-1.5 text-[#172923]"
                >
                  <option value="area">Projected Area Change (%)</option>
                  <option value="circularity">Circularity Delta (illustrative)</option>
                  <option value="darkCore">Dark-Core Candidate Shift (illustrative)</option>
                </select>
              </div>
            </div>

            <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#D9D5CA]">
                <h3 className="font-serif text-[17px] text-[#172923]">Concentration Groups</h3>
              </div>
              <div className="divide-y divide-[#D9D5CA]">
                {compound.points.map((pt) => {
                  const isSel = pt.label === activePoint.label;
                  return (
                    <button
                      key={pt.label}
                      type="button"
                      onClick={() => setSelectedConcLabel(pt.label)}
                      className={`w-full px-4 py-2.5 text-left text-[12px] transition-colors ${
                        isSel ? 'bg-[#DCE5D9]/65' : 'hover:bg-[#F3F0E7]/60'
                      }`}
                    >
                      <div className="flex justify-between font-mono">
                        <span className="font-semibold text-[#172923]">{pt.label}</span>
                        <span className="text-[#4E5E57]">
                          {pt.meanAreaChangePct > 0 ? '+' : ''}
                          {pt.meanAreaChangePct.toFixed(1)}%
                        </span>
                      </div>
                      <div className="flex justify-between font-mono text-[10.5px] text-[#5D6C66] mt-0.5">
                        <span>Bio n = {pt.bioReplicates}</span>
                        <span>Tech = {pt.techReplicates}</span>
                      </div>
                      {pt.qcWarning && (
                        <div className="text-[11px] text-[#B4442E] mt-1 font-editorial">
                          {pt.qcWarning}
                        </div>
                      )}
                    </button>
                  );
                })}
              </div>
            </div>
          </aside>

          {/* Centre Column (5 cols): Illustrative Dose-Response Chart + Control Comparison */}
          <div className="xl:col-span-5 space-y-5">
            <section className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <div className="font-mono text-[10.5px] text-[#B4442E] font-semibold">
                    ILLUSTRATIVE CURVE — NOT EXPERIMENTAL EVIDENCE
                  </div>
                  <h2 className="font-serif text-[20px] text-[#172923] mt-0.5">
                    {compound.name}
                  </h2>
                </div>
                <label className="inline-flex items-center gap-2 text-[11px] font-mono text-[#4E5E57] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={showIllustrativeFit}
                    onChange={(e) => setShowIllustrativeFit(e.target.checked)}
                    className="accent-[#356657]"
                  />
                  <span>Illustrative 4PL overlay</span>
                </label>
              </div>

              <svg
                viewBox="0 0 565 265"
                className="w-full h-auto block"
                role="img"
                aria-label="Illustrative synthetic dose-response chart"
              >
                {/* Gridlines */}
                {[-40, -20, 0, 20, 40].map((v) => {
                  const y = yPos(v);
                  return (
                    <g key={v}>
                      <line
                        x1="65"
                        y1={y}
                        x2="540"
                        y2={y}
                        stroke={v === 0 ? '#9EA8A2' : '#E5E1D6'}
                        strokeDasharray={v === 0 ? '4 3' : undefined}
                      />
                      <text
                        x="56"
                        y={y + 3}
                        textAnchor="end"
                        fontSize="9.5"
                        fill="#5D6C66"
                        className="font-mono"
                      >
                        {v}%
                      </text>
                    </g>
                  );
                })}

                {/* Vehicle control reference band */}
                <rect
                  x="65"
                  y={yPos(compound.vehicleControlMeanPct + compound.vehicleControlSdPct)}
                  width="475"
                  height={
                    yPos(compound.vehicleControlMeanPct - compound.vehicleControlSdPct) -
                    yPos(compound.vehicleControlMeanPct + compound.vehicleControlSdPct)
                  }
                  fill="#356657"
                  fillOpacity="0.1"
                />
                <line
                  x1="65"
                  y1={yPos(compound.vehicleControlMeanPct)}
                  x2="540"
                  y2={yPos(compound.vehicleControlMeanPct)}
                  stroke="#356657"
                  strokeDasharray="3 3"
                />
                <text x="72" y={yPos(compound.vehicleControlMeanPct) - 5} fontSize="9" fill="#356657" className="font-mono">
                  Vehicle control ({compound.vehicle})
                </text>

                {/* Optional illustrative 4PL curve */}
                {showIllustrativeFit && (
                  <path
                    d={illustrativeCurvePath}
                    fill="none"
                    stroke="#D5AD67"
                    strokeWidth="2"
                    strokeDasharray="6 3"
                  />
                )}

                {/* Points & SD error bars */}
                {compound.points.map((pt) => {
                  const cx = xPos(pt.concentrationUm);
                  const cy = yPos(pt.meanAreaChangePct);
                  const yTop = yPos(pt.meanAreaChangePct + pt.sdPct);
                  const yBot = yPos(pt.meanAreaChangePct - pt.sdPct);
                  const isSel = pt.label === activePoint.label;
                  return (
                    <g key={pt.label}>
                      <line x1={cx} y1={yTop} x2={cx} y2={yBot} stroke="#5D6C66" strokeWidth="1.2" />
                      <circle
                        cx={cx}
                        cy={cy}
                        r={isSel ? 6.5 : 4.5}
                        fill={pt.qcWarning ? '#D55C43' : '#172923'}
                        stroke="#FAF8F4"
                        strokeWidth="1.5"
                        className="cursor-pointer"
                        onClick={() => setSelectedConcLabel(pt.label)}
                      />
                      <text
                        x={cx}
                        y="240"
                        textAnchor="middle"
                        fontSize="9"
                        fill="#5D6C66"
                        className="font-mono"
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}

                <text
                  x="300"
                  y="258"
                  textAnchor="middle"
                  fontSize="9.5"
                  fill="#4E5E57"
                  className="font-mono"
                >
                  Log Concentration · Synthetic Demonstration Series
                </text>
              </svg>

              {/* Control Comparison Strip */}
              <div className="grid grid-cols-2 gap-3 pt-2 border-t border-[#D9D5CA] text-[12px]">
                <div className="p-3 rounded-[8px] bg-[#F3F0E7]/75 border border-[#D9D5CA]">
                  <div className="font-mono text-[10.5px] text-[#356657]">
                    Vehicle Control ({compound.vehicle})
                  </div>
                  <div className="font-mono text-[15px] font-semibold text-[#172923] mt-0.5">
                    +{compound.vehicleControlMeanPct.toFixed(1)}% ± {compound.vehicleControlSdPct.toFixed(1)}%
                  </div>
                </div>
                <div className="p-3 rounded-[8px] bg-[#F3F0E7]/75 border border-[#D9D5CA]">
                  <div className="font-mono text-[10.5px] text-[#5D6C66]">Positive Control</div>
                  <div className="font-mono text-[15px] font-semibold text-[#172923] mt-0.5">
                    {compound.positiveControlMeanPct !== null
                      ? `${compound.positiveControlMeanPct.toFixed(1)}% ± ${compound.positiveControlSdPct?.toFixed(1)}%`
                      : 'Absent (Z\'-factor locked)'}
                  </div>
                </div>
              </div>
            </section>

            {/* 7-Step Evidence Attribution Chain */}
            <section className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-3">
              <h3 className="font-serif text-[19px] text-[#172923]">
                Response Evidence Dependencies
              </h3>
              <div className="divide-y divide-[#D9D5CA]">
                {ATTRIBUTION_CHAIN.map((item) => (
                  <button
                    key={item.step}
                    type="button"
                    onClick={() => navigateTo(item.screen, { returnFrom: 'response-attribution' })}
                    className="w-full py-2.5 flex items-center justify-between gap-2 text-left hover:bg-[#F3F0E7]/60 px-2 rounded-[5px] transition-colors"
                  >
                    <div className="flex items-center gap-2.5 text-[12px]">
                      <span className="font-mono text-[11px] text-[#5D6C66]">{item.step}</span>
                      <span className="font-medium text-[#172923]">{item.name}</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <ECarfaStatusText status={item.status} />
                      <ArrowUpRight className="w-3.5 h-3.5 text-[#5D6C66]" />
                    </div>
                  </button>
                ))}
              </div>
            </section>
          </div>

          {/* Right Column (4 cols): Strict 4PL / IC50 & Z'-Factor Gating Panels */}
          <aside className="xl:col-span-4 space-y-5">
            {/* IC50 / 4PL Gate */}
            <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-[#D9D5CA] pb-2.5">
                <h2 className="font-serif text-[19px] text-[#172923]">4PL / IC50 / EC50 Gate</h2>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#B4442E]">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Gated</span>
                </span>
              </div>

              <p className="text-[12.5px] text-[#2A3B34] font-editorial leading-relaxed">
                <strong>Experimental IC50 unavailable.</strong> A valid empirical
                concentration-response dataset with complete biological replication and verified
                control distributions has not been supplied. Planned concentrations alone are
                insufficient.
              </p>

              {showIllustrativeFit && (
                <div className="p-3 rounded-[8px] bg-[#D5AD67]/16 border border-[#D5AD67]/55 space-y-1">
                  <div className="font-mono text-[10.5px] font-semibold text-[#8A6118]">
                    SYNTHETIC ILLUSTRATIVE FIT ONLY (NOT ESTABLISHED IC50)
                  </div>
                  <div className="font-mono text-[15px] font-semibold text-[#172923]">
                    Illustrative midpoint ≈ {compound.illustrativeHalfMaxUm.toFixed(1)} µM
                  </div>
                  <p className="text-[11px] text-[#35463F] font-editorial">
                    Displayed strictly to demonstrate curve geometry; never cite as an experimental
                    potency estimate.
                  </p>
                </div>
              )}
            </div>

            {/* Z'-Factor Gate */}
            <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-3">
              <div className="flex items-center justify-between gap-2 border-b border-[#D9D5CA] pb-2.5">
                <h2 className="font-serif text-[19px] text-[#172923]">Z&apos;-Factor Assay Gate</h2>
                <span className="inline-flex items-center gap-1 font-mono text-[11px] text-[#B4442E]">
                  <Lock className="w-3.5 h-3.5" />
                  <span>Locked</span>
                </span>
              </div>
              <p className="text-[12.5px] text-[#2A3B34] font-editorial leading-relaxed">
                Z&apos;-factor evaluates <strong>assay window separation</strong> between empirical
                positive and negative control distributions—not compound potency.
              </p>
              <p className="text-[12px] text-[#5D6C66] font-editorial">
                {compound.positiveControlMeanPct === null
                  ? 'Blocked: Positive control distribution is absent for this series.'
                  : 'Blocked for empirical reporting: Synthetic control values cannot substitute for empirical plate-level control variance.'}
              </p>
            </div>

            {/* Interpretation Limitations */}
            <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-2.5">
              <h3 className="font-serif text-[18px] text-[#172923]">Interpretation Limitations</h3>
              <ul className="space-y-1.5 text-[12px] text-[#35463F] list-disc pl-4 font-editorial">
                {compound.limitations.map((lim, i) => (
                  <li key={i}>{lim}</li>
                ))}
              </ul>
              <button
                type="button"
                onClick={() => navigateTo('failure-autopsy')}
                className="pt-2 inline-flex items-center gap-1.5 font-mono text-[11.5px] text-[#B4442E] hover:underline"
              >
                <span>Investigate apparent high-dose drop in Failure Autopsy</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
