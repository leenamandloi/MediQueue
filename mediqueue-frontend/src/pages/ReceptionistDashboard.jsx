import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Bell,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  Loader2,
  Search,
  Ticket,
  UserCheck,
  UserPlus,
  X,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import DashboardLayout from "../layouts/DashboardLayout";
import ReceptionistOverview from "../components/receptionist/ReceptionistOverview";
import WalkInRegistration from "../components/receptionist/WalkInRegistration";
import PatientSearch from "../components/receptionist/PatientSearch";
import CheckInDesk from "../components/receptionist/CheckInDesk";
import TokenManagement from "../components/receptionist/TokenManagement";
import DepartmentQueues from "../components/receptionist/DepartmentQueues";
import AppointmentManagement from "../components/receptionist/AppointmentManagement";
import DeskActivityLog from "../components/receptionist/DeskActivityLog";
import ReceptionistNotifications from "../components/receptionist/ReceptionistNotifications";
import { extractApiErrorMessage } from "../services/api";
import {
  checkInAppointment,
  getDepartmentQueues,
  getDepartments,
  getDoctors,
  getNotifications,
  getReceptionistAppointments,
  getUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../services/receptionistService";
import { formatTimeLabel, toLocalIsoDate } from "../utils/patientFormatters";
import "./PatientDashboard.css";
import "./DoctorDashboard.css";
import "./ReceptionistDashboard.css";

const POLL_INTERVAL_MS = 15000;

function ReceptionistDashboard() {
  const { user } = useAuth();
  const [activeSection, setActiveSection] = useState("overview");
  const [selectedDate, setSelectedDate] = useState(() =>
    toLocalIsoDate(new Date())
  );

  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);

  const [appointments, setAppointments] = useState([]);
  const [departmentQueues, setDepartmentQueues] = useState([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataRefreshing, setDataRefreshing] = useState(false);
  const [dataError, setDataError] = useState("");

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsLoading, setNotificationsLoading] = useState(true);
  const [notificationsError, setNotificationsError] = useState("");
  const [notificationBusy, setNotificationBusy] = useState(false);

  const [activities, setActivities] = useState([]);
  const [checkInTarget, setCheckInTarget] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [toast, setToast] = useState("");
  const toastTimerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    };
  }, []);

  const showToast = useCallback((message) => {
    setToast(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToast(""), 3400);
  }, []);

  const pushActivity = useCallback((type, message) => {
    const time = new Date().toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
    });
    setActivities((prev) => [
      {
        id: `act-${Date.now()}-${Math.floor(Math.random() * 1000)}`,
        type,
        message,
        time,
      },
      ...prev,
    ]);
  }, []);

  const refreshDeskData = useCallback(
    async (dateOverride, { silent = false } = {}) => {
      const targetDate = dateOverride || selectedDate;
      if (silent) {
        setDataRefreshing(true);
      } else {
        setDataLoading(true);
      }
      setDataError("");
      try {
        const [aptList, queueList] = await Promise.all([
          getReceptionistAppointments(targetDate),
          getDepartmentQueues(targetDate),
        ]);
        setAppointments(aptList);
        setDepartmentQueues(queueList);
      } catch (err) {
        setDataError(
          extractApiErrorMessage(err, "Unable to load front-desk data.")
        );
      } finally {
        setDataLoading(false);
        setDataRefreshing(false);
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

  // Load static reference lists (departments & doctors) once on mount.
  useEffect(() => {
    let active = true;
    const loadRefData = async () => {
      const [deptRes, docRes] = await Promise.allSettled([
        getDepartments(),
        getDoctors(),
      ]);
      if (!active) return;
      if (deptRes.status === "fulfilled") setDepartments(deptRes.value);
      if (docRes.status === "fulfilled") setDoctors(docRes.value);
    };
    loadRefData();
    return () => {
      active = false;
    };
  }, []);

  // Load appointments & department queues whenever selectedDate changes, plus periodic polling.
  useEffect(() => {
    let active = true;
    const loadDesk = async () => {
      try {
        const [aptList, queueList] = await Promise.all([
          getReceptionistAppointments(selectedDate),
          getDepartmentQueues(selectedDate),
        ]);
        if (!active) return;
        setAppointments(aptList);
        setDepartmentQueues(queueList);
        setDataError("");
      } catch (err) {
        if (!active) return;
        setDataError(
          extractApiErrorMessage(err, "Unable to load front-desk data.")
        );
      } finally {
        if (active) {
          setDataLoading(false);
          setDataRefreshing(false);
        }
      }
    };

    loadDesk();

    const intervalId = window.setInterval(() => {
      loadDesk();
    }, POLL_INTERVAL_MS);

    return () => {
      active = false;
      window.clearInterval(intervalId);
    };
  }, [selectedDate]);

  // Initial notifications load.
  useEffect(() => {
    let active = true;
    const initNotifs = async () => {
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
          extractApiErrorMessage(pageRes.reason, "Unable to load notifications.")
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
    initNotifs();
    return () => {
      active = false;
    };
  }, []);

  const availableDoctorsCount = useMemo(
    () =>
      doctors.filter(
        (doc) =>
          doc.availabilityStatus === "AVAILABLE" &&
          doc.acceptingAppointments !== false
      ).length,
    [doctors]
  );

  const receptionistName = user?.fullName || user?.name || "Receptionist";

  const navItems = useMemo(
    () => [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "walkin", label: "Walk-in Registration", icon: UserPlus },
      { id: "search", label: "Patient Search", icon: Search },
      { id: "checkin", label: "Check-In Desk", icon: UserCheck },
      { id: "tokens", label: "Token Management", icon: Ticket },
      { id: "queues", label: "Department Queues", icon: Building2 },
      { id: "appointments", label: "Appointments", icon: CalendarDays },
      { id: "activity", label: "Desk Activity", icon: ClipboardList },
      {
        id: "notifications",
        label: "Notifications",
        icon: Bell,
        badge: unreadCount,
      },
    ],
    [unreadCount]
  );

  const handleDateChange = useCallback((nextDate) => {
    setDataLoading(true);
    setSelectedDate(nextDate);
  }, []);

  const handleWalkInCreated = useCallback(
    async (created) => {
      pushActivity(
        "Walk-in Registration",
        `Registered ${created.patientName} (${created.patientCode}) and issued ${created.tokenDisplay} for ${created.doctorName}.`
      );
      await Promise.all([
        refreshDeskData(selectedDate, { silent: true }),
        refreshNotifications(),
      ]);
      showToast(`Walk-in registered! Issued Token ${created.tokenDisplay}.`);
    },
    [pushActivity, refreshDeskData, refreshNotifications, selectedDate, showToast]
  );

  const handleConfirmCheckIn = useCallback(async () => {
    if (!checkInTarget || busyId) return;
    setBusyId(checkInTarget.id);
    try {
      const updated = await checkInAppointment(checkInTarget.id);
      pushActivity(
        "Patient Check-in",
        `Checked in ${updated.patientName} (Token ${updated.tokenDisplay}) for ${updated.doctorName}.`
      );
      setCheckInTarget(null);
      await Promise.all([
        refreshDeskData(selectedDate, { silent: true }),
        refreshNotifications(),
      ]);
      showToast(
        `Checked in ${updated.patientName} (${updated.tokenDisplay}).`
      );
    } catch (err) {
      showToast(
        extractApiErrorMessage(err, "Unable to check in this appointment.")
      );
      setCheckInTarget(null);
    } finally {
      setBusyId(null);
    }
  }, [
    checkInTarget,
    busyId,
    pushActivity,
    refreshDeskData,
    refreshNotifications,
    selectedDate,
    showToast,
  ]);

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

  const sectionSubtitles = {
    overview: "Front desk check-in, tokens & live department overview",
    walkin: "Register walk-in patients and issue unique tokens",
    search: "Find patients from appointments by name, code, or token",
    checkin: "Check in arriving patients & prevent duplicates",
    tokens: "Inspect issued tokens by department and date",
    queues: "Monitor active serving tokens & estimated wait times",
    appointments: "Inspect daily appointments and check in patients",
    activity: "Session log of front-desk registrations and check-ins",
    notifications: "Bookings, check-ins, queue updates & cancellations",
  };

  const displayReceptionistName =
    /^demo\s+receptionist$/i.test(String(receptionistName || "").trim())
      ? "Receptionist"
      : receptionistName;

  return (
    <DashboardLayout
      title="Receptionist Dashboard"
      subtitle={sectionSubtitles[activeSection] || "Front desk workspace"}
      navItems={navItems}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      userNameOverride={displayReceptionistName}
    >
      {activeSection === "overview" && (
        <ReceptionistOverview
          receptionistName={displayReceptionistName}
          selectedDate={selectedDate}
          appointments={appointments}
          departmentQueues={departmentQueues}
          activities={activities}
          availableDoctorsCount={availableDoctorsCount}
          totalDoctorsCount={doctors.length}
          isLoading={dataLoading}
          error={dataError}
          onRetry={() => refreshDeskData(selectedDate, { silent: false })}
          onNavigate={setActiveSection}
        />
      )}

      {activeSection === "walkin" && (
        <WalkInRegistration
          departments={departments}
          doctors={doctors}
          selectedDate={selectedDate}
          onWalkInCreated={handleWalkInCreated}
          onGoToQueues={() => setActiveSection("queues")}
          onGoToTokens={() => setActiveSection("tokens")}
        />
      )}

      {activeSection === "search" && (
        <PatientSearch
          appointments={appointments}
          selectedDate={selectedDate}
          isLoading={dataLoading}
          onRegisterWalkIn={() => setActiveSection("walkin")}
          onGoToCheckIn={() => setActiveSection("checkin")}
        />
      )}

      {activeSection === "checkin" && (
        <CheckInDesk
          appointments={appointments}
          selectedDate={selectedDate}
          onDateChange={handleDateChange}
          isLoading={dataLoading}
          isRefreshing={dataRefreshing}
          error={dataError}
          busyId={busyId}
          onRefresh={() => refreshDeskData(selectedDate, { silent: true })}
          onRequestCheckIn={setCheckInTarget}
        />
      )}

      {activeSection === "tokens" && (
        <TokenManagement
          departments={departments}
          appointments={appointments}
          selectedDate={selectedDate}
          onDateChange={handleDateChange}
          isLoading={dataLoading}
          onGoToWalkIn={() => setActiveSection("walkin")}
        />
      )}

      {activeSection === "queues" && (
        <DepartmentQueues
          departmentQueues={departmentQueues}
          selectedDate={selectedDate}
          onDateChange={handleDateChange}
          isLoading={dataLoading}
          isRefreshing={dataRefreshing}
          error={dataError}
          onRefresh={() => refreshDeskData(selectedDate, { silent: true })}
        />
      )}

      {activeSection === "appointments" && (
        <AppointmentManagement
          appointments={appointments}
          selectedDate={selectedDate}
          onDateChange={handleDateChange}
          isLoading={dataLoading}
          isRefreshing={dataRefreshing}
          error={dataError}
          busyId={busyId}
          onRefresh={() => refreshDeskData(selectedDate, { silent: true })}
          onRequestCheckIn={setCheckInTarget}
        />
      )}

      {activeSection === "activity" && (
        <DeskActivityLog activities={activities} />
      )}

      {activeSection === "notifications" && (
        <ReceptionistNotifications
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

      {/* Check-in Confirmation Modal */}
      {checkInTarget && (
        <div
          className="mq-modal-backdrop"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm patient check-in"
        >
          <div className="mq-modal-card" style={{ maxWidth: 440 }}>
            <div className="mq-modal-head">
              <div>
                <h3>Confirm Patient Check-In</h3>
                <p>
                  Token {checkInTarget.tokenDisplay} ·{" "}
                  {checkInTarget.patientName}
                </p>
              </div>
              <button
                type="button"
                className="mq-icon-close"
                aria-label="Close modal"
                disabled={Boolean(busyId)}
                onClick={() => setCheckInTarget(null)}
              >
                <X size={16} />
              </button>
            </div>
            <p style={{ fontSize: 13.5, color: "#627473", lineHeight: 1.6 }}>
              Check in <strong>{checkInTarget.patientName}</strong> for{" "}
              <strong>{checkInTarget.doctorName}</strong> (
              {checkInTarget.roomNumber || "Room TBD"},{" "}
              {formatTimeLabel(checkInTarget.appointmentTime)})? Duplicate
              check-ins are blocked by the backend.
            </p>
            <div className="mq-wizard-footer" style={{ marginTop: 0 }}>
              <button
                type="button"
                className="mq-btn mq-btn-secondary"
                disabled={Boolean(busyId)}
                onClick={() => setCheckInTarget(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="mq-btn mq-btn-primary"
                disabled={Boolean(busyId)}
                onClick={handleConfirmCheckIn}
              >
                {busyId === checkInTarget.id ? (
                  <>
                    <Loader2 size={14} className="mq-spin" /> Checking In...
                  </>
                ) : (
                  "Confirm Check-In"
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

export default ReceptionistDashboard;
