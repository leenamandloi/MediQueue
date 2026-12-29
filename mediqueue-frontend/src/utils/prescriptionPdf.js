import { jsPDF } from "jspdf";
import autoTable from "jspdf-autotable";

const TEAL = [23, 63, 70];       // #173F46
const SAGE = [114, 183, 168];    // #72B7A8
const MINT = [232, 243, 241];    // #E8F3F1
const CLOUD = [245, 247, 247];   // #F5F7F7
const BORDER = [215, 226, 223];  // #D7E2DF
const TEXT = [32, 54, 58];
const MUTED = [98, 116, 115];

const MEDICINE_LINE_PREFIX = /^\s*\d+\.\s*/;

export function sanitizeFilenameSegment(value, fallback = "Record") {
  const cleaned = String(value || "")
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, "_")
    .replace(/^_+|_+$/g, "");
  return cleaned || fallback;
}

export function buildPrescriptionFilename(patientName, appointmentCodeOrId) {
  const safePatient = sanitizeFilenameSegment(patientName, "Patient");
  const safeApt = sanitizeFilenameSegment(appointmentCodeOrId, "APT");
  return `MediQueue_Prescription_${safePatient}_${safeApt}.pdf`;
}

/**
 * Serializes structured medicines + optional additional notes into the
 * existing backend prescriptionNotes TEXT field without changing DB schema.
 */
export function serializePrescriptionNotes(medicines = [], additionalNotes = "") {
  const validMeds = (Array.isArray(medicines) ? medicines : []).filter((m) =>
    String(m?.name || "").trim()
  );
  const lines = validMeds.map((med, idx) => {
    const parts = [
      String(med.name || "").trim(),
      String(med.dosage || "").trim(),
      String(med.frequency || "").trim(),
      String(med.duration || "").trim(),
      String(med.instructions || "").trim(),
    ];
    return `${idx + 1}. ${parts.join(" | ")}`;
  });

  const extra = String(additionalNotes || "").trim();
  if (lines.length === 0) return extra;
  if (!extra) return lines.join("\n");
  return `${lines.join("\n")}\n\nAdditional Notes:\n${extra}`;
}

/**
 * Parses stored prescriptionNotes back into structured medicine rows and
 * optional free-text notes (gracefully handles legacy plain-text notes).
 */
export function parsePrescriptionNotes(rawNotes = "") {
  const text = String(rawNotes || "").trim();
  if (!text) return { medicines: [], additionalNotes: "" };

  const [medSection, extraSection] = text.split(/\n\s*Additional Notes:\s*\n/i);
  const lines = String(medSection || "").split(/\r?\n/);

  const medicines = [];
  const freeLines = [];

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) continue;
    if (MEDICINE_LINE_PREFIX.test(trimmed) && trimmed.includes("|")) {
      const content = trimmed.replace(MEDICINE_LINE_PREFIX, "");
      const [name = "", dosage = "", frequency = "", duration = "", instructions = ""] =
        content.split("|").map((p) => p.trim());
      if (name) {
        medicines.push({ name, dosage, frequency, duration, instructions });
        continue;
      }
    }
    freeLines.push(trimmed);
  }

  const combinedExtra = [freeLines.join("\n"), String(extraSection || "").trim()]
    .filter(Boolean)
    .join("\n\n");

  return { medicines, additionalNotes: combinedExtra };
}

function formatReadableDate(dateValue) {
  if (!dateValue) return "—";
  const str = String(dateValue);
  const match = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (!match) return str;
  const dt = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
  return dt.toLocaleDateString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  });
}

function hasAnyClinicalContent(record) {
  return Boolean(
    String(record?.diagnosis || "").trim() ||
      String(record?.chiefComplaint || "").trim() ||
      String(record?.observations || "").trim() ||
      String(record?.prescriptionNotes || "").trim() ||
      String(record?.followUpRecommendation || "").trim()
  );
}

/**
 * Generates an A4 MEDICAL PRESCRIPTION PDF strictly from saved consultation data.
 * Never fabricates signatures, stamps, registration numbers, or accreditation.
 */
