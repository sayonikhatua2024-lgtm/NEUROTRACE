import React, { useRef, useState } from 'react';
import {
  ArrowUpRight,
  ChevronDown,
  ChevronRight,
  FileUp,
  Trash2,
} from 'lucide-react';
import { useNeurotrace } from '../context/NeurotraceContext';
import { SYNTHETIC_QC_FINDINGS } from '../data/syntheticDemoData';
import { QcSeverityText } from '../components/shared/StatusLabel';

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export const TrustGateScreen: React.FC = () => {
  const {
    demoMode,
    setDemoMode,
    stagedFiles,
    stageLocalFiles,
    removeStagedFile,
    clearStagedFiles,
    reconciliation,
    localLineages,
    openObservationInScreen,
    navigateTo,
  } = useNeurotrace();

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [selectedFileId, setSelectedFileId] = useState<string | null>(null);
  const [expandedQcId, setExpandedQcId] = useState<string | null>('QC-DEMO-01');
  const [severityFilter, setSeverityFilter] = useState<string>('All');

  const selectedFile =
    stagedFiles.find((f) => f.id === selectedFileId) ?? stagedFiles[0] ?? null;

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files.length > 0) {
      await stageLocalFiles(e.target.files);
      e.target.value = '';
    }
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      await stageLocalFiles(e.dataTransfer.files);
    }
  };

  const openLocalScreen = (target: 'dual-zone-vision' | 'organoid-passport' | 'phenotype') => {
    if (demoMode) {
      setDemoMode(false);
    }
    navigateTo(target, { returnFrom: 'trust-gate' });
  };

  const qcItems = demoMode
    ? SYNTHETIC_QC_FINDINGS.filter(
        (item) => severityFilter === 'All' || item.severity === severityFilter
      )
    : [];

  return (
    <div className="space-y-8">
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#D9D5CA]">
        <div>
          <div className="font-mono text-[11px] text-[#356657] mb-1.5">
            03 · TRUST GATE · INGESTION, RECONCILIATION & ACQUISITION QC
          </div>
          <h1 className="font-serif text-[34px] sm:text-[40px] leading-tight text-[#172923]">
            Before analysis, establish trust in the data.
          </h1>
          <p className="font-editorial text-[14px] text-[#4E5E57] mt-2 max-w-2xl leading-relaxed">
            Stage local CSV manifests, brightfield images, and binary masks in browser memory.
            Verify manifest reconciliation and optical provenance before downstream measurement.
          </p>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-[8px] bg-[#356657] text-[#FAF8F4] text-[13px] font-medium hover:bg-[#284E42] transition-colors whitespace-nowrap"
          >
            <FileUp className="w-4 h-4" />
            <span>Select local files</span>
          </button>
          {stagedFiles.length > 0 && (
            <button
              type="button"
              onClick={clearStagedFiles}
              className="px-3.5 py-2 rounded-[8px] border border-[#D9D5CA] bg-[#FAF8F4] text-[12px] font-medium text-[#B4442E] hover:bg-[#D55C43]/10 whitespace-nowrap"
            >
              Clear staged ({stagedFiles.length})
            </button>
          )}
        </div>
      </section>

      {/* Section A: File Ingestion Workspace */}
      <section className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        <div className="xl:col-span-7 bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-serif text-[21px] text-[#172923]">File Ingestion Workspace</h2>
            <span className="font-mono text-[11px] text-[#5D6C66]">
              Local browser memory only · No external upload
            </span>
          </div>

          <input
            ref={fileInputRef}
            type="file"
            multiple
            accept=".csv,.jpg,.jpeg,.png,.tif,.tiff,.npy,.npz,.json,.txt"
            onChange={handleFileChange}
            className="hidden"
            aria-label="Choose local manifest, image, mask, or metadata files"
          />

          <div
            onDragOver={(e) => e.preventDefault()}
            onDrop={handleDrop}
            className="border border-dashed border-[#B8B2A4] rounded-[9px] bg-[#F3F0E7]/65 p-6 text-center space-y-3"
          >
            <div className="text-[14px] font-semibold text-[#172923]">
              Drop research files here or browse local folders
            </div>
            <p className="text-[12px] text-[#4E5E57] font-editorial max-w-lg mx-auto">
              Supported categories: CSV manifests (RFC-4180 parsed locally &amp; hydrated by{' '}
              <span className="font-mono">org_id</span>), JPEG/PNG images (real local preview only —
              not measurement eligible until mask &amp; scale are verified), TIFF images &amp; NumPy
              masks (explicitly unsupported for browser decoding; staged as inventory only).
            </p>
            <div className="flex flex-wrap justify-center gap-x-4 gap-y-1 font-mono text-[11px] text-[#5D6C66]">
              <span>.csv manifest</span>
              <span>·</span>
              <span>.jpg / .png preview only</span>
              <span>·</span>
              <span>.tif / .tiff unsupported</span>
              <span>·</span>
              <span>.npy mask unsupported</span>
            </div>
            <div className="pt-1">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="px-4 py-1.5 rounded-[7px] border border-[#356657] text-[#356657] hover:bg-[#356657] hover:text-[#FAF8F4] text-[12px] font-medium transition-colors"
              >
                Choose files from device
              </button>
            </div>
          </div>

          {/* Staged Files Table */}
          {stagedFiles.length > 0 ? (
            <div className="border border-[#D9D5CA] rounded-[8px] overflow-x-auto">
              <table className="w-full text-left text-[12px]">
                <thead className="bg-[#F3F0E7] font-mono text-[11px] text-[#4E5E57] border-b border-[#D9D5CA]">
                  <tr>
                    <th className="px-3.5 py-2 font-medium">Filename</th>
                    <th className="px-3.5 py-2 font-medium">Category</th>
                    <th className="px-3.5 py-2 font-medium">Size</th>
                    <th className="px-3.5 py-2 font-medium">Browser status</th>
                    <th className="px-3.5 py-2 font-medium text-right">Remove</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#D9D5CA]">
                  {stagedFiles.map((file) => {
                    const isActive = selectedFile?.id === file.id;
                    return (
                      <tr
                        key={file.id}
                        onClick={() => setSelectedFileId(file.id)}
                        className={`cursor-pointer transition-colors ${
                          isActive ? 'bg-[#DCE5D9]/55' : 'hover:bg-[#F3F0E7]/50'
                        }`}
                      >
                        <td className="px-3.5 py-2.5 font-mono text-[#172923] max-w-[200px] truncate">
                          {file.name}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-[11px] text-[#4E5E57]">
                          {file.category}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-[#4E5E57]">
                          {formatBytes(file.sizeBytes)}
                        </td>
                        <td className="px-3.5 py-2.5 font-mono text-[11px]">
                          <span
                            className={
                              file.status === 'Parsed locally' || file.status === 'Preview ready'
                                ? 'text-[#2B5A4C]'
                                : file.status === 'Unsupported in browser' ||
                                    file.status === 'Parse error'
                                  ? 'text-[#B4442E]'
                                  : 'text-[#5D6C66]'
                            }
                          >
                            {file.status}
                          </span>
                        </td>
                        <td className="px-3.5 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              removeStagedFile(file.id);
                            }}
                            aria-label={`Remove ${file.name}`}
                            className="p-1 text-[#B4442E] hover:bg-[#D55C43]/10 rounded-[5px]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-4 rounded-[8px] bg-[#F3F0E7]/65 border border-[#D9D5CA] text-[12px] text-[#4E5E57] font-editorial">
              Local inventory is currently empty (0 manifests, 0 images, 0 masks). Selecting a valid
              Schröter-format CSV manifest hydrates real <span className="font-mono">org_id</span>{' '}
              lineages into Organoid Passport and Phenotype; selecting JPEG/PNG files renders real
              previews in Dual-Zone Vision without claiming measurement eligibility.
            </div>
          )}
        </div>

        {/* Section B & D: Manifest Reconciliation + Provenance Preservation */}
        <div className="xl:col-span-5 space-y-6">
          <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-4">
            <div className="flex items-baseline justify-between gap-2 border-b border-[#D9D5CA] pb-2.5">
              <h2 className="font-serif text-[20px] text-[#172923]">Manifest Reconciliation</h2>
              <span className="font-mono text-[11px] text-[#5D6C66]">
                {reconciliation.hasManifest ? reconciliation.manifestFilename : 'No local CSV'}
              </span>
            </div>

            {reconciliation.fatalHeaderError && (
              <div
                role="alert"
                className="p-3 rounded-[8px] bg-[#D55C43]/12 border border-[#D55C43]/40 text-[12px] text-[#9E3520] space-y-1"
              >
                <div className="font-mono text-[11px] font-semibold">
                  FATAL CSV HEADER VALIDATION ERROR — 0 ROWS IMPORTED
                </div>
                {reconciliation.parseErrors.map((err, idx) => (
                  <p key={idx} className="font-editorial">
                    {err}
                  </p>
                ))}
              </div>
            )}

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {[
                { label: 'Parsed rows', val: reconciliation.parsedRowCount },
                { label: 'Hydrated org_id', val: localLineages.length },
                { label: 'Staged images', val: reconciliation.availableImageCount },
                { label: 'Matched images', val: reconciliation.matchingImageCount },
                { label: 'Missing img refs', val: reconciliation.missingImageRefs.length },
                { label: 'Duplicate img_id', val: reconciliation.duplicateImageIds.length },
              ].map((m) => (
                <div
                  key={m.label}
                  className="p-2.5 rounded-[7px] bg-[#F3F0E7]/75 border border-[#D9D5CA]"
                >
                  <div className="font-mono text-[10px] text-[#5D6C66]">{m.label}</div>
                  <div className="font-mono text-[16px] font-semibold text-[#172923] mt-0.5">
                    {m.val}
                  </div>
                </div>
              ))}
            </div>

            {(localLineages.length > 0 || reconciliation.availableImageCount > 0) && (
              <div className="pt-2 border-t border-[#D9D5CA] space-y-2">
                <div className="font-mono text-[10.5px] text-[#356657] font-semibold">
                  INSPECT HYDRATED LOCAL DATA
                </div>
                {localLineages.length > 0 && (
                  <p className="font-mono text-[11px] text-[#4E5E57]">
                    Hydrated org_id:{' '}
                    {localLineages
                      .slice(0, 6)
                      .map((l) => l.org_id)
                      .join(', ')}
                    {localLineages.length > 6 ? ` +${localLineages.length - 6} more` : ''}
                  </p>
                )}
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => openLocalScreen('dual-zone-vision')}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] border border-[#356657]/40 bg-[#DCE5D9]/60 text-[11px] font-medium text-[#172923] hover:bg-[#DCE5D9]"
                  >
                    <span>Dual-Zone Vision</span>
                    <ArrowUpRight className="w-3 h-3" />
                  </button>
                  {localLineages.length > 0 && (
                    <>
                      <button
                        type="button"
                        onClick={() => openLocalScreen('organoid-passport')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] border border-[#356657]/40 bg-[#DCE5D9]/60 text-[11px] font-medium text-[#172923] hover:bg-[#DCE5D9]"
                      >
                        <span>Organoid Passport ({localLineages.length})</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                      <button
                        type="button"
                        onClick={() => openLocalScreen('phenotype')}
                        className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-[6px] border border-[#356657]/40 bg-[#DCE5D9]/60 text-[11px] font-medium text-[#172923] hover:bg-[#DCE5D9]"
                      >
                        <span>Phenotype</span>
                        <ArrowUpRight className="w-3 h-3" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            )}

            {reconciliation.unsupportedFiles.length > 0 && (
              <p className="text-[12px] text-[#9A6F22] font-editorial">
                Browser decoding note: {reconciliation.unsupportedFiles.length} staged TIFF/NumPy
                file(s) ({reconciliation.unsupportedFiles.slice(0, 3).join(', ')}) are explicitly
                unsupported for native browser decoding and remain staged as inventory only.
              </p>
            )}
          </div>

          {/* Provenance Preservation Panel */}
          <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-3">
            <div className="border-b border-[#D9D5CA] pb-2.5">
              <h2 className="font-serif text-[20px] text-[#172923]">Provenance Preservation</h2>
              <p className="text-[11px] text-[#5D6C66] font-editorial">
                Original files remain separate from display previews; previewing never grants
                calibrated measurement eligibility.
              </p>
            </div>

            {selectedFile ? (
              <div className="space-y-3">
                {selectedFile.previewUrl && (
                  <div className="rounded-[8px] overflow-hidden border border-[#D9D5CA] bg-[#172923]">
                    <img
                      src={selectedFile.previewUrl}
                      alt={`Local preview of ${selectedFile.name}`}
                      referrerPolicy="no-referrer"
                      className="w-full h-40 object-contain"
                    />
                  </div>
                )}
                <dl className="space-y-1.5 text-[12px]">
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#5D6C66]">Original filename</dt>
                    <dd className="font-mono text-[#172923] truncate max-w-[220px]">
                      {selectedFile.name}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#5D6C66]">Source</dt>
                    <dd className="font-mono text-[#172923]">Local user selection</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#5D6C66]">Staged time</dt>
                    <dd className="font-mono text-[#172923]">{selectedFile.importedAt}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#5D6C66]">Processing status</dt>
                    <dd className="font-mono text-[#356657]">{selectedFile.status}</dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#5D6C66]">Enhancement history</dt>
                    <dd className="text-[#172923] text-right">
                      {selectedFile.enhancementHistory.join('; ')}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-2">
                    <dt className="text-[#5D6C66]">Measurement eligibility</dt>
                    <dd
                      className={`font-mono text-right ${
                        selectedFile.measurementEligible ? 'text-[#2B5A4C]' : 'text-[#B4442E]'
                      }`}
                    >
                      {selectedFile.measurementEligible
                        ? 'Eligible (verified mask & scale)'
                        : selectedFile.status === 'Preview ready'
                          ? 'Not eligible (preview only)'
                          : 'Not eligible'}
                    </dd>
                  </div>
                </dl>
                {selectedFile.measurementIneligibilityReasons.length > 0 && (
                  <ul className="text-[11px] text-[#8A6118] bg-[#D5AD67]/14 border border-[#D5AD67]/40 rounded-[7px] p-2.5 space-y-1 list-disc pl-5 font-editorial">
                    {selectedFile.measurementIneligibilityReasons.map((reason, idx) => (
                      <li key={idx}>{reason}</li>
                    ))}
                  </ul>
                )}
                {selectedFile.parseMessage && (
                  <p className="text-[12px] text-[#4E5E57] font-editorial pt-1 border-t border-[#D9D5CA]">
                    {selectedFile.parseMessage}
                  </p>
                )}
              </div>
            ) : (
              <p className="text-[12px] text-[#5D6C66] font-editorial">
                Stage a local file above to inspect its preserved provenance record, preview, and
                measurement eligibility.
              </p>
            )}
          </div>
        </div>
      </section>

      {/* Section C: Acquisition QC Findings */}
      <section className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] overflow-hidden">
        <div className="px-5 py-4 border-b border-[#D9D5CA] flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif text-[21px] text-[#172923]">Acquisition Quality Control</h2>
            <p className="text-[12px] text-[#4E5E57] font-editorial mt-0.5">
              {demoMode
                ? 'Showing synthetic demonstration QC findings (clearly separated from local file metrics, which are not computed in-browser).'
                : 'Optical QC metrics (blur, illumination, saturation, pixel-scale) remain Not assessed until real image QC runs.'}
            </p>
          </div>
          {demoMode && (
            <div className="flex items-center gap-1 bg-[#F3F0E7] p-0.5 rounded-[7px] border border-[#D9D5CA]">
              {['All', 'Critical', 'Caution', 'Information'].map((sev) => (
                <button
                  key={sev}
                  type="button"
                  onClick={() => setSeverityFilter(sev)}
                  className={`px-2.5 py-1 rounded-[5px] text-[11px] font-medium transition-colors ${
                    severityFilter === sev
                      ? 'bg-[#FAF8F4] text-[#172923]'
                      : 'text-[#5D6C66] hover:text-[#172923]'
                  }`}
                >
                  {sev}
                </button>
              ))}
            </div>
          )}
        </div>

        {demoMode ? (
          <div className="divide-y divide-[#D9D5CA]">
            {qcItems.map((item) => {
              const isOpen = expandedQcId === item.id;
              return (
                <div key={item.id}>
                  <button
                    type="button"
                    onClick={() => setExpandedQcId(isOpen ? null : item.id)}
                    aria-expanded={isOpen}
                    className="w-full px-5 py-3.5 text-left flex items-start justify-between gap-4 hover:bg-[#F3F0E7]/50 transition-colors"
                  >
                    <div className="flex items-start gap-3 min-w-0">
                      <span className="mt-0.5 text-[#5D6C66]">
                        {isOpen ? (
                          <ChevronDown className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </span>
                      <div>
                        <div className="flex flex-wrap items-center gap-x-2 text-[11px] font-mono text-[#5D6C66]">
                          <span>{item.domain}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.evidenceBasis}</span>
                          {item.observationRef && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="text-[#172923]">{item.observationRef}</span>
                            </>
                          )}
                        </div>
                        <div className="text-[14px] font-semibold text-[#172923] mt-0.5">
                          {item.title}
                        </div>
                      </div>
                    </div>
                    <QcSeverityText severity={item.severity} />
                  </button>

                  {isOpen && (
                    <div className="px-5 pb-4 pt-2 bg-[#F3F0E7]/45 border-t border-[#D9D5CA]/70 pl-12 space-y-2.5 text-[13px]">
                      <p className="text-[#2A3B34] font-editorial leading-relaxed">{item.detail}</p>
                      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
                        <span className="text-[12px] font-mono text-[#4E5E57]">
                          Next check: {item.recommendedCheck}
                        </span>
                        {item.observationRef && item.observationRef.startsWith('DEMO-IMG') && (
                          <button
                            type="button"
                            onClick={() =>
                              openObservationInScreen(
                                item.observationRef!,
                                'dual-zone-vision',
                                'trust-gate'
                              )
                            }
                            className="inline-flex items-center gap-1 font-mono text-[12px] text-[#356657] hover:underline"
                          >
                            <span>Inspect {item.observationRef} in Dual-Zone Vision</span>
                            <ArrowUpRight className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          <div className="p-6 grid grid-cols-1 md:grid-cols-3 gap-4">
            {[
              'Image resolution & format',
              'Focus, blur & exposure',
              'Illumination uniformity',
              'Contrast & artefact warnings',
              'Pixel-scale (µm/px) availability',
              'Laboratory source metadata',
            ].map((domain) => (
              <div
                key={domain}
                className="p-4 rounded-[8px] bg-[#F3F0E7]/65 border border-[#D9D5CA] space-y-1.5"
              >
                <div className="text-[13px] font-semibold text-[#172923]">{domain}</div>
                <QcSeverityText severity="Not assessed" />
                <p className="text-[12px] text-[#5D6C66] font-editorial">
                  Awaiting processed local microscopy inputs. Frontend prototype never fabricates
                  optical QC metrics.
                </p>
              </div>
            ))}
            <div className="md:col-span-3 flex justify-end pt-1">
              <button
                type="button"
                onClick={() => navigateTo('dual-zone-vision')}
                className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#356657] hover:underline"
              >
                <span>Open Dual-Zone Vision inspection workspace</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        )}
      </section>
    </div>
  );
};
