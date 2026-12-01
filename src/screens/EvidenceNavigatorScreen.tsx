import React, { useMemo, useState } from 'react';
import { ArrowUpRight, RotateCcw, Search } from 'lucide-react';
import { useNeurotrace } from '../context/NeurotraceContext';
import {
  SYNTHETIC_EVIDENCE_EDGES,
  SYNTHETIC_EVIDENCE_NODES,
} from '../data/syntheticDemoData';
import {
  filterEvidenceNodes,
  getDownstreamNodeIds,
  getUpstreamNodeIds,
} from '../logic/evidenceGraph';
import { ECarfaStatusText } from '../components/shared/StatusLabel';
import type { EvidenceCategory } from '../types/neurotrace';

const ALL_CATEGORIES: EvidenceCategory[] = [
  'Design',
  'Treatment',
  'Acquisition',
  'Identity',
  'Segmentation',
  'Measurement',
  'Statistics',
  'Conclusion',
];

const CATEGORY_COLORS: Record<EvidenceCategory, { stroke: string; fill: string }> = {
  Design: { stroke: '#356657', fill: '#EDF2EC' },
  Treatment: { stroke: '#5B8070', fill: '#F1F5F0' },
  Acquisition: { stroke: '#2B4C6F', fill: '#EEF2F6' },
  Identity: { stroke: '#4A6B6E', fill: '#EDF3F4' },
  Segmentation: { stroke: '#9A6F22', fill: '#FAF4E8' },
  Measurement: { stroke: '#8A6118', fill: '#F8F2E4' },
  Statistics: { stroke: '#B4442E', fill: '#FBF0ED' },
  Conclusion: { stroke: '#172923', fill: '#E8ECEA' },
};

