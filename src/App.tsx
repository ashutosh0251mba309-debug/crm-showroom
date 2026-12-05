/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { CustomerFollowUpsPanel } from './components/CustomerFollowUpsPanel';
import { CustomersView } from './components/CustomersView';
import { DealsView } from './components/DealsView';
import { DemoGuideView } from './components/DemoGuideView';
import { ErrorBoundary } from './components/ErrorBoundary';
import { HomeDashboard } from './components/HomeDashboard';
import { Layout } from './components/Layout';
import { LeadsView } from './components/LeadsView';
import { LoginScreen } from './components/LoginScreen';
import { NewsPortalView } from './components/NewsPortalView';
import { PredictiveAnalyticsView } from './components/PredictiveAnalyticsView';
import { RecordDetailView } from './components/RecordDetailView';
import { ReportsView } from './components/ReportsView';
import { TeamView } from './components/TeamView';
import { TestDrivesView } from './components/TestDrivesView';
import { VehiclesView } from './components/VehiclesView';
import { CRMProvider, useCRM } from './context/CRMContext';

const CRMRouter: React.FC = () => {
  const {
    isVerifiedGoogle,
    isEnteredWorkspace,
    activeNav,
    selectedRecord,
    canManageSales,
    canManageTeam,
  } = useCRM();

  if (!isVerifiedGoogle || !isEnteredWorkspace) {
    return <LoginScreen />;
  }

  return (
    <Layout>
      {selectedRecord ? (
        <RecordDetailView />
      ) : activeNav === 'home' ? (
        <HomeDashboard />
      ) : activeNav === 'leads' ? (
        <LeadsView />
      ) : activeNav === 'testDrives' ? (
        <TestDrivesView />
      ) : activeNav === 'deals' && canManageSales ? (
        <DealsView />
      ) : activeNav === 'customers' ? (
        <CustomersView />
      ) : activeNav === 'followUps' ? (
        <CustomerFollowUpsPanel standalone />
      ) : activeNav === 'vehicles' ? (
        <VehiclesView />
      ) : activeNav === 'team' && canManageTeam ? (
        <TeamView />
      ) : activeNav === 'predictive' ? (
        <PredictiveAnalyticsView />
      ) : activeNav === 'reports' ? (
        <ReportsView />
      ) : activeNav === 'news' ? (
        <NewsPortalView />
      ) : activeNav === 'demoGuide' ? (
        <DemoGuideView />
      ) : (
        <HomeDashboard />
      )}
    </Layout>
  );
};

export default function App() {
  return (
    <ErrorBoundary>
      <CRMProvider>
        <CRMRouter />
      </CRMProvider>
    </ErrorBoundary>
  );
}