export function buildPrescriptionPdfDoc(record) {
  if (!record) {
    throw new Error("No consultation data available to generate a prescription.");
  }
  if (!hasAnyClinicalContent(record)) {
    throw new Error(
      "Cannot generate an empty prescription. Save clinical or prescription notes first."
    );
  }

  const doc = new jsPDF({
    orientation: "portrait",
    unit: "mm",
    format: "a4",
  });

  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;

  // --- Top MediQueue Header Bar ---
  doc.setFillColor(...TEAL);
  doc.rect(0, 0, pageWidth, 28, "F");
  doc.setFillColor(...SAGE);
  doc.rect(0, 28, pageWidth, 2, "F");

  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(18);
  doc.text("MediQueue", margin, 13);

  doc.setFont("helvetica", "normal");
  doc.setFontSize(8.5);
  doc.setTextColor(220, 238, 234);
  doc.text("Smart Hospital Queue & Consultation Platform", margin, 19.5);

  // Configured hospital details (right-aligned, ONLY if genuinely present in DB)
  const hospitalLines = [];
  if (record.hospitalName) hospitalLines.push(String(record.hospitalName).trim());
  const contactParts = [record.hospitalPhone, record.hospitalAddress]
    .map((v) => String(v || "").trim())
    .filter(Boolean);
  if (contactParts.length > 0) hospitalLines.push(contactParts.join(" · "));

  if (hospitalLines.length > 0) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(255, 255, 255);
    doc.text(hospitalLines[0], pageWidth - margin, 13, { align: "right" });
    if (hospitalLines[1]) {
      doc.setFont("helvetica", "normal");
      doc.setFontSize(8);
      doc.setTextColor(220, 238, 234);
      const wrapped = doc.splitTextToSize(hospitalLines[1], 88);
      doc.text(wrapped[0], pageWidth - margin, 19.5, { align: "right" });
    }
  }

  let y = 38;

  // --- Document Title ---
  doc.setTextColor(...TEAL);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13.5);
  doc.text("MEDICAL PRESCRIPTION", pageWidth / 2, y, { align: "center" });
  y += 2.5;
  doc.setDrawColor(...SAGE);
  doc.setLineWidth(0.6);
  doc.line(pageWidth / 2 - 26, y, pageWidth / 2 + 26, y);
  y += 8;

  // --- Patient & Doctor Info Cards ---
  const boxGap = 6;
  const boxWidth = (contentWidth - boxGap) / 2;
  const boxHeight = 31;

  const drawInfoBox = (x, title, rows) => {
    doc.setFillColor(...CLOUD);
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.3);
    doc.roundedRect(x, y, boxWidth, boxHeight, 3, 3, "FD");

    doc.setFillColor(...MINT);
    doc.roundedRect(x, y, boxWidth, 7.5, 3, 3, "F");
    doc.rect(x, y + 4.5, boxWidth, 3, "F");

    doc.setFont("helvetica", "bold");
    doc.setFontSize(8);
    doc.setTextColor(...TEAL);
    doc.text(title, x + 4, y + 5.2);

    let ry = y + 13;
    doc.setFontSize(8.5);
    for (const [label, value] of rows) {
      doc.setFont("helvetica", "bold");
      doc.setTextColor(...MUTED);
      doc.text(`${label}:`, x + 4, ry);

      doc.setFont("helvetica", "normal");
      doc.setTextColor(...TEXT);
      const valText = doc.splitTextToSize(String(value || "—"), boxWidth - 33);
      doc.text(valText[0], x + 29, ry);
      ry += 5.4;
    }
  };

  drawInfoBox(margin, "PATIENT INFORMATION", [
    ["Name", record.patientName || "—"],
    ["Patient ID", record.patientCode || "—"],
    ["Appointment", record.appointmentCode || `#${record.appointmentId || "—"}`],
    ["Date", formatReadableDate(record.appointmentDate || record.completedAt)],
  ]);

  const doctorRows = [
    ["Doctor", record.doctorName || "—"],
    ["Department", record.departmentName || "—"],
    ["Room", record.roomNumber || "—"],
  ];
  if (record.tokenDisplay) {
    doctorRows.push(["Token", record.tokenDisplay]);
  }
  drawInfoBox(margin + boxWidth + boxGap, "DOCTOR INFORMATION", doctorRows);

  y += boxHeight + 9;

  // --- Helper for wrapped clinical sections ---
  const ensureSpace = (needed = 16) => {
    if (y + needed > pageHeight - 24) {
      doc.addPage();
      y = 20;
    }
  };

  const drawTextSection = (label, value) => {
    const cleaned = String(value || "").trim();
    if (!cleaned) return;
    ensureSpace(18);

    doc.setFont("helvetica", "bold");
    doc.setFontSize(9.5);
    doc.setTextColor(...TEAL);
    doc.text(label, margin, y);
    y += 4.5;

    doc.setFont("helvetica", "normal");
    doc.setFontSize(9.5);
    doc.setTextColor(...TEXT);
    const wrapped = doc.splitTextToSize(cleaned, contentWidth - 4);
    for (const line of wrapped) {
      ensureSpace(7);
      doc.text(line, margin + 2, y);
      y += 4.8;
    }
    y += 4;
  };

  drawTextSection("Diagnosis", record.diagnosis);
  drawTextSection("Chief Complaint", record.chiefComplaint);
  drawTextSection("Clinical Observations", record.observations);

  // --- Prescription Section ---
  const { medicines, additionalNotes } = parsePrescriptionNotes(
    record.prescriptionNotes
  );

  if (medicines.length > 0) {
    ensureSpace(24);
    doc.setFont("helvetica", "bold");
    doc.setFontSize(10);
    doc.setTextColor(...TEAL);
    doc.text("Rx  Prescription", margin, y);
    y += 3.5;

    autoTable(doc, {
      startY: y,
      margin: { left: margin, right: margin, bottom: 22 },
      head: [["#", "Medicine", "Dosage", "Frequency", "Duration", "Instructions"]],
      body: medicines.map((m, idx) => [
        String(idx + 1),
        m.name || "—",
        m.dosage || "—",
        m.frequency || "—",
        m.duration || "—",
        m.instructions || "—",
      ]),
      theme: "grid",
      headStyles: {
        fillColor: TEAL,
        textColor: [255, 255, 255],
        fontSize: 8.5,
        fontStyle: "bold",
        cellPadding: 3,
      },
      bodyStyles: {
        fontSize: 8.5,
        textColor: TEXT,
        cellPadding: 3,
        valign: "top",
      },
      alternateRowStyles: {
        fillColor: CLOUD,
      },
      styles: {
        lineColor: BORDER,
        lineWidth: 0.2,
        overflow: "linebreak",
      },
      columnStyles: {
        0: { cellWidth: 9, halign: "center" },
        1: { cellWidth: 38, fontStyle: "bold" },
        2: { cellWidth: 22 },
        3: { cellWidth: 28 },
        4: { cellWidth: 22 },
        5: { cellWidth: "auto" },
      },
    });

    y = (doc.lastAutoTable?.finalY || y) + 7;
  }

  if (additionalNotes) {
    drawTextSection(
      medicines.length > 0 ? "Additional Prescription Notes" : "Rx  Prescription Notes",
      additionalNotes
    );
  }

  if (record.followUpRecommendation) {
    ensureSpace(18);
    doc.setFillColor(...MINT);
    doc.setDrawColor(...SAGE);
    doc.setLineWidth(0.35);
    const wrappedFollow = doc.splitTextToSize(
      String(record.followUpRecommendation).trim(),
      contentWidth - 10
    );
    const boxH = Math.max(15, 10 + wrappedFollow.length * 4.8);
    ensureSpace(boxH + 4);
    doc.roundedRect(margin, y, contentWidth, boxH, 3, 3, "FD");
    doc.setFont("helvetica", "bold");
    doc.setFontSize(9);
    doc.setTextColor(...TEAL);
    doc.text("Follow-up Recommendation", margin + 4, y + 6);
    doc.setFont("helvetica", "normal");
    doc.setFontSize(9);
    doc.setTextColor(...TEXT);
    doc.text(wrappedFollow, margin + 4, y + 11.2);
    y += boxH + 6;
  }

  // --- Footer on every page ---
  const generatedLabel = new Date().toLocaleString("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
  const totalPages = doc.getNumberOfPages();
  for (let p = 1; p <= totalPages; p += 1) {
    doc.setPage(p);
    doc.setDrawColor(...BORDER);
    doc.setLineWidth(0.3);
    doc.line(margin, pageHeight - 15, pageWidth - margin, pageHeight - 15);

    doc.setFont("helvetica", "normal");
    doc.setFontSize(7.8);
    doc.setTextColor(...MUTED);
    doc.text(
      `Generated on ${generatedLabel} · This document was generated through MediQueue.`,
      margin,
      pageHeight - 10
    );
    doc.text(`Page ${p} of ${totalPages}`, pageWidth - margin, pageHeight - 10, {
      align: "right",
    });
  }

  const filename = buildPrescriptionFilename(
    record.patientName,
    record.appointmentCode || record.appointmentId
  );

  return { doc, filename };
}

export function downloadPrescriptionPdf(record) {
  const { doc, filename } = buildPrescriptionPdfDoc(record);
  doc.save(filename);
  return filename;
}

export function previewPrescriptionPdf(record) {
  const { doc, filename } = buildPrescriptionPdfDoc(record);
  const blobUrl = doc.output("bloburl");
  const opened = window.open(blobUrl, "_blank", "noopener,noreferrer");
  if (!opened) {
    doc.save(filename);
  }
  return filename;
}
