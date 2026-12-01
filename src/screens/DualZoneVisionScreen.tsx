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
    allActiveObservations,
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
    if (allActiveObservations.length === 0) return null;
    return (
      allActiveObservations.find((o) => o.img_id === selectedObservationId) ??
      allActiveObservations[0] ??
      null
    );
  }, [allActiveObservations, selectedObservationId]);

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

  const isRealLocalObs = Boolean(activeObs && !activeObs.isSynthetic);

  const derivedThresholdRatio =
    activeObs && activeObs.isSynthetic && activeObs.darkCoreCandidateRatio !== null
      ? Math.min(
          0.78,
          Math.max(
            0.08,
            activeObs.darkCoreCandidateRatio * (0.72 + ((visionThreshold - 20) / 65) * 0.56)
          )
        )
      : null;

  const sortedObservations = useMemo(() => {
    const rank = (f: string) => (f === 'Critical' ? 0 : f === 'Caution' ? 1 : 2);
    return [...allActiveObservations].sort((a, b) => rank(a.qcFlag) - rank(b.qcFlag));
  }, [allActiveObservations]);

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
            Inspect brightfield microscopy observations with strict separation between visual
            preview controls and verified mask-derived measurements.
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0 font-mono text-[12px]">
          <span className="text-[#5D6C66]">Segmentation reliability:</span>
          <ECarfaStatusText status={segDim?.status ?? 'Not assessed'} />
        </div>
      </section>

      {!activeObs ? (
        <section className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-10 text-center space-y-4">
          <h2 className="font-serif text-[26px] text-[#172923]">
            No local brightfield observations or images staged
          </h2>
          <p className="text-[14px] text-[#4E5E57] max-w-xl mx-auto font-editorial leading-relaxed">
            Segmentation reliability is currently <span className="font-mono">NOT ASSESSED</span>.
            Stage local JPEG/PNG images or a Schröter-format CSV manifest in Trust Gate to inspect
            real previews here, or switch on the Synthetic Demo Workspace to explore illustrative
            dual-zone layer controls.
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
                <span
                  className={`font-mono text-[10px] ${
                    demoMode ? 'text-[#9A6F22]' : 'text-[#356657]'
                  }`}
                >
                  {demoMode ? 'Synthetic' : `${sortedObservations.length} local`}
                </span>
              </div>
              <div className="max-h-[290px] overflow-y-auto divide-y divide-[#D9D5CA]">
                {sortedObservations.map((obs) => {
                  const isSel = obs.img_id === activeObs.img_id;
                  return (
                    <button
                      key={`${obs.org_id}-${obs.img_id}`}
                      type="button"
                      onClick={() => setSelectedObservationId(obs.img_id)}
                      className={`w-full px-4 py-2.5 text-left transition-colors ${
                        isSel ? 'bg-[#DCE5D9]/70' : 'hover:bg-[#F3F0E7]/65'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="font-mono text-[12px] font-semibold text-[#172923] truncate">
                          {obs.img_id}
                        </span>
                        <span className="font-mono text-[11px] text-[#5D6C66] shrink-0">
                          {obs.day !== null ? `Day ${obs.day}` : 'Unsched.'}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2 mt-0.5 text-[11px]">
                        <span className="font-mono text-[#4E5E57] truncate">
                          {obs.org_id}
                          {!obs.isSynthetic && obs.previewUrl ? ' · Preview' : ''}
                        </span>
                        <QcSeverityText severity={obs.qcFlag} />
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-4 space-y-3 text-[12px]">
              <h3 className="font-serif text-[17px] text-[#172923] border-b border-[#D9D5CA] pb-2">
                Observation Metadata
              </h3>
              <dl className="space-y-1.5">
                <div className="flex justify-between gap-2">
                  <dt className="text-[#5D6C66]">Image ID</dt>
                  <dd className="font-mono text-[#172923] truncate max-w-[155px]">
                    {activeObs.img_id}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#5D6C66]">Lineage</dt>
                  <dd className="font-mono text-[#172923] truncate max-w-[155px]">
                    {activeObs.org_id}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#5D6C66]">Clone / Day</dt>
                  <dd className="font-mono text-[#172923] text-right">
                    {activeObs.clone} · {activeObs.day !== null ? `Day ${activeObs.day}` : 'Unspecified'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#5D6C66]">Source / Lab</dt>
                  <dd className="font-mono text-[#172923] text-right">{activeObs.lab}</dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#5D6C66]">Source-reported area</dt>
                  <dd className="font-mono text-[#172923] text-right">
                    {activeObs.sourceReportedAreaUm2 !== null
                      ? `${activeObs.sourceReportedAreaUm2.toLocaleString()} µm²`
                      : activeObs.sourceReportedAreaPx2 !== undefined &&
                          activeObs.sourceReportedAreaPx2 !== null
                        ? `${activeObs.sourceReportedAreaPx2.toLocaleString()} px²`
                        : 'Not reported'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#5D6C66]">Pixel scale</dt>
                  <dd
                    className={`font-mono text-right ${
                      activeObs.pixelScaleUmPerPx &&
                      activeObs.scaleCalibrationStatus !== 'Inferred from manifest (unverified)'
                        ? 'text-[#172923]'
                        : 'text-[#B4442E]'
                    }`}
                  >
                    {activeObs.pixelScaleUmPerPx
                      ? `${activeObs.pixelScaleUmPerPx} µm/px${
                          activeObs.scaleCalibrationStatus === 'Inferred from manifest (unverified)'
                            ? ' (unverified)'
                            : ''
                        }`
                      : 'Unverified'}
                  </dd>
                </div>
                <div className="flex justify-between gap-2">
                  <dt className="text-[#5D6C66]">Mask ref</dt>
                  <dd className="font-mono text-[#4E5E57] truncate max-w-[140px]">
                    {activeObs.maskRef ?? 'None matched'}
                  </dd>
                </div>
                {isRealLocalObs && (
                  <div className="flex justify-between gap-2 pt-1 border-t border-[#D9D5CA]/70">
                    <dt className="text-[#5D6C66]">Measurement eligible</dt>
                    <dd
                      className={`font-mono font-medium ${
                        activeObs.measurementEligible ? 'text-[#2B5A4C]' : 'text-[#B4442E]'
                      }`}
                    >
                      {activeObs.measurementEligible ? 'Eligible' : 'Not eligible'}
                    </dd>
                  </div>
                )}
              </dl>
              {activeObs.org_id !== 'UNLINKED-LOCAL-FILE' && (
                <div className="pt-2 border-t border-[#D9D5CA] flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      openObservationInScreen(
                        activeObs.img_id,
                        'organoid-passport',
                        'dual-zone-vision'
                      )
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
              )}
            </div>
          </aside>

          {/* Centre Column (6 cols): Large Microscopy Canvas + Viewport Toolbar */}
          <div className="xl:col-span-6 space-y-4">
            <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-4 space-y-3">
              {/* Viewport toolbar */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      setVisionZoom((z) => Math.min(2.2, Number((z + 0.2).toFixed(2))))
                    }
                    aria-label="Zoom in"
                    className="p-2 rounded-[6px] border border-[#D9D5CA] bg-[#F3F0E7] hover:border-[#356657] text-[#172923]"
                  >
                    <ZoomIn className="w-4 h-4" />
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setVisionZoom((z) => Math.max(0.7, Number((z - 0.2).toFixed(2))))
                    }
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
                    disabled={isRealLocalObs && !activeObs.previewUrl}
                    className="accent-[#356657]"
                  />
                  <span>{isRealLocalObs ? 'Enhanced / original split' : 'Before / after split'}</span>
                </label>
              </div>

              {/* Viewport Content: Real Local Preview vs Unsupported TIFF/Missing vs Synthetic Demo Canvas */}
              {activeObs.isSynthetic ? (
                <BrightfieldOrganoidCanvas
                  seed={activeObs.outerSeed ?? 17}
                  coreOffsetX={activeObs.coreOffsetX ?? 0}
                  coreOffsetY={activeObs.coreOffsetY ?? 0}
                  coreRadiusFactor={activeObs.coreRadiusFactor ?? 0.42}
                  day={activeObs.day ?? 0}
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
              ) : activeObs.previewUrl ? (
                <div
                  data-testid="local-image-viewport"
                  className="relative rounded-[10px] border border-[#243B33] bg-[#14231E] overflow-hidden"
                >
                  <div className="px-3.5 py-2 bg-[#172923] border-b border-[#263F37] flex flex-wrap items-center justify-between gap-2 font-mono text-[10.5px]">
                    <span className="text-[#8CB6A4] font-medium">
                      LOCAL STAGED IMAGE PREVIEW · NO SYNTHETIC CONTOURS
                    </span>
                    <span className="text-[#D5AD67]">
                      Preview only — not measurement eligible
                    </span>
                  </div>
                  <div className="relative h-[360px] flex items-center justify-center overflow-hidden bg-[#101D19]">
                    {visionLayers.original ? (
                      <>
                        {/* Enhanced preview layer */}
                        <img
                          src={activeObs.previewUrl}
                          alt={`Local staged brightfield preview for ${activeObs.img_id}`}
                          referrerPolicy="no-referrer"
                          className="max-h-full max-w-full object-contain transition-transform duration-150"
                          style={{
                            transform: `scale(${visionZoom})`,
                            filter: `contrast(${visionContrast}%) brightness(${visionBrightness}%)`,
                          }}
                        />
                        {/* Optional split comparison against unadjusted original image */}
                        {compareSplitEnabled && (
                          <div
                            className="absolute inset-0 flex items-center justify-center pointer-events-none"
                            style={{
                              clipPath: `inset(0 0 0 ${splitPercent}%)`,
                            }}
                          >
                            <img
                              src={activeObs.previewUrl}
                              alt=""
                              aria-hidden="true"
                              referrerPolicy="no-referrer"
                              className="max-h-full max-w-full object-contain"
                              style={{ transform: `scale(${visionZoom})` }}
                            />
                            <div
                              className="absolute top-0 bottom-0 w-px bg-[#D5AD67]"
                              style={{ left: `${splitPercent}%` }}
                            />
                          </div>
                        )}
                      </>
                    ) : (
                      <div className="text-[12px] font-mono text-[#9AB0A6]">
                        Original image layer hidden by viewport toggle.
                      </div>
                    )}
                    <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between text-[10px] font-mono text-[#C7D6CF] bg-[#172923]/80 px-2.5 py-1 rounded-[5px]">
                      <span>{activeObs.stagedFileName ?? activeObs.img_id}</span>
                      <span>
                        Contrast {visionContrast}% · Brightness {visionBrightness}% (display-only)
                      </span>
                    </div>
                  </div>
                </div>
              ) : activeObs.stagedFileCategory === 'tiff-image' ? (
                <div
                  data-testid="tiff-unsupported-viewport"
                  className="rounded-[10px] border border-[#D55C43]/40 bg-[#172923] text-[#F3F0E7] p-8 min-h-[340px] flex flex-col items-center justify-center text-center space-y-3"
                >
                  <div className="font-mono text-[11px] text-[#E7C682] uppercase tracking-wider">
                    TIFF DECODER UNSUPPORTED IN BROWSER
                  </div>
                  <h3 className="font-serif text-[24px] text-[#FAF8F4]">
                    {activeObs.stagedFileName ?? activeObs.img_id}
                  </h3>
                  <p className="text-[13px] text-[#C2D1CA] max-w-md font-editorial leading-relaxed">
                    NEUROTRACE preserves this TIFF file in local inventory without substituting a
                    synthetic illustration. Native TIFF decoding is explicitly marked unsupported
                    until a real browser/backend decoder is integrated.
                  </p>
                </div>
              ) : (
                <div
                  data-testid="missing-local-image-viewport"
                  className="rounded-[10px] border border-dashed border-[#B8B2A4] bg-[#F3F0E7]/70 p-8 min-h-[340px] flex flex-col items-center justify-center text-center space-y-3"
                >
                  <div className="font-mono text-[11px] text-[#9A6F22] uppercase tracking-wider">
                    MANIFEST ROW WITHOUT STAGED IMAGE FILE
                  </div>
                  <h3 className="font-serif text-[23px] text-[#172923]">{activeObs.img_id}</h3>
                  <p className="text-[13px] text-[#4E5E57] max-w-md font-editorial leading-relaxed">
                    This observation was hydrated from your CSV manifest (
                    <span className="font-mono">{activeObs.org_id}</span>), but no matching JPEG or
                    PNG image file is currently staged. Synthetic organoid illustrations are never
                    substituted for real imported observations.
                  </p>
                  <button
                    type="button"
                    onClick={() => navigateTo('trust-gate')}
                    className="px-3.5 py-1.5 rounded-[7px] bg-[#356657] text-[#FAF8F4] text-[12px] font-medium hover:bg-[#284E42]"
                  >
                    Stage matching image in Trust Gate
                  </button>
                </div>
              )}

              {compareSplitEnabled && (!isRealLocalObs || Boolean(activeObs.previewUrl)) && (
                <div className="flex items-center gap-3 pt-1">
                  <span className="font-mono text-[11px] text-[#4E5E57] whitespace-nowrap">
                    {isRealLocalObs ? `Adjusted split (${splitPercent}%)` : `Overlay split (${splitPercent}%)`}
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
                    Unadjusted right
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
              <div className="border-b border-[#D9D5CA] pb-2">
                <h2 className="font-serif text-[18px] text-[#172923]">Overlay Layers</h2>
                {isRealLocalObs && (
                  <p className="text-[11px] text-[#9A6F22] font-editorial mt-0.5">
                    Segmentation &amp; scale overlays are disabled on real local images because no
                    decoded binary mask or verified calibration exists.
                  </p>
                )}
              </div>
              <div className="space-y-2 text-[12px]">
                {(
                  [
                    ['original', '1. Original brightfield layer', false],
                    ['outerBoundary', '2. Outer organoid boundary', isRealLocalObs],
                    ['darkCoreCandidate', '3. Dark-core candidate', isRealLocalObs],
                    ['annotations', '4. Measurement annotations', isRealLocalObs],
                    ['scaleBar', '5. Scale-bar calibration', isRealLocalObs],
                    ['inspectionNotes', '6. Inspection callout notes', isRealLocalObs],
                  ] as const
                ).map(([key, label, disabled]) => (
                  <label
                    key={key}
                    className={`flex items-center justify-between gap-2 py-1 ${
                      disabled ? 'opacity-50 cursor-not-allowed' : 'cursor-pointer'
                    }`}
                  >
                    <span className="text-[#172923]">{label}</span>
                    <input
                      type="checkbox"
                      checked={disabled ? false : visionLayers[key]}
                      disabled={disabled}
                      onChange={() => !disabled && toggleLayer(key)}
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
                  Display Preview &amp; Threshold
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
                  <span>{isRealLocalObs ? 'Locked' : visionThreshold}</span>
                </div>
                <input
                  id="vision-threshold"
                  type="range"
                  min={20}
                  max={85}
                  disabled={isRealLocalObs}
                  value={visionThreshold}
                  onChange={(e) => setVisionThreshold(Number(e.target.value))}
                  className="w-full accent-[#D55C43] disabled:opacity-40"
                />
                {isRealLocalObs ? (
                  <p className="text-[11px] text-[#5D6C66] mt-1 font-editorial">
                    Disabled for real imported images: no automated dark-core segmentation model is
                    executed in browser.
                  </p>
                ) : (
                  <p className="text-[11px] text-[#5D6C66] mt-1 font-editorial">
                    Illustrative dark-core area proportion shifts to{' '}
                    <span className="font-mono text-[#172923]">
                      {derivedThresholdRatio !== null
                        ? `${(derivedThresholdRatio * 100).toFixed(1)}%`
                        : '—'}
                    </span>{' '}
                    — demonstrating optical threshold sensitivity.
                  </p>
                )}
              </div>
            </div>

            {/* Interpretation Limitations */}
            <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-4 space-y-2 text-[12px]">
              <h3 className="font-serif text-[17px] text-[#172923]">
                Interpretation Limitations
              </h3>
              <p className="text-[#4E5E57] font-editorial leading-relaxed">{activeObs.qcNote}</p>
              {isRealLocalObs ? (
                <div className="space-y-1.5 pt-1">
                  <p className="text-[11px] text-[#B4442E] font-mono">
                    Measurement eligibility: NOT ELIGIBLE (preview/inventory only)
                  </p>
                  {activeObs.measurementIneligibilityReasons &&
                    activeObs.measurementIneligibilityReasons.length > 0 && (
                      <ul className="list-disc pl-4 space-y-1 text-[11px] text-[#5D6C66] font-editorial">
                        {activeObs.measurementIneligibilityReasons.map((r, idx) => (
                          <li key={idx}>{r}</li>
                        ))}
                      </ul>
                    )}
                </div>
              ) : (
                <p className="text-[11px] text-[#9A6F22] font-mono pt-1">
                  Displayed contours are synthetic demonstration geometries—not validated
                  segmentation model outputs.
                </p>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
};
