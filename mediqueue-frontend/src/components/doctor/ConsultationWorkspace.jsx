import { useState } from "react";
import {
  CalendarDays,
  CheckCircle2,
  Clock3,
  Download,
  Eye,
  FileText,
  Info,
  Loader2,
  PhoneCall,
  Play,
  Plus,
  Stethoscope,
  Trash2,
  Users,
} from "lucide-react";
import { extractApiErrorMessage } from "../../services/api";
import { getConsultationRecord } from "../../services/doctorService";
import {
  downloadPrescriptionPdf,
  previewPrescriptionPdf,
  serializePrescriptionNotes,
} from "../../utils/prescriptionPdf";
import {
  formatAppointmentDate,
  formatDateTimeLabel,
  formatStatusLabel,
  formatTimeLabel,
  getStatusClass,
} from "../../utils/patientFormatters";

function createEmptyMedicine() {
  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
    name: "",
    dosage: "",
    frequency: "",
    duration: "",
    instructions: "",
  };
}

function SavedConsultationPanel({
  savedRecord,
  onBackToQueue,
  onViewNotes,
  onNotify,
}) {
  const [pdfBusy, setPdfBusy] = useState(false);
  const [pdfError, setPdfError] = useState("");

  const handleGenerate = async (mode) => {
    if (pdfBusy) return;
    setPdfError("");
    setPdfBusy(true);
    try {
      // Always pull latest saved consultation record before generating PDF.
      const latest = await getConsultationRecord(savedRecord.appointmentId);
      const filename =
        mode === "preview"
          ? previewPrescriptionPdf(latest)
          : downloadPrescriptionPdf(latest);
      if (typeof onNotify === "function") {
        onNotify(
          mode === "preview"
            ? `Opened prescription preview (${filename}).`
            : `Downloaded ${filename}.`
        );
      }
    } catch (err) {
      setPdfError(
        err?.response
          ? extractApiErrorMessage(err, "Unable to fetch saved consultation.")
          : err?.message || "Unable to generate prescription PDF."
      );
    } finally {
      setPdfBusy(false);
    }
  };

  return (
    <section className="doc-saved-card" role="status" aria-live="polite">
      <div className="doc-saved-head">
        <span className="doc-saved-icon">
          <CheckCircle2 size={26} />
        </span>
        <div>
          <h3 style={{ fontSize: 20, fontWeight: 800, color: "#173f46" }}>
            Consultation saved successfully
          </h3>
          <p style={{ fontSize: 13.5, color: "#627473", marginTop: 3 }}>
            {savedRecord.patientName} ({savedRecord.patientCode}) · Token{" "}
            {savedRecord.tokenDisplay} · {savedRecord.appointmentCode}
          </p>
        </div>
      </div>

      <div className="mq-summary-box">
        <div className="mq-summary-row">
          <span>Doctor</span>
          <strong>
            {savedRecord.doctorName} · {savedRecord.departmentName}
          </strong>
        </div>
        <div className="mq-summary-row">
          <span>Consultation Date</span>
          <strong>{formatAppointmentDate(savedRecord.appointmentDate)}</strong>
        </div>
        {savedRecord.diagnosis && (
          <div className="mq-summary-row">
            <span>Diagnosis</span>
            <strong>{savedRecord.diagnosis}</strong>
          </div>
        )}
        {savedRecord.followUpRecommendation && (
          <div className="mq-summary-row">
            <span>Follow-up</span>
            <strong>{savedRecord.followUpRecommendation}</strong>
          </div>
        )}
      </div>

      {pdfError && (
        <div className="auth-alert error" role="alert">
          <span>{pdfError}</span>
        </div>
      )}

      <div className="doc-saved-actions">
        <button
          type="button"
          className="mq-btn mq-btn-primary"
          disabled={pdfBusy}
          onClick={() => handleGenerate("download")}
        >
          {pdfBusy ? (
            <Loader2 size={15} className="mq-spin" />
          ) : (
            <Download size={15} />
          )}{" "}
          Generate Prescription PDF
        </button>

        <button
          type="button"
          className="mq-btn mq-btn-mint"
          disabled={pdfBusy}
          onClick={() => handleGenerate("preview")}
        >
          <Eye size={15} /> Preview PDF
        </button>

        <button
          type="button"
          className="mq-btn mq-btn-secondary"
          onClick={onViewNotes}
        >
          <FileText size={15} /> Session Notes
        </button>

        <button
          type="button"
          className="mq-btn mq-btn-secondary"
          onClick={onBackToQueue}
        >
          <Users size={15} /> Back to Queue
        </button>
      </div>
    </section>
  );
}

