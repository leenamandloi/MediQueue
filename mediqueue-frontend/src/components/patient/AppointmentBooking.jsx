import { useEffect, useMemo, useState } from "react";
import { motion } from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  Check,
  CheckCircle2,
  Clock3,
  Loader2,
  MapPin,
  RefreshCw,
  Search,
  Stethoscope,
  Ticket,
} from "lucide-react";
import { extractApiErrorMessage } from "../../services/api";
import {
  bookAppointment,
  getDoctorAvailability,
  getDoctorBookedSlots,
  getDoctors,
  getDoctorsByDepartment,
} from "../../services/patientService";
import {
  VISIT_TYPES,
  buildSlotsFromAvailability,
  formatAppointmentDate,
  formatAvailabilityStatus,
  formatFee,
  formatTimeLabel,
  getDoctorTone,
  getInitials,
  getUpcomingDateOptions,
} from "../../utils/patientFormatters";

function AppointmentBooking({
  departments,
  departmentsLoading,
  departmentsError,
  onReloadDepartments,
  onBookingCreated,
  onTrackToken,
  onViewAppointments,
}) {
  const dateOptions = useMemo(() => getUpcomingDateOptions(7), []);

  const [step, setStep] = useState(1);
  const [departmentFilter, setDepartmentFilter] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [doctors, setDoctors] = useState([]);
  const [doctorsLoading, setDoctorsLoading] = useState(true);
  const [doctorsError, setDoctorsError] = useState("");

  const [selectedDoctor, setSelectedDoctor] = useState(null);
  const [availability, setAvailability] = useState(null);
  const [availabilityLoading, setAvailabilityLoading] = useState(false);
  const [availabilityError, setAvailabilityError] = useState("");
  const [bookedTimes, setBookedTimes] = useState(() => new Set());

  const [selectedDate, setSelectedDate] = useState(dateOptions[0].iso);
  const [selectedTime, setSelectedTime] = useState("");
  const [visitType, setVisitType] = useState(VISIT_TYPES[0]);
  const [reason, setReason] = useState("");
  const [formError, setFormError] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [confirmedAppointment, setConfirmedAppointment] = useState(null);

  const loadDoctorsForFilter = async (deptFilter) => {
    setDoctorsLoading(true);
    setDoctorsError("");
    try {
      const list =
        deptFilter === "all"
          ? await getDoctors()
          : await getDoctorsByDepartment(deptFilter);
      setDoctors(list);
      setSelectedDoctor((prev) => {
        if (prev && list.some((d) => d.id === prev.id)) {
          return list.find((d) => d.id === prev.id) || prev;
        }
        return list.find((d) => d.acceptingAppointments !== false) || list[0] || null;
      });
    } catch (err) {
      setDoctorsError(
        extractApiErrorMessage(err, "Unable to load doctors from the server.")
      );
      setDoctors([]);
    } finally {
      setDoctorsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    const fetchList = async () => {
      setDoctorsLoading(true);
      setDoctorsError("");
      try {
        const list =
          departmentFilter === "all"
            ? await getDoctors()
            : await getDoctorsByDepartment(departmentFilter);
        if (!active) return;
        setDoctors(list);
        setSelectedDoctor((prev) => {
          if (prev && list.some((d) => d.id === prev.id)) {
            return list.find((d) => d.id === prev.id) || prev;
          }
          return (
            list.find(
              (d) =>
                d.acceptingAppointments !== false &&
                d.availabilityStatus !== "UNAVAILABLE"
            ) ||
            list.find((d) => d.acceptingAppointments !== false) ||
            list[0] ||
            null
          );
        });
      } catch (err) {
        if (!active) return;
        setDoctorsError(
          extractApiErrorMessage(err, "Unable to load doctors from the server.")
        );
        setDoctors([]);
      } finally {
        if (active) setDoctorsLoading(false);
      }
    };
    fetchList();
    return () => {
      active = false;
    };
  }, [departmentFilter]);

  const fetchBookedSlots = async (doctorId, isoDate) => {
    if (!doctorId || !isoDate) {
      setBookedTimes(new Set());
      return;
    }
    try {
      const list = await getDoctorBookedSlots(doctorId, isoDate);
      const normalized = new Set(
        list.map((t) => {
          const s = String(t);
          return s.length === 5 ? `${s}:00` : s;
        })
      );
      setBookedTimes(normalized);
    } catch {
      setBookedTimes(new Set());
    }
  };

  const fetchAvailability = async (doctorId, isoDate = selectedDate) => {
    if (!doctorId) return;
    setAvailabilityLoading(true);
    setAvailabilityError("");
    setAvailability(null);
    try {
      const [data] = await Promise.all([
        getDoctorAvailability(doctorId),
        fetchBookedSlots(doctorId, isoDate),
      ]);
      setAvailability(data);
    } catch (err) {
      setAvailabilityError(
        extractApiErrorMessage(
          err,
          "Unable to load this doctor's schedule from the server."
        )
      );
    } finally {
      setAvailabilityLoading(false);
    }
  };

  const filteredDoctors = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return doctors.filter((doc) => {
      if (!q) return true;
      return (
        String(doc.fullName || "").toLowerCase().includes(q) ||
        String(doc.departmentName || "").toLowerCase().includes(q) ||
        String(doc.specialization || "").toLowerCase().includes(q) ||
        String(doc.title || "").toLowerCase().includes(q)
      );
    });
  }, [doctors, searchQuery]);

  const workingDayCodes = useMemo(() => {
    if (!Array.isArray(availability?.weeklySchedule)) return new Set();
    return new Set(
      availability.weeklySchedule
        .filter((s) => s.workingDay !== false)
        .map((s) => s.dayOfWeek)
    );
  }, [availability]);

  const slotInfo = useMemo(
    () => buildSlotsFromAvailability(availability, selectedDate),
    [availability, selectedDate]
  );

  const handleSelectDoctor = (doc) => {
    setSelectedDoctor(doc);
    setSelectedTime("");
    setFormError("");
  };

  const handleProceedToStep2 = async () => {
    if (!selectedDoctor) {
      setFormError("Please select a doctor to continue.");
      return;
    }
    if (selectedDoctor.acceptingAppointments === false) {
      setFormError(
        `${selectedDoctor.fullName} is currently not accepting new appointments.`
      );
      return;
    }
    if (selectedDoctor.availabilityStatus === "UNAVAILABLE") {
      setFormError(`${selectedDoctor.fullName} is currently unavailable.`);
      return;
    }
    setFormError("");
    setSelectedTime("");
    setStep(2);
    await fetchAvailability(selectedDoctor.id, selectedDate);
  };

  const handleSelectDate = async (dateIso) => {
    setSelectedDate(dateIso);
    setSelectedTime("");
    setFormError("");
    if (selectedDoctor?.id) {
      await fetchBookedSlots(selectedDoctor.id, dateIso);
    }
  };

  const handleNextFromStep2 = () => {
    if (availability && availability.acceptingAppointments === false) {
      setFormError(
        `${selectedDoctor?.fullName || "This doctor"} is currently not accepting new appointments.`
      );
      return;
    }
    if (!selectedTime) {
      setFormError("Please choose an available time slot to continue.");
      return;
    }
    setFormError("");
    setStep(3);
  };

  const handleConfirm = async () => {
    if (isSubmitting || !selectedDoctor) return;
    const trimmedReason = reason.trim();
    if (!trimmedReason) {
      setFormError("Please add a brief reason for your visit.");
      return;
    }
    setFormError("");
    setIsSubmitting(true);

    try {
      const created = await bookAppointment({
        doctorId: selectedDoctor.id,
        departmentId: selectedDoctor.departmentId,
        appointmentDate: selectedDate,
        appointmentTime: selectedTime,
        visitType,
        reason: trimmedReason,
      });
      setConfirmedAppointment(created);
      if (typeof onBookingCreated === "function") {
        await onBookingCreated(created);
      }
    } catch (err) {
      const fieldErrors = err?.response?.data?.fieldErrors;
      if (fieldErrors && typeof fieldErrors === "object") {
        const firstFieldMsg = Object.values(fieldErrors)[0];
        setFormError(
          firstFieldMsg ||
            extractApiErrorMessage(err, "Unable to complete booking.")
        );
      } else {
        setFormError(
          extractApiErrorMessage(
            err,
            "Unable to complete booking. Please verify your selected slot."
          )
        );
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBookAnother = () => {
    setConfirmedAppointment(null);
    setStep(1);
    setSelectedTime("");
    setReason("");
    setFormError("");
    setAvailability(null);
    setAvailabilityError("");
  };

  if (confirmedAppointment) {
    return (
      <motion.section
        className="mq-confirm-card"
        initial={{ opacity: 0, scale: 0.97 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.3 }}
      >
        <div className="mq-confirm-icon">
          <CheckCircle2 size={32} />
        </div>
        <h3 style={{ fontSize: 22, fontWeight: 800, color: "#173f46" }}>
          Appointment Confirmed!
        </h3>
        <p
          style={{
            marginTop: 8,
            fontSize: 13.5,
            color: "#627473",
            lineHeight: 1.6,
          }}
        >
          Your appointment has been saved and your digital queue token is ready
          to track.
        </p>

        <div className="mq-confirm-token">
          <small>Your Digital Token</small>
          <strong>{confirmedAppointment.tokenDisplay}</strong>
        </div>

        <div className="mq-summary-box" style={{ textAlign: "left" }}>
          <div className="mq-summary-row">
            <span>Appointment Code</span>
            <strong>{confirmedAppointment.appointmentCode}</strong>
          </div>
          <div className="mq-summary-row">
            <span>Doctor</span>
            <strong>
              {confirmedAppointment.doctorName} (
              {confirmedAppointment.departmentName})
            </strong>
          </div>
          <div className="mq-summary-row">
            <span>Date &amp; Time</span>
            <strong>
              {formatAppointmentDate(confirmedAppointment.appointmentDate)} ·{" "}
              {formatTimeLabel(confirmedAppointment.appointmentTime)}
            </strong>
          </div>
          <div className="mq-summary-row">
            <span>Room</span>
            <strong>{confirmedAppointment.roomNumber || "Room TBD"}</strong>
          </div>
          <div className="mq-summary-row">
            <span>Visit Type</span>
            <strong>{confirmedAppointment.visitType}</strong>
          </div>
        </div>

        <div className="mq-confirm-actions">
          <button
            type="button"
            className="mq-btn mq-btn-primary"
            onClick={() => onTrackToken(confirmedAppointment.id)}
          >
            <Ticket size={16} /> Track Live Queue
          </button>
          <button
            type="button"
            className="mq-btn mq-btn-secondary"
            onClick={onViewAppointments}
          >
            View Appointments
          </button>
          <button
            type="button"
            className="mq-btn mq-btn-mint"
            onClick={handleBookAnother}
          >
            Book Another
          </button>
        </div>
      </motion.section>
    );
  }

  return (
    <>
      {/* Wizard Progress */}
      <div className="mq-wizard-steps" aria-label="Booking steps">
        {[
          { num: 1, title: "Choose Doctor" },
          { num: 2, title: "Date & Time Slot" },
          { num: 3, title: "Details & Confirm" },
        ].map((item) => {
          const isActive = step === item.num;
          const isCompleted = step > item.num;
          return (
            <div
              key={item.num}
              className={`mq-wizard-step${isActive ? " active" : ""}${
                isCompleted ? " completed" : ""
              }`}
            >
              <span className="mq-wizard-step-num">
                {isCompleted ? <Check size={14} /> : item.num}
              </span>
              <span>{item.title}</span>
            </div>
          );
        })}
      </div>

      {/* Step 1: Department & Doctor */}
      {step === 1 && (
        <article className="dash-panel">
          <div className="dash-panel-header">
            <h3>Select a Department &amp; Doctor</h3>
            <span className="dash-panel-badge">
              {doctorsLoading
                ? "Loading..."
                : `${filteredDoctors.length} found`}
            </span>
          </div>

          {departmentsError && (
            <div className="mq-inline-banner" role="alert" style={{ marginBottom: 14 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <AlertCircle size={16} />
                {departmentsError}
              </span>
              <button
                type="button"
                className="mq-btn mq-btn-secondary mq-btn-sm"
                onClick={onReloadDepartments}
              >
                <RefreshCw size={14} /> Retry
              </button>
            </div>
          )}

          <div className="mq-filter-toolbar" style={{ marginBottom: 16 }}>
            <div className="mq-chip-row" role="tablist" aria-label="Departments">
              <button
                type="button"
                role="tab"
                aria-selected={departmentFilter === "all"}
                className={`mq-chip${departmentFilter === "all" ? " active" : ""}`}
                onClick={() => setDepartmentFilter("all")}
              >
                All Departments
              </button>
              {!departmentsLoading &&
                departments.map((dept) => (
                  <button
                    key={dept.id}
                    type="button"
                    role="tab"
                    aria-selected={departmentFilter === dept.id}
                    className={`mq-chip${
                      departmentFilter === dept.id ? " active" : ""
                    }`}
                    onClick={() => setDepartmentFilter(dept.id)}
                  >
                    {dept.name}
                  </button>
                ))}
            </div>

            <div className="mq-search-wrap">
              <Search size={16} className="mq-search-icon" />
              <input
                type="text"
                className="mq-search-input"
                placeholder="Search doctor or specialty..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
              />
            </div>
          </div>

          {doctorsLoading ? (
            <div className="mq-loading-panel">
              <Loader2 size={20} className="mq-spin" />
              <span>Loading doctors...</span>
            </div>
          ) : doctorsError ? (
            <div className="mq-inline-banner" role="alert">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <AlertCircle size={16} />
                {doctorsError}
              </span>
              <button
                type="button"
                className="mq-btn mq-btn-secondary mq-btn-sm"
                onClick={() => loadDoctorsForFilter(departmentFilter)}
              >
                <RefreshCw size={14} /> Retry
              </button>
            </div>
          ) : filteredDoctors.length === 0 ? (
            <div className="mq-empty-state">
              <Search size={26} color="#4c8f83" />
              <h4>No doctors available</h4>
              <p>
                No doctors were found for the selected department or search
                query.
              </p>
            </div>
          ) : (
            <div className="mq-doctor-grid">
              {filteredDoctors.map((doc, idx) => {
                const isSelected = selectedDoctor?.id === doc.id;
                const accepting =
                  doc.acceptingAppointments !== false &&
                  doc.availabilityStatus !== "UNAVAILABLE";
                const availClass = !doc.acceptingAppointments
                  ? "paused"
                  : doc.availabilityStatus === "UNAVAILABLE"
                    ? "unavailable"
                    : "available";
                const availLabel = !doc.acceptingAppointments
                  ? "Not accepting bookings"
                  : formatAvailabilityStatus(doc.availabilityStatus);

                return (
                  <article
                    key={doc.id}
                    className={`mq-doctor-card${isSelected ? " selected" : ""}`}
                  >
                    <div className="mq-doc-head">
                      <span className={`mq-doc-avatar ${getDoctorTone(idx)}`}>
                        {getInitials(doc.fullName)}
                      </span>
                      <div>
                        <h4>{doc.fullName}</h4>
                        <p>
                          {doc.specialization || doc.departmentName}
                          {doc.departmentName &&
                          doc.specialization &&
                          doc.specialization !== doc.departmentName
                            ? ` · ${doc.departmentName}`
                            : ""}
                        </p>
                        <span className={`mq-doc-availability ${availClass}`}>
                          {availLabel}
                        </span>
                      </div>
                    </div>

                    {doc.bio && <p className="mq-doc-about">{doc.bio}</p>}

                    <div className="mq-doc-meta">
                      <span>
                        <Stethoscope size={12} />{" "}
                        {doc.experienceYears
                          ? `${doc.experienceYears} yrs exp`
                          : doc.title || "Specialist"}
                      </span>
                      <span>
                        <MapPin size={12} /> {doc.roomNumber || "Room TBD"}
                      </span>
                      <span>
                        <Clock3 size={12} />{" "}
                        {doc.averageConsultationMinutes
                          ? `~${doc.averageConsultationMinutes} min/visit`
                          : "Duration TBD"}
                      </span>
                      <span>
                        <CalendarDays size={12} /> {doc.departmentFloor || doc.departmentCode}
                      </span>
                    </div>

                    <div className="mq-doc-foot">
                      <div className="mq-doc-fee">
                        <strong>{formatFee(doc.consultationFee)}</strong>
                        <small>{doc.departmentName}</small>
                      </div>

                      <button
                        type="button"
                        disabled={!accepting}
                        className={`mq-btn mq-btn-sm ${
                          isSelected ? "mq-btn-primary" : "mq-btn-mint"
                        }`}
                        onClick={() => handleSelectDoctor(doc)}
                      >
                        {isSelected ? (
                          <>
                            <Check size={14} /> Selected
                          </>
                        ) : accepting ? (
                          "Select"
                        ) : doc.availabilityStatus === "UNAVAILABLE" ? (
                          "Unavailable"
                        ) : (
                          "Paused"
                        )}
                      </button>
                    </div>
                  </article>
                );
              })}
            </div>
          )}

          {formError && (
            <div className="auth-alert error" style={{ marginTop: 16 }} role="alert">
              <span>{formError}</span>
            </div>
          )}

          <div className="mq-wizard-footer">
            <span style={{ fontSize: 13, color: "#627473" }}>
              Selected:{" "}
              <strong style={{ color: "#173f46" }}>
                {selectedDoctor
                  ? `${selectedDoctor.fullName} (${selectedDoctor.departmentName})`
                  : "None"}
              </strong>
            </span>
            <button
              type="button"
              className="mq-btn mq-btn-primary"
              disabled={!selectedDoctor || doctorsLoading}
              onClick={handleProceedToStep2}
            >
              Choose Date &amp; Time <ArrowRight size={16} />
            </button>
          </div>
        </article>
      )}

      {/* Step 2: Date & Time */}
      {step === 2 && selectedDoctor && (
        <article className="dash-panel">
          <div className="dash-panel-header">
            <h3>Pick a Date &amp; Time Slot</h3>
            <span className="dash-panel-badge">
              {selectedDoctor.fullName} · {selectedDoctor.roomNumber || "Room TBD"}
            </span>
          </div>

          {availabilityLoading ? (
            <div className="mq-loading-panel">
              <Loader2 size={20} className="mq-spin" />
              <span>Fetching doctor availability...</span>
            </div>
          ) : availabilityError ? (
            <div className="mq-inline-banner" role="alert">
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <AlertCircle size={16} />
                {availabilityError}
              </span>
              <button
                type="button"
                className="mq-btn mq-btn-secondary mq-btn-sm"
                onClick={() => fetchAvailability(selectedDoctor.id)}
              >
                <RefreshCw size={14} /> Retry
              </button>
            </div>
          ) : (
            <>
              {availability?.acceptingAppointments === false && (
                <div className="mq-inline-banner" role="alert" style={{ marginBottom: 16 }}>
                  <span>
                    {selectedDoctor.fullName} is currently not accepting new
                    appointments. Please choose another doctor.
                  </span>
                </div>
              )}

              <div style={{ marginBottom: 20 }}>
                <div className="mq-slot-group-title">
                  Select date (dashed dates have no scheduled working hours)
                </div>
                <div className="mq-date-strip">
                  {dateOptions.map((opt) => {
                    const isWorking = workingDayCodes.has(opt.dayCode);
                    return (
                      <button
                        key={opt.iso}
                        type="button"
                        className={`mq-date-btn${
                          selectedDate === opt.iso ? " selected" : ""
                        }${!isWorking ? " non-working" : ""}`}
                        onClick={() => handleSelectDate(opt.iso)}
                      >
                        <small>{opt.shortLabel}</small>
                        <strong>{opt.dayNumber}</strong>
                        <span>{opt.month}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {!slotInfo.isWorkingDay ? (
                <div className="mq-empty-state">
                  <CalendarDays size={26} color="#4c8f83" />
                  <h4>No working hours on this day</h4>
                  <p>{slotInfo.note || "Please select another date."}</p>
                </div>
              ) : (
                <>
                  {slotInfo.morningSlots.length > 0 && (
                    <div className="mq-slot-group">
                      <div className="mq-slot-group-title">Morning slots</div>
                      <div className="mq-slot-grid">
                        {slotInfo.morningSlots.map((slot) => {
                          const isBooked = bookedTimes.has(slot.value);
                          return (
                            <button
                              key={slot.value}
                              type="button"
                              disabled={slot.isPast || isBooked}
                              className={`mq-slot-btn${
                                selectedTime === slot.value ? " selected" : ""
                              }`}
                              onClick={() => {
                                setSelectedTime(slot.value);
                                setFormError("");
                              }}
                            >
                              {isBooked ? `${slot.label} (Booked)` : slot.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {slotInfo.afternoonSlots.length > 0 && (
                    <div className="mq-slot-group">
                      <div className="mq-slot-group-title">Afternoon slots</div>
                      <div className="mq-slot-grid">
                        {slotInfo.afternoonSlots.map((slot) => {
                          const isBooked = bookedTimes.has(slot.value);
                          return (
                            <button
                              key={slot.value}
                              type="button"
                              disabled={slot.isPast || isBooked}
                              className={`mq-slot-btn${
                                selectedTime === slot.value ? " selected" : ""
                              }`}
                              onClick={() => {
                                setSelectedTime(slot.value);
                                setFormError("");
                              }}
                            >
                              {isBooked ? `${slot.label} (Booked)` : slot.label}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {slotInfo.morningSlots.length === 0 &&
                    slotInfo.afternoonSlots.length === 0 && (
                      <div className="mq-empty-state">
                        <Clock3 size={26} color="#4c8f83" />
                        <h4>No slots published for this date</h4>
                        <p>Try choosing another working day.</p>
                      </div>
                    )}
                </>
              )}
            </>
          )}

          {formError && (
            <div className="auth-alert error" style={{ marginTop: 16 }} role="alert">
              <span>{formError}</span>
            </div>
          )}

          <div className="mq-wizard-footer">
            <button
              type="button"
              className="mq-btn mq-btn-secondary"
              onClick={() => {
                setFormError("");
                setStep(1);
              }}
            >
              <ArrowLeft size={16} /> Back
            </button>
            <button
              type="button"
              className="mq-btn mq-btn-primary"
              disabled={
                availabilityLoading ||
                Boolean(availabilityError) ||
                availability?.acceptingAppointments === false
              }
              onClick={handleNextFromStep2}
            >
              Continue to Details <ArrowRight size={16} />
            </button>
          </div>
        </article>
      )}

      {/* Step 3: Details & Confirm */}
      {step === 3 && selectedDoctor && (
        <section className="dash-panels-grid">
          <article className="dash-panel">
            <div className="dash-panel-header">
              <h3>Visit Details</h3>
              <span className="dash-panel-badge">Step 3 of 3</span>
            </div>

            <div className="mq-form-grid">
              <div className="mq-field full">
                <label htmlFor="visit-type">Visit Type</label>
                <select
                  id="visit-type"
                  className="mq-select"
                  value={visitType}
                  onChange={(e) => setVisitType(e.target.value)}
                  disabled={isSubmitting}
                >
                  {VISIT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
              </div>

              <div className="mq-field full">
                <label htmlFor="visit-reason">Reason for visit</label>
                <textarea
                  id="visit-reason"
                  className="mq-textarea"
                  maxLength={500}
                  disabled={isSubmitting}
                  placeholder="Briefly describe symptoms, follow-up purpose, or reports to review..."
                  value={reason}
                  onChange={(e) => {
                    setReason(e.target.value);
                    if (formError) setFormError("");
                  }}
                />
              </div>
            </div>

            {formError && (
              <div className="auth-alert error" style={{ marginTop: 14 }} role="alert">
                <span>{formError}</span>
              </div>
            )}

            <div className="mq-wizard-footer">
              <button
                type="button"
                className="mq-btn mq-btn-secondary"
                disabled={isSubmitting}
                onClick={() => {
                  setFormError("");
                  setStep(2);
                }}
              >
                <ArrowLeft size={16} /> Back
              </button>
              <button
                type="button"
                className="mq-btn mq-btn-primary"
                disabled={isSubmitting}
                onClick={handleConfirm}
              >
                {isSubmitting ? (
                  <>
                    <Loader2 size={16} className="mq-spin" /> Booking...
                  </>
                ) : (
                  <>
                    Confirm &amp; Generate Token <Check size={16} />
                  </>
                )}
              </button>
            </div>
          </article>

          <article className="dash-panel">
            <div className="dash-panel-header">
              <h3>Booking Summary</h3>
              <span className="dash-panel-badge">Summary</span>
            </div>

            <div className="mq-summary-box">
              <div className="mq-summary-row">
                <span>Doctor</span>
                <strong>{selectedDoctor.fullName}</strong>
              </div>
              <div className="mq-summary-row">
                <span>Department</span>
                <strong>{selectedDoctor.departmentName}</strong>
              </div>
              <div className="mq-summary-row">
                <span>Room</span>
                <strong>{selectedDoctor.roomNumber || "Room TBD"}</strong>
              </div>
              <div className="mq-summary-row">
                <span>Date</span>
                <strong>
                  <CalendarDays
                    size={13}
                    style={{
                      display: "inline",
                      verticalAlign: "-2px",
                      marginRight: 4,
                    }}
                  />
                  {formatAppointmentDate(selectedDate)}
                </strong>
              </div>
              <div className="mq-summary-row">
                <span>Time Slot</span>
                <strong>{formatTimeLabel(selectedTime)}</strong>
              </div>
              <div className="mq-summary-row">
                <span>Avg Visit Duration</span>
                <strong>
                  {selectedDoctor.averageConsultationMinutes
                    ? `${selectedDoctor.averageConsultationMinutes} min`
                    : "—"}
                </strong>
              </div>
              <div className="mq-summary-row">
                <span>Consultation Fee</span>
                <strong>{formatFee(selectedDoctor.consultationFee)}</strong>
              </div>
            </div>
          </article>
        </section>
      )}
    </>
  );
}

export default AppointmentBooking;
