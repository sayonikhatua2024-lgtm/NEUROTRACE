import React, { useState } from 'react';
import { ArrowUpRight, ChevronDown, ChevronRight } from 'lucide-react';
import type { ECarfaDimension, ECarfaDimensionId } from '../../types/neurotrace';
import { ECarfaStatusText, getECarfaStatusStyles } from './StatusLabel';
import { useNeurotrace } from '../../context/NeurotraceContext';

interface ECarfaSummaryProps {
  dimensions: ECarfaDimension[];
  filterIds?: ECarfaDimensionId[];
  compact?: boolean;
  title?: string;
  subtitle?: string;
  defaultExpandedId?: ECarfaDimensionId | null;
}

export const ECarfaSummary: React.FC<ECarfaSummaryProps> = ({
  dimensions,
  filterIds,
  compact = false,
  title = 'E-CARFA Evidence Reliability',
  subtitle = 'Six independent evidence dimensions · No collapsed single score',
  defaultExpandedId = null,
}) => {
  const { navigateTo, focusedECarfaDim, setFocusedECarfaDim } = useNeurotrace();
  const [expandedId, setExpandedId] = useState<ECarfaDimensionId | null>(
    defaultExpandedId ?? focusedECarfaDim
  );

  const visibleDims = filterIds
    ? dimensions.filter((d) => filterIds.includes(d.id))
    : dimensions;

  const toggleExpand = (id: ECarfaDimensionId) => {
    const next = expandedId === id ? null : id;
    setExpandedId(next);
    setFocusedECarfaDim(next);
  };

  return (
    <section
      aria-label={title}
      className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-[#D9D5CA] flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h3 className="font-serif text-[19px] text-[#172923] leading-snug">{title}</h3>
          <p className="text-[12px] text-[#4E5E57] mt-0.5 font-editorial">{subtitle}</p>
        </div>
        <span className="font-mono text-[11px] text-[#5D6C66]">
          Proposed framework · Independent states
        </span>
      </div>

      {/* Six-bar visual calibration strip (strictly independent bars, never summed) */}
      <div
        className={`grid border-b border-[#D9D5CA] bg-[#F3F0E7]/65 ${
          compact && visibleDims.length > 3
            ? 'grid-cols-3'
            : visibleDims.length === 2
              ? 'grid-cols-2'
              : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-6'
        }`}
      >
        {visibleDims.map((dim) => {
          const st = getECarfaStatusStyles(dim.status);
          const isSelected = expandedId === dim.id;
          return (
            <button
              key={dim.id}
              type="button"
              onClick={() => toggleExpand(dim.id)}
              aria-expanded={isSelected}
              className={`px-3 py-2.5 text-left transition-colors hover:bg-[#FAF8F4] border-r border-b border-[#D9D5CA]/80 ${
                isSelected ? 'bg-[#FAF8F4]' : ''
              }`}
            >
              <div className="flex items-center justify-between gap-1">
                <span className="font-mono text-[11px] text-[#5D6C66]">{dim.number}</span>
                <span
                  className="w-2 h-2 rounded-[2px] shrink-0"
                  style={{ backgroundColor: st.barColor }}
                  aria-hidden="true"
                />
              </div>
              <div className="text-[11.5px] font-medium text-[#172923] whitespace-nowrap truncate mt-1">
                {dim.shortName}
              </div>
            </button>
          );
        })}
      </div>

      {/* Independent dimension rows */}
      <div className="divide-y divide-[#D9D5CA]">
        {visibleDims.map((dim) => {
          const isOpen = expandedId === dim.id;
          return (
            <div key={dim.id} className="transition-colors">
              <button
                type="button"
                onClick={() => toggleExpand(dim.id)}
                aria-expanded={isOpen}
                className="w-full px-5 py-3.5 text-left flex items-start justify-between gap-4 hover:bg-[#F3F0E7]/50 transition-colors"
              >
                <div className="flex items-start gap-3 min-w-0">
                  <span className="mt-0.5 text-[#5D6C66] shrink-0" aria-hidden="true">
                    {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-0.5">
                      <span className="font-mono text-[11px] text-[#5D6C66]">
                        Dimension {dim.number}
                      </span>
                      <span className="text-[14px] font-semibold text-[#172923]">
                        {dim.name}
                      </span>
                    </div>
                    {!compact && (
                      <p className="text-[13px] text-[#4E5E57] mt-1 leading-relaxed font-editorial">
                        {dim.summary}
                      </p>
                    )}
                  </div>
                </div>
                <div className="shrink-0 pt-0.5">
                  <ECarfaStatusText status={dim.status} />
                </div>
              </button>

              {isOpen && (
                <div className="px-5 pb-5 pt-2 bg-[#F3F0E7]/45 border-t border-[#D9D5CA]/70">
                  {compact && (
                    <p className="text-[13px] text-[#35463F] mb-3 leading-relaxed font-editorial">
                      {dim.summary}
                    </p>
                  )}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-[12px]">
                    <div>
                      <div className="font-mono text-[11px] text-[#356657] font-medium mb-1">
                        Supporting evidence
                      </div>
                      {dim.supportingEvidence.length > 0 ? (
                        <ul className="space-y-1 text-[#2A3B34] list-disc pl-4">
                          {dim.supportingEvidence.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[#66756F] italic">None currently established.</p>
                      )}
                    </div>

                    <div>
                      <div className="font-mono text-[11px] text-[#B4442E] font-medium mb-1">
                        Identified issues
                      </div>
                      {dim.identifiedIssues.length > 0 ? (
                        <ul className="space-y-1 text-[#2A3B34] list-disc pl-4">
                          {dim.identifiedIssues.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[#66756F] italic">No active warnings logged.</p>
                      )}
                    </div>

                    <div>
                      <div className="font-mono text-[11px] text-[#9A6F22] font-medium mb-1">
                        Missing evidence
                      </div>
                      {dim.missingEvidence.length > 0 ? (
                        <ul className="space-y-1 text-[#2A3B34] list-disc pl-4">
                          {dim.missingEvidence.map((item, i) => (
                            <li key={i}>{item}</li>
                          ))}
                        </ul>
                      ) : (
                        <p className="text-[#66756F] italic">None flagged.</p>
                      )}
                    </div>

                    <div>
                      <div className="font-mono text-[11px] text-[#4E5E57] font-medium mb-1">
                        Dependencies & verification
                      </div>
                      <p className="text-[#4E5E57] mb-2">
                        Depends on: {dim.dependencies.join(' · ')}
                      </p>
                      <button
                        type="button"
                        onClick={() => navigateTo(dim.targetScreen)}
                        className="inline-flex items-center gap-1.5 text-[12px] font-medium text-[#356657] hover:text-[#172923] underline underline-offset-4 transition-colors"
                      >
                        <span>{dim.suggestedAction}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
};
