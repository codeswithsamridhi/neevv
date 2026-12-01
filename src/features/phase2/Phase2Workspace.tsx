import React, { useEffect, useState } from 'react';
import { useNeevStore } from '@/store/useNeevStore';
import { neevApi } from '@/services/api';
import { NameIntakePanel } from './NameIntakePanel';
import { NamesAndDocsCanvas } from './NamesAndDocsCanvas';
import { BestFitIncubatorsCard } from './Phase2IntelCards';

export const Phase2Workspace: React.FC<{ onNextPhase?: () => void }> = ({ onNextPhase }) => {
  const savedIdeas = useNeevStore((s) => s.savedIdeas);
  const activeIdeaId = useNeevStore((s) => s.activeIdeaId);
  const chatMessages = useNeevStore((s) => s.chatMessages);
  const phase2Result = useNeevStore((s) => s.phase2Result);
  const lockedBrandName = useNeevStore((s) => s.lockedBrandName);

  const setPhase2Result = useNeevStore((s) => s.setPhase2Result);
  const setLockedBrandName = useNeevStore((s) => s.setLockedBrandName);
  const setCreditStats = useNeevStore((s) => s.setCreditStats);
  const tickStep = useNeevStore((s) => s.tickStep);
  const setActiveStep = useNeevStore((s) => s.setActiveStep);

  const activeIdea = savedIdeas.find((i) => i.id === activeIdeaId) || savedIdeas[0];
  const initialPitch = activeIdea?.ideaText || chatMessages.find((m) => m.role === 'user')?.content || 'Startup technology platform';

  const [description, setDescription] = useState(initialPitch);
  const [theme, setTheme] = useState('Sanskrit / Indian Root');
  const [region, setRegion] = useState('India (MCA + DPIIT Startup India)');
  const [audience, setAudience] = useState('Indian SMBs & Kirana / Retail Merchants');
  const [domainPref, setDomainPref] = useState('.in');
  const [keywords, setKeywords] = useState('');
  const [generateMoreText, setGenerateMoreText] = useState('');
  const [loading, setLoading] = useState(false);
  const [generatingMore, setGeneratingMore] = useState(false);

  useEffect(() => {
    setDescription(initialPitch);
  }, [initialPitch]);

  const handleGenerate = async () => {
    setLoading(true);
    try {
      const res = await neevApi.generatePhase2({
        ideaText: description.trim() || initialPitch,
        theme,
        region,
        audience,
        domainPref,
        keywords,
      });
      setPhase2Result({
        recommendedEntity: res.recommendedEntity,
        names: res.names,
        documents: res.documents,
        patentInsights: res.patentInsights,
        patentBlockedNames: res.patentBlockedNames,
        mapsSimilarNames: res.mapsSimilarNames,
        recommendedIncubators: res.recommendedIncubators,
      });
      if (res.creditStats) setCreditStats(res.creditStats);
    } finally {
      setLoading(false);
    }
  };

  const handleGenerateMore = async () => {
    if (!phase2Result) return;
    setGeneratingMore(true);
    try {
      const promptNote = generateMoreText.trim() || 'Generate 4 fresh brand names and 2 additional legal agreements.';
      const res = await neevApi.generatePhase2({
        ideaText: description.trim() || initialPitch,
        theme,
        region,
        audience,
        domainPref,
        keywords,
        customRequest: promptNote,
      });
      const existingNames = new Set(phase2Result.names.map((n) => n.name.toLowerCase()));
      const extraNames = res.names
        .filter((n) => !existingNames.has(n.name.toLowerCase()))
        .map((n, i) => ({ ...n, id: `nm-ext-${Date.now()}-${i}` }));
      const existingDocs = new Set(phase2Result.documents.map((d) => d.title.toLowerCase()));
      const extraDocs = res.documents
        .filter((d) => !existingDocs.has(d.title.toLowerCase()))
        .map((d, i) => ({ ...d, id: `doc-ext-${Date.now()}-${i}` }));

      setPhase2Result({
        recommendedEntity: phase2Result.recommendedEntity,
        names: [...phase2Result.names, ...extraNames],
        documents: [...phase2Result.documents, ...extraDocs],
        patentInsights: phase2Result.patentInsights || res.patentInsights,
        patentBlockedNames: [
          ...(phase2Result.patentBlockedNames || []),
          ...(res.patentBlockedNames || []),
        ],
        mapsSimilarNames: phase2Result.mapsSimilarNames || res.mapsSimilarNames,
        recommendedIncubators: phase2Result.recommendedIncubators || res.recommendedIncubators,
      });
      setGenerateMoreText('');
      if (res.creditStats) setCreditStats(res.creditStats);
    } finally {
      setGeneratingMore(false);
    }
  };

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 space-y-5">
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div className="lg:col-span-5 space-y-5">
          <NameIntakePanel
            description={description}
            setDescription={setDescription}
            theme={theme}
            setTheme={setTheme}
            region={region}
            setRegion={setRegion}
            audience={audience}
            setAudience={setAudience}
            domainPref={domainPref}
            setDomainPref={setDomainPref}
            keywords={keywords}
            setKeywords={setKeywords}
            loading={loading}
            onGenerate={handleGenerate}
          />
          <BestFitIncubatorsCard result={phase2Result} />
        </div>

        <div className="lg:col-span-7">
          <NamesAndDocsCanvas
            result={phase2Result}
            lockedBrandName={lockedBrandName}
            onLockName={setLockedBrandName}
            generateMoreText={generateMoreText}
            setGenerateMoreText={setGenerateMoreText}
            generatingMore={generatingMore}
            onGenerateMore={handleGenerateMore}
            onCompletePhase2={() => {
              tickStep('phase2', true);
              if (onNextPhase) onNextPhase();
              else setActiveStep('phase3');
            }}
          />
        </div>
      </div>
    </div>
  );
};
