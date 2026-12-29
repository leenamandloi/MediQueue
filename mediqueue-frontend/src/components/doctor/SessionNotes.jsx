import { useMemo, useState } from "react";
import {
  CalendarDays,
  ClipboardList,
  Download,
  Eye,
  Info,
  Loader2,
  Search,
} from "lucide-react";
import { extractApiErrorMessage } from "../../services/api";
import { getConsultationRecord } from "../../services/doctorService";
import {
  downloadPrescriptionPdf,
  previewPrescriptionPdf,
} from "../../utils/prescriptionPdf";
import {
  formatAppointmentDate,
  formatDateTimeLabel,
  formatStatusLabel,
  formatTimeLabel,
  getStatusClass,
} from "../../utils/patientFormatters";

function SessionNotes({ queue, selectedDate, onDateChange, isLoading, onNotify }) {
  const [search, setSearch] = useState("");
  const [pdfBusyId, setPdfBusyId] = useState(null);

  const completedList = useMemo(() => {
    const q = search.trim().toLowerCase();
    return queue
      .filter((apt) => apt.status === "COMPLETED")
      .filter((apt) => {
        if (!q) return true;
        return (
          String(apt.patientName || "").toLowerCase().includes(q) ||
          String(apt.tokenDisplay || "").toLowerCase().includes(q) ||
          String(apt.visitType || "").toLowerCase().includes(q)
        );
      });
  }, [queue, search]);

  const handlePrescriptionPdf = async (apt, mode) => {
    if (pdfBusyId) return;
    setPdfBusyId(apt.id);
    try {
      const record = await getConsultationRecord(apt.id);
      const filename =
        mode === "preview"
          ? previewPrescriptionPdf(record)
          : downloadPrescriptionPdf(record);
      if (typeof onNotify === "function") {
        onNotify(
          mode === "preview"
            ? `Opened prescription preview (${filename}).`
            : `Downloaded ${filename}.`
        );
      }
    } catch (err) {
      const msg = err?.response
        ? extractApiErrorMessage(err, "No saved prescription record found.")
        : err?.message || "Unable to generate prescription PDF.";
      if (typeof onNotify === "function") onNotify(msg);
    } finally {
      setPdfBusyId(null);
    }
  };

  return (
    <>
      <div className="mq-filter-toolbar">
        <div
          style={{
            display: "flex",
            gap: 10,
            alignItems: "center",
            flexWrap: "wrap",
          }}
        >
          <label
            htmlFor="doc-notes-date"
            style={{ fontSize: 13, fontWeight: 600, color: "#173f46" }}
          >
            Date:
          </label>
          <input
            id="doc-notes-date"
            type="date"
            className="mq-input"
            style={{ width: "auto", minHeight: 38, padding: "6px 10px" }}
            value={selectedDate}
            onChange={(e) => {
              if (e.target.value) onDateChange(e.target.value);
            }}
          />
        </div>

        <div className="mq-search-wrap" style={{ minWidth: 220 }}>
          <Search size={16} className="mq-search-icon" />
          <input
            type="text"
            className="mq-search-input"
            placeholder="Search patient or token..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
      </div>

      {isLoading ? (
        <div className="mq-loading-panel">
          <Loader2 size={20} className="mq-spin" />
          <span>Loading completed consultations...</span>
        </div>
      ) : completedList.length === 0 ? (
        <section className="mq-empty-state">
          <ClipboardList size={30} color="#4c8f83" />
          <h4>No completed consultations on {selectedDate}</h4>
          <p>
            Select another date or complete an active consultation to view its
            summary entry here.
          </p>
        </section>
      ) : (
        <div className="dash-placeholder-list" style={{ gap: 14 }}>
          {completedList.map((apt) => (
            <article key={apt.id} className="doc-note-card">
              <div className="doc-note-head">
                <div>
                  <h4 style={{ fontSize: 16, fontWeight: 800, color: "#173f46" }}>
                    {apt.tokenDisplay} · {apt.patientName}
                  </h4>
                  <p style={{ fontSize: 12.5, color: "#627473", marginTop: 3 }}>
                    <CalendarDays
                      size={12}
                      style={{
                        display: "inline",
                        verticalAlign: "-1px",
                        marginRight: 4,
                      }}
                    />
                    {formatAppointmentDate(apt.appointmentDate)} at{" "}
                    {formatTimeLabel(apt.appointmentTime)} ·{" "}
                    {apt.visitType || "Consultation"}
                  </p>
                </div>

                <div className="doc-row-actions">
                  <button
                    type="button"
                    className="mq-btn mq-btn-mint mq-btn-sm"
                    disabled={pdfBusyId === apt.id}
                    onClick={() => handlePrescriptionPdf(apt, "preview")}
                  >
                    <Eye size={13} /> Preview
                  </button>
                  <button
                    type="button"
                    className="mq-btn mq-btn-primary mq-btn-sm"
                    disabled={pdfBusyId === apt.id}
                    onClick={() => handlePrescriptionPdf(apt, "download")}
                  >
                    {pdfBusyId === apt.id ? (
                      <Loader2 size={13} className="mq-spin" />
                    ) : (
                      <Download size={13} />
                    )}{" "}
                    Generate Prescription PDF
                  </button>
                  <span className={`doc-status ${getStatusClass(apt.status)}`}>
                    {formatStatusLabel(apt.status)}
                  </span>
                </div>
              </div>

              <div className="doc-note-grid">
                <div className="doc-note-field">
                  <small>Reason Noted at Booking</small>
                  {apt.reason || "—"}
                </div>
                <div className="doc-note-field">
                  <small>Completed At</small>
                  {formatDateTimeLabel(apt.consultationCompletedAt)}
                </div>
                <div className="doc-note-field">
                  <small>Started At</small>
                  {formatDateTimeLabel(apt.consultationStartedAt)}
                </div>
                <div className="doc-note-field">
                  <small>Appointment ID</small>
                  {apt.appointmentCode}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <div className="dash-notice">
        <Info size={16} />
        <span>
          Click <strong>Generate Prescription PDF</strong> on any completed
          consultation to download the latest saved prescription document.
        </span>
      </div>
    </>
  );
}

export default SessionNotes;
