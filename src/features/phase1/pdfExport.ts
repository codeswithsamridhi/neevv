import { jsPDF } from 'jspdf';
import { Phase1Report } from '@/types/neev';

export function exportPhase1ReportToPdf(report: Phase1Report, startupConcept: string): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const marginX = 44;
  let y = 50;
  const maxWidth = 507;

  const ensureSpace = (needed: number) => {
    if (y + needed > 780) {
      doc.addPage();
      y = 50;
    }
  };

  doc.setFillColor(83, 22, 45);
  doc.rect(0, 0, 595, 84, 'F');
  doc.setTextColor(255, 253, 249);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text('NEEV — HARD TRUTH VERDICT DOSSIER', marginX, 40);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text('Every great company starts with a hard truth. | Opportunity Score & Evidence', marginX, 60);

  y = 110;
  doc.setTextColor(29, 19, 21);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.text(`Idea Evaluated: ${startupConcept.slice(0, 80)}`, marginX, y);
  y += 22;

  doc.setFillColor(242, 233, 221);
  doc.roundedRect(marginX, y, maxWidth, 92, 6, 6, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(14);
  doc.setTextColor(184, 13, 43);
  doc.text(`VERDICT: ${report.verdict}  |  Score: ${report.workingScore}/100  (${report.confidenceLevel})`, marginX + 12, y + 22);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(29, 19, 21);
  const actionLines = doc.splitTextToSize(`What To Do Next: ${report.whatToDoNext}`, maxWidth - 24);
  doc.text(actionLines, marginX + 12, y + 42);
  y += 112;

  // 5-Signal Explainable Score
  ensureSpace(140);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(184, 13, 43);
  doc.text('1. EXPLAINABLE 5-SIGNAL OPPORTUNITY SCORE (0-100)', marginX, y);
  y += 18;
  doc.setFontSize(9.5);
  doc.setTextColor(29, 19, 21);
  report.signalBreakdown.forEach((sig) => {
    ensureSpace(32);
    doc.setFont('helvetica', 'bold');
    doc.text(`• ${sig.signal} [${sig.score}/${sig.maxScore}] — Source: ${sig.source}`, marginX + 6, y);
    y += 13;
    doc.setFont('helvetica', 'normal');
    doc.text(`  ${sig.measures} (${sig.evidenceLabel})`, marginX + 12, y);
    y += 15;
  });
  y += 8;

  // Kill-It Path
  ensureSpace(80);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(184, 13, 43);
  doc.text('2. THE "KILL IT" REALITY PATH (FAILURE & FIX)', marginX, y);
  y += 16;
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(29, 19, 21);
  const failLines = doc.splitTextToSize(`Why It Will Fail: ${report.killPath.whyItWillFail}`, maxWidth);
  doc.text(failLines, marginX, y);
  y += failLines.length * 13 + 8;
  const fixLines = doc.splitTextToSize(`How To Fix It: ${report.killPath.howToFixIt}`, maxWidth);
  doc.text(fixLines, marginX, y);
  y += fixLines.length * 13 + 16;

  // Competitors & Graveyard
  ensureSpace(100);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(184, 13, 43);
  doc.text('3. COMPETITORS & SIMILAR DEAD STARTUPS', marginX, y);
  y += 16;
  doc.setFontSize(10);
  doc.setTextColor(29, 19, 21);
  report.competitors.forEach((c) => {
    ensureSpace(34);
    doc.setFont('helvetica', 'bold');
    doc.text(`• Competitor: ${c.name} [${c.threatLevel}]`, marginX + 6, y);
    y += 13;
    doc.setFont('helvetica', 'normal');
    doc.text(`  ${c.positioning.slice(0, 90)}`, marginX + 12, y);
    y += 15;
  });
  report.graveyard.forEach((dead) => {
    ensureSpace(45);
    doc.setFont('helvetica', 'bold');
    doc.text(`• Failed Project: ${dead.name} (${dead.year} - ${dead.whereFailed})`, marginX + 6, y);
    y += 13;
    doc.setFont('helvetica', 'normal');
    const lines = doc.splitTextToSize(`Why: ${dead.whyFailed} | Lesson: ${dead.lessonForYou}`, maxWidth - 20);
    doc.text(lines, marginX + 14, y);
    y += lines.length * 13 + 8;
  });

  doc.save('Neev-Hard-Truth-Verdict.pdf');
}
