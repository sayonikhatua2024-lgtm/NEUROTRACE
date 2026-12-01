import React from 'react';
import { ArrowUpRight, ChevronDown, ChevronRight } from 'lucide-react';
import { useNeurotrace } from '../context/NeurotraceContext';
import { SYNTHETIC_FAILURE_CASE } from '../data/syntheticDemoData';
import { ECarfaStatusText } from '../components/shared/StatusLabel';
import type { FailureLayer } from '../types/neurotrace';

export const FailureAutopsyScreen: React.FC = () => {
  const {
    demoMode,
    setDemoMode,
    activeAutopsyLayerId,
    setActiveAutopsyLayerId,
    localFailureAudit,
    openObservationInScreen,
    navigateTo,
  } = useNeurotrace();

  const activeCase = demoMode ? SYNTHETIC_FAILURE_CASE : localFailureAudit;
  const isSyntheticCase = demoMode;

  const activeLayer: FailureLayer | null = activeCase
    ? activeCase.layers.find((l) => l.id === activeAutopsyLayerId) ?? activeCase.layers[0] ?? null
    : null;

  const handleJumpToEvidence = (layer: FailureLayer) => {
    if (layer.sourceObservationId) {
      openObservationInScreen(layer.sourceObservationId, layer.targetScreen, 'failure-autopsy');
    } else {
      navigateTo(layer.targetScreen, { returnFrom: 'failure-autopsy' });
    }
  };

  return (
    <div className="space-y-7">
      {/* Deep Forest Investigative Masthead */}
      <section className="rounded-[12px] bg-[#172923] text-[#F3F0E7] border border-[#29443A] p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[#2B473D] pb-4">
          <div className="font-mono text-[11px] text-[#D5AD67] tracking-wide">
            08 · FAILURE AUTOPSY · SIGNATURE EVIDENCE-CALIBRATED INVESTIGATION
          </div>
          <div className="font-mono text-[11px] text-[#B6C6BF]">
            {activeCase
              ? `${isSyntheticCase ? '[SYNTHETIC DEMONSTRATION CASE] ' : '[LOCAL WORKSPACE AUDIT] '}Case ${activeCase.caseId} · ${activeCase.experimentId}`
              : 'No local files or conditions loaded'}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-3">
            <h1 className="font-serif text-[36px] sm:text-[44px] leading-[1.08] text-[#FAF8F4]">
              When a promising result deserves a second look.
            </h1>
            <p className="font-editorial text-[14.5px] text-[#C8D6CF] leading-relaxed max-w-2xl">
              Trace apparent screening findings through all six E-CARFA evidence layers. Investigate
              where uncertainty enters before trusting any headline conclusion — never asserting
              biological causality.
            </p>
          </div>

          {activeCase && (
            <div className="lg:col-span-5 rounded-[9px] bg-[#1F362E] border border-[#315246] p-4 space-y-2.5">
              <div
                className={`font-mono text-[10.5px] font-semibold ${
                  isSyntheticCase ? 'text-[#F0927D]' : 'text-[#8CB6A4]'
                }`}
              >
                {isSyntheticCase
                  ? 'SYNTHETIC DEMONSTRATION CASE — NON-EMPIRICAL ILLUSTRATION'
                  : 'LOCAL RESEARCH RELIABILITY AUDIT — NON-CAUSAL'}
              </div>
              <div className="text-[15px] font-semibold text-[#FAF8F4] leading-snug">
                {activeCase.title}
              </div>
              <p className="text-[12.5px] text-[#C8D6CF] font-editorial leading-relaxed">
                {activeCase.apparentFinding}
              </p>
              <div className="pt-2 border-t border-[#315246] flex items-center justify-between text-[11px] font-mono">
                <span className="text-[#9EB3AA]">Evidence state (no single score):</span>
                <ECarfaStatusText status="Insufficient evidence" inverted />
              </div>
            </div>
          )}
        </div>
      </section>

      {!activeCase || !activeLayer ? (
        <section className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-10 text-center space-y-4">
          <h2 className="font-serif text-[26px] text-[#172923]">
            No local Failure Autopsy audit ready yet
          </h2>
          <p className="text-[14px] text-[#4E5E57] max-w-xl mx-auto font-editorial leading-relaxed">
            Import a Schröter-format CSV manifest in Trust Gate or configure conditions in Assay
            Sentinel to generate a live six-layer reliability audit from your local records, or
            enable the Synthetic Demo Workspace to walk through synthetic case{' '}
            <span className="font-mono">DEMO-CASE-01</span>.
          </p>
          <div className="flex flex-wrap justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigateTo('trust-gate')}
              className="px-4 py-2 rounded-[8px] bg-[#356657] text-[#FAF8F4] text-[13px] font-medium"
            >
              Import data in Trust Gate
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
          {/* Permanent Synthetic Provenance Callout when viewing DEMO-CASE-01 */}
          {isSyntheticCase && (
            <div
              role="note"
              className="px-4 py-3 rounded-[9px] bg-[#D5AD67]/16 border border-[#D5AD67]/50 text-[12px] text-[#7D5714] flex flex-wrap items-center justify-between gap-2"
            >
              <span className="font-mono font-semibold">
                SYNTHETIC DEMONSTRATION CASE (DEMO-CASE-01) — NOT REAL EXPERIMENTAL DATA
              </span>
              <span className="font-editorial">
                Illustrative failure-attribution scenario demonstrating non-causal E-CARFA audit
                workflow.
              </span>
            </div>
          )}

          {/* Signature Animated Evidence Trail Diagram */}
          <section
            aria-label="Animated signature evidence trail"
            className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-3"
          >
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <h2 className="font-serif text-[20px] text-[#172923]">
                  Signature Evidence Trail
                </h2>
                <p className="text-[12px] text-[#4E5E57] font-editorial">
                  Select any of the six investigation layers below to trace upstream evidence
                  dependencies without asserting biological causality.
                </p>
              </div>
              <span className="font-mono text-[11px] text-[#B4442E]">
                Active focus: {activeLayer.dimensionTitle}
              </span>
            </div>

            <div className="overflow-x-auto">
              <svg
                viewBox="0 0 920 128"
                className="w-full min-w-[680px] h-auto block"
                role="img"
                aria-label={`Animated evidence trail connecting ${activeCase.caseId} to ${activeLayer.evidenceSourceRef}`}
              >
                <path
                  d="M 196 64 L 258 64"
                  stroke="#D55C43"
                  strokeWidth="2"
                  fill="none"
                  className="animate-evidence-flow"
                />
                <path
                  d="M 462 64 L 524 64"
                  stroke="#D5AD67"
                  strokeWidth="2"
                  fill="none"
                  className="animate-evidence-flow"
                />
                <path
                  d="M 716 64 L 764 64"
                  stroke="#356657"
                  strokeWidth="2"
                  fill="none"
                  className="animate-evidence-flow"
                />

                {/* Step 1: Selected Finding / Audit Scope */}
                <g transform="translate(12, 22)">
                  <rect width="184" height="84" rx="8" fill="#172923" />
                  <text x="14" y="24" fill="#D5AD67" fontSize="9.5" className="font-mono">
                    {isSyntheticCase ? '1 · SYNTHETIC SIGNAL' : '1 · LOCAL AUDIT SCOPE'}
                  </text>
                  <text x="14" y="45" fill="#FAF8F4" fontSize="12" fontWeight="600">
                    {isSyntheticCase ? '-38% Day 19 Area' : activeCase.experimentId}
                  </text>
                  <text x="14" y="64" fill="#B6C6BF" fontSize="10" className="font-mono">
                    {isSyntheticCase ? 'NT-402 (Synthetic)' : 'Imported Local Records'}
                  </text>
                </g>

                {/* Step 2: Active Failure Layer */}
                <g transform="translate(258, 22)">
                  <rect
                    width="204"
                    height="84"
                    rx="8"
                    fill="#FAF8F4"
                    stroke="#D55C43"
                    strokeWidth="1.8"
                  />
                  <text x="14" y="24" fill="#B4442E" fontSize="9.5" className="font-mono">
                    2 · AUDIT LAYER ({activeLayer.dimensionId})
                  </text>
                  <text x="14" y="45" fill="#172923" fontSize="11.5" fontWeight="600">
                    {activeLayer.dimensionTitle.replace(/^Layer \d+ — /, '').slice(0, 26)}
                  </text>
                  <text x="14" y="65" fill="#4E5E57" fontSize="10" className="font-mono">
                    Status: {activeLayer.status}
                  </text>
                </g>

                {/* Step 3: Supporting Source Observation / Record */}
                <g transform="translate(524, 22)">
                  <rect
                    width="192"
                    height="84"
                    rx="8"
                    fill="#DCE5D9"
                    stroke="#356657"
                    strokeWidth="1.4"
                  />
                  <text x="14" y="24" fill="#2B5A4C" fontSize="9.5" className="font-mono">
                    3 · SOURCE RECORD
                  </text>
                  <text x="14" y="46" fill="#172923" fontSize="11" fontWeight="600">
                    {activeLayer.evidenceSourceRef.slice(0, 24)}
                  </text>
                  <text x="14" y="65" fill="#35463F" fontSize="10" className="font-mono">
                    {isSyntheticCase ? 'Synthetic artefact' : 'Local provenance record'}
                  </text>
                </g>

                {/* Step 4: Verification Action (clickable) */}
                <g
                  transform="translate(764, 22)"
                  role="button"
                  tabIndex={0}
                  onClick={() => handleJumpToEvidence(activeLayer)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleJumpToEvidence(activeLayer);
                    }
                  }}
                  className="cursor-pointer"
                  aria-label={activeLayer.targetLabel}
                >
                  <rect
                    width="144"
                    height="84"
                    rx="8"
                    fill="#F3F0E7"
                    stroke="#356657"
                    strokeWidth="1.4"
                  />
                  <text x="14" y="24" fill="#356657" fontSize="9.5" className="font-mono">
                    4 · VERIFY IN APP
                  </text>
                  <text x="14" y="46" fill="#172923" fontSize="11.5" fontWeight="600">
                    {activeLayer.targetScreen
                      .split('-')
                      .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
                      .join(' ')}
                  </text>
                  <text x="14" y="65" fill="#356657" fontSize="9.5" className="font-mono">
                    Open source view →
                  </text>
                </g>
              </svg>
            </div>
          </section>

          {/* Main Investigation Layout: 6 Expandable Layers (7 cols) + Active Autopsy Deep-Dive & Qualified Outcome (5 cols) */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <section className="xl:col-span-7 bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] overflow-hidden">
              <div className="px-5 py-4 border-b border-[#D9D5CA] flex items-baseline justify-between gap-2">
                <h2 className="font-serif text-[21px] text-[#172923]">
                  Six-Layer E-CARFA Failure Attribution
                </h2>
                <span className="font-mono text-[11px] text-[#5D6C66]">
                  {isSyntheticCase ? 'Synthetic case DEMO-CASE-01' : 'Derived from local records'}
                </span>
              </div>

              <div className="divide-y divide-[#D9D5CA]">
                {activeCase.layers.map((layer) => {
                  const isActive = layer.id === activeLayer.id;
                  return (
                    <div
                      key={layer.id}
                      className={isActive ? 'bg-[#F3F0E7]/75' : 'bg-[#FAF8F4]'}
                    >
                      <button
                        type="button"
                        onClick={() => setActiveAutopsyLayerId(layer.id)}
                        aria-expanded={isActive}
                        className="w-full px-5 py-4 text-left flex items-start justify-between gap-4 hover:bg-[#F3F0E7]/60 transition-colors"
                      >
                        <div className="flex items-start gap-3 min-w-0">
                          <span className="mt-0.5 text-[#5D6C66] shrink-0">
                            {isActive ? (
                              <ChevronDown className="w-4 h-4 text-[#172923]" />
                            ) : (
                              <ChevronRight className="w-4 h-4" />
                            )}
                          </span>
                          <div className="min-w-0">
                            <div className="text-[14px] font-semibold text-[#172923]">
                              {layer.dimensionTitle}
                            </div>
                            <p className="text-[12.5px] text-[#4E5E57] mt-1 font-editorial">
                              {layer.suspectedFailureSignal}
                            </p>
                          </div>
                        </div>
                        <ECarfaStatusText status={layer.status} />
                      </button>

                      {isActive && (
                        <div className="px-5 pb-5 pt-2 pl-12 space-y-3 text-[12.5px] border-t border-[#D9D5CA]/70">
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
                            <div>
                              <div className="font-mono text-[10.5px] text-[#356657] font-medium">
                                Supporting evidence
                              </div>
                              <p className="text-[#2A3B34] mt-1 font-editorial">
                                {layer.supportingEvidence}
                              </p>
                            </div>
                            <div>
                              <div className="font-mono text-[10.5px] text-[#B4442E] font-medium">
                                Alternative non-drug explanation
                              </div>
                              <p className="text-[#2A3B34] mt-1 font-editorial">
                                {layer.alternativeExplanation}
                              </p>
                            </div>
                            <div>
                              <div className="font-mono text-[10.5px] text-[#9A6F22] font-medium">
                                Missing information
                              </div>
                              <p className="text-[#2A3B34] mt-1 font-editorial">
                                {layer.missingInformation}
                              </p>
                            </div>
                            <div>
                              <div className="font-mono text-[10.5px] text-[#5D6C66] font-medium">
                                Downstream impact
                              </div>
                              <p className="text-[#2A3B34] mt-1 font-editorial">
                                {layer.downstreamImpact}
                              </p>
                            </div>
                          </div>

                          <div className="pt-2.5 border-t border-[#D9D5CA] flex flex-wrap items-center justify-between gap-3">
                            <span className="font-mono text-[11px] text-[#4E5E57]">
                              Source: {layer.evidenceSourceRef}
                            </span>
                            <button
                              type="button"
                              onClick={() => handleJumpToEvidence(layer)}
                              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[7px] bg-[#172923] text-[#FAF8F4] text-[12px] font-medium hover:bg-[#254137] transition-colors"
                            >
                              <span>{layer.targetLabel}</span>
                              <ArrowUpRight className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>

            {/* Right Deep-Dive Column: Active Verification Action & Qualified Outcome */}
            <aside className="xl:col-span-5 space-y-5">
              <div className="rounded-[10px] bg-[#172923] text-[#F3F0E7] border border-[#2A463C] p-5 space-y-3.5">
                <div className="font-mono text-[10.5px] text-[#D5AD67]">
                  ACTIVE LAYER VERIFICATION BRIEF
                </div>
                <h3 className="font-serif text-[22px] text-[#FAF8F4] leading-snug">
                  {activeLayer.dimensionTitle}
                </h3>
                <p className="text-[13px] text-[#C8D6CF] font-editorial leading-relaxed">
                  {activeLayer.alternativeExplanation}
                </p>
                <div className="p-3.5 rounded-[8px] bg-[#1F362E] border border-[#315246] space-y-1.5">
                  <div className="font-mono text-[10.5px] text-[#8CB6A4]">
                    Recommended verification action
                  </div>
                  <p className="text-[12.5px] text-[#FAF8F4] font-editorial">
                    {activeLayer.verificationAction}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleJumpToEvidence(activeLayer)}
                  className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] bg-[#FAF8F4] text-[#172923] text-[13px] font-semibold hover:bg-[#DCE5D9] transition-colors"
                >
                  <span>{activeLayer.targetLabel}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
              </div>

              {/* Qualified Investigation Outcome */}
              <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-3">
                <div className="flex items-baseline justify-between gap-2 border-b border-[#D9D5CA] pb-2.5">
                  <h3 className="font-serif text-[20px] text-[#172923]">
                    Qualified Autopsy Outcome
                  </h3>
                  <span className="font-mono text-[11px] text-[#B4442E]">
                    Non-causal safeguard
                  </span>
                </div>
                <p className="text-[13px] text-[#2A3B34] font-editorial leading-relaxed">
                  {activeCase.qualifiedOutcome}
                </p>
                <div className="pt-2 border-t border-[#D9D5CA] flex justify-between items-center">
                  <button
                    type="button"
                    onClick={() =>
                      navigateTo('evidence-navigator', { returnFrom: 'failure-autopsy' })
                    }
                    className="inline-flex items-center gap-1 font-mono text-[11.5px] text-[#356657] hover:underline"
                  >
                    <span>Explore full graph in Evidence Navigator</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </aside>
          </div>
        </>
      )}
    </div>
  );
};
