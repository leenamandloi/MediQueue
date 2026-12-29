import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import {
  Activity,
  BarChart3,
  Bell,
  Building2,
  CalendarDays,
  CheckCircle2,
  ClipboardList,
  LayoutDashboard,
  Settings,
  ShieldCheck,
  Stethoscope,
  Users,
} from "lucide-react";
import { useAuth } from "../hooks/useAuth";
import DashboardLayout from "../layouts/DashboardLayout";
import AdminOverview from "../components/admin/AdminOverview";
import UserManagement from "../components/admin/UserManagement";
import DoctorManagement from "../components/admin/DoctorManagement";
import ReceptionistManagement from "../components/admin/ReceptionistManagement";
import DepartmentManagement from "../components/admin/DepartmentManagement";
import AdminAppointments from "../components/admin/AdminAppointments";
import HospitalQueueMonitor from "../components/admin/HospitalQueueMonitor";
import AnalyticsReports from "../components/admin/AnalyticsReports";
import SystemSettings from "../components/admin/SystemSettings";
import AdminActivityLog from "../components/admin/AdminActivityLog";
import AdminNotifications from "../components/admin/AdminNotifications";
import { extractApiErrorMessage } from "../services/api";
import {
  getAppointmentsAnalytics,
  getDepartmentAnalytics,
  getDepartments,
  getDoctors,
  getNotifications,
  getOverviewAnalytics,
  getReceptionists,
  getUnreadNotificationCount,
  markAllNotificationsAsRead,
  markNotificationAsRead,
} from "../services/adminService";
import { toLocalIsoDate } from "../utils/patientFormatters";
import "./PatientDashboard.css";
import "./DoctorDashboard.css";
import "./ReceptionistDashboard.css";
import "./AdminDashboard.css";

function getLast30DaysRange() {
  const today = new Date();
  const endDate = toLocalIsoDate(today);
  const startDt = new Date(
    today.getFullYear(),
    today.getMonth(),
    today.getDate() - 29
  );
  return { startDate: toLocalIsoDate(startDt), endDate };
}

