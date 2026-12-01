import React, { useEffect } from 'react';
import { AnimatePresence } from 'framer-motion';
import { useNeevStore } from '@/store/useNeevStore';
import { Navbar } from '@/components/Navbar';
import { PageFlyer3D } from '@/components/PageFlyer3D';
import { LoginPage } from '@/features/auth/LoginPage';
import { Phase1Workspace } from '@/features/phase1/Phase1Workspace';
import { UnlockRoadPass } from '@/features/paywall/UnlockRoadPass';
import { Phase2Workspace } from '@/features/phase2/Phase2Workspace';
import { Phase3Workspace } from '@/features/phase3/Phase3Workspace';
import { Phase4Workspace } from '@/features/phase4/Phase4Workspace';
import { FounderWorkspaceShell } from '@/features/founder/FounderWorkspaceShell';

export const App: React.FC = () => {
  const activeStep = useNeevStore((s) => s.activeStep);
  const syncBootId = useNeevStore((s) => s.syncBootId);

  useEffect(() => {
    fetch('/api/health')
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => {
        if (data?.bootId) syncBootId(data.bootId);
      })
      .catch(() => {});
  }, [syncBootId]);

  // Post-payment Founder Dashboard renders its full Stitch Sidebar workspace cleanly
  if (activeStep === 'founder') {
    return <FounderWorkspaceShell />;
  }

  return (
    <div className="min-h-screen bg-neev-paper text-ink-900 flex flex-col">
      <Navbar />

      <main className="flex-1 overflow-x-hidden">
        <AnimatePresence mode="wait">
          <PageFlyer3D flyerKey={activeStep}>
            {activeStep === 'login' && <LoginPage />}
            {activeStep === 'phase1' && <Phase1Workspace />}
            {activeStep === 'unlock' && <UnlockRoadPass />}
            {activeStep === 'phase2' && <Phase2Workspace />}
            {activeStep === 'phase3' && <Phase3Workspace />}
            {activeStep === 'phase4' && <Phase4Workspace />}
          </PageFlyer3D>
        </AnimatePresence>
      </main>
    </div>
  );
};

export default App;
