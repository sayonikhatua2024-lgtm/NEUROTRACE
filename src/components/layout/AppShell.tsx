import React, { useState } from 'react';
import {
  ArrowLeft,
  Bell,
  BookOpen,
  Menu,
  X,
} from 'lucide-react';
import type { ScreenId } from '../../types/neurotrace';
import { useNeurotrace } from '../../context/NeurotraceContext';
import { DEMO_WORKSPACES } from '../../data/syntheticDemoData';
import { SCIENTIFIC_GLOSSARY } from '../../data/publishedDataset';

export interface NavItem {
  id: ScreenId;
  number: string;
  label: string;
  shortDesc: string;
}

export const NAV_ITEMS: NavItem[] = [
  { id: 'command-centre', number: '01', label: 'Research Command Centre', shortDesc: 'Workspace overview' },
  { id: 'assay-sentinel', number: '02', label: 'Assay Sentinel', shortDesc: 'Prospective design' },
  { id: 'trust-gate', number: '03', label: 'Trust Gate', shortDesc: 'Ingestion & QC' },
  { id: 'dual-zone-vision', number: '04', label: 'Dual-Zone Vision', shortDesc: 'Microscopy inspection' },
  { id: 'organoid-passport', number: '05', label: 'Organoid Passport', shortDesc: 'Lineage history' },
  { id: 'phenotype', number: '06', label: 'Phenotype', shortDesc: 'Morphology metrics' },
  { id: 'response-attribution', number: '07', label: 'Response Attribution', shortDesc: 'Sufficiency gating' },
  { id: 'failure-autopsy', number: '08', label: 'Failure Autopsy', shortDesc: 'Failure investigation' },
  { id: 'evidence-navigator', number: '09', label: 'Evidence Navigator', shortDesc: 'Provenance graph' },
  { id: 'reports-export', number: '10', label: 'Reports & Export', shortDesc: 'Auditable reporting' },
];

const NeurotraceMark: React.FC = () => (
  <svg
    width="28"
    height="28"
    viewBox="0 0 32 32"
    fill="none"
    aria-hidden="true"
    className="shrink-0"
  >
    <path
      d="M16 3C22.4 3.4 28.2 7.8 28.6 15.1C29 22.1 23.6 28.4 16.4 28.8C9.2 29.2 3.6 23.8 3.4 16.4C3.2 8.9 9.6 2.6 16 3Z"
      stroke="#DCE5D9"
      strokeWidth="1.4"
    />
    <path
      d="M15.8 8.2C19.8 8.4 23.2 11.4 23.3 15.6C23.4 19.7 20.1 23.3 15.9 23.4C11.7 23.5 8.5 20.2 8.6 16C8.7 11.8 11.8 8 15.8 8.2Z"
      stroke="#8CB6A4"
      strokeWidth="1.2"
      strokeDasharray="3 2"
    />
    <circle cx="15.9" cy="15.8" r="3.4" fill="#D5AD67" fillOpacity="0.88" />
  </svg>
);

