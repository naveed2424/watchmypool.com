import { jsPDF } from 'jspdf';
import type { Profile, ServiceVisitDetail } from '../types.ts';
import { WATER_READING_FIELDS } from './constants.ts';

function safeText(v: string | number | null | undefined): string {
  if (v === null || v === undefined) return '';
  return String(v);
}

export function generateServiceReportPdf(
  visit: ServiceVisitDetail,
  profile: Partial<Profile> | null,
  options?: { download?: boolean; filename?: string },
): jsPDF {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 44;
  const contentWidth = pageWidth - margin * 2;
  let y = 44;

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - 60) {
      doc.addPage();
      y = 48;
    }
  };

  // Top Header Band
  doc.setFillColor(16, 42, 67); // #102A43
  doc.rect(0, 0, pageWidth, 88, 'F');

  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(20);
  doc.text(profile?.companyName || 'watchmypool.com', margin, 40);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(203, 224, 240);
  const subParts = [
    profile?.businessPhone,
    profile?.businessEmail,
    profile?.website,
  ].filter(Boolean);
  doc.text(subParts.length ? subParts.join('  |  ') : 'Pool Service Report · watchmypool.com', margin, 58);

  // Right-aligned Report Meta in Header
  doc.setTextColor(255, 255, 255);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text('SERVICE REPORT', pageWidth - margin, 38, { align: 'right' });
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.setTextColor(53, 182, 232); // #35B6E8
  doc.text(visit.report?.reportRef || `VISIT-${visit.id}`, pageWidth - margin, 56, { align: 'right' });

  y = 116;

  // Customer & Visit Summary Grid
  doc.setDrawColor(225, 234, 242);
  doc.setFillColor(245, 249, 252);
  doc.roundedRect(margin, y, contentWidth, 84, 6, 6, 'FD');

  doc.setTextColor(98, 117, 138);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.text('CUSTOMER & POOL', margin + 16, y + 20);
  doc.text('VISIT DETAILS', margin + contentWidth / 2 + 12, y + 20);

  doc.setTextColor(23, 43, 77);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.text(safeText(visit.customerName), margin + 16, y + 38);

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  doc.text(`${safeText(visit.poolName)} (${safeText(visit.poolType)} · ${safeText(visit.waterType)})`, margin + 16, y + 54);
  if (visit.poolAddress) {
    doc.setTextColor(98, 117, 138);
    doc.text(safeText(visit.poolAddress).slice(0, 56), margin + 16, y + 70);
  }

  doc.setTextColor(23, 43, 77);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(10.5);
  doc.text(`Date: ${safeText(visit.visitDate)}`, margin + contentWidth / 2 + 12, y + 38);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(9.5);
  const timeRange = [visit.startTime, visit.endTime].filter(Boolean).join(' – ');
  doc.text(`Type: ${safeText(visit.visitType)}${timeRange ? ` (${timeRange})` : ''}`, margin + contentWidth / 2 + 12, y + 54);
  if (visit.technicianName) {
    doc.setTextColor(98, 117, 138);
    doc.text(`Technician: ${safeText(visit.technicianName)}`, margin + contentWidth / 2 + 12, y + 70);
  }

  y += 110;

  // Water Readings Section (omit blank values strictly)
  const recordedReadings = WATER_READING_FIELDS.filter((f) => {
    const val = visit.readings?.[f.key as keyof typeof visit.readings];
    return val !== null && val !== undefined && String(val).trim() !== '';
  });

  if (recordedReadings.length > 0) {
    ensureSpace(80);
    doc.setTextColor(16, 42, 67);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Water Test Readings', margin, y);
    y += 10;
    doc.setDrawColor(20, 125, 206);
    doc.setLineWidth(1.5);
    doc.line(margin, y, margin + 40, y);
    doc.setLineWidth(0.75);
    y += 18;

    const colWidth = contentWidth / 3;
    let col = 0;
    const rowHeight = 40;
    for (const field of recordedReadings) {
      if (col === 0) ensureSpace(rowHeight + 8);
      const raw = visit.readings?.[field.key as keyof typeof visit.readings];
      const unitLabel =
        field.unit === 'temp' ? `°${visit.readings?.tempUnit || 'F'}` : field.unit;
      const x = margin + col * colWidth;

      doc.setDrawColor(225, 234, 242);
      doc.setFillColor(255, 255, 255);
      doc.rect(x, y, colWidth - 8, 34, 'FD');

      doc.setTextColor(98, 117, 138);
      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8.5);
      doc.text(field.label, x + 10, y + 13);

      doc.setTextColor(16, 42, 67);
      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text(`${safeText(raw)}${unitLabel ? ` ${unitLabel}` : ''}`, x + 10, y + 27);

      col += 1;
      if (col === 3) {
        col = 0;
        y += rowHeight;
      }
    }
    if (col !== 0) y += rowHeight;
    y += 14;
  }

  // Completed Tasks Section
  if (visit.tasks.length > 0) {
    ensureSpace(70);
    doc.setTextColor(16, 42, 67);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Maintenance Tasks Completed', margin, y);
    y += 10;
    doc.setDrawColor(20, 125, 206);
    doc.setLineWidth(1.5);
    doc.line(margin, y, margin + 40, y);
    doc.setLineWidth(0.75);
    y += 18;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(23, 43, 77);
    const half = contentWidth / 2;
    visit.tasks.forEach((task, i) => {
      const colIdx = i % 2;
      if (colIdx === 0) ensureSpace(18);
      const x = margin + colIdx * half;
      doc.setTextColor(22, 163, 106);
      doc.text('✓', x, y);
      doc.setTextColor(23, 43, 77);
      doc.text(safeText(task.taskName), x + 12, y);
      if (colIdx === 1 || i === visit.tasks.length - 1) {
        y += 16;
      }
    });
    y += 16;
  }

  // Chemicals Recorded
  if (visit.chemicals.length > 0) {
    ensureSpace(80);
    doc.setTextColor(16, 42, 67);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Chemicals Recorded', margin, y);
    y += 10;
    doc.setDrawColor(20, 125, 206);
    doc.setLineWidth(1.5);
    doc.line(margin, y, margin + 40, y);
    doc.setLineWidth(0.75);
    y += 16;

    doc.setFillColor(245, 249, 252);
    doc.rect(margin, y, contentWidth, 22, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(98, 117, 138);
    doc.text('Product', margin + 8, y + 14);
    doc.text('Type', margin + 170, y + 14);
    doc.text('Quantity', margin + 300, y + 14);
    doc.text('Notes', margin + 375, y + 14);
    y += 22;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(23, 43, 77);
    for (const c of visit.chemicals) {
      ensureSpace(22);
      doc.text(safeText(c.productName).slice(0, 28), margin + 8, y + 14);
      doc.text(safeText(c.productType).slice(0, 22), margin + 170, y + 14);
      doc.text(`${safeText(c.quantity)} ${safeText(c.unit)}`, margin + 300, y + 14);
      doc.text(safeText(c.notes).slice(0, 22), margin + 375, y + 14);
      doc.setDrawColor(225, 234, 242);
      doc.line(margin, y + 20, margin + contentWidth, y + 20);
      y += 22;
    }
    y += 16;
  }

  // Notes
  if (visit.generalNotes.trim()) {
    const lines = doc.splitTextToSize(visit.generalNotes.trim(), contentWidth - 20);
    const boxH = lines.length * 14 + 22;
    ensureSpace(boxH + 40);
    doc.setTextColor(16, 42, 67);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Technician Notes', margin, y);
    y += 10;
    doc.setDrawColor(20, 125, 206);
    doc.setLineWidth(1.5);
    doc.line(margin, y, margin + 40, y);
    doc.setLineWidth(0.75);
    y += 14;

    doc.setFillColor(245, 249, 252);
    doc.setDrawColor(225, 234, 242);
    doc.roundedRect(margin, y, contentWidth, boxH, 4, 4, 'FD');
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9.5);
    doc.setTextColor(23, 43, 77);
    doc.text(lines, margin + 10, y + 18);
    y += boxH + 18;
  }

  // Photos (embed valid JPEG/PNG data URLs only)
  const validPhotos = visit.photos.filter(
    (p) => p.dataUrl.startsWith('data:image/jpeg') || p.dataUrl.startsWith('data:image/png'),
  );
  if (validPhotos.length > 0) {
    ensureSpace(180);
    doc.setTextColor(16, 42, 67);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.text('Service Photos', margin, y);
    y += 10;
    doc.setDrawColor(20, 125, 206);
    doc.setLineWidth(1.5);
    doc.line(margin, y, margin + 40, y);
    doc.setLineWidth(0.75);
    y += 16;

    const imgW = (contentWidth - 16) / 2;
    const imgH = 140;
    for (let i = 0; i < validPhotos.length; i += 1) {
      const colIdx = i % 2;
      if (colIdx === 0) ensureSpace(imgH + 34);
      const x = margin + colIdx * (imgW + 16);
      const photo = validPhotos[i];
      try {
        const format = photo.dataUrl.startsWith('data:image/png') ? 'PNG' : 'JPEG';
        doc.addImage(photo.dataUrl, format, x, y, imgW, imgH, undefined, 'FAST');
        doc.setFont('helvetica', 'normal');
        doc.setFontSize(8.5);
        doc.setTextColor(98, 117, 138);
        doc.text(
          `${photo.category.charAt(0).toUpperCase() + photo.category.slice(1)}${photo.caption ? ` · ${photo.caption}` : ''}`.slice(0, 48),
          x,
          y + imgH + 12,
        );
      } catch {
        // Skip unreadable image silently
      }
      if (colIdx === 1 || i === validPhotos.length - 1) {
        y += imgH + 28;
      }
    }
  }

  // Footer with page numbering across all pages
  const totalPages = doc.getNumberOfPages();
  const generatedLabel = `Generated ${new Date().toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })}`;
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(225, 234, 242);
    doc.line(margin, pageHeight - 44, pageWidth - margin, pageHeight - 44);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(98, 117, 138);
    doc.text(
      profile?.reportFooterText || 'Generated with watchmypool.com',
      margin,
      pageHeight - 28,
    );
    doc.text(
      `${visit.report?.reportRef || ''} · ${generatedLabel} · Page ${p} of ${totalPages}`,
      pageWidth - margin,
      pageHeight - 28,
      { align: 'right' },
    );
  }

  if (options?.download) {
    const filename =
      options.filename ||
      `watchmypool-${(visit.report?.reportRef || `visit-${visit.id}`).replace(/[^a-zA-Z0-9-_]/g, '')}.pdf`;
    doc.save(filename);
  }

  return doc;
}
