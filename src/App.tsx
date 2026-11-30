/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { NeurotraceProvider, useNeurotrace } from './context/NeurotraceContext';
import { AppShell } from './components/layout/AppShell';
import { CommandCentreScreen } from './screens/CommandCentreScreen';
import { AssaySentinelScreen } from './screens/AssaySentinelScreen';
import { TrustGateScreen } from './screens/TrustGateScreen';
import { DualZoneVisionScreen } from './screens/DualZoneVisionScreen';
import { OrganoidPassportScreen } from './screens/OrganoidPassportScreen';
import { PhenotypeScreen } from './screens/PhenotypeScreen';
import { ResponseAttributionScreen } from './screens/ResponseAttributionScreen';
import { FailureAutopsyScreen } from './screens/FailureAutopsyScreen';
import { EvidenceNavigatorScreen } from './screens/EvidenceNavigatorScreen';
import { ReportsExportScreen } from './screens/ReportsExportScreen';

const ScreenRouter: React.FC = () => {
  const { activeScreen } = useNeurotrace();

  const renderScreen = () => {
    switch (activeScreen) {
      case 'command-centre':
        return <CommandCentreScreen />;
      case 'assay-sentinel':
        return <AssaySentinelScreen />;
      case 'trust-gate':
        return <TrustGateScreen />;
      case 'dual-zone-vision':
        return <DualZoneVisionScreen />;
      case 'organoid-passport':
        return <OrganoidPassportScreen />;
      case 'phenotype':
        return <PhenotypeScreen />;
      case 'response-attribution':
        return <ResponseAttributionScreen />;
      case 'failure-autopsy':
        return <FailureAutopsyScreen />;
      case 'evidence-navigator':
        return <EvidenceNavigatorScreen />;
      case 'reports-export':
        return <ReportsExportScreen />;
      default:
        return <CommandCentreScreen />;
    }
  };

  return (
    <div key={activeScreen} className="animate-screen-enter">
      {renderScreen()}
    </div>
  );
};

export default function App() {
  return (
    <NeurotraceProvider>
      <AppShell>
        <ScreenRouter />
      </AppShell>
    </NeurotraceProvider>
  );
}