export const AppShell: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const {
    activeScreen,
    navigateTo,
    returnScreen,
    clearReturnScreen,
    demoMode,
    setDemoMode,
    workspaceId,
    setWorkspaceId,
    experimentPlan,
    localLineages,
    stagedFiles,
    ecarfaDimensions,
    glossaryOpen,
    setGlossaryOpen,
    notificationsOpen,
    setNotificationsOpen,
    toasts,
    dismissToast,
  } = useNeurotrace();

  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const currentNav = NAV_ITEMS.find((n) => n.id === activeScreen) ?? NAV_ITEMS[0];
  const returnNav = returnScreen ? NAV_ITEMS.find((n) => n.id === returnScreen) : null;
  const cautionCount = ecarfaDimensions.filter(
    (d) => d.status === 'Caution' || d.status === 'Insufficient evidence'
  ).length;

  const handleSelectNav = (id: ScreenId) => {
    navigateTo(id);
    setMobileNavOpen(false);
  };

  return (
    <div className="min-h-screen bg-[#F3F0E7] text-[#172923] flex">
      {/* Fixed Left Sidebar (248px on desktop) */}
      <aside
        aria-label="NEUROTRACE Primary Navigation"
        className="hidden lg:flex lg:flex-col lg:w-[248px] lg:fixed lg:inset-y-0 lg:left-0 bg-[#172923] text-[#F3F0E7] border-r border-[#243D35] z-30 select-none"
      >
        <div className="px-5 pt-6 pb-5 border-b border-[#263F37]">
          <button
            type="button"
            onClick={() => handleSelectNav('command-centre')}
            className="flex items-center gap-3 text-left w-full group"
          >
            <NeurotraceMark />
            <div className="min-w-0">
              <div className="font-serif text-[20px] leading-none tracking-wide text-[#FAF8F4]">
                NEUROTRACE
              </div>
              <div className="font-mono text-[10px] tracking-[0.14em] text-[#A2B6AD] mt-1.5 uppercase">
                THE EVIDENCE ATLAS
              </div>
            </div>
          </button>
        </div>

        <nav className="flex-1 overflow-y-auto py-3 px-2.5" aria-label="Application screens">
          <ul className="space-y-0.5">
            {NAV_ITEMS.map((item) => {
              const isActive = item.id === activeScreen;
              return (
                <li key={item.id}>
                  <button
                    type="button"
                    onClick={() => handleSelectNav(item.id)}
                    aria-current={isActive ? 'page' : undefined}
                    className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[8px] text-left transition-colors duration-150 ${
                      isActive
                        ? 'bg-[#254238] text-[#FAF8F4]'
                        : 'text-[#C2D1CA] hover:bg-[#1E352D] hover:text-[#FAF8F4]'
                    }`}
                  >
                    <span
                      className={`font-mono text-[11px] shrink-0 ${
                        isActive ? 'text-[#D5AD67] font-semibold' : 'text-[#7F988E]'
                      }`}
                    >
                      {item.number}
                    </span>
                    <span className="text-[13px] font-medium truncate whitespace-nowrap">
                      {item.label}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>

        <div className="px-5 py-4 border-t border-[#263F37] text-[11px] text-[#95AAA1] space-y-1.5">
          <div className="font-mono text-[10px] text-[#B9CAC2]">E-CARFA Architecture</div>
          <p className="leading-relaxed font-editorial text-[11px]">
            Evidence-first brain organoid screening intelligence. Frontend prototype.
          </p>
        </div>
      </aside>

      {/* Mobile navigation drawer */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-[#172923]/60"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative w-[264px] max-w-[85vw] bg-[#172923] text-[#F3F0E7] flex flex-col h-full z-10">
            <div className="px-5 py-4 border-b border-[#263F37] flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <NeurotraceMark />
                <div>
                  <div className="font-serif text-[18px] text-[#FAF8F4]">NEUROTRACE</div>
                  <div className="font-mono text-[9px] tracking-[0.14em] text-[#A2B6AD]">
                    THE EVIDENCE ATLAS
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                aria-label="Close navigation menu"
                className="p-1.5 text-[#C2D1CA] hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <nav className="flex-1 overflow-y-auto py-3 px-2.5">
              <ul className="space-y-0.5">
                {NAV_ITEMS.map((item) => {
                  const isActive = item.id === activeScreen;
                  return (
                    <li key={item.id}>
                      <button
                        type="button"
                        onClick={() => handleSelectNav(item.id)}
                        className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-[8px] text-left ${
                          isActive
                            ? 'bg-[#254238] text-[#FAF8F4]'
                            : 'text-[#C2D1CA] hover:bg-[#1E352D]'
                        }`}
                      >
                        <span className="font-mono text-[11px] text-[#D5AD67]">
                          {item.number}
                        </span>
                        <span className="text-[13px] font-medium">{item.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </nav>
          </aside>
        </div>
      )}

      {/* Main content area */}
      <div className="flex-1 lg:pl-[248px] min-w-0 flex flex-col min-h-screen">
        {/* Persistent Top Header */}
        <header className="sticky top-0 z-20 bg-[#FAF8F4]/95 backdrop-blur-sm border-b border-[#D9D5CA]">
          {/* Mandatory persistent Workspace Provenance Banner */}
          {demoMode ? (
            <div
              role="status"
              className="bg-[#172923] text-[#F3F0E7] px-4 lg:px-8 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono border-b border-[#2A463C]"
            >
              <span className="text-[#E7C682] font-medium tracking-wide">
                SYNTHETIC DEMO DATA — NOT EXPERIMENTAL RESULTS
              </span>
              <span className="text-[#B6C6BF]">
                Source reference: Schröter et al. (2024) · Local files isolated: {stagedFiles.length}
              </span>
            </div>
          ) : (
            <div
              role="status"
              className="bg-[#EAE6DC] text-[#172923] px-4 lg:px-8 py-1.5 flex flex-wrap items-center justify-between gap-2 text-[11px] font-mono border-b border-[#D9D5CA]"
            >
              <span className="text-[#284E42] font-semibold tracking-wide">
                LOCAL RESEARCH WORKSPACE — ISOLATED FROM SYNTHETIC DEMO DATA
              </span>
              <span className="text-[#4E5E57]">
                Plan: {experimentPlan.id} · Staged files: {stagedFiles.length} · Hydrated lineages: {localLineages.length}
              </span>
            </div>
          )}

          <div className="px-4 lg:px-8 h-14 flex items-center justify-between gap-4">
            {/* Left: Mobile menu + Breadcrumb */}
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setMobileNavOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-1.5 rounded-[6px] text-[#172923] hover:bg-[#EAE6DC]"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="flex items-center gap-2 text-[13px] min-w-0">
                <span className="hidden sm:inline font-mono text-[11px] text-[#64736C] whitespace-nowrap">
                  NEUROTRACE
                </span>
                <span className="hidden sm:inline text-[#B8B3A6]" aria-hidden="true">
                  /
                </span>
                <span className="font-mono text-[11px] text-[#356657] font-medium whitespace-nowrap">
                  {currentNav.number}
                </span>
                <span className="font-semibold text-[#172923] truncate whitespace-nowrap">
                  {currentNav.label}
                </span>
              </div>
            </div>

            {/* Right: Workspace, Demo toggle, Notifications, Help, Profile */}
            <div className="flex items-center gap-3 sm:gap-4 shrink-0">
              <div className="hidden xl:flex items-center gap-2 text-[12px]">
                {demoMode ? (
                  <>
                    <label htmlFor="header-workspace-select" className="sr-only">
                      Active synthetic workspace
                    </label>
                    <select
                      id="header-workspace-select"
                      value={workspaceId}
                      onChange={(e) => setWorkspaceId(e.target.value)}
                      className="bg-[#F3F0E7] border border-[#D9D5CA] rounded-[6px] px-2.5 py-1 text-[12px] text-[#172923] font-medium max-w-[210px] truncate"
                    >
                      {DEMO_WORKSPACES.map((ws) => (
                        <option key={ws.id} value={ws.id}>
                          {ws.name}
                        </option>
                      ))}
                    </select>
                  </>
                ) : (
                  <span className="bg-[#F3F0E7] border border-[#D9D5CA] rounded-[6px] px-2.5 py-1 text-[12px] text-[#172923] font-medium max-w-[220px] truncate">
                    {experimentPlan.id}: {experimentPlan.name || 'Local Research'}
                  </span>
                )}
                <span className="text-[#B8B3A6]" aria-hidden="true">
                  ·
                </span>
                <span className="font-mono text-[11px] text-[#4E5E57] whitespace-nowrap">
                  Local files: {stagedFiles.length}
                </span>
              </div>

              {/* Explicit SYNTHETIC DEMO WORKSPACE Toggle */}
              <button
                type="button"
                role="switch"
                aria-checked={demoMode}
                aria-label="Toggle synthetic demo workspace"
                onClick={() => setDemoMode(!demoMode)}
                className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-[7px] border text-[11px] font-mono font-medium transition-colors whitespace-nowrap shrink-0 ${
                  demoMode
                    ? 'bg-[#DCE5D9] border-[#356657]/40 text-[#172923]'
                    : 'bg-[#F3F0E7] border-[#D9D5CA] text-[#4E5E57] hover:text-[#172923]'
                }`}
              >
                <span>SYNTHETIC DEMO WORKSPACE</span>
                <span
                  className={`font-semibold ${
                    demoMode ? 'text-[#2B5A4C]' : 'text-[#75837D]'
                  }`}
                >
                  {demoMode ? 'ON' : 'OFF'}
                </span>
              </button>

              {/* Notifications button */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setNotificationsOpen(!notificationsOpen)}
                  aria-label="Open evidence alerts"
                  aria-expanded={notificationsOpen}
                  className="relative p-2 rounded-[7px] text-[#35463F] hover:bg-[#EAE6DC] transition-colors"
                >
                  <Bell className="w-4 h-4" />
                  {cautionCount > 0 && (
                    <span className="sr-only">{cautionCount} reliability alerts</span>
                  )}
                </button>

                {notificationsOpen && (
                  <div
                    role="dialog"
                    aria-label="Evidence alerts"
                    className="absolute right-0 mt-2 w-[340px] max-w-[90vw] bg-[#FAF8F4] border border-[#D9D5CA] rounded-[10px] shadow-lg z-40 overflow-hidden"
                  >
                    <div className="px-4 py-3 border-b border-[#D9D5CA] flex items-center justify-between">
                      <span className="text-[13px] font-semibold text-[#172923]">
                        Active Reliability Alerts ({cautionCount})
                      </span>
                      <button
                        type="button"
                        onClick={() => setNotificationsOpen(false)}
                        aria-label="Close alerts"
                        className="text-[#5D6C66] hover:text-[#172923]"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                    <div className="max-h-[300px] overflow-y-auto divide-y divide-[#D9D5CA]">
                      {ecarfaDimensions
                        .filter(
                          (d) =>
                            d.status === 'Caution' ||
                            d.status === 'Insufficient evidence' ||
                            d.status === 'Not assessed'
                        )
                        .map((dim) => (
                          <button
                            key={dim.id}
                            type="button"
                            onClick={() => {
                              setNotificationsOpen(false);
                              navigateTo(dim.targetScreen);
                            }}
                            className="w-full px-4 py-3 text-left hover:bg-[#F3F0E7] transition-colors"
                          >
                            <div className="flex items-center justify-between gap-2">
                              <span className="font-mono text-[11px] text-[#5D6C66]">
                                D{dim.number} · {dim.shortName}
                              </span>
                              <span className="font-mono text-[11px] text-[#9A6F22]">
                                {dim.status}
                              </span>
                            </div>
                            <p className="text-[12px] text-[#2A3B34] mt-1 line-clamp-2">
                              {dim.summary}
                            </p>
                          </button>
                        ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Scientific Glossary & Help */}
              <button
                type="button"
                onClick={() => setGlossaryOpen(true)}
                aria-label="Open scientific terminology glossary"
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-[7px] text-[12px] text-[#35463F] hover:bg-[#EAE6DC] transition-colors whitespace-nowrap"
              >
                <BookOpen className="w-4 h-4" />
                <span className="hidden md:inline">Glossary</span>
              </button>

              {/* Researcher profile placeholder */}
              <div
                className="hidden sm:flex items-center gap-2 pl-2 border-l border-[#D9D5CA] text-[12px]"
                title="Prototype local researcher profile"
              >
                <span className="w-7 h-7 rounded-[6px] bg-[#172923] text-[#FAF8F4] font-mono text-[11px] flex items-center justify-center">
                  DR
                </span>
                <span className="hidden 2xl:inline text-[#35463F] font-medium whitespace-nowrap">
                  Researcher
                </span>
              </div>
            </div>
          </div>

          {/* Contextual Return-to-Investigation Bar */}
          {returnNav && returnNav.id !== activeScreen && (
            <div className="px-4 lg:px-8 py-2 bg-[#DCE5D9]/75 border-t border-[#D9D5CA] flex items-center justify-between gap-3 text-[12px]">
              <button
                type="button"
                onClick={() => navigateTo(returnNav.id)}
                className="inline-flex items-center gap-2 font-medium text-[#172923] hover:text-[#356657] transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>
                  Return to {returnNav.number} — {returnNav.label}
                </span>
              </button>
              <button
                type="button"
                onClick={clearReturnScreen}
                className="text-[11px] font-mono text-[#4E5E57] hover:text-[#172923]"
              >
                Dismiss trail
              </button>
            </div>
          )}
        </header>

        {/* Active Screen Viewport */}
        <main className="flex-1 px-4 sm:px-6 lg:px-8 py-7 max-w-[1440px] w-full mx-auto">
          {children}
        </main>
      </div>

      {/* Scientific Terminology & Philosophy Modal */}
      {glossaryOpen && (
        <div
          className="fixed inset-0 z-50 bg-[#172923]/55 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="glossary-modal-title"
        >
          <div className="bg-[#FAF8F4] border border-[#D9D5CA] rounded-[12px] max-w-2xl w-full max-h-[85vh] flex flex-col overflow-hidden">
            <div className="px-6 py-4 border-b border-[#D9D5CA] flex items-center justify-between">
              <div>
                <h2 id="glossary-modal-title" className="font-serif text-[24px] text-[#172923]">
                  Scientific Terminology & Integrity Rules
                </h2>
                <p className="text-[12px] text-[#4E5E57] font-editorial mt-0.5">
                  Core distinctions enforced across NEUROTRACE — The Evidence Atlas
                </p>
              </div>
              <button
                type="button"
                onClick={() => setGlossaryOpen(false)}
                aria-label="Close glossary"
                className="p-2 rounded-[6px] text-[#4E5E57] hover:bg-[#EAE6DC]"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <div className="p-6 overflow-y-auto space-y-5">
              {SCIENTIFIC_GLOSSARY.map((entry) => (
                <div
                  key={entry.term}
                  className="pb-4 border-b border-[#D9D5CA] last:border-b-0 last:pb-0"
                >
                  <div className="flex items-baseline justify-between gap-2">
                    <h3 className="text-[15px] font-semibold text-[#172923]">{entry.term}</h3>
                    <span className="font-mono text-[11px] text-[#5D6C66]">
                      {entry.category}
                    </span>
                  </div>
                  <p className="text-[13px] text-[#2A3B34] mt-1.5 leading-relaxed font-editorial">
                    {entry.definition}
                  </p>
                  <p className="text-[12px] text-[#9A6F22] mt-1.5 font-mono">
                    Safeguard: {entry.caution}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Toast Notifications */}
      <div
        aria-live="polite"
        className="fixed bottom-5 right-5 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none"
      >
        {toasts.map((toast) => (
          <div
            key={toast.id}
            className="pointer-events-auto bg-[#172923] text-[#FAF8F4] border border-[#2F4E43] rounded-[8px] px-4 py-3 shadow-lg flex items-start justify-between gap-3"
          >
            <div>
              <div className="text-[13px] font-semibold">{toast.title}</div>
              {toast.detail && (
                <p className="text-[12px] text-[#C2D1CA] mt-0.5 leading-snug">{toast.detail}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => dismissToast(toast.id)}
              aria-label="Dismiss notification"
              className="text-[#95AAA1] hover:text-white shrink-0"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
};
