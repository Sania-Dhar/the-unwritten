import { jsPDF } from 'jspdf';
import ivoryPaperUrl from '../assets/ivory-paper.jpg';
import agedPaperUrl from '../assets/aged-paper.jpg';

export const MAX_COLS = 60;
export const MAX_LINES = 34;

export const PAPER_STYLES = {
  ivory: {
    id: 'ivory',
    label: 'Classic Ivory',
    description: 'Clean cotton rag sheet',
    bgColor: '#f5eedb',
    image: ivoryPaperUrl,
    filter: 'none',
    overlay: 'none',
    pdfBg: [245, 238, 219],
    pdfBorder: [195, 178, 142],
  },
  parchment: {
    id: 'parchment',
    label: 'Aged Parchment',
    description: 'Warm tea-tinted archive paper',
    bgColor: '#ead8b3',
    image: agedPaperUrl,
    filter: 'none',
    overlay: 'none',
    pdfBg: [234, 216, 179],
    pdfBorder: [176, 146, 102],
  },
  lined: {
    id: 'lined',
    label: 'Lightly Lined',
    description: 'Ivory sheet with faint ruled lines',
    bgColor: '#f4edda',
    image: ivoryPaperUrl,
    filter: 'none',
    overlay:
      'repeating-linear-gradient(180deg, transparent 0px, transparent 27px, rgba(112, 92, 62, 0.17) 27px, rgba(112, 92, 62, 0.17) 28px)',
    pdfBg: [244, 237, 218],
    pdfBorder: [184, 168, 134],
  },
  weathered: {
    id: 'weathered',
    label: 'Weathered',
    description: 'Foxed edges with vintage patina',
    bgColor: '#e2cea7',
    image: agedPaperUrl,
    filter: 'sepia(0.18) contrast(1.06) brightness(0.95)',
    overlay:
      'radial-gradient(ellipse at 50% 50%, transparent 48%, rgba(88, 56, 24, 0.22) 100%)',
    pdfBg: [226, 206, 167],
    pdfBorder: [152, 118, 74],
  },
};

export const INK_COLORS = {
  black: {
    id: 'black',
    label: 'Classic Black',
    hex: '#1e1914',
    shadow: 'rgba(24, 18, 12, 0.52)',
    caret: '#7a2d24',
    pdfRgb: [30, 25, 20],
  },
  blue: {
    id: 'blue',
    label: 'Vintage Dark Blue',
    hex: '#1c3252',
    shadow: 'rgba(22, 42, 72, 0.45)',
    caret: '#2c4c7c',
    pdfRgb: [28, 50, 82],
  },
  red: {
    id: 'red',
    label: 'Muted Red',
    hex: '#7b2a22',
    shadow: 'rgba(123, 42, 34, 0.44)',
    caret: '#9e362c',
    pdfRgb: [123, 42, 34],
  },
};

export function getPaperStyle(styleId) {
  return PAPER_STYLES[styleId] || PAPER_STYLES.ivory;
}

export function getInkColor(inkId) {
  return INK_COLORS[inkId] || INK_COLORS.black;
}

export function formatArchiveNumber(num) {
  const safe = Math.max(1, Number(num) || 1);
  return `No. ${String(safe).padStart(3, '0')}`;
}

/**
 * Generates CSS background style object for a given paper style ID.
 */
export function buildPaperSurfaceStyle(styleId) {
  const style = getPaperStyle(styleId);
  const layers = [];
  if (style.overlay && style.overlay !== 'none') {
    layers.push(style.overlay);
  }
  layers.push(`url(${style.image})`);
  return {
    backgroundColor: style.bgColor,
    backgroundImage: layers.join(', '),
    backgroundSize: style.id === 'lined' ? '100% 28px, cover' : 'cover',
    backgroundPosition: style.id === 'lined' ? '0 0, top center' : 'top center',
    filter: style.filter !== 'none' ? style.filter : undefined,
  };
}

/**
 * Word-boundary line wrapping helper for permanent typing.
 * Appends a single character (or space) to content while keeping lines <= MAX_COLS.
 * Returns { content, wrapped, atPageLimit }.
 */
