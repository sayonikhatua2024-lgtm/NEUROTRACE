import React, { useMemo } from 'react';
import { Download, Printer, RotateCcw } from 'lucide-react';
import { useNeurotrace } from '../context/NeurotraceContext';
import {
  ALL_REPORT_SECTIONS,
  SYNTHETIC_FAILURE_CASE,
} from '../data/syntheticDemoData';
import { PUBLISHED_DATASET_CONTEXT } from '../data/publishedDataset';
import { countAssignmentsByCondition } from '../logic/plateEngine';
import { ECarfaStatusText } from '../components/shared/StatusLabel';

export const ReportsExportScreen: React.FC = () => {
  const {
    demoMode,
    experimentPlan,
    conditions,
    plateAssignments,
    stagedFiles,
    reconciliation,
    ecarfaDimensions,
    selectedReportSections,
    toggleReportSection,
    resetReportSections,
    lastGeneratedReportMeta,
    setLastGeneratedReportMeta,
    pushToast,
  } = useNeurotrace();

  const plateCounts = useMemo(
    () => countAssignmentsByCondition(plateAssignments, conditions),
    [plateAssignments, conditions]
  );

  const missingDependencies = useMemo(() => {
    const gaps: string[] = [];
    if (stagedFiles.length === 0) {
      gaps.push('No locally imported manifest, microscopy images, or binary masks.');
    }
    if (plateCounts.totalAssigned === 0) {
      gaps.push('0 / 96 plate wells assigned in Assay Sentinel.');
    }
    gaps.push('Empirical pharmacological dose-response observations and control variance absent (IC50 & Z\'-factor gated).');
    if (demoMode) {
      gaps.push('Current workspace uses synthetic demonstration records—report must carry synthetic watermark.');
    }
    return gaps;
  }, [stagedFiles.length, plateCounts.totalAssigned, demoMode]);

  const hasSection = (id: (typeof ALL_REPORT_SECTIONS)[number]['id']) =>
    selectedReportSections.includes(id);

  const handleDownloadMarkdownReport = () => {
    const reportId = `NT-RPT-${Date.now().toString().slice(-6)}`;
    const timestamp = new Date().toISOString();
    const lines: string[] = [
      `# NEUROTRACE — The Evidence Atlas | Auditable Evidence Report`,
      ``,
      `- **Report ID:** ${reportId}`,
      `- **Generated:** ${timestamp}`,
      `- **Workspace Mode:** ${demoMode ? 'SYNTHETIC DEMO DATA — NOT EXPERIMENTAL RESULTS' : 'Local Empty-Data Workspace'}`,
      `- **Experiment ID:** ${experimentPlan.id} (${experimentPlan.name})`,
      `- **Plate Allocation:** ${plateCounts.totalAssigned} / 96 wells assigned across ${conditions.length} conditions`,
      `- **Local Imported Files:** ${stagedFiles.length} (${reconciliation.parsedRowCount} parsed manifest rows)`,
      ``,
      `## E-CARFA Independent Dimension States (No Collapsed Single Score)`,
      ...ecarfaDimensions.map(
        (d) => `- **Dimension ${d.number} — ${d.name}:** ${d.status} — ${d.summary}`
      ),
      ``,
      `## Missing Report Dependencies & Scientific Limitations`,
      ...missingDependencies.map((m) => `- ${m}`),
      ``,
      `## Source Dataset Context`,
      `- ${PUBLISHED_DATASET_CONTEXT.citation} (${PUBLISHED_DATASET_CONTEXT.journal})`,
      `- Zenodo DOI: ${PUBLISHED_DATASET_CONTEXT.doi} (${PUBLISHED_DATASET_CONTEXT.url})`,
    ];

    const blob = new Blob([lines.join('\n')], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${reportId.toLowerCase()}-${demoMode ? 'synthetic-demo' : 'local'}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setLastGeneratedReportMeta({
      id: reportId,
      timestamp: new Date().toLocaleString(),
      format: 'Markdown (.md)',
    });
    pushToast(
      'Demonstration report downloaded',
      `${reportId} exported client-side with explicit provenance headers.`,
      'success'
    );
  };

  const handlePrint = () => {
    const reportId = `NT-PRT-${Date.now().toString().slice(-6)}`;
    setLastGeneratedReportMeta({
      id: reportId,
      timestamp: new Date().toLocaleString(),
      format: 'Browser Print View',
    });
    window.print();
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <section className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#D9D5CA]">
        <div>
          <div className="font-mono text-[11px] text-[#356657] mb-1.5">
            10 · REPORTS & EXPORT · AUDITABLE SCIENTIFIC REPORTING
          </div>
          <h1 className="font-serif text-[34px] sm:text-[40px] leading-tight text-[#172923]">
            Make the evidence understandable. Make the limitations visible.
          </h1>
          <p className="font-editorial text-[14px] text-[#4E5E57] mt-2 max-w-2xl leading-relaxed">
            Configure report sections, verify missing evidence dependencies, and preview or export
            an auditable report with explicit synthetic provenance boundaries.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] border border-[#D9D5CA] bg-[#FAF8F4] text-[12.5px] font-medium text-[#172923] hover:border-[#356657]"
          >
            <Printer className="w-4 h-4" />
            <span>Print report</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdownReport}
            disabled={selectedReportSections.length === 0}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-[8px] bg-[#172923] text-[#FAF8F4] text-[12.5px] font-medium hover:bg-[#243F36] disabled:opacity-40"
          >
            <Download className="w-4 h-4" />
            <span>Download {demoMode ? 'synthetic demo' : 'local'} report (.md)</span>
          </button>
        </div>
      </section>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-7 items-start">
        {/* Left Configuration & Readiness Column (4 cols) */}
        <aside className="no-print xl:col-span-4 space-y-5">
          {/* Readiness & Missing Dependencies */}
          <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-3">
            <div className="flex items-baseline justify-between gap-2 border-b border-[#D9D5CA] pb-2.5">
              <h2 className="font-serif text-[19px] text-[#172923]">Report Readiness</h2>
              <span className="font-mono text-[11px] text-[#B4442E] font-medium">
                Incomplete evidence
              </span>
            </div>
            <p className="text-[12px] text-[#4E5E57] font-editorial">
              This report cannot be marked fully publication-ready while the following upstream
              dependencies remain unresolved:
            </p>
            <ul className="space-y-1.5 text-[12px] text-[#2A3B34] list-disc pl-4 font-editorial">
              {missingDependencies.map((gap, i) => (
                <li key={i}>{gap}</li>
              ))}
            </ul>
            {lastGeneratedReportMeta && (
              <div className="pt-2 border-t border-[#D9D5CA] font-mono text-[11px] text-[#356657]">
                Last export: {lastGeneratedReportMeta.id} ({lastGeneratedReportMeta.format}) ·{' '}
                {lastGeneratedReportMeta.timestamp}
              </div>
            )}
          </div>

          {/* Section Selector */}
          <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#D9D5CA] flex items-center justify-between gap-2">
              <div>
                <h2 className="font-serif text-[19px] text-[#172923]">Report Sections</h2>
                <span className="font-mono text-[11px] text-[#5D6C66]">
                  {selectedReportSections.length} / {ALL_REPORT_SECTIONS.length} selected
                </span>
              </div>
              <button
                type="button"
                onClick={resetReportSections}
                className="inline-flex items-center gap-1 font-mono text-[11px] text-[#356657] hover:underline"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            </div>
            <div className="divide-y divide-[#D9D5CA] max-h-[460px] overflow-y-auto">
              {ALL_REPORT_SECTIONS.map((sec) => {
                const checked = selectedReportSections.includes(sec.id);
                const missingData = sec.requiresDemoOrLocal && !demoMode && stagedFiles.length === 0;
                return (
                  <label
                    key={sec.id}
                    className="px-4 py-2.5 flex items-start gap-3 hover:bg-[#F3F0E7]/60 cursor-pointer"
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleReportSection(sec.id)}
                      className="mt-1 accent-[#356657]"
                    />
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-[12.5px] font-semibold text-[#172923]">
                          {sec.label}
                        </span>
                        {missingData && (
                          <span className="font-mono text-[10px] text-[#9A6F22]">
                            Empty in local mode
                          </span>
                        )}
                      </div>
                      <p className="text-[11px] text-[#5D6C66] font-editorial mt-0.5">
                        {sec.description}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          </div>
        </aside>

        {/* Right Live Archival Ivory Report Paper Preview (8 cols) */}
        <article className="xl:col-span-8 print-report-sheet bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-7 sm:p-10 space-y-7">
          {/* Paper Masthead */}
          <header className="border-b-2 border-[#172923] pb-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
              <span className="text-[#356657] font-semibold">
                NEUROTRACE — THE EVIDENCE ATLAS
              </span>
              <span className={demoMode ? 'text-[#B4442E] font-semibold' : 'text-[#5D6C66]'}>
                {demoMode
                  ? 'SYNTHETIC DEMONSTRATION REPORT — NOT EXPERIMENTAL RESULTS'
                  : 'LOCAL WORKSPACE REPORT — EMPTY DATA AUDIT'}
              </span>
            </div>

            <h2 className="font-serif text-[32px] leading-tight text-[#172923]">
              {experimentPlan.name}
            </h2>

            <div className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-[11px] text-[#4E5E57]">
              <span>Experiment ID: {experimentPlan.id}</span>
              <span>Plan status: {experimentPlan.status}</span>
              <span>
                Report ID: {lastGeneratedReportMeta ? lastGeneratedReportMeta.id : 'Preview (unexported)'}
              </span>
              <span>Plate: {plateCounts.totalAssigned}/96 wells</span>
            </div>
          </header>

          {selectedReportSections.length === 0 ? (
            <p className="text-[14px] text-[#5D6C66] font-editorial py-10 text-center">
              Select at least one report section on the left to populate the preview.
            </p>
          ) : (
            <div className="space-y-6 text-[13px] text-[#2A3B34] font-editorial leading-relaxed">
              {hasSection('executive-overview') && (
                <section className="space-y-2">
                  <h3 className="font-serif text-[20px] text-[#172923]">01. Executive Overview</h3>
                  <p>
                    {demoMode
                      ? 'This synthetic demonstration report documents an evidence-calibrated reliability review of an apparent Day 19 projected-area reduction in cortical organoid screening arm NT-402 (30 µM). Across six independent E-CARFA dimensions, multiple upstream reliability limitations—including unverified Lab B pixel-scale calibration, perimeter well placement, and low biological sample size (n = 2)—preclude attributing the observed change to drug-induced neurotoxicity.'
                      : 'No local experimental microscopy observations or response datasets have been imported. This report records the prospective Assay Sentinel design state and documents all unresolved evidence dependencies.'}
                  </p>
                </section>
              )}

              {hasSection('experiment-metadata') && (
                <section className="space-y-2 pt-4 border-t border-[#D9D5CA]">
                  <h3 className="font-serif text-[20px] text-[#172923]">
                    02. Experiment Metadata & Plate Summary
                  </h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 font-mono text-[11px]">
                    <div className="p-2.5 bg-[#F3F0E7] rounded-[6px]">
                      <div className="text-[#5D6C66]">Model</div>
                      <div className="text-[#172923] font-medium mt-0.5 truncate">
                        {experimentPlan.organoidModel}
                      </div>
                    </div>
                    <div className="p-2.5 bg-[#F3F0E7] rounded-[6px]">
                      <div className="text-[#5D6C66]">Conditions</div>
                      <div className="text-[#172923] font-medium mt-0.5">{conditions.length}</div>
                    </div>
                    <div className="p-2.5 bg-[#F3F0E7] rounded-[6px]">
                      <div className="text-[#5D6C66]">Assigned wells</div>
                      <div className="text-[#172923] font-medium mt-0.5">
                        {plateCounts.totalAssigned} / 96
                      </div>
                    </div>
                    <div className="p-2.5 bg-[#F3F0E7] rounded-[6px]">
                      <div className="text-[#5D6C66]">Replicate plan</div>
                      <div className="text-[#172923] font-medium mt-0.5">
                        {experimentPlan.biologicalReplicates} bio × {experimentPlan.technicalReplicatesPerBio} tech
                      </div>
                    </div>
                  </div>
                </section>
              )}

              {hasSection('data-provenance') && (
                <section className="space-y-2 pt-4 border-t border-[#D9D5CA]">
                  <h3 className="font-serif text-[20px] text-[#172923]">03. Data Provenance</h3>
                  <p>
                    NEUROTRACE enforces strict separation between (A) published reference dataset
                    context (Schröter et al., 2024; 1,400+ images, 64 lineages), (B) locally
                    imported user files ({stagedFiles.length} staged, {reconciliation.parsedRowCount}{' '}
                    manifest rows parsed), and (C) synthetic demonstration records (
                    {demoMode ? 'currently active and watermarked' : 'currently disabled'}).
                  </p>
                </section>
              )}

              {hasSection('ecarfa-findings') && (
                <section className="space-y-3 pt-4 border-t border-[#D9D5CA]">
                  <h3 className="font-serif text-[20px] text-[#172923]">
                    E-CARFA Six-Dimension Findings
                  </h3>
                  <div className="border border-[#D9D5CA] rounded-[8px] overflow-x-auto">
                    <table className="w-full text-left text-[12px]">
                      <thead className="bg-[#F3F0E7] font-mono text-[11px] text-[#4E5E57] border-b border-[#D9D5CA]">
                        <tr>
                          <th className="px-3 py-2 font-medium">Dimension</th>
                          <th className="px-3 py-2 font-medium">Status</th>
                          <th className="px-3 py-2 font-medium">Assessment summary</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-[#D9D5CA]">
                        {ecarfaDimensions.map((dim) => (
                          <tr key={dim.id}>
                            <td className="px-3 py-2 font-mono text-[#172923] whitespace-nowrap">
                              {dim.number} · {dim.shortName}
                            </td>
                            <td className="px-3 py-2">
                              <ECarfaStatusText status={dim.status} />
                            </td>
                            <td className="px-3 py-2 text-[#35463F]">{dim.summary}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              )}

              {(hasSection('morphology-analysis') || hasSection('pharmacological-response')) && (
                <section className="space-y-2 pt-4 border-t border-[#D9D5CA]">
                  <h3 className="font-serif text-[20px] text-[#172923]">
                    Morphology & Pharmacological Gating Summary
                  </h3>
                  {demoMode ? (
                    <p>
                      Synthetic lineages demonstrate distinct source-reported versus mask-derived
                      areas across Days 2–30 with preserved unacquired gaps. Empirical 4PL IC50/EC50
                      and Z&apos;-factor statistics remain locked pending verified biological
                      replicate distributions and matched control variance.
                    </p>
                  ) : (
                    <p className="text-[#5D6C66]">
                      No local morphological or response series computed. All potency and assay
                      separation calculations remain gated.
                    </p>
                  )}
                </section>
              )}

              {hasSection('failure-autopsy') && (
                <section className="space-y-2 pt-4 border-t border-[#D9D5CA]">
                  <h3 className="font-serif text-[20px] text-[#172923]">
                    Failure Autopsy Attribution
                  </h3>
                  <p>
                    {demoMode
                      ? `${SYNTHETIC_FAILURE_CASE.caseId}: ${SYNTHETIC_FAILURE_CASE.qualifiedOutcome}`
                      : 'No Failure Autopsy case active in local empty-data mode.'}
                  </p>
                </section>
              )}

              {(hasSection('evidence-limitations') || hasSection('methodology')) && (
                <section className="space-y-2 pt-4 border-t border-[#D9D5CA]">
                  <h3 className="font-serif text-[20px] text-[#172923]">
                    Explicit Interpretation Boundaries & Methodology
                  </h3>
                  <ul className="list-disc pl-5 space-y-1 text-[#35463F]">
                    <li>
                      Outer organoid boundary denotes a 2D silhouette contour, not confirmation of a
                      viable cellular rim.
                    </li>
                    <li>
                      Dark-core candidate denotes an optically darker internal region, not confirmed
                      necrosis.
                    </li>
                    <li>
                      Technical replicates are nested within independent biological organoids and
                      are never pooled as independent statistical samples.
                    </li>
                    <li>
                      Display brightness/contrast enhancements remain strictly separated from
                      original files and calibrated measurements.
                    </li>
                  </ul>
                </section>
              )}

              {hasSection('references') && (
                <section className="space-y-1.5 pt-4 border-t border-[#D9D5CA] font-mono text-[11px] text-[#4E5E57]">
                  <h3 className="font-serif text-[18px] text-[#172923] font-sans">References</h3>
                  <p>{PUBLISHED_DATASET_CONTEXT.citation}</p>
                  <p>
                    {PUBLISHED_DATASET_CONTEXT.journal} · Zenodo DOI: {PUBLISHED_DATASET_CONTEXT.doi}{' '}
                    · {PUBLISHED_DATASET_CONTEXT.url}
                  </p>
                </section>
              )}
            </div>
          )}
        </article>
      </div>
    </div>
  );
};
