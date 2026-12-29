import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  Bell,
  CalendarDays,
  CalendarPlus,
  Check,
  CheckCircle2,
  Clock3,
  Info,
  LayoutDashboard,
  Loader2,
  RefreshCw,
  Ticket,
  User,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import DashboardLayout from "../layouts/DashboardLayout";
import PatientOverview from "../components/patient/PatientOverview";
import QueueTracker from "../components/patient/QueueTracker";
import AppointmentBooking from "../components/patient/AppointmentBooking";
import AppointmentsList from "../components/patient/AppointmentsList";
import { extractApiErrorMessage } from "../services/api";
import {
  getAppointments,
  getDepartments,
  getNotifications,
  getQueueStatus,
  getUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../services/patientService";
import {
  formatRelativeTime,
  isTerminalStatus,
} from "../utils/patientFormatters";
import "./PatientDashboard.css";

function PatientDashboard() {
  const { user } = useAuth();
  const [activeSection, setActiveSection] = useState("overview");

  const [departments, setDepartments] = useState([]);
  const [departmentsLoading, setDepartmentsLoading] = useState(true);
  const [departmentsError, setDepartmentsError] = useState("");

  const [appointments, setAppointments] = useState([]);
  const [appointmentsLoading, setAppointmentsLoading] = useState(true);
  const [appointmentsError, setAppointmentsError] = useState("");

  const [activeAppointmentId, setActiveAppointmentId] = useState(null);
  const [activeQueueStatus, setActiveQueueStatus] = useState(null);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsLoading, setNotificationsLoading] = useState(true);
  const [notificationsError, setNotificationsError] = useState("");
  const [notificationBusy, setNotificationBusy] = useState(false);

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
    }, 3200);
  }, []);

  const loadDepartments = useCallback(async () => {
    setDepartmentsLoading(true);
    setDepartmentsError("");
    try {
      const data = await getDepartments();
      setDepartments(data);
    } catch (err) {
      setDepartmentsError(
        extractApiErrorMessage(err, "Unable to load departments.")
      );
    } finally {
      setDepartmentsLoading(false);
    }
  }, []);

  const loadAppointments = useCallback(async () => {
    setAppointmentsLoading(true);
    setAppointmentsError("");
    try {
      const list = await getAppointments();
      setAppointments(list);
      setActiveAppointmentId((prev) => {
        if (prev && list.some((a) => a.id === prev)) return prev;
        const firstActive = list.find((a) => !isTerminalStatus(a.status));
        return firstActive?.id || list[0]?.id || null;
      });
      return list;
    } catch (err) {
      setAppointmentsError(
        extractApiErrorMessage(err, "Unable to load appointments.")
      );
      return [];
    } finally {
      setAppointmentsLoading(false);
    }
  }, []);

  const loadNotifications = useCallback(async () => {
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

  const loadDashboardData = useCallback(async () => {
    await Promise.all([
      loadDepartments(),
      loadAppointments(),
      loadNotifications(),
    ]);
  }, [loadDepartments, loadAppointments, loadNotifications]);

  useEffect(() => {
    let active = true;
    const init = async () => {
      const [deptRes, aptRes, notifRes, countRes] = await Promise.allSettled([
        getDepartments(),
        getAppointments(),
        getNotifications(0, 30),
        getUnreadNotificationCount(),
      ]);
      if (!active) return;

      if (deptRes.status === "fulfilled") {
        setDepartments(deptRes.value);
        setDepartmentsError("");
      } else {
        setDepartmentsError(
          extractApiErrorMessage(deptRes.reason, "Unable to load departments.")
        );
      }
      setDepartmentsLoading(false);

      if (aptRes.status === "fulfilled") {
        const list = aptRes.value;
        setAppointments(list);
        setAppointmentsError("");
        setActiveAppointmentId((prev) => {
          if (prev && list.some((a) => a.id === prev)) return prev;
          const firstActive = list.find((a) => !isTerminalStatus(a.status));
          return firstActive?.id || list[0]?.id || null;
        });
      } else {
        setAppointmentsError(
          extractApiErrorMessage(aptRes.reason, "Unable to load appointments.")
        );
      }
      setAppointmentsLoading(false);

      if (notifRes.status === "fulfilled") {
        setNotifications(
          Array.isArray(notifRes.value?.content) ? notifRes.value.content : []
        );
        setNotificationsError("");
      } else {
        setNotificationsError(
          extractApiErrorMessage(
            notifRes.reason,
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
    init();
    return () => {
      active = false;
    };
  }, []);

  const activeAppointment = useMemo(() => {
    return (
      appointments.find(
        (apt) => apt.id === activeAppointmentId && apt.status !== "CANCELLED"
      ) ||
      appointments.find((apt) => !isTerminalStatus(apt.status)) ||
      appointments.find((apt) => apt.status !== "CANCELLED") ||
      null
    );
  }, [appointments, activeAppointmentId]);

  const resolvedActiveQueueStatus = useMemo(() => {
    if (!activeAppointment?.id || !activeQueueStatus) return null;
    return activeQueueStatus.appointmentId === activeAppointment.id
      ? activeQueueStatus
      : null;
  }, [activeAppointment, activeQueueStatus]);

  // Fetch queue snapshot for Overview card whenever activeAppointment changes.
  useEffect(() => {
    if (!activeAppointment?.id) {
      return undefined;
    }
    let active = true;
    const fetchSnapshot = async () => {
      try {
        const data = await getQueueStatus(activeAppointment.id);
        if (active) setActiveQueueStatus(data);
      } catch {
        if (active) setActiveQueueStatus(null);
      }
    };
    fetchSnapshot();
    return () => {
      active = false;
    };
  }, [activeAppointment?.id, activeAppointment?.status]);

  const navItems = useMemo(
    () => [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "book", label: "Book Appointment", icon: CalendarPlus },
      { id: "tokens", label: "My Queue Token", icon: Ticket },
      { id: "appointments", label: "Appointments", icon: CalendarDays },
      { id: "alerts", label: "Alerts", icon: Bell, badge: unreadCount },
      { id: "profile", label: "Profile", icon: User },
    ],
    [unreadCount]
  );

  const handleTrackAppointment = useCallback((appointmentId) => {
    setActiveAppointmentId(appointmentId);
    setActiveSection("tokens");
  }, []);

  const handleBookingCreated = useCallback(
    async (created) => {
      setActiveAppointmentId(created.id);
      await Promise.all([loadAppointments(), loadNotifications()]);
      showToast(
        `Booked ${created.doctorName} — Token ${created.tokenDisplay} generated!`
      );
    },
    [loadAppointments, loadNotifications, showToast]
  );

  const handleAppointmentCancelled = useCallback(
    async (updated) => {
      await Promise.all([loadAppointments(), loadNotifications()]);
      showToast(`Appointment ${updated.tokenDisplay} cancelled.`);
    },
    [loadAppointments, loadNotifications, showToast]
  );

  const handleMarkOneRead = useCallback(
    async (id) => {
      if (notificationBusy) return;
      setNotificationBusy(true);
      try {
        await markNotificationAsRead(id);
        await loadNotifications();
        showToast("Notification marked as read.");
      } catch (err) {
        showToast(
          extractApiErrorMessage(err, "Unable to update notification.")
        );
      } finally {
        setNotificationBusy(false);
      }
    },
    [notificationBusy, loadNotifications, showToast]
  );

  const handleMarkAllRead = useCallback(async () => {
    if (notificationBusy || unreadCount === 0) return;
    setNotificationBusy(true);
    try {
      await markAllNotificationsAsRead();
      await loadNotifications();
      showToast("All alerts marked as read.");
    } catch (err) {
      showToast(
        extractApiErrorMessage(err, "Unable to mark notifications as read.")
      );
    } finally {
      setNotificationBusy(false);
    }
  }, [notificationBusy, unreadCount, loadNotifications, showToast]);

  const displayName = user?.fullName || user?.name || "Patient";

  const sectionSubtitles = {
    overview: "Appointments, digital tokens & wait estimates",
    book: "Schedule a consultation and receive a digital queue token",
    tokens: "Track your live token position & estimated wait time",
    appointments: "Manage upcoming visits, details & cancellations",
    alerts: "Queue turn updates and appointment notifications",
    profile: "Patient account information",
  };

  return (
    <DashboardLayout
      title="Patient Dashboard"
      subtitle={sectionSubtitles[activeSection] || "Digital queue & booking"}
      navItems={navItems}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      userNameOverride={displayName}
    >
      {/* Welcome Banner on Overview */}
      {activeSection === "overview" && (
        <section className="dash-welcome-card">
          <div>
            <h2>Welcome back, {displayName}</h2>
            <p>
              Book consultations, receive digital queue tokens, and follow your
              position in the hospital queue in real time.
            </p>
          </div>
          <div className="dash-welcome-actions">
            <button
              type="button"
              className="dash-welcome-btn-light"
              onClick={() => setActiveSection("book")}
            >
              <CalendarPlus size={16} /> Book Appointment
            </button>
            <button
              type="button"
              className="dash-welcome-btn-ghost"
              onClick={() => setActiveSection("tokens")}
            >
              <Ticket size={16} /> Track Queue
            </button>
          </div>
        </section>
      )}

      {/* Overview */}
      {activeSection === "overview" && (
        <PatientOverview
          appointments={appointments}
          activeAppointment={activeAppointment}
          activeQueueStatus={resolvedActiveQueueStatus}
          notifications={notifications}
          unreadCount={unreadCount}
          isLoading={appointmentsLoading || notificationsLoading}
          error={appointmentsError || notificationsError}
          onRetry={loadDashboardData}
          onNavigate={setActiveSection}
          onTrackAppointment={handleTrackAppointment}
        />
      )}

      {/* Book Appointment */}
      {activeSection === "book" && (
        <AppointmentBooking
          departments={departments}
          departmentsLoading={departmentsLoading}
          departmentsError={departmentsError}
          onReloadDepartments={loadDepartments}
          onBookingCreated={handleBookingCreated}
          onTrackToken={handleTrackAppointment}
          onViewAppointments={() => setActiveSection("appointments")}
        />
      )}

      {/* Live Queue Tracker */}
      {activeSection === "tokens" && (
        <QueueTracker
          appointments={appointments}
          activeAppointmentId={activeAppointmentId}
          onSelectAppointment={setActiveAppointmentId}
          onBookNew={() => setActiveSection("book")}
        />
      )}

      {/* My Appointments */}
      {activeSection === "appointments" && (
        <AppointmentsList
          appointments={appointments}
          isLoading={appointmentsLoading}
          error={appointmentsError}
          onRetry={loadAppointments}
          onTrackAppointment={handleTrackAppointment}
          onAppointmentCancelled={handleAppointmentCancelled}
          onBookNew={() => setActiveSection("book")}
        />
      )}

      {/* Notifications / Alerts */}
      {activeSection === "alerts" && (
        <article className="dash-panel">
          <div className="dash-panel-header">
            <h3>Queue &amp; Appointment Alerts</h3>
            <div style={{ display: "flex", gap: 8, alignItems: "center" }}>
              {unreadCount > 0 && (
                <span className="dash-panel-badge amber">
                  {unreadCount} unread
                </span>
              )}
              <button
                type="button"
                className="mq-btn mq-btn-secondary mq-btn-sm"
                disabled={notificationsLoading}
                onClick={loadNotifications}
              >
                <RefreshCw
                  size={14}
                  className={notificationsLoading ? "mq-spin" : ""}
                />{" "}
                Refresh
              </button>
              <button
                type="button"
                className="mq-btn mq-btn-secondary mq-btn-sm"
                disabled={unreadCount === 0 || notificationBusy}
                onClick={handleMarkAllRead}
              >
                <Check size={14} /> Mark all read
              </button>
            </div>
          </div>

          {notificationsError && (
            <div className="mq-inline-banner" role="alert" style={{ marginBottom: 14 }}>
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <AlertCircle size={16} />
                {notificationsError}
              </span>
              <button
                type="button"
                className="mq-btn mq-btn-secondary mq-btn-sm"
                onClick={loadNotifications}
              >
                Retry
              </button>
            </div>
          )}

          {notificationsLoading ? (
            <div className="mq-loading-panel" style={{ border: "none" }}>
              <Loader2 size={20} className="mq-spin" />
              <span>Loading notifications...</span>
            </div>
          ) : notifications.length === 0 ? (
            <div className="mq-empty-state">
              <Bell size={28} color="#4c8f83" />
              <h4>No notifications yet</h4>
              <p>
                Appointment confirmations, check-in updates, and queue alerts
                will appear here.
              </p>
            </div>
          ) : (
            <div className="dash-placeholder-list">
              {notifications.map((alert) => {
                const isUnread = alert.read === false;
                const Icon =
                  alert.type === "QUEUE"
                    ? Ticket
                    : alert.type === "BOOKING" ||
                        alert.type === "CHECKIN" ||
                        alert.type === "COMPLETED"
                      ? CheckCircle2
                      : alert.type === "REMINDER" || alert.type === "SCHEDULE"
                        ? Clock3
                        : Info;
                return (
                  <div
                    key={alert.id}
                    className={`mq-alert-item${isUnread ? " unread" : ""}`}
                  >
                    <span
                      className={`mq-alert-icon${
                        alert.type === "QUEUE" ? " amber" : ""
                      }`}
                    >
                      <Icon size={18} />
                    </span>
                    <div className="mq-alert-body">
                      <strong>
                        {isUnread && (
                          <span
                            className="mq-unread-dot"
                            aria-hidden="true"
                          ></span>
                        )}
                        {alert.title}
                      </strong>
                      <p>{alert.message}</p>
                    </div>
                    <div
                      style={{
                        display: "flex",
                        flexDirection: "column",
                        alignItems: "flex-end",
                        gap: 6,
                      }}
                    >
                      <span className="mq-alert-time">
                        {formatRelativeTime(alert.createdAt)}
                      </span>
                      {isUnread && (
                        <button
                          type="button"
                          className="auth-text-btn"
                          disabled={notificationBusy}
                          onClick={() => handleMarkOneRead(alert.id)}
                        >
                          Mark read
                        </button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </article>
      )}

      {/* Profile (read-only authenticated user profile) */}
      {activeSection === "profile" && (
        <section className="dash-panels-grid">
          <article className="dash-panel">
            <div className="dash-panel-header">
              <h3>Patient Account</h3>
              <span className="dash-panel-badge">Verified Session</span>
            </div>

            <div className="mq-summary-box">
              <div className="mq-summary-row">
                <span>Full Name</span>
                <strong>{displayName}</strong>
              </div>
              <div className="mq-summary-row">
                <span>Email</span>
                <strong>{user?.email || "—"}</strong>
              </div>
              <div className="mq-summary-row">
                <span>Phone Number</span>
                <strong>{user?.phone || "—"}</strong>
              </div>
              <div className="mq-summary-row">
                <span>Role</span>
                <strong>{user?.role || "PATIENT"}</strong>
              </div>
              <div className="mq-summary-row">
                <span>Account Status</span>
                <strong>{user?.status || "ACTIVE"}</strong>
              </div>
            </div>
          </article>

          <article className="dash-panel">
            <div className="dash-panel-header">
              <h3>Account Information</h3>
              <span className="dash-panel-badge">Verified</span>
            </div>

            <div className="dash-notice" style={{ marginTop: 0 }}>
              <Info size={16} />
              <span>
                Your profile details are managed through your MediQueue account.
                Contact the hospital front desk if any detail needs to be
                updated.
              </span>
            </div>
          </article>
        </section>
      )}

      {/* Toast Notification */}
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

export default PatientDashboard;