function ConsultationWorkspaceForm({
  appointment,
  actionBusy,
  onStartConsultation,
  onCompleteConsultation,
  onBackToQueue,
}) {
  const [notes, setNotes] = useState({
    chiefComplaint: appointment.reason || "",
    observations: "",
    diagnosis: "",
    additionalPrescriptionNotes: "",
    followUpRecommendation: "",
  });
  const [medicines, setMedicines] = useState([]);
  const [validationError, setValidationError] = useState("");

  const isInConsultation = appointment.status === "IN_CONSULTATION";
  const isCalled = appointment.status === "CALLED";

  const handleFieldChange = (field, value) => {
    setNotes((prev) => ({ ...prev, [field]: value }));
    if (validationError) setValidationError("");
  };

  const handleAddMedicine = () => {
    setMedicines((prev) => [...prev, createEmptyMedicine()]);
  };

  const handleUpdateMedicine = (id, field, value) => {
    setMedicines((prev) =>
      prev.map((m) => (m.id === id ? { ...m, [field]: value } : m))
    );
    if (validationError) setValidationError("");
  };

  const handleRemoveMedicine = (id) => {
    setMedicines((prev) => prev.filter((m) => m.id !== id));
  };

  const handleCompleteClick = async () => {
    if (actionBusy) return;
    if (!isInConsultation) {
      setValidationError(
        "Please start the consultation before marking it completed."
      );
      return;
    }

    const serializedPrescription = serializePrescriptionNotes(
      medicines,
      notes.additionalPrescriptionNotes
    );

    if (serializedPrescription.length > 4000) {
      setValidationError(
        "Combined prescription entries exceed 4,000 characters. Please shorten instructions."
      );
      return;
    }

    setValidationError("");
    await onCompleteConsultation(appointment.id, {
      chiefComplaint: notes.chiefComplaint,
      observations: notes.observations,
      diagnosis: notes.diagnosis,
      prescriptionNotes: serializedPrescription,
      followUpRecommendation: notes.followUpRecommendation,
    });
  };

  return (
    <>
      <section className="doc-workspace-banner">
        <div>
          <span
            className="mq-hero-ticket-label"
            style={{ color: "rgba(232,243,241,0.8)" }}
          >
            Active Consultation · Token {appointment.tokenDisplay}
          </span>
          <h2 style={{ marginTop: 4 }}>{appointment.patientName}</h2>
          <p>
            {appointment.patientCode} · {appointment.visitType || "Consultation"}{" "}
            · {appointment.roomNumber || "Room TBD"}
          </p>
        </div>
        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 10,
            flexWrap: "wrap",
          }}
        >
          <span className={`doc-status ${getStatusClass(appointment.status)}`}>
            {formatStatusLabel(appointment.status)}
          </span>
          <button
            type="button"
            className="dash-welcome-btn-ghost"
            onClick={onBackToQueue}
          >
            <Users size={15} /> Back to Queue
          </button>
        </div>
      </section>

      {isCalled && (
        <div className="doc-active-banner is-called">
          <div className="doc-active-info">
            <h4>Patient Called — Ready to Begin</h4>
            <p>
              Click <strong>Start Consultation</strong> to begin the session.
            </p>
          </div>
          <button
            type="button"
            className="mq-btn mq-btn-primary"
            disabled={actionBusy}
            onClick={() => onStartConsultation(appointment.id)}
          >
            {actionBusy ? (
              <Loader2 size={15} className="mq-spin" />
            ) : (
              <Play size={15} />
            )}{" "}
            Start Consultation
          </button>
        </div>
      )}

      <section className="dash-panels-grid">
        {/* Notes & Prescription Form */}
        <article className="dash-panel">
          <div className="dash-panel-header">
            <h3>Consultation &amp; Prescription</h3>
            <span className="dash-panel-badge">PDF Ready on Save</span>
          </div>

          <div className="mq-form-grid">
            <div className="mq-field full">
              <label htmlFor="ws-complaint">Chief Complaint</label>
              <textarea
                id="ws-complaint"
                className="mq-textarea"
                maxLength={2000}
                disabled={actionBusy}
                placeholder="Primary symptom or reason for this visit..."
                value={notes.chiefComplaint}
                onChange={(e) =>
                  handleFieldChange("chiefComplaint", e.target.value)
                }
              />
            </div>

            <div className="mq-field full">
              <label htmlFor="ws-observations">Doctor Observations</label>
              <textarea
                id="ws-observations"
                className="mq-textarea"
                maxLength={4000}
                disabled={actionBusy}
                placeholder="Observations recorded during consultation..."
                value={notes.observations}
                onChange={(e) =>
                  handleFieldChange("observations", e.target.value)
                }
              />
            </div>

            <div className="mq-field">
              <label htmlFor="ws-diagnosis">Diagnosis</label>
              <input
                id="ws-diagnosis"
                type="text"
                className="mq-input"
                maxLength={255}
                disabled={actionBusy}
                placeholder="Clinical assessment summary"
                value={notes.diagnosis}
                onChange={(e) => handleFieldChange("diagnosis", e.target.value)}
              />
            </div>

            <div className="mq-field">
              <label htmlFor="ws-followup">Follow-up Recommendation</label>
              <input
                id="ws-followup"
                type="text"
                className="mq-input"
                maxLength={500}
                disabled={actionBusy}
                placeholder="e.g., Review after 7 days"
                value={notes.followUpRecommendation}
                onChange={(e) =>
                  handleFieldChange("followUpRecommendation", e.target.value)
                }
              />
            </div>

            {/* Structured Medicines List */}
            <div className="mq-field full">
              <div className="doc-rx-box">
                <div className="doc-rx-head">
                  <div>
                    <strong>Prescription Medicines</strong>
                    <small>
                      Add structured medicine rows for a formatted table in the
                      PDF.
                    </small>
                  </div>
                  <button
                    type="button"
                    className="mq-btn mq-btn-mint mq-btn-sm"
                    disabled={actionBusy}
                    onClick={handleAddMedicine}
                  >
                    <Plus size={14} /> Add Medicine
                  </button>
                </div>

                {medicines.length === 0 ? (
                  <p className="doc-rx-empty">
                    No medicines added yet. Click{" "}
                    <strong>Add Medicine</strong> or enter advice in the notes
                    field below.
                  </p>
                ) : (
                  medicines.map((med) => (
                    <div key={med.id} className="doc-rx-row">
                      <input
                        type="text"
                        className="mq-input"
                        placeholder="Medicine name"
                        aria-label="Medicine name"
                        disabled={actionBusy}
                        value={med.name}
                        onChange={(e) =>
                          handleUpdateMedicine(med.id, "name", e.target.value)
                        }
                      />
                      <input
                        type="text"
                        className="mq-input"
                        placeholder="Dosage"
                        aria-label="Dosage"
                        disabled={actionBusy}
                        value={med.dosage}
                        onChange={(e) =>
                          handleUpdateMedicine(med.id, "dosage", e.target.value)
                        }
                      />
                      <input
                        type="text"
                        className="mq-input"
                        placeholder="Frequency"
                        aria-label="Frequency"
                        disabled={actionBusy}
                        value={med.frequency}
                        onChange={(e) =>
                          handleUpdateMedicine(
                            med.id,
                            "frequency",
                            e.target.value
                          )
                        }
                      />
                      <input
                        type="text"
                        className="mq-input"
                        placeholder="Duration"
                        aria-label="Duration"
                        disabled={actionBusy}
                        value={med.duration}
                        onChange={(e) =>
                          handleUpdateMedicine(
                            med.id,
                            "duration",
                            e.target.value
                          )
                        }
                      />
                      <input
                        type="text"
                        className="mq-input"
                        placeholder="Instructions"
                        aria-label="Instructions"
                        disabled={actionBusy}
                        value={med.instructions}
                        onChange={(e) =>
                          handleUpdateMedicine(
                            med.id,
                            "instructions",
                            e.target.value
                          )
                        }
                      />
                      <button
                        type="button"
                        className="mq-icon-close"
                        aria-label="Remove medicine"
                        disabled={actionBusy}
                        onClick={() => handleRemoveMedicine(med.id)}
                      >
                        <Trash2 size={14} />
                      </button>
                    </div>
                  ))
                )}
              </div>
            </div>

            <div className="mq-field full">
              <label htmlFor="ws-prescription">
                Additional Prescription Notes
              </label>
              <textarea
                id="ws-prescription"
                className="mq-textarea"
                maxLength={4000}
                disabled={actionBusy}
                placeholder="General advice, diet guidance, or care instructions..."
                value={notes.additionalPrescriptionNotes}
                onChange={(e) =>
                  handleFieldChange(
                    "additionalPrescriptionNotes",
                    e.target.value
                  )
                }
              />
            </div>
          </div>

          {validationError && (
            <div
              className="auth-alert error"
              style={{ marginTop: 14 }}
              role="alert"
            >
              <span>{validationError}</span>
            </div>
          )}

          <div className="mq-wizard-footer">
            <span style={{ fontSize: 12, color: "#627473" }}>
              After completing, you can preview or download the A4 prescription
              PDF.
            </span>
            <button
              type="button"
              className="mq-btn mq-btn-primary"
              disabled={!isInConsultation || actionBusy}
              title={
                !isInConsultation
                  ? "Start the consultation first before completing"
                  : "Save notes and complete consultation"
              }
              onClick={handleCompleteClick}
            >
              {actionBusy ? (
                <Loader2 size={15} className="mq-spin" />
              ) : (
                <CheckCircle2 size={15} />
              )}{" "}
              Complete Consultation
            </button>
          </div>
        </article>

        {/* Appointment Details Sidebar */}
        <article className="dash-panel">
          <div className="dash-panel-header">
            <h3>Appointment Details</h3>
            <span className="dash-panel-badge">
              Token {appointment.tokenDisplay}
            </span>
          </div>

          <div className="mq-summary-box">
            <div className="mq-summary-row">
              <span>Patient</span>
              <strong>{appointment.patientName}</strong>
            </div>
            <div className="mq-summary-row">
              <span>Patient ID</span>
              <strong>{appointment.patientCode}</strong>
            </div>
            <div className="mq-summary-row">
              <span>Appointment ID</span>
              <strong>{appointment.appointmentCode}</strong>
            </div>
            <div className="mq-summary-row">
              <span>Appointment</span>
              <strong>
                <CalendarDays
                  size={13}
                  style={{
                    display: "inline",
                    verticalAlign: "-2px",
                    marginRight: 4,
                  }}
                />
                {formatAppointmentDate(appointment.appointmentDate)} ·{" "}
                {formatTimeLabel(appointment.appointmentTime)}
              </strong>
            </div>
            <div className="mq-summary-row">
              <span>Visit Type</span>
              <strong>{appointment.visitType || "Consultation"}</strong>
            </div>
            <div className="mq-summary-row">
              <span>Checked In</span>
              <strong>{formatDateTimeLabel(appointment.checkedInAt)}</strong>
            </div>
            <div className="mq-summary-row">
              <span>Started At</span>
              <strong>
                <Clock3
                  size={13}
                  style={{
                    display: "inline",
                    verticalAlign: "-2px",
                    marginRight: 4,
                  }}
                />
                {formatDateTimeLabel(appointment.consultationStartedAt)}
              </strong>
            </div>
          </div>

          {appointment.reason && (
            <div className="dash-notice" style={{ marginTop: 16 }}>
              <FileText size={16} />
              <span>
                <strong>Reason noted at booking:</strong> {appointment.reason}
              </span>
            </div>
          )}

          <div className="dash-notice" style={{ marginTop: 12 }}>
            <Info size={16} />
            <span>
              Completing this form saves your consultation summary and enables
              the <strong>Generate Prescription PDF</strong> option.
            </span>
          </div>
        </article>
      </section>
    </>
  );
}