function AdminDashboard() {
  const { user } = useAuth();
  const [activeSection, setActiveSection] = useState("overview");

  const [overview, setOverview] = useState(null);
  const [appointmentsAnalytics, setAppointmentsAnalytics] = useState(null);
  const [departmentMetrics, setDepartmentMetrics] = useState([]);
  const [departments, setDepartments] = useState([]);
  const [doctors, setDoctors] = useState([]);
  const [receptionists, setReceptionists] = useState([]);

  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState("");
  const [refLoading, setRefLoading] = useState(true);

  const [notifications, setNotifications] = useState([]);
  const [unreadCount, setUnreadCount] = useState(0);
  const [notificationsLoading, setNotificationsLoading] = useState(true);
  const [notificationsError, setNotificationsError] = useState("");
  const [notificationBusy, setNotificationBusy] = useState(false);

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

  const refreshOverview = useCallback(async () => {
    setOverviewLoading(true);
    setOverviewError("");
    const range = getLast30DaysRange();
    try {
      const [ov, aptAn, deptAn] = await Promise.all([
        getOverviewAnalytics(),
        getAppointmentsAnalytics(range),
        getDepartmentAnalytics(range),
      ]);
      setOverview(ov);
      setAppointmentsAnalytics(aptAn);
      setDepartmentMetrics(deptAn);
    } catch (err) {
      setOverviewError(
        extractApiErrorMessage(err, "Unable to load admin overview analytics.")
      );
    } finally {
      setOverviewLoading(false);
    }
  }, []);

  const refreshReferenceData = useCallback(async () => {
    setRefLoading(true);
    const [deptRes, docRes, recRes] = await Promise.allSettled([
      getDepartments(),
      getDoctors(),
      getReceptionists(),
    ]);
    if (deptRes.status === "fulfilled") setDepartments(deptRes.value);
    if (docRes.status === "fulfilled") setDoctors(docRes.value);
    if (recRes.status === "fulfilled") setReceptionists(recRes.value);
    setRefLoading(false);
  }, []);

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

  useEffect(() => {
    let active = true;
    const init = async () => {
      const range = getLast30DaysRange();
      const [ovRes, aptRes, deptMetricRes, deptRes, docRes, recRes, notifRes, countRes] =
        await Promise.allSettled([
          getOverviewAnalytics(),
          getAppointmentsAnalytics(range),
          getDepartmentAnalytics(range),
          getDepartments(),
          getDoctors(),
          getReceptionists(),
          getNotifications(0, 30),
          getUnreadNotificationCount(),
        ]);
      if (!active) return;

      if (ovRes.status === "fulfilled") {
        setOverview(ovRes.value);
        setOverviewError("");
      } else {
        setOverviewError(
          extractApiErrorMessage(
            ovRes.reason,
            "Unable to load admin overview analytics."
          )
        );
      }
      if (aptRes.status === "fulfilled") setAppointmentsAnalytics(aptRes.value);
      if (deptMetricRes.status === "fulfilled")
        setDepartmentMetrics(deptMetricRes.value);
      setOverviewLoading(false);

      if (deptRes.status === "fulfilled") setDepartments(deptRes.value);
      if (docRes.status === "fulfilled") setDoctors(docRes.value);
      if (recRes.status === "fulfilled") setReceptionists(recRes.value);
      setRefLoading(false);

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

  const navItems = useMemo(
    () => [
      { id: "overview", label: "Overview", icon: LayoutDashboard },
      { id: "users", label: "User Management", icon: Users },
      { id: "doctors", label: "Doctors", icon: Stethoscope },
      { id: "receptionists", label: "Receptionists", icon: ClipboardList },
      { id: "departments", label: "Departments", icon: Building2 },
      { id: "appointments", label: "Appointments", icon: CalendarDays },
      { id: "queues", label: "Live Queue Monitoring", icon: Activity },
      { id: "analytics", label: "Analytics & Reports", icon: BarChart3 },
      { id: "settings", label: "System Settings", icon: Settings },
      { id: "logs", label: "Activity Log", icon: ShieldCheck },
      {
        id: "notifications",
        label: "Notifications",
        icon: Bell,
        badge: unreadCount,
      },
    ],
    [unreadCount]
  );

  const rawAdminName = user?.fullName || user?.name || "";
  const adminName =
    !rawAdminName || /^demo\s+admin$/i.test(rawAdminName.trim())
      ? "Hospital Administrator"
      : rawAdminName;

  const sectionSubtitles = {
    overview: "Hospital-wide operations, capacity & daily analytics",
    users: "Manage patient, doctor, receptionist & administrator accounts",
    doctors: "Rooms, specializations, fees, schedules & account status",
    receptionists: "Front-desk locations, shifts & account status",
    departments: "Department capacities, token prefixes & active status",
    appointments: "Hospital-wide appointment search & oversight",
    queues: "Monitor active department and doctor queues",
    analytics: "Appointment trends, workload breakdowns & CSV reports",
    settings: "Hospital profile, operating hours & queue defaults",
    logs: "Audit history of administrative & queue actions",
    notifications: "Hospital & operational notifications",
  };

  return (
    <DashboardLayout
      title="Admin Dashboard"
      subtitle={sectionSubtitles[activeSection] || "Hospital administration"}
      navItems={navItems}
      activeSection={activeSection}
      onSelectSection={setActiveSection}
      userNameOverride={adminName}
    >
      {activeSection === "overview" && (
        <AdminOverview
          adminName={adminName}
          overview={overview}
          appointmentsAnalytics={appointmentsAnalytics}
          departmentMetrics={departmentMetrics}
          departmentsCount={departments.length}
          isLoading={overviewLoading}
          error={overviewError}
          onRetry={refreshOverview}
          onNavigate={setActiveSection}
        />
      )}

      {activeSection === "users" && (
        <UserManagement
          currentUserId={user?.id}
          onNotify={showToast}
        />
      )}

      {activeSection === "doctors" && (
        <DoctorManagement
          doctors={doctors}
          departments={departments}
          isLoading={refLoading}
          onRefresh={async () => {
            await Promise.all([refreshReferenceData(), refreshOverview()]);
          }}
          onNotify={showToast}
        />
      )}

      {activeSection === "receptionists" && (
        <ReceptionistManagement
          receptionists={receptionists}
          departments={departments}
          isLoading={refLoading}
          onRefresh={async () => {
            await Promise.all([refreshReferenceData(), refreshOverview()]);
          }}
          onNotify={showToast}
        />
      )}

      {activeSection === "departments" && (
        <DepartmentManagement
          departments={departments}
          departmentMetrics={departmentMetrics}
          isLoading={refLoading}
          onRefresh={async () => {
            await Promise.all([refreshReferenceData(), refreshOverview()]);
          }}
          onNotify={showToast}
        />
      )}

      {activeSection === "appointments" && (
        <AdminAppointments departments={departments} doctors={doctors} />
      )}

      {activeSection === "queues" && <HospitalQueueMonitor />}

      {activeSection === "analytics" && (
        <AnalyticsReports onNotify={showToast} />
      )}

      {activeSection === "settings" && (
        <SystemSettings onNotify={showToast} />
      )}

      {activeSection === "logs" && <AdminActivityLog />}

      {activeSection === "notifications" && (
        <AdminNotifications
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

export default AdminDashboard;
