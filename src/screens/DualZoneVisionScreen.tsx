import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  Maximize2,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useNeurotrace } from '../context/NeurotraceContext';
import { BrightfieldOrganoidCanvas } from '../components/shared/OrganoidSculpture';
import { ECarfaStatusText, QcSeverityText } from '../components/shared/StatusLabel';

export const DualZoneVisionScreen: React.FC = () => {
  const {
    demoMode,
    setDemoMode,
    allDemoObservations,
    selectedObservationId,
    setSelectedObservationId,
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
    ecarfaDimensions,
    openObservationInScreen,
    navigateTo,
  } = useNeurotrace();

  const [compareSplitEnabled, setCompareSplitEnabled] = useState<boolean>(false);
  const [splitPercent, setSplitPercent] = useState<number>(54);

  const activeObs = useMemo(() => {
    if (!demoMode) return null;
    return (
      allDemoObservations.find((o) => o.img_id === selectedObservationId) ??
      allDemoObservations[0] ??
      null
    );
  }, [demoMode, allDemoObservations, selectedObservationId]);

  const segDim = ecarfaDimensions.find((d) => d.id === 'D02');

  const toggleLayer = (key: keyof typeof visionLayers) => {
    setVisionLayers((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleResetView = () => {
    setVisionZoom(1);
    setVisionContrast(100);
    setVisionBrightness(100);
    setVisionThreshold(52);
    setCompareSplitEnabled(false);
    setVisionLayers({
      original: true,
      outerBoundary: true,
      darkCoreCandidate: true,
      annotations: true,
      scaleBar: true,
      inspectionNotes: false,
    });
  };

  const derivedThresholdRatio = activeObs
    ? Math.min(
        0.78,
        Math.max(
          0.08,
          activeObs.darkCoreCandidateRatio * (0.72 + ((visionThreshold - 20) / 65) * 0.56)
        )
      )
    : 0;

  return (
    <div className="space-y-7">
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#D9D5CA]">
        <div>
          <div className="font-mono text-[11px] text-[#356657] mb-1.5">
            04 · DUAL-ZONE VISION · SCIENTIFIC MICROSCOPY WORKSTATION
          </div>
          <h1 className="font-serif text-[34px] sm:text-[40px] leading-tight text-[#172923]">
            See the structure. Separate the evidence.
          </h1>
          <p className="font-editorial text-[14px] text-[#4E5E57] mt-2 max-w-2xl leading-relaxed">
            Inspect the outer organoid boundary and internal dark-core candidate as separate visual
            regions. Display preview controls never alter calibrated measurements.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0 font-mono text-[12px]">
          <span className="text-[#5D6C66]">Segmentation reliability:</span>
          <ECarfaStatusText status={segDim?.status ?? 'Not assessed'} />
        </div>
      </section>

      {!demoMode ? (
        <section className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-10 text-center space-y-4">
          <h2 className="font-serif text-[26px] text-[#172923]">
            No local brightfield observations loaded
          </h2>
          <p className="text-[14px] text-[#4E5E57] max-w-xl mx-auto font-editorial leading-relaxed">
            Segmentation reliability is currently <span className="font-mono">NOT ASSESSED</span>.
            Stage local microscopy images in Trust Gate or switch on the Synthetic Demo Workspace to
            explore the Dual-Zone Vision layer workstation.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigateTo('trust-gate')}
              className="px-4 py-2 rounded-[8px] bg-[#356657] text-[#FAF8F4] text-[13px] font-medium"
            >
              Stage images in Trust Gate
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
          {/* Left Column (3 cols): Observation Selector & Metadata */}
          <aside className="xl:col-span-3 space-y-5">
            <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] overflow-hidden">
              <div className="px-4 py-3 border-b border-[#D9D5CA] flex items-baseline justify-between">
                <h2 className="font-serif text-[18px] text-[#172923]">Observations</h2>
                <span className="font-mono text-[10px] text-[#9A6F22]">Synthetic</span>
              </div>
              <div className="max-h-[290px] overflow-y-auto divide-y divide-[#D9D5CA]">
                {[...allDemoObservations]
                  .sort((a, b) => {
                    const rank = (f: string) => (f === 'Critical' ? 0 : f === 'Caution' ? 1 : 2);
                    return rank(a.qcFlag) - rank(b.qcFlag);
                  })
                  .map((obs) => {
                  const isSel = obs.img_id === activeObs?.img_id;
                  return (
                    <button
                      key={obs.img_id}
                      type="button"
                      onClick={() => setSelectedObservationId(obs.img_id)}
                      className={`w-full px-4 py-2.5 text-left transition-colors ${
                        isSel ? 'bg-[#DCE5D9]/70' : 'hover:bg-[#F3F0E7]/65'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[12px] font-semibold text-[#172923]">
                          {obs.img_id}
                        </span>
                        <span className="font-mono text-[11px] text-[#5D6C66]">Day {obs.day}</span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5 text-[11px]">
                        <span className="font-mono text-[#4E5E57]">
                          {obs.org_id} · {obs.clone}
                        </span>
                        <QcSeverityText severity={obs.qcFlag} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            {activeObs && (
              <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-4 space-y-3 text-[12px]">
                <h3 className="font-serif text-[17px] text-[#172923] border-b border-[#D9D5CA] pb-2">
                  Observation Metadata
                </h3>
                <dl className="space-y-1.5">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#5D6C66]">Image ID</dt>
                    <dd className="font-mono text-[#172923]">{activeObs.img_id}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#5D6C66]">Lineage</dt>
                    <dd className="font-mono text-[#172923]">{activeObs.org_id}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#5D6C66]">Clone / Day</dt>
                    <dd className="font-mono text-[#172923]">
                      {activeObs.clone} · Day {activeObs.day}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#5D6C66]">Laboratory</dt>
                    <dd className="font-mono text-[#172923] text-right">{activeObs.lab}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#5D6C66]">Pixel scale</dt>
                    <dd
                      className={`font-mono ${
                        activeObs.pixelScaleUmPerPx ? 'text-[#172923]' : 'text-[#B4442E]'
                      }`}
                    >
                      {activeObs.pixelScaleUmPerPx
                        ? `${activeObs.pixelScaleUmPerPx} µm/px`
                        : 'Unverified'}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#5D6C66]">Mask ref</dt>
                    <dd className="font-mono text-[#4E5E57] truncate max-w-[140px]">
                      {activeObs.maskRef}
                    </dd>
                  </div>
                </dl>
                <div className="pt-2 border-t border-[#D9D5CA] flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      openObservationInScreen(activeObs.img_id, 'organoid-passport', 'dual-zone-vision')
                    }
                    className="inline-flex items-center justify-between text-[12px] text-[#356657] hover:underline font-medium"
                  >
                    <span>Open lineage in Organoid Passport</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      openObservationInScreen(activeObs.img_id, 'phenotype', 'dual-zone-vision')
                    }
                    className="inline-flex items-center justify-between text-[12px] text-[#356657] hover:underline font-medium"
                  >
                    <span>Inspect metrics in Phenotype</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </aside>

          {/* Centre Column (6 cols): Large Microscopy Canvas + Viewport Toolbar */}
          <div className="xl:col-span-6 space-y-4">
            <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-4 space-y-3">
              {/* Viewport toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() => setVisionZoom((z) => Math.min(2.2, Number((z + 0.2).toFixed(2))))}
                    aria-label="Zoom in"
                    className="p-2 rounded-[6px] border border-[#D9D5CA] bg-[#F3F0E7] hover:border-[#356657] text-[#172923]"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisionZoom((z) => Math.max(0.7, Number((z - 0.2).toFixed(2))))}
                    aria-label="Zoom out"
                    className="p-2 rounded-[6px] border border-[#D9D5CA] bg-[#F3F0E7] hover:border-[#356657] text-[#172923]"
                  >
                    <ZoomOut className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setVisionZoom(1)}
                    aria-label="Fit to screen"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] border border-[#D9D5CA] bg-[#F3F0E7] hover:border-[#356657] text-[12px] font-mono text-[#172923]"
                  >
                    <Maximize2 className="w-3.5 h-3.5" />
                    <span>Fit ({Math.round(visionZoom * 100)}%)</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleResetView}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] border border-[#D9D5CA] bg-[#F3F0E7] hover:border-[#356657] text-[12px] text-[#172923]"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    <span>Reset view</span>
                  </button>
                </div>

                <label className="inline-flex items-center gap-2 text-[12px] text-[#172923] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={compareSplitEnabled}
                    onChange={(e) => setCompareSplitEnabled(e.target.checked)}
                    className="accent-[#356657]"
                  />
                  <span>Before / after split</span>
                </label>
              </div>

              {activeObs && (
                <BrightfieldOrganoidCanvas
                  seed={activeObs.outerSeed}
                  coreOffsetX={activeObs.coreOffsetX}
                  coreOffsetY={activeObs.coreOffsetY}
                  coreRadiusFactor={activeObs.coreRadiusFactor}
                  day={activeObs.day}
                  imgId={activeObs.img_id}
                  showOriginal={visionLayers.original}
                  showOuterBoundary={visionLayers.outerBoundary}
                  showDarkCore={visionLayers.darkCoreCandidate}
                  showAnnotations={visionLayers.annotations}
                  showScaleBar={visionLayers.scaleBar}
                  showInspectionNotes={visionLayers.inspectionNotes}
                  threshold={visionThreshold}
                  contrast={visionContrast}
                  brightness={visionBrightness}
                  zoom={visionZoom}
                  splitPercent={compareSplitEnabled ? splitPercent : null}
                  isDefocused={activeObs.qcFlag === 'Critical'}
                  areaUm2={activeObs.maskDerivedAreaUm2}
                  pixelScaleUmPerPx={activeObs.pixelScaleUmPerPx}
                />
              )}

              {compareSplitEnabled && (
                <div className="flex items-center gap-3 pt-1">
                  <span className="font-mono text-[11px] text-[#4E5E57] whitespace-nowrap">
                    Overlay split ({splitPercent}%)
                  </span>
                  <input
                    type="range"
                    min={10}
                    max={90}
                    value={splitPercent}
                    onChange={(e) => setSplitPercent(Number(e.target.value))}
                    aria-label="Before and after split comparison position"
                    className="flex-1 accent-[#356657]"
                  />
                  <span className="font-mono text-[11px] text-[#5D6C66] whitespace-nowrap">
                    Raw image right
                  </span>
                </div>
              )}

              {/* Explicit Dual-Zone Scientific Distinction Strip */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="p-3 rounded-[8px] bg-[#DCE5D9]/55 border border-[#356657]/30">
                  <div className="font-mono text-[11px] font-semibold text-[#2B5A4C]">
                    Outer organoid region
                  </div>
                  <p className="text-[12px] text-[#2A3B34] mt-1 font-editorial">
                    A boundary-based image-analysis region enclosing the 2D silhouette. Does not
                    by itself prove a viable cellular rim.
                  </p>
                </div>
                <div className="p-3 rounded-[8px] bg-[#D55C43]/10 border border-[#D55C43]/30">
                  <div className="font-mono text-[11px] font-semibold text-[#B4442E]">
                    Dark-core candidate
                  </div>
                  <p className="text-[12px] text-[#2A3B34] mt-1 font-editorial">
                    An internal visually darker optical region warranting investigation—never
                    equated automatically with confirmed necrosis.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Right Column (3 cols): Layer Toggles, Preview Sliders, Measurement & Limitations */}
          <aside className="xl:col-span-3 space-y-5">
            {/* 6 Independent Layer Controls */}
            <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-4 space-y-3">
              <h2 className="font-serif text-[18px] text-[#172923] border-b border-[#D9D5CA] pb-2">
                Overlay Layers
              </h2>
              <div className="space-y-2 text-[12px]">
                {(
                  [
                    ['original', '1. Original brightfield layer'],
                    ['outerBoundary', '2. Outer organoid boundary'],
                    ['darkCoreCandidate', '3. Dark-core candidate'],
                    ['annotations', '4. Measurement annotations'],
                    ['scaleBar', '5. Scale-bar calibration'],
                    ['inspectionNotes', '6. Inspection callout notes'],
                  ] as const
                ).map(([key, label]) => (
                  <label
                    key={key}
                    className="flex items-center justify-between gap-2 py-1 cursor-pointer"
                  >
                    <span className="text-[#172923]">{label}</span>
                    <input
                      type="checkbox"
                      checked={visionLayers[key]}
                      onChange={() => toggleLayer(key)}
                      className="accent-[#356657] w-4 h-4"
                    />
                  </label>
                ))}
              </div>
            </div>

            {/* Display Preview & Threshold Controls */}
            <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-4 space-y-3.5 text-[12px]">
              <div className="border-b border-[#D9D5CA] pb-2">
                <h3 className="font-serif text-[17px] text-[#172923]">
                  Display Preview & Threshold
                </h3>
                <p className="text-[11px] text-[#5D6C66] font-editorial">
                  Contrast/brightness affect visual display only; original source stays preserved.
                </p>
              </div>

              <div>
                <div className="flex justify-between font-mono text-[11px] mb-1">
                  <label htmlFor="vision-contrast">Contrast preview</label>
                  <span>{visionContrast}%</span>
                </div>
                <input
                  id="vision-contrast"
                  type="range"
                  min={60}
                  max={160}
                  value={visionContrast}
                  onChange={(e) => setVisionContrast(Number(e.target.value))}
                  className="w-full accent-[#356657]"
                />
              </div>

              <div>
                <div className="flex justify-between font-mono text-[11px] mb-1">
                  <label htmlFor="vision-brightness">Brightness preview</label>
                  <span>{visionBrightness}%</span>
                </div>
                <input
                  id="vision-brightness"
                  type="range"
                  min={60}
                  max={150}
                  value={visionBrightness}
                  onChange={(e) => setVisionBrightness(Number(e.target.value))}
                  className="w-full accent-[#356657]"
                />
              </div>

              <div className="pt-2 border-t border-[#D9D5CA]">
                <div className="flex justify-between font-mono text-[11px] mb-1">
                  <label htmlFor="vision-threshold" className="text-[#B4442E] font-medium">
                    Dark-core threshold preview
                  </label>
                  <span>{visionThreshold}</span>
                </div>
                <input
                  id="vision-threshold"
                  type="range"
                  min={20}
                  max={85}
                  value={visionThreshold}
                  onChange={(e) => setVisionThreshold(Number(e.target.value))}
                  className="w-full accent-[#D55C43]"
                />
                <p className="text-[11px] text-[#5D6C66] mt-1 font-editorial">
                  Illustrative dark-core area proportion shifts to{' '}
                  <span className="font-mono text-[#172923]">
                    {(derivedThresholdRatio * 100).toFixed(1)}%
                  </span>{' '}
                  — demonstrating optical threshold sensitivity.
                </p>
              </div>
            </div>

            {/* Interpretation Limitations */}
            {activeObs && (
              <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-4 space-y-2 text-[12px]">
                <h3 className="font-serif text-[17px] text-[#172923]">
                  Interpretation Limitations
                </h3>
                <p className="text-[#4E5E57] font-editorial leading-relaxed">
                  {activeObs.qcNote}
                </p>
                <p className="text-[11px] text-[#9A6F22] font-mono pt-1">
                  Displayed contours are synthetic demonstration geometries—not validated
                  segmentation model outputs.
                </p>
              </div>
            )}
          </aside>
        </div>
      )}
    </div>
  );
};