export const EvidenceNavigatorScreen: React.FC = () => {
  const {
    demoMode,
    setDemoMode,
    selectedEvidenceNodeId,
    setSelectedEvidenceNodeId,
    localEvidenceGraph,
    navigateTo,
  } = useNeurotrace();

  const [searchQuery, setSearchQuery] = useState<string>('');
  const [hiddenCategories, setHiddenCategories] = useState<Set<EvidenceCategory>>(new Set());
  const [hoveredNodeId, setHoveredNodeId] = useState<string | null>(null);
  const [traceMode, setTraceMode] = useState<'both' | 'upstream' | 'downstream'>('both');

  const sourceNodes = demoMode ? SYNTHETIC_EVIDENCE_NODES : localEvidenceGraph.nodes;
  const sourceEdges = demoMode ? SYNTHETIC_EVIDENCE_EDGES : localEvidenceGraph.edges;

  const visibleNodes = useMemo(
    () => filterEvidenceNodes(sourceNodes, { searchQuery, hiddenCategories }),
    [sourceNodes, searchQuery, hiddenCategories]
  );

  const visibleNodeIdSet = useMemo(() => new Set(visibleNodes.map((n) => n.id)), [visibleNodes]);

  const activeNode = useMemo(() => {
    if (sourceNodes.length === 0) return null;
    return (
      sourceNodes.find((n) => n.id === selectedEvidenceNodeId) ??
      visibleNodes[0] ??
      sourceNodes[0]
    );
  }, [sourceNodes, selectedEvidenceNodeId, visibleNodes]);

  const focusId = hoveredNodeId ?? activeNode?.id ?? null;

  const upstreamIds = useMemo(
    () => (focusId ? getUpstreamNodeIds(focusId, sourceEdges) : new Set<string>()),
    [focusId, sourceEdges]
  );
  const downstreamIds = useMemo(
    () => (focusId ? getDownstreamNodeIds(focusId, sourceEdges) : new Set<string>()),
    [focusId, sourceEdges]
  );

  const isHighlightedNode = (id: string) => {
    if (!focusId) return true;
    if (id === focusId) return true;
    if (traceMode === 'upstream') return upstreamIds.has(id);
    if (traceMode === 'downstream') return downstreamIds.has(id);
    return upstreamIds.has(id) || downstreamIds.has(id);
  };

  const toggleCategory = (cat: EvidenceCategory) => {
    setHiddenCategories((prev) => {
      const next = new Set(prev);
      if (next.has(cat)) next.delete(cat);
      else next.add(cat);
      return next;
    });
  };

  const handleReset = () => {
    setSearchQuery('');
    setHiddenCategories(new Set());
    setTraceMode('both');
    setSelectedEvidenceNodeId(sourceNodes[0]?.id ?? null);
  };

  return (
    <div className="space-y-7">
      {/* Header */}
      <section className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 pb-5 border-b border-[#D9D5CA]">
        <div>
          <div className="font-mono text-[11px] text-[#356657] mb-1.5">
            09 · EVIDENCE NAVIGATOR · PROVENANCE &amp; DEPENDENCY GRAPH
          </div>
          <h1 className="font-serif text-[34px] sm:text-[40px] leading-tight text-[#172923]">
            Follow every result back to its evidence.
          </h1>
          <p className="font-editorial text-[14px] text-[#4E5E57] mt-2 max-w-2xl leading-relaxed">
            Trace upstream experimental design, microscopy acquisitions, lineage identity, and
            downstream reliability gates across a connected, non-causal provenance graph.
          </p>
        </div>

        {sourceNodes.length > 0 && (
          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#5D6C66] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={
                  demoMode ? 'Search ID (e.g. DEMO-IMG-004)' : 'Search local provenance nodes'
                }
                aria-label="Search evidence graph by identifier"
                className="pl-8 pr-3 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#FAF8F4] font-mono text-[12px] text-[#172923] w-[258px]"
              />
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[7px] border border-[#D9D5CA] bg-[#FAF8F4] text-[12px] text-[#172923] hover:border-[#356657]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset graph</span>
            </button>
          </div>
        )}
      </section>

      {sourceNodes.length === 0 ? (
        <section className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-10 text-center space-y-4">
          <div className="max-w-2xl mx-auto py-4">
            <svg viewBox="0 0 600 72" className="w-full h-auto opacity-60" aria-hidden="true">
              {['Design', 'Conditions', 'Acquisitions', 'Measurements', 'Conclusion'].map(
                (lbl, idx) => (
                  <g key={lbl} transform={`translate(${18 + idx * 118}, 16)`}>
                    <rect
                      width="96"
                      height="38"
                      rx="6"
                      fill="#F3F0E7"
                      stroke="#B8B3A6"
                      strokeDasharray="4 3"
                    />
                    <text
                      x="48"
                      y="23"
                      textAnchor="middle"
                      fontSize="10"
                      fill="#5D6C66"
                      className="font-mono"
                    >
                      {lbl}
                    </text>
                  </g>
                )
              )}
            </svg>
          </div>
          <h2 className="font-serif text-[26px] text-[#172923]">
            Empty Provenance Graph — No Fabricated Lineage
          </h2>
          <p className="text-[14px] text-[#4E5E57] max-w-xl mx-auto font-editorial leading-relaxed">
            Evidence Navigator constructs nodes strictly from actual imported observations, staged
            files, or configured local Assay Sentinel metadata. Import a manifest in Trust Gate or
            switch on Synthetic Demo Workspace to explore the synthetic dependency graph.
          </p>
          <div className="flex justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => navigateTo('trust-gate')}
              className="px-4 py-2 rounded-[8px] bg-[#356657] text-[#FAF8F4] text-[13px] font-medium"
            >
              Go to Trust Gate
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
        <div className="space-y-6">
          {/* Layer Filter & Trace Direction Controls */}
          <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-4 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-mono text-[11px] text-[#5D6C66] mr-1">Layers:</span>
              {ALL_CATEGORIES.map((cat) => {
                const isHidden = hiddenCategories.has(cat);
                return (
                  <button
                    key={cat}
                    type="button"
                    onClick={() => toggleCategory(cat)}
                    className={`px-2.5 py-1 rounded-[6px] border text-[11px] font-mono transition-colors ${
                      isHidden
                        ? 'bg-[#F3F0E7] border-[#D9D5CA] text-[#8B867A] line-through'
                        : 'bg-[#DCE5D9]/65 border-[#356657]/40 text-[#172923]'
                    }`}
                  >
                    {cat}
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1 bg-[#F3F0E7] p-0.5 rounded-[7px] border border-[#D9D5CA]">
              {(
                [
                  ['both', 'Full trace'],
                  ['upstream', 'Upstream only'],
                  ['downstream', 'Downstream only'],
                ] as const
              ).map(([mode, label]) => (
                <button
                  key={mode}
                  type="button"
                  onClick={() => setTraceMode(mode)}
                  className={`px-2.5 py-1 rounded-[5px] text-[11px] font-medium transition-colors ${
                    traceMode === mode
                      ? 'bg-[#FAF8F4] text-[#172923]'
                      : 'text-[#5D6C66] hover:text-[#172923]'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          {/* Interactive SVG Provenance Graph + Node Detail Inspector */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
            <section className="xl:col-span-8 bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2 px-1">
                <span
                  className={`font-mono text-[11px] font-medium ${
                    demoMode ? 'text-[#9A6F22]' : 'text-[#2B5A4C]'
                  }`}
                >
                  {demoMode
                    ? 'ALL GRAPH NODES ARE SYNTHETIC DEMONSTRATION RECORDS'
                    : `LOCAL WORKSPACE PROVENANCE GRAPH (${sourceNodes.length} NODES · NON-CAUSAL)`}
                </span>
                <span className="font-mono text-[11px] text-[#5D6C66]">
                  Click node to inspect · Hover to illuminate chain
                </span>
              </div>

              <div className="border border-[#D9D5CA] rounded-[8px] bg-[#F3F0E7]/55 overflow-hidden">
                <svg
                  viewBox="0 0 1235 315"
                  className="w-full h-auto block"
                  role="img"
                  aria-label="Interactive evidence provenance graph from experimental design to qualified evidence state"
                >
                  <defs>
                    <marker
                      id="arrowNormal"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="5"
                      markerHeight="5"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#9A968A" />
                    </marker>
                    <marker
                      id="arrowActive"
                      viewBox="0 0 10 10"
                      refX="8"
                      refY="5"
                      markerWidth="5.5"
                      markerHeight="5.5"
                      orient="auto-start-reverse"
                    >
                      <path d="M 0 1 L 10 5 L 0 9 z" fill="#356657" />
                    </marker>
                  </defs>

                  {/* Edges */}
                  {sourceEdges.map((edge, idx) => {
                    if (!visibleNodeIdSet.has(edge.from) || !visibleNodeIdSet.has(edge.to)) {
                      return null;
                    }
                    const fromNode = sourceNodes.find((n) => n.id === edge.from);
                    const toNode = sourceNodes.find((n) => n.id === edge.to);
                    if (!fromNode || !toNode) return null;

                    const edgeActive =
                      isHighlightedNode(edge.from) && isHighlightedNode(edge.to);

                    return (
                      <path
                        key={idx}
                        d={`M ${fromNode.x + 68} ${fromNode.y} C ${(fromNode.x + toNode.x) / 2} ${fromNode.y}, ${(fromNode.x + toNode.x) / 2} ${toNode.y}, ${toNode.x - 68} ${toNode.y}`}
                        fill="none"
                        stroke={edgeActive ? '#356657' : '#C8C3B6'}
                        strokeWidth={edgeActive ? 2 : 1.1}
                        strokeOpacity={edgeActive ? 0.92 : 0.4}
                        markerEnd={edgeActive ? 'url(#arrowActive)' : 'url(#arrowNormal)'}
                        className={edgeActive ? 'animate-evidence-flow' : undefined}
                      />
                    );
                  })}

                  {/* Nodes */}
                  {visibleNodes.map((node) => {
                    const style = CATEGORY_COLORS[node.category];
                    const isSelected = activeNode?.id === node.id;
                    const highlighted = isHighlightedNode(node.id);

                    return (
                      <g
                        key={node.id}
                        transform={`translate(${node.x - 68}, ${node.y - 28})`}
                        opacity={highlighted ? 1 : 0.28}
                        className="cursor-pointer transition-opacity"
                        role="button"
                        tabIndex={0}
                        aria-label={`${node.label}, ${node.identifier}, status ${node.status}`}
                        onMouseEnter={() => setHoveredNodeId(node.id)}
                        onMouseLeave={() => setHoveredNodeId(null)}
                        onClick={() => setSelectedEvidenceNodeId(node.id)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            setSelectedEvidenceNodeId(node.id);
                          }
                        }}
                      >
                        <rect
                          width="136"
                          height="56"
                          rx="7"
                          fill={isSelected ? '#172923' : style.fill}
                          stroke={isSelected ? '#D5AD67' : style.stroke}
                          strokeWidth={isSelected ? 2.2 : 1.2}
                        />
                        <text
                          x="10"
                          y="17"
                          fontSize="8.5"
                          fill={isSelected ? '#D5AD67' : style.stroke}
                          className="font-mono"
                        >
                          {node.category.toUpperCase()}
                        </text>
                        <text
                          x="10"
                          y="32"
                          fontSize="10.5"
                          fontWeight="600"
                          fill={isSelected ? '#FAF8F4' : '#172923'}
                        >
                          {node.label.length > 18 ? `${node.label.slice(0, 17)}…` : node.label}
                        </text>
                        <text
                          x="10"
                          y="46"
                          fontSize="8.5"
                          fill={isSelected ? '#B6C6BF' : '#5D6C66'}
                          className="font-mono"
                        >
                          {node.identifier.length > 18
                            ? `${node.identifier.slice(0, 17)}…`
                            : node.identifier}
                        </text>
                      </g>
                    );
                  })}
                </svg>
              </div>
            </section>

            {/* Right Inspector Panel */}
            <aside className="xl:col-span-4">
              {activeNode && (
                <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] p-5 space-y-4">
                  <div className="border-b border-[#D9D5CA] pb-3 space-y-1">
                    <div className="flex items-center justify-between gap-2 font-mono text-[11px]">
                      <span className="text-[#5D6C66]">
                        {activeNode.category} · {activeNode.identifier}
                      </span>
                      <ECarfaStatusText status={activeNode.status} />
                    </div>
                    <h2 className="font-serif text-[23px] text-[#172923] leading-snug">
                      {activeNode.label}
                    </h2>
                    <div
                      className={`font-mono text-[10px] ${
                        activeNode.isSynthetic ? 'text-[#9A6F22]' : 'text-[#2B5A4C]'
                      }`}
                    >
                      {activeNode.isSynthetic
                        ? 'SYNTHETIC DEMONSTRATION NODE'
                        : 'LOCAL IMPORTED / METADATA NODE'}
                    </div>
                  </div>

                  <div className="space-y-3 text-[12.5px]">
                    <div>
                      <div className="font-mono text-[10.5px] text-[#356657]">Summary</div>
                      <p className="text-[#2A3B34] mt-1 font-editorial leading-relaxed">
                        {activeNode.summary}
                      </p>
                    </div>
                    <div>
                      <div className="font-mono text-[10.5px] text-[#5D6C66]">
                        Provenance detail
                      </div>
                      <p className="text-[#2A3B34] mt-1 font-editorial leading-relaxed">
                        {activeNode.provenanceDetail}
                      </p>
                    </div>
                    <div>
                      <div className="font-mono text-[10.5px] text-[#B4442E]">
                        Known limitations
                      </div>
                      <p className="text-[#2A3B34] mt-1 font-editorial leading-relaxed">
                        {activeNode.limitations}
                      </p>
                    </div>

                    <div className="pt-2 border-t border-[#D9D5CA] grid grid-cols-2 gap-3 font-mono text-[11px]">
                      <div className="p-2.5 rounded-[7px] bg-[#F3F0E7] border border-[#D9D5CA]">
                        <div className="text-[#5D6C66]">Upstream nodes</div>
                        <div className="text-[16px] font-semibold text-[#172923] mt-0.5">
                          {getUpstreamNodeIds(activeNode.id, sourceEdges).size}
                        </div>
                      </div>
                      <div className="p-2.5 rounded-[7px] bg-[#F3F0E7] border border-[#D9D5CA]">
                        <div className="text-[#5D6C66]">Downstream nodes</div>
                        <div className="text-[16px] font-semibold text-[#172923] mt-0.5">
                          {getDownstreamNodeIds(activeNode.id, sourceEdges).size}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() =>
                        navigateTo(activeNode.targetScreen, { returnFrom: 'evidence-navigator' })
                      }
                      className="w-full inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-[8px] bg-[#172923] text-[#FAF8F4] text-[12.5px] font-medium hover:bg-[#244036] transition-colors"
                    >
                      <span>Open source screen ({activeNode.targetScreen.replace(/-/g, ' ')})</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              )}
            </aside>
          </div>
        </div>
      )}
    </div>
  );
};
