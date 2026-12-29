import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Bell,
  CalendarClock,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  Loader2,
  SlidersHorizontal,
  Stethoscope,
  Users,
  X,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import DashboardLayout from "../layouts/DashboardLayout";
import DoctorOverview from "../components/doctor/DoctorOverview";
import ConsultationQueue from "../components/doctor/ConsultationQueue";
import ConsultationWorkspace from "../components/doctor/ConsultationWorkspace";
import DoctorSchedule from "../components/doctor/DoctorSchedule";
import AvailabilitySettings from "../components/doctor/AvailabilitySettings";
import SessionNotes from "../components/doctor/SessionNotes";
import DoctorNotifications from "../components/doctor/DoctorNotifications";
import { extractApiErrorMessage } from "../services/api";
import {
  callNextPatient,
  completeConsultation,
  getConsultationRecord,
  getDoctorAvailabilityById,
  getDoctorProfileById,
  getDoctorQueue,
  getDoctorQueueSummary,
  getNotifications,
  getUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNoShow,
  markNotificationAsRead,
  startConsultation,
} from "../services/doctorService";
import { toLocalIsoDate } from "../utils/patientFormatters";
import "./PatientDashboard.css";
import "./DoctorDashboard.css";

const POLL_INTERVAL_MS = 15000;

