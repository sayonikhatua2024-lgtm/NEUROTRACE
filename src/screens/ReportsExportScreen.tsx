import React, { useMemo } from 'react';
import { Download, Printer, RotateCcw } from 'lucide-react';
import { useNeurotrace } from '../context/NeurotraceContext';
import { ALL_REPORT_SECTIONS } from '../data/syntheticDemoData';
import { countAssignmentsByCondition } from '../logic/plateEngine';
import {
  buildAuditableReportModel,
  renderReportToMarkdown,
} from '../logic/reportBuilder';

export const ReportsExportScreen: React.FC = () => {
  const {
    demoMode,
    experimentPlan,
    conditions,
    plateAssignments,
    randomisationApplied,
    randomisationInvalidatedReason,
    concentrationConfig,
    stagedFiles,
    reconciliation,
    lineages,
    localFailureAudit,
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

  // Single shared report model driving preview, print, and .md export identically
  const reportModel = useMemo(
    () =>
      buildAuditableReportModel({
        demoMode,
        experimentPlan,
        conditions,
        plateAssignments,
        randomisationApplied,
        randomisationInvalidatedReason,
        concentrationConfig,
        stagedFiles,
        reconciliation,
        activeLineages: lineages,
        ecarfaDimensions,
        selectedSections: selectedReportSections,
        localFailureAudit,
      }),
    [
      demoMode,
      experimentPlan,
      conditions,
      plateAssignments,
      randomisationApplied,
      randomisationInvalidatedReason,
      concentrationConfig,
      stagedFiles,
      reconciliation,
      lineages,
      ecarfaDimensions,
      selectedReportSections,
      localFailureAudit,
    ]
  );

  const handleDownloadMarkdownReport = () => {
    const reportId = `${demoMode ? 'NT-DEMO' : 'NT-LOCAL'}-${Date.now().toString().slice(-6)}`;
    const modelForExport = {
      ...reportModel,
      reportId,
    };
    const markdown = renderReportToMarkdown(modelForExport);

    const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${reportId.toLowerCase()}.md`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);

    setLastGeneratedReportMeta({
      id: reportId,
      timestamp: new Date().toLocaleString(),
      format: `Markdown (.md · ${reportModel.sections.length} sections)`,
    });
    pushToast(
      `${demoMode ? 'Synthetic demo' : 'Local research'} report downloaded`,
      `${reportId} exported with ${reportModel.sections.length} selected section(s) from the shared report model.`,
      'success'
    );
  };

  const handlePrint = () => {
    const reportId = `NT-PRT-${Date.now().toString().slice(-6)}`;
    setLastGeneratedReportMeta({
      id: reportId,
      timestamp: new Date().toLocaleString(),
      format: `Browser Print View (${reportModel.sections.length} sections)`,
    });
    window.print();
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <section className="no-print flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#D9D5CA]">
        <div>
          <div className="font-mono text-[11px] text-[#356657] mb-1.5">
            10 · REPORTS &amp; EXPORT · AUDITABLE SCIENTIFIC REPORTING
          </div>
          <h1 className="font-serif text-[34px] sm:text-[40px] leading-tight text-[#172923]">
            Make the evidence understandable. Make the limitations visible.
          </h1>
          <p className="font-editorial text-[14px] text-[#4E5E57] mt-2 max-w-2xl leading-relaxed">
            Live preview, print layout, and Markdown export are generated from one shared auditable
            report model—preserving selected sections, measurement units, provenance, and mandatory
            watermarks.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={handlePrint}
            disabled={reportModel.sections.length === 0}
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] border border-[#D9D5CA] bg-[#FAF8F4] text-[12.5px] font-medium text-[#172923] hover:border-[#356657] disabled:opacity-40"
          >
            <Printer className="w-4 h-4" />
            <span>Print report</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadMarkdownReport}
            disabled={reportModel.sections.length === 0}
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
              This report cannot be marked publication-ready while these upstream dependencies
              remain unresolved:
            </p>
            <ul className="space-y-1.5 text-[12px] text-[#2A3B34] list-disc pl-4 font-editorial">
              {reportModel.readinessGaps.map((gap, i) => (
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
                  {selectedReportSections.length} / {ALL_REPORT_SECTIONS.length} selected (synced to
                  preview, print &amp; .md)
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
                const missingData =
                  sec.requiresDemoOrLocal &&
                  !demoMode &&
                  stagedFiles.length === 0 &&
                  lineages.length === 0;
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
        <article
          data-testid="report-preview-sheet"
          className="xl:col-span-8 print-report-sheet bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-7 sm:p-10 space-y-7"
        >
          {/* Paper Masthead */}
          <header className="border-b-2 border-[#172923] pb-5 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2 font-mono text-[11px]">
              <span className="text-[#356657] font-semibold">
                NEUROTRACE — THE EVIDENCE ATLAS
              </span>
              <span className={demoMode ? 'text-[#B4442E] font-semibold' : 'text-[#2B5A4C] font-semibold'}>
                {reportModel.watermark}
              </span>
            </div>

            <h2 className="font-serif text-[32px] leading-tight text-[#172923]">
              {experimentPlan.name || 'Untitled Local Organoid Assay'}
            </h2>

            <div className="flex flex-wrap gap-x-5 gap-y-1 font-mono text-[11px] text-[#4E5E57]">
              <span>Experiment ID: {experimentPlan.id}</span>
              <span>Plan status: {experimentPlan.status}</span>
              <span>
                Report ID:{' '}
                {lastGeneratedReportMeta ? lastGeneratedReportMeta.id : reportModel.reportId}
              </span>
              <span>Plate: {plateCounts.totalAssigned}/96 wells</span>
              <span>Sections: {reportModel.sections.length}</span>
            </div>
          </header>

          {reportModel.sections.length === 0 ? (
            <p className="text-[14px] text-[#5D6C66] font-editorial py-10 text-center">
              Select at least one report section on the left to populate the preview and enable
              Markdown or Print export.
            </p>
          ) : (
            <div className="space-y-6 text-[13px] text-[#2A3B34] font-editorial leading-relaxed">
              {reportModel.sections.map((section, idx) => (
                <section
                  key={section.id}
                  data-report-section={section.id}
                  className={idx === 0 ? 'space-y-2.5' : 'space-y-2.5 pt-5 border-t border-[#D9D5CA]'}
                >
                  <h3 className="font-serif text-[20px] text-[#172923]">
                    {section.orderNumber}. {section.title}
                  </h3>
                  <p>{section.lead}</p>

                  {section.callout && (
                    <div
                      className={`p-3 rounded-[7px] text-[12px] font-mono ${
                        section.callout.tone === 'caution'
                          ? 'bg-[#D5AD67]/16 border border-[#D5AD67]/50 text-[#7D5714]'
                          : 'bg-[#F3F0E7] border border-[#D9D5CA] text-[#35463F]'
                      }`}
                    >
                      {section.callout.text}
                    </div>
                  )}

                  {section.bullets.length > 0 && (
                    <ul className="list-disc pl-5 space-y-1 text-[#35463F]">
                      {section.bullets.map((b, bIdx) => (
                        <li key={bIdx}>{b}</li>
                      ))}
                    </ul>
                  )}

                  {section.table && section.table.rows.length > 0 && (
                    <div className="border border-[#D9D5CA] rounded-[8px] overflow-x-auto pt-0.5">
                      <table className="w-full text-left text-[11.5px]">
                        <thead className="bg-[#F3F0E7] font-mono text-[10.5px] text-[#4E5E57] border-b border-[#D9D5CA]">
                          <tr>
                            {section.table.headers.map((h) => (
                              <th key={h} className="px-3 py-2 font-medium whitespace-nowrap">
                                {h}
                              </th>
                            ))}
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#D9D5CA]">
                          {section.table.rows.map((row, rIdx) => (
                            <tr key={rIdx}>
                              {row.map((cell, cIdx) => (
                                <td
                                  key={cIdx}
                                  className={`px-3 py-2 ${
                                    cIdx === 0
                                      ? 'font-mono text-[#172923] whitespace-nowrap'
                                      : 'text-[#35463F]'
                                  }`}
                                >
                                  {cell}
                                </td>
                              ))}
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </section>
              ))}
            </div>
          )}
        </article>
      </div>
    </div>
  );
};