export function appendPermanentChar(currentContent, char, maxCols = MAX_COLS, maxLines = MAX_LINES) {
  const lines = (currentContent || '').split('\n');
  const lineIndex = lines.length - 1;
  const line = lines[lineIndex];

  // If already at page bottom and trying to exceed line width
  if (line.length < maxCols) {
    lines[lineIndex] = line + char;
    return { content: lines.join('\n'), wrapped: false, atPageLimit: false };
  }

  // Need to wrap onto a new line — enforce vertical page limit
  if (lines.length >= maxLines) {
    return { content: currentContent, wrapped: false, atPageLimit: true };
  }

  if (char === ' ') {
    lines.push('');
    return { content: lines.join('\n'), wrapped: true, atPageLimit: false };
  }

  // Word-boundary wrap: move trailing partial word onto the next line intact
  const lastSpaceIdx = line.lastIndexOf(' ');
  if (lastSpaceIdx > 0 && lastSpaceIdx >= line.length - 20) {
    const keep = line.slice(0, lastSpaceIdx).trimEnd();
    const carry = line.slice(lastSpaceIdx + 1) + char;
    lines[lineIndex] = keep;
    lines.push(carry);
  } else {
    lines.push(char);
  }

  return { content: lines.join('\n'), wrapped: true, atPageLimit: false };
}

/**
 * Formats an ISO timestamp with both vintage date and time.
 */
export function formatVintageDateTime(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  const datePart = d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  const timePart = d.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `${datePart} · ${timePart}`;
}

export function formatVintageDateOnly(isoString) {
  if (!isoString) return '';
  const d = new Date(isoString);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Exports a completed archived paper as a printable vintage-styled PDF using jsPDF.
 */
export function exportPaperToPdf(paper) {
  if (!paper) return;
  const doc = new jsPDF({ unit: 'pt', format: 'a4' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const paperTheme = getPaperStyle(paper.paperStyle || 'parchment');
  const ink = getInkColor(paper.inkColor || 'black');

  const paintPage = () => {
    doc.setFillColor(...paperTheme.pdfBg);
    doc.rect(0, 0, pageWidth, pageHeight, 'F');
    doc.setDrawColor(...paperTheme.pdfBorder);
    doc.setLineWidth(1);
    doc.rect(34, 34, pageWidth - 68, pageHeight - 68);
  };

  paintPage();

  // Header metadata
  doc.setFont('courier', 'bold');
  doc.setFontSize(10);
  doc.setTextColor(122, 45, 36);
  doc.text(`THE UNWRITTEN  ·  ${formatArchiveNumber(paper.number)}`, 58, 72);

  doc.setFont('courier', 'normal');
  doc.setFontSize(9);
  doc.setTextColor(92, 68, 40);
  doc.text(
    `Sealed ${formatVintageDateTime(paper.completedAt)}`,
    pageWidth - 58,
    72,
    { align: 'right' }
  );

  doc.setDrawColor(...paperTheme.pdfBorder);
  doc.setLineWidth(0.75);
  doc.line(58, 86, pageWidth - 58, 86);

  // Subtle horizontal fold crease lines
  doc.setDrawColor(paperTheme.pdfBorder[0], paperTheme.pdfBorder[1], paperTheme.pdfBorder[2]);
  doc.setLineDashPattern([4, 4], 0);
  doc.line(44, pageHeight / 3, pageWidth - 44, pageHeight / 3);
  doc.line(44, (pageHeight * 2) / 3, pageWidth - 44, (pageHeight * 2) / 3);
  doc.setLineDashPattern([], 0);

  // Lightly lined overlay inside PDF if paper style is lined
  const startY = 122;
  const lineStep = 20;
  if (paper.paperStyle === 'lined') {
    doc.setDrawColor(168, 152, 122);
    doc.setLineWidth(0.35);
    for (let y = startY + 5; y < pageHeight - 96; y += lineStep) {
      doc.line(58, y, pageWidth - 58, y);
    }
  }

  // Body text in authentic Courier monospace
  doc.setFont('courier', 'normal');
  doc.setFontSize(11);
  doc.setTextColor(...ink.pdfRgb);

  const wrappedLines = [];
  (paper.content || '').split('\n').forEach((line) => {
    if (!line) {
      wrappedLines.push('');
    } else {
      const split = doc.splitTextToSize(line, pageWidth - 116);
      wrappedLines.push(...split);
    }
  });

  let cursorY = startY;
  wrappedLines.forEach((line) => {
    if (cursorY > pageHeight - 86) {
      doc.addPage();
      paintPage();
      cursorY = 76;
      doc.setFont('courier', 'normal');
      doc.setFontSize(11);
      doc.setTextColor(...ink.pdfRgb);
    }
    doc.text(line, 58, cursorY);
    cursorY += lineStep;
  });

  // Footer
  doc.setFont('courier', 'normal');
  doc.setFontSize(8);
  doc.setTextColor(102, 78, 48);
  doc.text(
    `${paper.wordCount || 0} words  ·  ${paper.charCount || 0} characters  ·  Permanent ink — unedited`,
    58,
    pageHeight - 54
  );
  doc.text('Some words deserve to stay.', pageWidth - 58, pageHeight - 54, {
    align: 'right',
  });

  const safeNum = String(paper.number || 1).padStart(3, '0');
  doc.save(`The-Unwritten-No-${safeNum}.pdf`);
}