function DoctorDashboard() {
  const { user } = useAuth();
  const [activeSection, setActiveSection] = useState("overview");
  const [selectedDate, setSelectedDate] = useState(() =>
    toLocalIsoDate(new Date())
  );

  const [queue, setQueue] = useState([]);
  const [summary, setSummary] = useState(null);
  const [queueLoading, setQueueLoading] = useState(true);
  const [queueRefreshing, setQueueRefreshing] = useState(false);
  const [queueError, setQueueError] = useState("");

  const [doctorProfile, setDoctorProfile] = useState(null);
  const [availability, setAvailability] = useState(null);
  const [profileLoading, setProfileLoading] = useState(true);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsLoading, setNotificationsLoading] = useState(true);
  const [notificationsError, setNotificationsError] = useState("");
  const [notificationBusy, setNotificationBusy] = useState(false);

  const [activeConsultationId, setActiveConsultationId] = useState(null);
  const [savedConsultationRecord, setSavedConsultationRecord] = useState(null);
  const [actionBusyId, setActionBusyId] = useState(null);
  const [noShowTarget, setNoShowTarget] = useState(null);
  const [toast, setToast] = useState("");
  const toastTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        window.clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const showToast = useCallback((message) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast("");
    }, 3400);
  }, []);

  const refreshQueueData = useCallback(
    async (dateOverride, { silent = false } = {}) => {
      const targetDate = dateOverride || selectedDate;
      if (silent) {
        setQueueRefreshing(true);
      } else {
        setQueueLoading(true);
      }
      setQueueError("");
      try {
        const [queueList, summaryData] = await Promise.all([
          getDoctorQueue(targetDate),
          getDoctorQueueSummary(targetDate),
        ]);
        setQueue(queueList);
        setSummary(summaryData);
      } catch (err) {
        setQueueError(
          extractApiErrorMessage(err, "Unable to load consultation queue.")
        );
      } finally {
        setQueueLoading(false);
        setQueueRefreshing(false);
      }
    },
    [selectedDate]
  );

  const refreshNotifications = useCallback(async () => {
    setNotificationsLoading(true);
    setNotificationsError("");
    try {
      const [pageData, countData] = await Promise.all([
        getNotifications(0, 30),
        getUnreadNotificationCount(),
      ]);
      setNotifications(Array.isArray(pageData?.content) ? pageData.content : []);
      setUnreadCount(
        typeof countData?.unreadCount === "number" ? countData.unreadCount : 0
      );
    } catch (err) {
      setNotificationsError(
        extractApiErrorMessage(err, "Unable to load notifications.")
      );
    } finally {
      setNotificationsLoading(false);
    }
  }, []);

  // Load queue & summary whenever selectedDate changes, plus periodic background polling.
  useEffect(() => {
    let active = true;

    const loadQueue = async (silent = false) => {
      if (silent && !active) return;
      try {
        const [queueList, summaryData] = await Promise.all([
          getDoctorQueue(selectedDate),
          getDoctorQueueSummary(selectedDate),
        ]);
        if (!active) return;
        setQueue(queueList);
        setSummary(summaryData);
        setQueueError("");
      } catch (err) {
        if (!active) return;
        setQueueError(
          extractApiErrorMessage(err, "Unable to load consultation queue.")
        );
      } finally {
        if (active) {
          setQueueLoading(false);
          setQueueRefreshing(false);
        }
      }
    };

    loadQueue(false);

    const intervalId = window.setInterval(() => {
      loadQueue(true);
    }, POLL_INTERVAL_MS);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [selectedDate]);

  // Initial notifications load.
  useEffect(() => {
    let active = true;
    const initNotifications = async () => {
      const [pageRes, countRes] = await Promise.allSettled([
        getNotifications(0, 30),
        getUnreadNotificationCount(),
      ]);
      if (!active) return;

      if (pageRes.status === "fulfilled") {
        setNotifications(
          Array.isArray(pageRes.value?.content) ? pageRes.value.content : []
        );
        setNotificationsError("");
      } else {
        setNotificationsError(
          extractApiErrorMessage(
            pageRes.reason,
            "Unable to load notifications."
          )
        );
      }

      if (countRes.status === "fulfilled") {
        setUnreadCount(
          typeof countRes.value?.unreadCount === "number"
            ? countRes.value.unreadCount
            : 0
        );
      }
      setNotificationsLoading(false);
    };
    initNotifications();
    return () => {
      active = false;
    };
  }, []);

  // Load authenticated doctor's profile & weekly schedule once backend returns doctorId in summary.
  const doctorIdFromSummary = summary?.doctorId || null;
  useEffect(() => {
    if (!doctorIdFromSummary) return undefined;
    let active = true;
    const loadMeta = async () => {
      const [profRes, availRes] = await Promise.allSettled([
        getDoctorProfileById(doctorIdFromSummary),
        getDoctorAvailabilityById(doctorIdFromSummary),
      ]);
      if (!active) return;
      if (profRes.status === "fulfilled") {
        setDoctorProfile(profRes.value);
      }
      if (availRes.status === "fulfilled") {
        setAvailability(availRes.value);
      }
      setProfileLoading(false);
    };
    loadMeta();
    return () => {
      active = false;
    };
  }, [doctorIdFromSummary]);

  const doctorName =
    summary?.doctorName ||
    doctorProfile?.fullName ||
    user?.fullName ||
    user?.name ||
    "Doctor";

  const nextEligible = useMemo(
    () =>
      queue.find(
        (apt) => apt.status === "WAITING" || apt.status === "CHECKED_IN"
      ) || null,
    [queue]
  );

  const activeConsultation = useMemo(() => {
    if (activeConsultationId) {
      const found = queue.find(
        (apt) =>
          apt.id === activeConsultationId &&
          (apt.status === "CALLED" || apt.status === "IN_CONSULTATION")
      );
      if (found) return found;
    }
    return (
      queue.find(
        (apt) => apt.status === "IN_CONSULTATION" || apt.status === "CALLED"
      ) || null
    );
  }, [activeConsultationId, queue]);

  const navItems = useMemo(
    () => [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "queue", label: "Consultation Queue", icon: Users },
      { id: "workspace", label: "Consultation", icon: Stethoscope },
      { id: "schedule", label: "Schedule", icon: CalendarClock },
      { id: "notes", label: "Session Notes", icon: ClipboardList },
      { id: "availability", label: "Availability", icon: SlidersHorizontal },
      {
        id: "notifications",
        label: "Notifications",
        icon: Bell,
        badge: unreadCount,
      },
    ],
    [unreadCount]
  );

  const handleCallPatient = useCallback(
    async (appointmentId) => {
      if (actionBusyId) return;
      setActionBusyId(appointmentId);
      try {
        const res = await callNextPatient(appointmentId);
        setActiveConsultationId(res.appointmentId);
        await Promise.all([
          refreshQueueData(selectedDate, { silent: true }),
          refreshNotifications(),
        ]);
        showToast(res.message || `Called token ${res.tokenDisplay}.`);
      } catch (err) {
        showToast(extractApiErrorMessage(err, "Unable to call patient."));
      } finally {
        setActionBusyId(null);
      }
    },
    [actionBusyId, selectedDate, refreshQueueData, refreshNotifications, showToast]
  );

  const handleCallNext = useCallback(async () => {
    const active = queue.find(
      (apt) => apt.status === "CALLED" || apt.status === "IN_CONSULTATION"
    );
    if (active) {
      showToast(
        `Finish or mark No Show for ${active.patientName} (${active.tokenDisplay}) first.`
      );
      return;
    }
    if (!nextEligible) {
      showToast("No waiting or checked-in patients eligible to call.");
      return;
    }
    await handleCallPatient(nextEligible.id);
  }, [queue, nextEligible, handleCallPatient, showToast]);

  const handleStartConsultation = useCallback(
    async (appointmentId) => {
      if (actionBusyId) return;
      setActionBusyId(appointmentId);
      try {
        const res = await startConsultation(appointmentId);
        setSavedConsultationRecord(null);
        setActiveConsultationId(res.appointmentId);
        await refreshQueueData(selectedDate, { silent: true });
        setActiveSection("workspace");
        showToast(res.message || `Consultation started (${res.tokenDisplay}).`);
      } catch (err) {
        showToast(extractApiErrorMessage(err, "Unable to start consultation."));
      } finally {
        setActionBusyId(null);
      }
    },
    [actionBusyId, selectedDate, refreshQueueData, showToast]
  );

  const handleCompleteConsultation = useCallback(
    async (appointmentId, notes) => {
      if (actionBusyId) return;
      setActionBusyId(appointmentId);
      try {
        const res = await completeConsultation(appointmentId, notes);
        setActiveConsultationId(null);
        let fetchedRecord = null;
        try {
          fetchedRecord = await getConsultationRecord(appointmentId);
        } catch {
          fetchedRecord = null;
        }
        await Promise.all([
          refreshQueueData(selectedDate, { silent: true }),
          refreshNotifications(),
        ]);
        if (fetchedRecord) {
          setSavedConsultationRecord(fetchedRecord);
          setActiveSection("workspace");
        } else {
          setActiveSection("queue");
        }
        showToast(
          res.message ||
            "Consultation saved successfully. Prescription PDF ready."
        );
      } catch (err) {
        showToast(
          extractApiErrorMessage(err, "Unable to complete consultation.")
        );
      } finally {
        setActionBusyId(null);
      }
    },
    [actionBusyId, selectedDate, refreshQueueData, refreshNotifications, showToast]
  );

  const handleConfirmNoShow = useCallback(async () => {
    if (!noShowTarget || actionBusyId) return;
    setActionBusyId(noShowTarget.id);
    try {
      const res = await markNoShow(noShowTarget.id);
      if (activeConsultationId === noShowTarget.id) {
        setActiveConsultationId(null);
      }
      setNoShowTarget(null);
      await refreshQueueData(selectedDate, { silent: true });
      showToast(res.message || `Marked ${res.tokenDisplay} as No Show.`);
    } catch (err) {
      showToast(extractApiErrorMessage(err, "Unable to mark patient as No Show."));
    } finally {
      setActionBusyId(null);
    }
  }, [
    noShowTarget,
    actionBusyId,
    activeConsultationId,
    selectedDate,
    refreshQueueData,
    showToast,
  ]);

  const handleOpenWorkspace = useCallback((appointmentId) => {
    setSavedConsultationRecord(null);
    setActiveConsultationId(appointmentId);
    setActiveSection("workspace");
  }, []);

  const handleMarkAllRead = useCallback(async () => {
    if (notificationBusy || unreadCount === 0) return;
    setNotificationBusy(true);
    try {
      await markAllNotificationsAsRead();
      await refreshNotifications();
      showToast("All notifications marked as read.");
    } catch (err) {
      showToast(
        extractApiErrorMessage(err, "Unable to mark notifications as read.")
      );
    } finally {
      setNotificationBusy(false);
    }
  }, [notificationBusy, unreadCount, refreshNotifications, showToast]);

  const handleMarkRead = useCallback(
    async (id) => {
      if (notificationBusy) return;
      setNotificationBusy(true);
      try {
        await markNotificationAsRead(id);
        await refreshNotifications();
        showToast("Notification marked as read.");
      } catch (err) {
        showToast(
          extractApiErrorMessage(err, "Unable to update notification.")
        );
      } finally {
        setNotificationBusy(false);
      }
    },
    [notificationBusy, refreshNotifications, showToast]
  );

  const handleDateChange = useCallback((nextDate) => {
    setQueueLoading(true);
    setSelectedDate(nextDate);
  }, []);

  const departmentLabel =
    summary?.departmentName || doctorProfile?.departmentName || "Clinic";
  const roomLabel = summary?.roomNumber || doctorProfile?.roomNumber;

  const sectionSubtitles = {
    overview: roomLabel ? `${departmentLabel} · ${roomLabel}` : departmentLabel,
    queue: "Call, start, complete consultations & manage No Shows",
    workspace: "Active consultation details & session notes",
    schedule: "Weekly clinic hours & booked appointments",
    notes: "Completed consultations for the selected date",
    availability: "Doctor profile & weekly clinic schedule",
    notifications: "Queue events, bookings & consultation updates",
  };

  return (
    <DashboardLayout
      title="Doctor Dashboard"
      subtitle={sectionSubtitles[activeSection] || "Consultation workspace"}
      navItems={navItems}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      userNameOverride={doctorName}
    >
      {activeSection === "overview" && (
        <DoctorOverview
          doctorName={doctorName}
          doctorProfile={doctorProfile}
          summary={summary}
          queue={queue}
          selectedDate={selectedDate}
          isLoading={queueLoading}
          error={queueError}
          actionBusy={Boolean(actionBusyId)}
          onRetry={() => refreshQueueData(selectedDate, { silent: false })}
          onNavigate={setActiveSection}
          onCallNext={handleCallNext}
          onStartConsultation={handleStartConsultation}
          onOpenWorkspace={handleOpenWorkspace}
        />
      )}

      {activeSection === "queue" && (
        <ConsultationQueue
          queue={queue}
          selectedDate={selectedDate}
          onDateChange={handleDateChange}
          isLoading={queueLoading}
          isRefreshing={queueRefreshing}
          error={queueError}
          actionBusyId={actionBusyId}
          onRefresh={() => refreshQueueData(selectedDate, { silent: true })}
          onCallNext={handleCallNext}
          onCallPatient={handleCallPatient}
          onStartConsultation={handleStartConsultation}
          onCompleteConsultation={(id) => handleCompleteConsultation(id)}
          onOpenWorkspace={handleOpenWorkspace}
          onRequestNoShow={setNoShowTarget}
        />
      )}

      {activeSection === "workspace" && (
        <ConsultationWorkspace
          appointment={activeConsultation}
          savedRecord={savedConsultationRecord}
          nextEligible={nextEligible}
          actionBusy={Boolean(actionBusyId)}
          onCallNext={handleCallNext}
          onStartConsultation={handleStartConsultation}
          onCompleteConsultation={handleCompleteConsultation}
          onBackToQueue={() => {
            setSavedConsultationRecord(null);
            setActiveSection("queue");
          }}
          onViewNotes={() => {
            setSavedConsultationRecord(null);
            setActiveSection("notes");
          }}
          onNotify={showToast}
        />
      )}

      {activeSection === "schedule" && (
        <DoctorSchedule
          selectedDate={selectedDate}
          onDateChange={handleDateChange}
          queue={queue}
          queueLoading={queueLoading}
          availability={availability}
          onOpenAvailability={() => setActiveSection("availability")}
        />
      )}

      {activeSection === "notes" && (
        <SessionNotes
          queue={queue}
          selectedDate={selectedDate}
          onDateChange={handleDateChange}
          isLoading={queueLoading}
          onNotify={showToast}
        />
      )}

      {activeSection === "availability" && (
        <AvailabilitySettings
          doctorName={doctorName}
          doctorProfile={doctorProfile}
          availability={availability}
          isLoading={profileLoading}
        />
      )}

      {activeSection === "notifications" && (
        <DoctorNotifications
          notifications={notifications}
          unreadCount={unreadCount}
          isLoading={notificationsLoading}
          error={notificationsError}
          busy={notificationBusy}
          onRefresh={refreshNotifications}
          onMarkAllRead={handleMarkAllRead}
          onMarkRead={handleMarkRead}
        />
      )}

      {/* No Show Confirmation Modal */}
      {noShowTarget && (
        <div
          className="mq-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm No Show"
        >
          <div className="mq-modal-card" style={{ maxWidth: 440 }}>
            <div className="mq-modal-head">
              <div>
                <h3>Mark Patient as No Show?</h3>
                <p>
                  {noShowTarget.patientName} · Token {noShowTarget.tokenDisplay}
                </p>
              </div>
              <button
                type="button"
                className="mq-icon-close"
                aria-label="Close modal"
                disabled={Boolean(actionBusyId)}
                onClick={() => setNoShowTarget(null)}
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: 13.5, color: "#627473", lineHeight: 1.6 }}>
              This will mark the appointment as <strong>No Show</strong> on the
              backend and free the queue so you can call the next waiting
              patient.
            </p>
            <div className="mq-wizard-footer" style={{ marginTop: 0 }}>
              <button
                type="button"
                className="mq-btn mq-btn-secondary"
                disabled={Boolean(actionBusyId)}
                onClick={() => setNoShowTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="mq-btn mq-btn-danger-outline"
                disabled={Boolean(actionBusyId)}
                onClick={handleConfirmNoShow}
              >
                {actionBusyId === noShowTarget.id ? (
                  <>
                    <Loader2 size={14} className="mq-spin" /> Saving...
                  </>
                ) : (
                  "Confirm No Show"
                )}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Toast */}
      <AnimatePresence>
        {toast && (
          <motion.div
            className="mq-toast"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0, y: 18 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 18 }}
            transition={{ duration: 0.2 }}
          >
            <CheckCircle2 size={17} color="#72b7a8" />
            <span>{toast}</span>
          </motion.div>
        )}
      </AnimatePresence>
    </DashboardLayout>
  );
}

export default DoctorDashboard;
