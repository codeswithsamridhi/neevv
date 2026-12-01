import { jsPDF } from 'jspdf';
import { DeepCaseStudyData, FailedStartupCase, RealCompetitorProfile } from '@/types/founder';

function initStudyDoc(bannerTitle: string, subtitle: string, bannerRgb: [number, number, number]) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  doc.setFillColor(...bannerRgb);
  doc.rect(0, 0, 595, 82, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(bannerTitle.slice(0, 58), 44, 38);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(subtitle.slice(0, 88), 44, 58);
  return doc;
}

function writeSection(doc: jsPDF, yStart: number, heading: string, body: string): number {
  let y = yStart;
  if (y > 740) {
    doc.addPage();
    y = 50;
  }
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(0, 55, 78);
  doc.text(heading.slice(0, 85), 44, y);
  y += 16;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.8);
  doc.setTextColor(15, 23, 42);
  const lines = doc.splitTextToSize(body || 'N/A', 507);
  for (const line of lines) {
    if (y > 785) {
      doc.addPage();
      y = 50;
    }
    doc.text(line, 44, y);
    y += 13.5;
  }
  return y + 12;
}

function appendDeepStudyPages(doc: jsPDF, yStart: number, deepStudy?: DeepCaseStudyData | null): number {
  if (!deepStudy || deepStudy.sections.length === 0) return yStart;
  let y = writeSection(
    doc,
    yStart,
    `DEEP ANALYTICAL REPORT (${deepStudy.wordCount} WORDS) — ${deepStudy.headlineMetricLabel.toUpperCase()}`,
    `Strategic Scores: ${deepStudy.pillarScores.map((p) => `${p.pillar}: ${p.score}/100`).join(' | ')}`
  );
  for (const sec of deepStudy.sections) {
    y = writeSection(doc, y, sec.title, sec.body);
  }
  return y;
}

export function exportCompetitorStudyPdf(
  comp: RealCompetitorProfile,
  founderIdea: string,
  deepStudy?: DeepCaseStudyData | null
): void {
  const doc = initStudyDoc(
    `COMPETITOR CASE STUDY: ${comp.name}`,
    `HQ: ${comp.hq} | Threat: ${comp.threatLevel} | Thesis: ${founderIdea}`,
    [83, 22, 45]
  );
  let y = 108;
  y = writeSection(doc, y, 'A. ORIGINAL MVP (V1 LAUNCH)', comp.mvp);
  y = writeSection(doc, y, 'B. WHY THEY ARE KNOWN FOR (CORE MOAT)', comp.knownFor);
  y = writeSection(doc, y, 'C. HOW THEY DIFFER FROM YOUR IDEA', comp.howDifferent);
  y = writeSection(doc, y, 'D. BUSINESS MODEL & UNIT ECONOMICS', comp.businessModel || 'Tiered B2B SaaS / Usage-linked pricing.');
  y = writeSection(doc, y, 'E. PLAYBOOK TO WIN AGAINST THEM', comp.playbookToWin || `Focus on fast onboarding vs ${comp.name}.`);
  y = appendDeepStudyPages(doc, y, deepStudy);
  writeSection(doc, y, 'OFFICIAL SOURCE URL', comp.url);
  doc.save(`${comp.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-case-study.pdf`);
}

export function exportFailedStartupPdf(
  item: FailedStartupCase,
  founderIdea: string,
  deepStudy?: DeepCaseStudyData | null
): void {
  const doc = initStudyDoc(
    `FAILURE POST-MORTEM STUDY: ${item.name}`,
    `Years: ${item.years} | Capital Burned: ${item.fundingBurned} | Market: ${item.whereFailed}`,
    [147, 0, 10]
  );
  let y = 108;
  y = writeSection(doc, y, 'A. TARGET MARKET & FAILURE ZONE', `${item.whereFailed} (${item.years}) — Burned: ${item.fundingBurned}`);
  y = writeSection(doc, y, 'B. SUMMARY FAILURE ANATOMY', item.detailedCaseStudy);
  y = writeSection(doc, y, 'C. GUARDRAILS TO AVOID THESE MISTAKES', item.howToAvoid);
  y = appendDeepStudyPages(doc, y, deepStudy);
  writeSection(doc, y, 'APPLIED STARTUP THESIS', founderIdea);
  doc.save(`${item.name.replace(/[^a-z0-9]+/gi, '-').toLowerCase()}-failure-post-mortem.pdf`);
}
