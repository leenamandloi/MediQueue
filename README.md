# MediQueue 🏥

**Smart Hospital Queue & Waiting Time Management System**

![React](https://img.shields.io/badge/React-Vite-20232A?style=flat-square&logo=react&logoColor=61DAFB)
![Java](https://img.shields.io/badge/Java-25-ED8B00?style=flat-square&logo=openjdk&logoColor=white)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-4.2.1-6DB33F?style=flat-square&logo=springboot&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-Database-4479A1?style=flat-square&logo=mysql&logoColor=white)

MediQueue is a full-stack hospital management web app that helps clinics and hospitals manage appointments and waiting queues smoothly. Patients can book appointments online and track their queue position, while doctors, receptionists, and administrators manage daily workflows from dedicated dashboards.

## Live Demo

Live Demo: https://medi-queue-app.vercel.app/

**[Visit MediQueue – Live Demo](https://medi-queue-app.vercel.app/)**

## Demo Login Credentials

Want to explore MediQueue? Use the following demo accounts to access different dashboards. All demo accounts use the same demo password.

**Shared Demo Password:** `Password123`

| Name | Email | Role | Status |
|---|---|---|---|
| Dr. Arjun Patel | `arjun.demo@mediqueue.local` | DOCTOR | ACTIVE |
| Dr. Claire Bennett | `claire.demo@mediqueue.local` | DOCTOR | ACTIVE |
| Dr. Daniel Okafor | `daniel.demo@mediqueue.local` | DOCTOR | ACTIVE |
| Dr. Maya Sharma | `doctor@demo.mediqueue.local` | DOCTOR | ACTIVE |
| Dr. Nina Kowalski | `nina.demo@mediqueue.local` | DOCTOR | ACTIVE |
| Dr. Rohan Mehta | `rohan.demo@mediqueue.local` | DOCTOR | ACTIVE |
| Demo Receptionist | `reception@demo.mediqueue.local` | RECEPTIONIST | ACTIVE |
| Lucas Fernandez | `lucas.desk@demo.mediqueue.local` | RECEPTIONIST | INACTIVE *(reference only)* |
| Priya Nair | `priya.desk@demo.mediqueue.local` | RECEPTIONIST | ACTIVE |
| Demo Admin | `admin@demo.mediqueue.local` | ADMIN | ACTIVE |

- Active accounts can be used to explore their respective dashboards.
- The inactive receptionist account (**Lucas Fernandez**) is listed for reference only and is not a working login.
- Patients can create their own account using the public registration page.
- These are fictional demo accounts intended only for project evaluation.

## Dashboard Overview

- **Admin:** Manage hospital departments, doctors, receptionists and system operations.
- **Doctor:** Manage consultation queues and patient visits.
- **Receptionist:** Handle walk-in patients and appointment operations.
- **Patient:** Register, book appointments and track queue tokens.

## Key Features

- Online appointment booking
- Digital token generation
- Real-time queue tracking
- Patient, Doctor, Receptionist and Admin dashboards
- Doctor consultation management
- Prescription PDF generation
- Admin management and analytics

## Tech Stack

- React + Vite
- Java 25
- Spring Boot 4.2.1
- MySQL
- Spring Security + JWT
- REST APIs and SSE

## Project Structure

```text
mediqueue/
├── mediqueue-frontend/   # React + Vite frontend
├── src/                  # Spring Boot backend
├── pom.xml               # Maven configuration
└── README.md             # Project documentation
```

## How to Run Locally

### 1. Database Setup

Create a MySQL database named `mediqueue_db` (`CREATE DATABASE mediqueue_db;`) running on port `3308`.

### 2. Backend Setup

Copy the example config file and fill in your local MySQL credentials and a JWT secret:

```powershell
Copy-Item src\main\resources\application-local.properties.example src\main\resources\application-local.properties
```

Start the Spring Boot server on `http://localhost:8080`:

```powershell
.\mvnw.cmd spring-boot:run "-Dspring-boot.run.profiles=local"
```

### 3. Frontend Setup

Copy the example environment file, install dependencies, and start the dev server:

```powershell
cd mediqueue-frontend
Copy-Item .env.example .env
npm install
npm run dev
```

Open `http://localhost:5173` in your browser.

## Author

Made with ❤️ by **Leena Mandloi**  
GitHub: [https://github.com/leenamandloi](https://github.com/leenamandloi)
