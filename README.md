# MediQueue — Smart Hospital Queue & Waiting Time Management System

![Java](https://img.shields.io/badge/Java-25-007396?style=flat-square&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring%20Boot-4.2.1-6DB33F?style=flat-square&logo=springboot&logoColor=white)
![React](https://img.shields.io/badge/React-19-61DAFB?style=flat-square&logo=react&logoColor=173F46)
![Vite](https://img.shields.io/badge/Vite-8-646CFF?style=flat-square&logo=vite&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-8.0-4479A1?style=flat-square&logo=mysql&logoColor=white)
![Flyway](https://img.shields.io/badge/Flyway-Migrations-CC0200?style=flat-square&logo=flyway&logoColor=white)

MediQueue is a full-stack hospital queue, appointment booking, consultation, and waiting-time management platform designed for modern Indian clinics and hospitals. It replaces chaotic paper queues with real-time digital tokens, role-based dashboards, Server-Sent Events (SSE) updates, and A4 prescription PDF generation.

---

## Table of Contents

- [Project Overview](#project-overview)
- [Problem Statement](#problem-statement)
- [Objectives](#objectives)
- [Key Features](#key-features)
- [User Roles & Permissions](#user-roles--permissions)
- [Technology Stack](#technology-stack)
- [System Architecture](#system-architecture)
- [Folder Structure](#folder-structure)
- [Application Workflow](#application-workflow)
- [Authentication & Authorization](#authentication--authorization)
- [Real-Time Updates (SSE)](#real-time-updates-sse)
- [Appointment Booking & Digital Tokens](#appointment-booking--digital-tokens)
- [Prescription PDF Generation](#prescription-pdf-generation)
- [INR Localization Policy](#inr-localization-policy)
- [Database Overview](#database-overview)
- [Screenshots](#screenshots)
- [Installation & Local Setup](#installation--local-setup)
- [Environment Variables](#environment-variables)
- [API Overview](#api-overview)
- [Testing & Validation](#testing--validation)
- [Future Enhancements](#future-enhancements)
- [Author](#author)

---

## Project Overview

MediQueue connects **Patients**, **Doctors**, **Receptionists**, and **Hospital Administrators** inside one unified web application with a calm, teal-and-mint healthcare interface. Every workflow—from online appointment booking and walk-in registration to token calling, clinical note capture, prescription PDF download, and live admin oversight—is backed by **Spring Boot**, **MySQL**, and **JWT-secured REST APIs**.

---

## Problem Statement

Traditional hospital outpatient departments rely on manual registers and crowded waiting rooms, causing:

- Long, unpredictable waiting times with no visibility into queue position.
- Duplicate or out-of-order token allocation during peak hours and concurrent walk-in registrations.
- Disconnected workflows between front-desk check-in, doctor consultation rooms, and hospital administrators.
- Paper-based prescriptions that are difficult to archive, regenerate, or format consistently.

---

## Objectives

- Deliver a predictable, role-based digital queue system with atomic daily token numbering.
- Give patients real-time visibility into upcoming appointments, queue position, and estimated wait times.
- Streamline doctor consultation queues and enable one-click structured A4 prescription PDF generation.
- Provide hospital administrators with live user updates via SSE, unified Active/Inactive staff & department management, weekly doctor scheduling, and analytics reports.
- Enforce strong backend security, input validation (including 10-digit Indian mobile numbers), and clean audit logging.

---

## Key Features

- **4 Dedicated Role Dashboards:** Separate, responsive, code-split portals for Patient, Doctor, Receptionist, and Hospital Administrator.
- **Animated Healthcare Auth Experience:** Custom inline SVG + Motion healthcare illustrations on `/login` and `/register` honoring `prefers-reduced-motion`.
- **Appointment Booking & Weekly Schedules:** Doctors have configurable Monday–Sunday morning/afternoon sessions; booked slots are fetched and disabled visually, and non-working days are rejected server-side.
- **Atomic Digital Token Engine:** Concurrency-safe token allocation per doctor per day using pessimistic write locking on `daily_queue_counters`.
- **Strict Consultation Queue Lifecycle:** Token-order `Call Next`, `Start Consultation`, `Complete Consultation`, and `No Show` transitions with ownership verification.
- **Structured Prescription PDF Generation:** Dynamic medicine builder (name, dosage, frequency, duration, instructions) and client-side A4 PDF preview/download via `jsPDF` + `jspdf-autotable`.
- **True Real-Time Admin User Management (SSE):** Authenticated `ADMIN`-only Server-Sent Events stream (`GET /api/admin/events`) publishing `USER_CREATED`, `USER_STATUS_UPDATED`, and `USER_ROLE_UPDATED` after DB commit.
- **Unified Active / Inactive Management:** Consistent `All / Active / Inactive` filters, search, non-destructive status toggles, and separate account vs. availability/queue states across Doctors, Departments, and Receptionists.
- **Indian Localization:** `en-IN` INR currency formatting (`₹`) and strict 10-digit Indian mobile number validation (`^[6-9][0-9]{9}$`) on both frontend and backend.
- **Analytics, CSV Export & Audit Logs:** Date-range appointment trends, department/doctor breakdowns, CSV export, system settings persistence, and audit history.
- **Autofill Privacy & Accessibility:** `autoComplete="off"` on shared-desk contact fields, semantic `current-password`/`new-password` for password managers, high-contrast accessible `<select>` styling, and sleek hidden sidebar scrollbars across all dashboards.

---

## User Roles & Permissions

| Role | Frontend Route | Backend API Prefix | Capabilities |
|---|---|---|---|
| **Patient** | `/patient-dashboard` | `/api/patient/**` | Self-register, browse active departments/doctors, view availability & booked slots, book/cancel own appointments, track queue position & ETA, manage notifications |
| **Doctor** | `/doctor-dashboard` | `/api/doctor/**` | View own queue & summary, call next eligible patient, start/complete consultations, mark no-show, enter structured prescriptions, update/view saved notes, preview/download A4 Prescription PDF |
| **Receptionist** | `/receptionist-dashboard` | `/api/receptionist/**` | Register walk-in patients (no portal login required), check in booked appointments with duplicate prevention, monitor daily department queues & issued tokens |
| **Hospital Administrator** | `/admin-dashboard` | `/api/admin/**` | Manage users (live via SSE), doctors (profiles, weekly schedules, status), receptionists, departments (active/inactive & safe deletion), monitor queues & appointments, view analytics/CSV reports, audit logs, and system settings |

---

## Technology Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 19, Vite 8, JavaScript (ES Modules), React Router DOM 7, Axios, Lucide React, Motion for React, jsPDF, jspdf-autotable, CSS3 |
| **Backend** | Java 25, Spring Boot 4.2.1, Spring Web MVC, Spring Security, Spring Data JPA, Jakarta Bean Validation, JJWT 0.12.6, Server-Sent Events (`SseEmitter`) |
| **Database** | MySQL 8.0, Flyway (versioned non-destructive SQL migrations) |
| **Testing & Tooling** | JUnit 5, Spring Boot Test, MockMvc, Maven Wrapper, ESLint |

---

## System Architecture

```mermaid
flowchart LR
    U["Browser (React + Vite)"] -->|"HTTPS / REST + Bearer JWT"| S["Spring Boot Security & JWT Filter"]
    U -->|"fetch() SSE Stream + Bearer JWT"| E["GET /api/admin/events (SseEmitter)"]
    S --> C["Role-Based REST Controllers"]
    C --> SV["Transactional Services"]
    SV -->|"AFTER_COMMIT Events"| E
    SV --> R["Spring Data JPA Repositories"]
    R --> DB[("MySQL 8.0 (Flyway V1-V3)")]
    U -->|"Client-side A4 PDF"| PDF["jsPDF + jspdf-autotable"]
```

- **Single Source of Truth:** `appointments.status` drives queue progression across all views (`SCHEDULED`, `CHECKED_IN`, `WAITING`, `CALLED`, `IN_CONSULTATION`, `COMPLETED`, `CANCELLED`, `NO_SHOW`). `queue_tokens` intentionally omits a duplicate status column.
- **Lazy-Loaded Frontend:** All four role dashboards are code-split via `React.lazy` and `Suspense`, isolating `jsPDF` inside the Doctor chunk so the landing and auth pages stay fast.

---

## Folder Structure

```text
mediqueue/
├── pom.xml                                        # Maven configuration (Java 25, Spring Boot 4.2.1)
├── mvnw / mvnw.cmd                                # Maven Wrapper
├── .gitignore                                     # Excludes .env, application-local.*, target/, dist/, node_modules/
├── README.md                                      # Project documentation
├── src/
│   ├── main/java/com/mediqueue/mediqueue/
│   │   ├── config/                                # SecurityConfig, CorsConfig
│   │   ├── controller/                            # Auth, Department, Doctor, Patient, Receptionist, Admin, SSE, Notification
│   │   ├── dto/                                   # Request/Response Java records with Jakarta Validation
│   │   ├── entity/                                # 14 JPA entities
│   │   ├── enums/                                 # Domain enums (AppointmentStatus, AvailabilityStatus, DayOfWeekCode, etc.)
│   │   ├── event/                                 # AdminUserEvent & AdminEventService (SseEmitter + heartbeat)
│   │   ├── exception/                             # GlobalExceptionHandler & ApiErrorResponse
│   │   ├── repository/                            # Spring Data JPA repositories (incl. pessimistic lock counter query)
│   │   ├── security/                              # JwtService, JwtAuthenticationFilter, CustomUserDetailsService
│   │   └── service/                               # Transactional business services
│   ├── main/resources/
│   │   ├── application.properties                 # Env-var-driven base configuration (no hardcoded secrets)
│   │   ├── application-local.properties.example   # Safe local profile template (placeholders only)
│   │   └── db/migration/
│   │       ├── V1__upgrade_mediqueue_schema.sql   # 14-table normalized schema, constraints & indexes
│   │       ├── V2__seed_demo_data.sql             # Fictional sample hospital dataset
│   │       └── V3__seed_remaining_doctor_schedules.sql
│   └── test/java/com/mediqueue/mediqueue/         # MockMvc integration test suites
└── mediqueue-frontend/
    ├── .env.example                               # Frontend API base URL template
    ├── package.json
    └── src/
        ├── components/
        │   ├── admin/                             # User, Doctor, Receptionist, Department, Queue, Analytics, Settings, Logs, Schedule editor
        │   ├── doctor/                            # Overview, Queue, ConsultationWorkspace, Schedule, SessionNotes, Availability, Notifications
        │   ├── patient/                           # Overview, AppointmentBooking, QueueTracker, AppointmentsList
        │   ├── receptionist/                      # Overview, WalkInRegistration, CheckInDesk, TokenManagement, DepartmentQueues, Appointments
        │   ├── AuthHealthcareIllustration.jsx     # Custom animated SVG healthcare scene
        │   ├── Footer.jsx                         # Public footer with creator credit
        │   └── ProtectedRoute.jsx                 # Role-based client route guard
        ├── context/                               # AuthContext & role helpers
        ├── hooks/                                 # useAuth
        ├── layouts/                               # Shared DashboardLayout (responsive sidebar + footer)
        ├── pages/                                 # Home, Login, Register, 4 lazy-loaded dashboards
        ├── services/                              # api.js, adminEventStream.js, role API services
        └── utils/                                 # authStorage, currency (INR), phoneValidation, prescriptionPdf, scheduleHelpers
```

---

## Application Workflow

1. **Patient Registers / Signs In:** Self-registration always assigns `ROLE_PATIENT` and broadcasts a `USER_CREATED` SSE event to connected admins.
2. **Book Appointment:** Patient picks an active department and available doctor, selects a scheduled working day, chooses an unbooked time slot, and receives an atomic digital token (e.g., `A-001`).
3. **Front-Desk Check-In / Walk-In:** Receptionist checks in scheduled arrivals (blocking duplicates) or registers walk-in patients directly into a doctor's queue without requiring a portal account.
4. **Doctor Consultation & Prescription:** Doctor calls the next eligible patient in strict token order, starts consultation, records diagnosis/observations/structured medicines, completes the consultation, and immediately previews or downloads an A4 `MEDICAL PRESCRIPTION` PDF.
5. **Hospital Admin Oversight:** Admin monitors live queues, manages users in real time via SSE, configures doctor weekly schedules, toggles active/inactive status non-destructively, reviews analytics/CSV exports, and audits system activity.

---

## Authentication & Authorization

- **Stateless Bearer JWT** signed with HMAC-SHA256 (`JJWT 0.12.6`) and verified on every protected request.
- **BCrypt password hashing** across all user creation workflows; passwords and hashes are never returned in DTOs or logged.
- **Immediate deactivation enforcement:** `JwtAuthenticationFilter` checks `userDetails.isEnabled()` on every request so deactivated accounts are rejected immediately even before token expiry.
- **Ownership guards:** Patients access only their own appointments/queues; doctors manage only their own queues and consultation records; public registration ignores any client-supplied role.
- **Frontend token storage:** JWT is stored in `sessionStorage` (cleared automatically on logout or tab close) and never placed in URL query strings.

---

## Real-Time Updates (SSE)

- **Endpoint:** `GET /api/admin/events` (`text/event-stream`, strictly `ROLE_ADMIN`).
- **Implementation:** Spring `SseEmitter` registry with a 30-minute timeout, 25-second daemon heartbeat, dead-emitter pruning, and `@TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)` so events are sent **only after successful database commit**.
- **Safe Event Payload (`AdminUserEvent`):** `type`, `userId`, `displayName`, `role`, `status`, `timestamp` — zero emails, phones, passwords, or tokens.
- **Browser Client (`adminEventStream.js`):** Uses `fetch()` + `ReadableStream` + `AbortController` so the JWT travels strictly in the `Authorization: Bearer <token>` header. Reconnects with exponential backoff (`2s → 4s → 8s → 15s`) and stops retrying on `401`/`403`. Zero polling while connected; 30-second fallback refresh only when offline/reconnecting.

---

## Appointment Booking & Digital Tokens

- Weekly recurring doctor schedules are stored in `doctor_availability` (`MON`–`SUN`, morning/afternoon sessions, break gap between sessions, slot duration).
- `AppointmentService.validateDoctorScheduleRules()` rejects bookings for unscheduled doctors, disabled/non-working days, blocked date slots, or times outside working hours.
- `GET /api/doctors/{id}/booked-slots?date=YYYY-MM-DD` returns only booked `LocalTime` entries (no patient personal info) so occupied slots are disabled in the booking grid.
- Unique daily tokens are allocated atomically via `DailyQueueCounterRepository` using a **pessimistic write lock** inside a single `@Transactional` booking method, preventing duplicate tokens under concurrency.

---

## Prescription PDF Generation

- Built client-side with **`jsPDF`** and **`jspdf-autotable`** (zero external third-party upload of patient data).
- Structured medicines (`Medicine Name`, `Dosage`, `Frequency`, `Duration`, `Instructions`) serialize cleanly into the existing `consultation_records.prescription_notes` column and parse back into an auto-paginated A4 table (falling back gracefully for free-text notes).
- Safe filename: `MediQueue_Prescription_<PatientName>_<AppointmentCode>.pdf`.
- Includes MediQueue branding, configured hospital metadata (only when present in `system_settings`), Patient/Doctor info cards, clinical notes, Rx table, follow-up box, and generation footer (`"This document was generated through MediQueue."`). Never fabricates signatures, stamps, registration numbers, or accreditation.

---

## INR Localization Policy

- All consultation fees display in **Indian Rupees (`INR`)** via a single centralized formatter (`mediqueue-frontend/src/utils/currency.js`) using `Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 })` (e.g., `₹500`, `₹1,200`, `₹2,500.50`).
- Existing `doctors.consultation_fee` database values (`DECIMAL(10,2)`) carry no currency column and are preserved verbatim as illustrative INR amounts without implicit FX conversion.

---

## Database Overview

Managed non-destructively via **Flyway** (`ddl-auto=none` by default):

- `V1__upgrade_mediqueue_schema.sql` — 14 normalized tables: `users`, `patients`, `doctors`, `receptionists`, `departments`, `doctor_availability`, `doctor_schedules`, `daily_queue_counters`, `appointments`, `queue_tokens`, `consultation_records`, `notifications`, `audit_logs`, `system_settings`.
- `V2__seed_demo_data.sql` — Fictional seed dataset with BCrypt-hashed passwords (no real personal data).
- `V3__seed_remaining_doctor_schedules.sql` — Idempotent Monday–Friday weekly schedules for seeded doctors.

---

## Screenshots

_Add captured screenshots inside a `docs/screenshots/` folder and replace the placeholders below:_

- `docs/screenshots/home.png` — Home Page
- `docs/screenshots/login.png` — Animated Login Portal
- `docs/screenshots/patient-dashboard.png` — Patient Booking & Live Queue Tracker (INR fees)
- `docs/screenshots/doctor-dashboard.png` — Doctor Queue, Consultation & Prescription PDF Workflow
- `docs/screenshots/receptionist-dashboard.png` — Receptionist Walk-In & Check-In Desk
- `docs/screenshots/admin-dashboard.png` — Admin Overview, Live SSE User Management & Unified Controls

---

## Installation & Local Setup

### Prerequisites

- **JDK 25**
- **Node.js 20+** and **npm**
- **MySQL 8.0** running on port `3308`

### 1. Create the MySQL database

```sql
CREATE DATABASE mediqueue_db;
```

### 2. Configure Backend Local Profile

Copy the safe template and fill in your local values (never commit `application-local.properties`):

```powershell
Copy-Item src\main\resources\application-local.properties.example src\main\resources\application-local.properties
```

### 3. Configure Frontend Environment

```powershell
Copy-Item mediqueue-frontend\.env.example mediqueue-frontend\.env
```

### 4. Start the Backend (Port `8080`)

```powershell
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=local"
```

### 5. Start the Frontend (Port `5173`)

```powershell
cd mediqueue-frontend
npm install
npm run dev
```

Open [http://localhost:5173](http://localhost:5173).

---

## Environment Variables

### Backend (`application.properties` / `application-local.properties`)

| Variable | Description | Example / Default |
|---|---|---|
| `SERVER_PORT` | Backend HTTP port | `8080` |
| `DB_URL` | MySQL JDBC URL | `jdbc:mysql://localhost:3308/mediqueue_db` |
| `DB_USERNAME` | MySQL username | `YOUR_MYSQL_USERNAME` |
| `DB_PASSWORD` | MySQL password | `YOUR_MYSQL_PASSWORD` |
| `FLYWAY_ENABLED` | Run Flyway migrations on startup | `false` (enable `true` locally) |
| `CORS_ALLOWED_ORIGINS` | Allowed frontend origins | `http://localhost:5173,http://127.0.0.1:5173` |
| `JWT_SECRET` | Base64-encoded 256-bit+ signing key | `REPLACE_WITH_BASE64_ENCODED_32_BYTE_SECRET` |
| `JWT_EXPIRATION_MS` | JWT validity duration in ms | `86400000` (24 hours) |

### Frontend (`mediqueue-frontend/.env`)

| Variable | Description | Default |
|---|---|---|
| `VITE_API_BASE_URL` | Spring Boot API base URL | `http://localhost:8080/api` |

---

## API Overview

### Auth & Public Catalog
- `POST /api/auth/register` — Register a new `PATIENT` account
- `POST /api/auth/login` — Authenticate and receive JWT
- `GET /api/auth/me` — Get current authenticated user profile
- `GET /api/departments` · `GET /api/departments/{id}`
- `GET /api/doctors` · `GET /api/doctors/{id}` · `GET /api/doctors/department/{departmentId}`
- `GET /api/doctors/{id}/availability` · `GET /api/doctors/{id}/booked-slots?date=YYYY-MM-DD`

### Patient (`ROLE_PATIENT`)
- `POST /api/patient/appointments` · `GET /api/patient/appointments` · `GET /api/patient/appointments/{id}`
- `PATCH /api/patient/appointments/{id}/cancel`
- `GET /api/patient/queue/{appointmentId}`

### Receptionist (`ROLE_RECEPTIONIST`)
- `POST /api/receptionist/walk-ins`
- `GET /api/receptionist/appointments` · `PATCH /api/receptionist/appointments/{id}/check-in`
- `GET /api/receptionist/queues`

### Doctor (`ROLE_DOCTOR`)
- `GET /api/doctor/queue` · `GET /api/doctor/queue/summary`
- `POST /api/doctor/queue/{appointmentId}/call-next` · `/start` · `/complete` · `/no-show`
- `GET /api/doctor/queue/{appointmentId}/consultation` · `PUT /api/doctor/queue/{appointmentId}/consultation`

### Admin (`ROLE_ADMIN`)
- `GET /api/admin/events` *(SSE stream, `text/event-stream`)*
- `GET /api/admin/users` · `GET /api/admin/users/{id}` · `PATCH /api/admin/users/{id}/status` · `PATCH /api/admin/users/{id}/role`
- `GET /api/admin/doctors` · `POST /api/admin/doctors` · `PUT /api/admin/doctors/{id}` · `PATCH /api/admin/doctors/{id}/status`
- `GET /api/admin/doctors/{id}/availability` · `PUT /api/admin/doctors/{id}/availability`
- `GET /api/admin/receptionists` · `POST /api/admin/receptionists` · `GET/PUT /api/admin/receptionists/{id}` · `PATCH /api/admin/receptionists/{id}/status`
- `GET /api/admin/departments` · `POST /api/admin/departments` · `PUT /api/admin/departments/{id}` · `PATCH /api/admin/departments/{id}/status` · `DELETE /api/admin/departments/{id}`
- `GET /api/admin/appointments` · `GET /api/admin/appointments/{id}`
- `GET /api/admin/queues` · `GET /api/admin/queues/{doctorId}`
- `GET /api/admin/analytics/overview` · `/appointments` · `/departments` · `/doctors`
- `GET /api/admin/audit-logs` · `GET/PUT /api/admin/settings`

### Notifications (Authenticated)
- `GET /api/notifications` · `GET /api/notifications/unread-count`
- `PATCH /api/notifications/{id}/read` · `PATCH /api/notifications/read-all`

---

## Testing & Validation

```powershell
# Backend integration tests
.\mvnw.cmd clean test "-Dspring.profiles.active=local"

# Frontend lint & production build
cd mediqueue-frontend
npm run lint
npm run build
```

---

## Future Enhancements

- Patient-facing prescription PDF download & visit history vault.
- Doctor self-service schedule blocking and leave management.
- Dedicated normalized `prescription_medicines` table and optional digital signature integration.
- SMS / WhatsApp queue-turn alerts and email notifications (OTP / password reset).
- Multi-instance SSE scaling via Redis Pub/Sub and Docker Compose deployment setup.
- Patient-friendly public TV display board for waiting rooms.

---

## Author

**Made with ❤️ by Leena Mandloi**

Full-stack developer focused on building clean, accessible, real-world web applications with React, Spring Boot, and MySQL. Passionate about healthcare technology, scalable backend architecture, and thoughtful UI/UX.

- **GitHub:** [@leenamandloi](https://github.com/leenamandloi)
- **Repository:** [MediQueue](https://github.com/leenamandloi/MediQueue)