function ConsultationWorkspace({
  appointment,
  savedRecord,
  nextEligible,
  actionBusy,
  onCallNext,
  onStartConsultation,
  onCompleteConsultation,
  onBackToQueue,
  onViewNotes,
  onNotify,
}) {
  if (savedRecord) {
    return (
      <SavedConsultationPanel
        savedRecord={savedRecord}
        onBackToQueue={onBackToQueue}
        onViewNotes={onViewNotes}
        onNotify={onNotify}
      />
    );
  }

  if (!appointment) {
    return (
      <section className="mq-empty-state" style={{ padding: "48px 24px" }}>
        <Stethoscope size={36} color="#4c8f83" />
        <h4>No Active Consultation</h4>
        <p style={{ maxWidth: 440, margin: "8px auto 0" }}>
          Call the next eligible waiting patient from the consultation queue to
          start a consultation and record prescription notes.
        </p>
        <div
          style={{
            marginTop: 18,
            display: "flex",
            gap: 10,
            justifyContent: "center",
            flexWrap: "wrap",
          }}
        >
          {nextEligible && (
            <button
              type="button"
              className="mq-btn mq-btn-primary"
              disabled={actionBusy}
              onClick={onCallNext}
            >
              <PhoneCall size={15} /> Call Next ({nextEligible.tokenDisplay})
            </button>
          )}
          <button
            type="button"
            className="mq-btn mq-btn-secondary"
            onClick={onBackToQueue}
          >
            <Users size={15} /> Open Consultation Queue
          </button>
        </div>
      </section>
    );
  }

  return (
    <ConsultationWorkspaceForm
      key={appointment.id}
      appointment={appointment}
      actionBusy={actionBusy}
      onStartConsultation={onStartConsultation}
      onCompleteConsultation={onCompleteConsultation}
      onBackToQueue={onBackToQueue}
    />
  );
}

export default ConsultationWorkspace;
