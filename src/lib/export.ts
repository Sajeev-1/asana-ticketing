/**
 * Export helpers. The Excel and PDF writers are dynamically imported so their
 * (sizeable) libraries never land in the main bundle.
 */

type Row = Record<string, string | number>;

function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Give the browser a moment to start the download before revoking.
  setTimeout(() => URL.revokeObjectURL(url), 2000);
}

function escapeCsv(value: string | number) {
  const text = String(value ?? "");
  return /[",\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text;
}

export function exportCsv(rows: Row[], filename: string) {
  if (!rows.length) return;
  const headers = Object.keys(rows[0]!);
  const body = rows.map((row) =>
    headers.map((header) => escapeCsv(row[header] ?? "")).join(","),
  );
  // The BOM keeps Excel happy with UTF-8 characters.
  const csv = "\uFEFF" + [headers.join(","), ...body].join("\r\n");
  download(new Blob([csv], { type: "text/csv;charset=utf-8;" }), filename);
}

export interface Sheet {
  name: string;
  rows: Row[];
}

export async function exportExcel(sheets: Sheet[], filename: string) {
  const XLSX = await import("xlsx");
  const book = XLSX.utils.book_new();
  for (const sheet of sheets) {
    if (!sheet.rows.length) continue;
    const worksheet = XLSX.utils.json_to_sheet(sheet.rows);
    // Rough auto-fit so the file is readable without manual resizing.
    const headers = Object.keys(sheet.rows[0]!);
    worksheet["!cols"] = headers.map((header) => ({
      wch: Math.min(
        50,
        Math.max(
          header.length + 2,
          ...sheet.rows.map((row) => String(row[header] ?? "").length + 2),
        ),
      ),
    }));
    XLSX.utils.book_append_sheet(book, worksheet, sheet.name.slice(0, 31));
  }
  XLSX.writeFile(book, filename);
}

export interface PdfSection {
  heading: string;
  rows: Row[];
}

export async function exportPdf(
  title: string,
  subtitle: string,
  sections: PdfSection[],
  filename: string,
) {
  const { jsPDF } = await import("jspdf");
  const autoTable = (await import("jspdf-autotable")).default;

  const doc = new jsPDF({ orientation: "landscape", unit: "pt", format: "a4" });

  doc.setFontSize(16);
  doc.text(title, 40, 42);
  doc.setFontSize(10);
  doc.setTextColor(120);
  doc.text(subtitle, 40, 60);
  doc.setTextColor(0);

  let cursor = 82;
  for (const section of sections) {
    if (!section.rows.length) continue;
    const headers = Object.keys(section.rows[0]!);
    doc.setFontSize(12);
    doc.text(section.heading, 40, cursor);
    autoTable(doc, {
      startY: cursor + 8,
      head: [headers],
      body: section.rows.map((row) =>
        headers.map((header) => String(row[header] ?? "")),
      ),
      styles: { fontSize: 8, cellPadding: 4, overflow: "linebreak" },
      headStyles: { fillColor: [99, 102, 241], textColor: 255 },
      alternateRowStyles: { fillColor: [246, 246, 250] },
      margin: { left: 40, right: 40 },
    });
    cursor =
      (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable
        .finalY + 28;
    if (cursor > doc.internal.pageSize.getHeight() - 90) {
      doc.addPage();
      cursor = 50;
    }
  }

  const pages = doc.getNumberOfPages();
  for (let page = 1; page <= pages; page += 1) {
    doc.setPage(page);
    doc.setFontSize(8);
    doc.setTextColor(140);
    doc.text(
      `Page ${page} of ${pages}`,
      doc.internal.pageSize.getWidth() - 40,
      doc.internal.pageSize.getHeight() - 20,
      { align: "right" },
    );
  }

  doc.save(filename);
}
