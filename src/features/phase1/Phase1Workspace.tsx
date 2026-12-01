import React from 'react';
import { useNeevStore } from '@/store/useNeevStore';
import { BluntChatPanel } from './BluntChatPanel';
import { AnalyticsDashboard } from './AnalyticsDashboard';

export const Phase1Workspace: React.FC = () => {
  const latestReport = useNeevStore((s) => s.latestReport);
  const chatMessages = useNeevStore((s) => s.chatMessages);
  const setActiveStep = useNeevStore((s) => s.setActiveStep);

  const firstPitch = chatMessages.find((m) => m.role === 'user')?.content || 'Startup Thesis Evaluation';

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-7">
          <BluntChatPanel onFinalized={() => {}} />
        </div>
        <div className="lg:col-span-5">
          <AnalyticsDashboard
            report={latestReport}
            startupTitle={firstPitch}
            onProceedToUnlock={() => setActiveStep('unlock')}
          />
        </div>
      </div>
    </div>
  );
};
