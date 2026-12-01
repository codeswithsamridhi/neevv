import { jsPDF } from 'jspdf';
import { FounderDocDraft, Phase2Result } from '@/types/neev';

export function exportPhase2DocToPdf(docItem: FounderDocDraft, brandName: string, extra?: Phase2Result): void {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const marginX = 44;
  let y = 50;
  const maxWidth = 507;
  const company = brandName || '[Pending Locked Brand Name]';

  doc.setFillColor(83, 22, 45);
  doc.rect(0, 0, 595, 82, 'F');
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(17);
  doc.text(`NEEV PHASE 02: ${docItem.title.slice(0, 48)}`, marginX, 38);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.text(`Entity: ${company}  |  Jurisdiction: ${docItem.jurisdiction}  |  Type: ${docItem.docType}`, marginX, 58);

  y = 114;
  doc.setFillColor(239, 232, 220);
  doc.roundedRect(marginX, y, maxWidth, 56, 6, 6, 'F');
  doc.setTextColor(35, 20, 25);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(`Prepared For: ${company}`, marginX + 14, y + 22);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const sumLines = doc.splitTextToSize(docItem.summary, maxWidth - 28);
  doc.text(sumLines, marginX + 14, y + 38);
  y += 80;

  doc.setFont('helvetica', 'bold');
  doc.setFontSize(12);
  doc.setTextColor(83, 22, 45);
  doc.text('KEY CLAUSES & ACTION ITEMS', marginX, y);
  y += 20;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10.5);
  doc.setTextColor(29, 19, 21);
  docItem.clauses.forEach((clause) => {
    const filled = clause.replace(/Company/g, company);
    const lines = doc.splitTextToSize(filled, maxWidth);
    if (y + lines.length * 14 > 760) {
      doc.addPage();
      y = 50;
    }
    doc.text(lines, marginX, y);
    y += lines.length * 14 + 12;
  });

  if (extra?.patentInsights?.length) {
    if (y > 680) { doc.addPage(); y = 50; }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(83, 22, 45);
    doc.text('SCRAPED PATENT PRIOR-ART APPENDIX', marginX, y);
    y += 18;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(29, 19, 21);
    extra.patentInsights.slice(0, 2).forEach((pat) => {
      const pLines = doc.splitTextToSize(`${pat.publicationNumber}: ${pat.title} (${pat.assignee}) — Keywords: ${pat.priorArtKeywords}`, maxWidth);
      doc.text(pLines, marginX, y);
      y += pLines.length * 13 + 8;
    });
  }

  if (extra?.recommendedIncubators?.length) {
    if (y > 680) { doc.addPage(); y = 50; }
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.setTextColor(83, 22, 45);
    doc.text('NEARBY BEST-FIT INCUBATION CENTERS (GOOGLE MAPS)', marginX, y);
    y += 18;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(29, 19, 21);
    extra.recommendedIncubators.slice(0, 3).forEach((inc) => {
      const iLines = doc.splitTextToSize(`${inc.name} (${inc.address}) — ${inc.whyItSuits}`, maxWidth);
      doc.text(iLines, marginX, y);
      y += iLines.length * 13 + 8;
    });
  }

  doc.save(`${company.replace(/\s+/g, '-')}-${docItem.docType.replace(/\s+/g, '-')}.pdf`);
}
